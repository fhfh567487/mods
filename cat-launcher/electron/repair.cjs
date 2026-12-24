const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

function inside(parent, child) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}
function safeChild(parent, name) {
  const resolved = path.resolve(parent, name);
  if (!inside(parent, resolved)) throw new Error('Недопустимый путь.');
  return resolved;
}
async function exists(p) { try { await fs.access(p); return true; } catch { return false; } }

async function scanBuild(root) {
  await fs.mkdir(root, { recursive: true });
  const logsDir = path.join(root, 'logs');
  const crashesDir = path.join(root, 'crash-reports');
  const modsDir = path.join(root, 'mods');
  let latestLog = '';
  let crashReports = [];
  let mods = [];
  try { latestLog = await fs.readFile(path.join(logsDir, 'latest.log'), 'utf8'); } catch {}
  try {
    crashReports = (await fs.readdir(crashesDir)).filter(x => x.endsWith('.txt')).sort().reverse().slice(0, 5);
  } catch {}
  try {
    mods = (await fs.readdir(modsDir, { withFileTypes: true }))
      .filter(x => x.isFile() && x.name.toLowerCase().endsWith('.jar'))
      .map(x => x.name);
  } catch {}
  const crashText = [];
  for (const name of crashReports) {
    try { crashText.push({ name, text: (await fs.readFile(safeChild(crashesDir, name), 'utf8')).slice(0, 18000) }); } catch {}
  }
  const errorLines = latestLog.split(/\r?\n/).filter(line => /\b(ERROR|FATAL|Exception|Caused by:|Mixin apply failed|ModLoadingException)\b/i.test(line)).slice(-100);
  return {
    scannedAt: new Date().toISOString(),
    root,
    summary: { mods: mods.length, crashReports: crashReports.length, latestLogFound: !!latestLog },
    mods,
    errorLines,
    latestLogExcerpt: latestLog.slice(-24000),
    crashReports: crashText
  };
}

async function askOllama(scan, build) {
  const response = await fetch('http://127.0.0.1:11434/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(120000),
    body: JSON.stringify({
      model: 'qwen3.5:4b',
      stream: false,
      think: false,
      format: 'json',
      options: { temperature: 0.2, num_predict: 900 },
      messages: [
        { role: 'system', content: 'Ты диагност Minecraft. Анализируй только предоставленные факты. Не выдумывай файлы, моды и версии. Не предлагай опасные команды. Верни JSON: {"title":"...","severity":"low|medium|high","explanation":"...","likelyCauses":["..."],"actions":[{"id":"a1","type":"manual|remove_mod|replace_mod","target":"точное имя файла или пусто","reason":"...","risk":"low|medium|high"}],"confidence":0}. Пока не предлагай автоматическую загрузку неизвестных файлов. Если данных мало, скажи об этом.' },
        { role: 'user', content: JSON.stringify({ build: { name: build.name, version: build.version, loader: build.loader, loaderVersion: build.loaderVersion }, scan: { summary: scan.summary, mods: scan.mods, errorLines: scan.errorLines, latestLogExcerpt: scan.latestLogExcerpt, crashReports: scan.crashReports } }) }
      ]
    })
  });
  if (!response.ok) throw new Error('Ollama ответила HTTP ' + response.status);
  const data = await response.json();
  const content = data.message?.content;
  if (!content) throw new Error('Qwen вернула пустой ответ.');
  try { return JSON.parse(content); } catch { throw new Error('Qwen вернула некорректный JSON. Попробуй повторить анализ.'); }
}

async function createBackup(root, backupRoot, buildId) {
  if (!path.isAbsolute(root)) throw new Error('Путь сборки должен быть абсолютным.');
  const id = String(buildId).replace(/[^a-zA-Z0-9_-]/g, '_');
  const targetDir = path.join(backupRoot, id);
  await fs.mkdir(targetDir, { recursive: true });
  const backupPath = path.join(targetDir, new Date().toISOString().replace(/[:.]/g, '-') + '-' + crypto.randomBytes(3).toString('hex'));
  await fs.cp(root, backupPath, { recursive: true, errorOnExist: true, force: false });
  const stat = await fs.stat(backupPath);
  return { path: backupPath, createdAt: stat.birthtime.toISOString(), buildId: id };
}

async function restoreBackup(root, backupRoot, backupPath) {
  const resolvedBackupRoot = path.resolve(backupRoot);
  const resolvedBackup = path.resolve(backupPath);
  if (!inside(resolvedBackupRoot, resolvedBackup) || resolvedBackup === resolvedBackupRoot) {
    throw new Error('Резервная копия находится вне каталога CAT Launcher.');
  }
  if (!(await exists(resolvedBackup))) throw new Error('Резервная копия не найдена.');
  const resolvedRoot = path.resolve(root);
  if (resolvedRoot === path.parse(resolvedRoot).root) throw new Error('Запрещено восстанавливать системный корень.');
  const nonce = crypto.randomBytes(6).toString('hex');
  const temp = resolvedRoot + '.cat-restore-' + nonce;
  const previous = resolvedRoot + '.cat-before-restore-' + nonce;
  await fs.cp(resolvedBackup, temp, { recursive: true, errorOnExist: true });
  let movedPrevious = false;
  try {
    try { await fs.rename(resolvedRoot, previous); movedPrevious = true; }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    await fs.rename(temp, resolvedRoot);
  } catch (error) {
    await fs.rm(temp, { recursive: true, force: true }).catch(() => {});
    if (movedPrevious) {
      await fs.rename(previous, resolvedRoot).catch(() => {});
    }
    throw new Error('Откат не завершился. Предыдущая папка сохранена: ' + (movedPrevious ? previous : 'исходная папка') + '. Причина: ' + error.message);
  }
  if (movedPrevious) await fs.rm(previous, { recursive: true, force: true });
  return { ok: true, restoredFrom: resolvedBackup };
}

module.exports = { scanBuild, askOllama, createBackup, restoreBackup };
