import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { Client } from 'minecraft-launcher-core';

const launcher = new Client();
let win: BrowserWindow | null = null;
const dataDir = () => path.join(app.getPath('appData'), 'CAT Launcher');
const buildsFile = () => path.join(dataDir(), 'builds.json');
async function readBuilds() {
  try { return JSON.parse(await fs.readFile(buildsFile(), 'utf8')); }
  catch { return []; }
}
async function writeBuilds(builds: unknown[]) {
  await fs.mkdir(dataDir(), { recursive: true });
  await fs.writeFile(buildsFile(), JSON.stringify(builds, null, 2), 'utf8');
  return true;
}
function createWindow() {
  win = new BrowserWindow({ width: 1320, height: 850, minWidth: 1050, minHeight: 700, backgroundColor: '#100b20', title: 'CAT Launcher', autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false } });
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) void win.loadURL(devUrl); else void win.loadFile(path.join(__dirname, '../dist/index.html'));
}

ipcMain.handle('builds:list', readBuilds);
ipcMain.handle('builds:save', async (_e, builds) => writeBuilds(builds));
ipcMain.handle('dialog:folder', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] });
  return result.canceled ? null : result.filePaths[0];
});
ipcMain.handle('launcher:directory', () => dataDir());
ipcMain.handle('minecraft:launch', async (_e, payload) => {
  const { version, username, gameDir, memory = 4096, loader = 'vanilla' } = payload;
  if (!username?.trim()) throw new Error('Сначала выбери аккаунт.');
  const root = gameDir || path.join(dataDir(), 'instances', payload.buildId || 'default');
  await fs.mkdir(root, { recursive: true });
  const opts: any = {
    authorization: { access_token: '0', client_token: 'cat-launcher', uuid: '00000000-0000-0000-0000-000000000000', name: username, user_properties: '{}' },
    root, version: { number: version, type: 'release' }, memory: { max: `${memory}M`, min: '1024M' },
    overrides: { detached: false }
  };
  if (loader !== 'vanilla') throw new Error('Установка Fabric/Forge/NeoForge подключается следующим этапом. Пока запуск доступен для Vanilla.');
  launcher.on('debug', (e: string) => win?.webContents.send('minecraft:log', e));
  launcher.on('data', (e: string) => win?.webContents.send('minecraft:log', e));
  launcher.on('progress', (e: any) => win?.webContents.send('minecraft:progress', e));
  launcher.launch(opts);
  return { ok: true, root };
});
app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
