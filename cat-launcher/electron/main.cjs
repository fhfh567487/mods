const { app, BrowserWindow, ipcMain, dialog, safeStorage, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const crypto = require('node:crypto');
const os = require('node:os');
let lastCpuSnapshot = null;
const { Client } = require('minecraft-launcher-core');
const { autoUpdater } = require('electron-updater');
const repair = require('./repair.cjs');
const { createIntegrations } = require('./integrations.cjs');
const launcher = new Client(); let win;
let updateState = { state: 'idle', message: 'Обновления ещё не проверялись.' };
const installedUpdateMarker = () => path.join(app.getPath('userData'), 'last-installed-update.json');
function publishUpdate(state, message, version, progress) {
  updateState = { state, message, ...(version ? { version } : {}), ...(Number.isFinite(progress) ? { progress: Math.max(0, Math.min(100, Math.round(progress))) } : {}) };
  if (win && !win.isDestroyed()) win.webContents.send('updates:status', updateState);
}
const dataDir = () => path.join(app.getPath('appData'), 'CAT Launcher');
const buildsFile = () => path.join(dataDir(), 'builds.json');
const instancesDir = () => path.join(dataDir(), 'instances');
const backupsDir = () => path.join(dataDir(), 'backups');
async function readBuilds(){try{return JSON.parse(await fs.readFile(buildsFile(),'utf8'));}catch{return [];}}
async function writeBuilds(builds){await fs.mkdir(dataDir(),{recursive:true});await fs.writeFile(buildsFile(),JSON.stringify(builds,null,2),'utf8');return true;}
async function getBuildRoot(id) {
  const builds = await readBuilds(); const build = builds.find(b => b.id === id);
  if (!build) throw new Error('Сборка не найдена.');
  const root = build.gameDir ? path.resolve(build.gameDir) : path.join(instancesDir(), String(build.id));
  await fs.mkdir(root, { recursive: true }); return { build, root };
}
function createWindow(){win=new BrowserWindow({width:1320,height:850,minWidth:1050,minHeight:700,backgroundColor:'#100b20',title:'CAT Launcher Alpha '+app.getVersion(),autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false}});const url=process.env.VITE_DEV_SERVER_URL;if(url)win.loadURL(url);else win.loadFile(path.join(__dirname,'../dist/index.html'));}
ipcMain.handle('builds:list',readBuilds); ipcMain.handle('builds:save',(_e,b)=>writeBuilds(b));
async function inspectExternalInstance(instancePath) {
  const stat = await fs.stat(instancePath).catch(() => null);
  if (!stat?.isDirectory()) return null;
  const entries = await fs.readdir(instancePath).catch(() => []);
  const hasPack = entries.includes('mmc-pack.json');
  const minecraftDir = entries.includes('minecraft') ? path.join(instancePath, 'minecraft')
    : entries.includes('.minecraft') ? path.join(instancePath, '.minecraft')
    : instancePath;
  const gameEntries = await fs.readdir(minecraftDir).catch(() => []);
  const looksLikeGameDir = ['mods','versions','saves','resourcepacks'].some(x => gameEntries.includes(x));
  if (!hasPack && !looksLikeGameDir) return null;

  let name = path.basename(instancePath);
  let version = '';
  let loader = 'Vanilla';
  let loaderVersion = '';
  try {
    const cfg = await fs.readFile(path.join(instancePath, 'instance.cfg'), 'utf8');
    const match = cfg.match(/^name=(.*)$/m);
    if (match?.[1]) name = match[1].trim().replace(/^"(.*)"$/, '$1') || name;
  } catch {}
  if (hasPack) {
    try {
      const pack = JSON.parse(await fs.readFile(path.join(instancePath, 'mmc-pack.json'), 'utf8'));
      for (const component of pack.components || []) {
        const uid = String(component.uid || '').toLowerCase();
        const componentVersion = String(component.version || '');
        if (uid === 'net.minecraft') version = componentVersion;
        else if (uid.includes('fabric-loader')) { loader = 'Fabric'; loaderVersion = componentVersion; }
        else if (uid.includes('quilt-loader')) { loader = 'Quilt'; loaderVersion = componentVersion; }
        else if (uid.includes('neoforge')) { loader = 'NeoForge'; loaderVersion = componentVersion; }
        else if (uid.includes('forge')) { loader = 'Forge'; loaderVersion = componentVersion; }
      }
    } catch {}
  }
  if (!version) {
    for (const folder of ['versions']) {
      try {
        const dirs = await fs.readdir(path.join(minecraftDir, folder), { withFileTypes: true });
        for (const dir of dirs.filter(x => x.isDirectory()).sort((a,b)=>b.name.localeCompare(a.name))) {
          try {
            const meta = JSON.parse(await fs.readFile(path.join(minecraftDir, folder, dir.name, dir.name + '.json'), 'utf8'));
            version = String(meta.inheritsFrom || meta.id || dir.name).replace(/^(fabric-loader|quilt-loader)-[^-]+-/, '');
            if (dir.name.toLowerCase().includes('fabric')) loader = 'Fabric';
            else if (dir.name.toLowerCase().includes('quilt')) loader = 'Quilt';
            else if (dir.name.toLowerCase().includes('neoforge')) loader = 'NeoForge';
            else if (dir.name.toLowerCase().includes('forge')) loader = 'Forge';
            break;
          } catch {}
        }
      } catch {}
    }
  }
  if (!version) version = '1.21.11';
  return { name, version, loader, loaderVersion, gameDir: minecraftDir, importedFrom: instancePath, external: true };
}
ipcMain.handle('builds:import-prism', async () => {
  const picked = await dialog.showOpenDialog({
    title: 'Выбери папку Prism Launcher или отдельную сборку',
    buttonLabel: 'Импортировать сборки',
    properties: ['openDirectory']
  });
  if (picked.canceled || !picked.filePaths[0]) return { cancelled: true, builds: await readBuilds(), imported: [] };
  let selected = picked.filePaths[0];
  try { const child = path.join(selected, 'instances'); if ((await fs.stat(child)).isDirectory()) selected = child; } catch {}
  const selectedEntries = await fs.readdir(selected, { withFileTypes: true }).catch(() => []);
  const candidates = [];
  if (await inspectExternalInstance(selected)) candidates.push(selected);
  else for (const entry of selectedEntries.filter(x => x.isDirectory())) candidates.push(path.join(selected, entry.name));
  const existing = await readBuilds();
  const imported = [];
  for (const candidate of candidates) {
    const info = await inspectExternalInstance(candidate);
    if (!info) continue;
    const canonical = path.resolve(info.gameDir).toLowerCase();
    if (existing.some(b => b.gameDir && path.resolve(b.gameDir).toLowerCase() === canonical)) continue;
    const build = { id: crypto.randomUUID(), ...info, createdAt: Date.now() };
    existing.push(build);
    imported.push(build);
  }
  if (imported.length) await writeBuilds(existing);
  return { cancelled: false, builds: existing, imported };
});

ipcMain.handle('worlds:list',async(_e,p)=>{
 let root,worldVersion=String(p?.version||'1.21.11');
 if(p?.buildId){const result=await getBuildRoot(p.buildId);root=result.root;worldVersion=String(result.build.version||worldVersion);}
 else{root=path.join(dataDir(),'versions',worldVersion);}
 const savesDir=path.join(root,'saves');
 let entries=[];try{entries=await fs.readdir(savesDir,{withFileTypes:true});}catch{return [];}
 const worlds=[];
 for(const entry of entries.filter(x=>x.isDirectory())){
   const folder=entry.name;
   if(path.basename(folder)!==folder||folder==='.'||folder==='..')continue;
   const levelPath=path.join(savesDir,folder,'level.dat');
   const stat=await fs.stat(levelPath).catch(()=>null);
   if(!stat?.isFile())continue;
   worlds.push({folder,name:folder,version:worldVersion,modifiedAt:stat.mtimeMs,buildId:p?.buildId});
 }
 return worlds.sort((a,b)=>(b.modifiedAt||0)-(a.modifiedAt||0));
});
ipcMain.handle('dialog:folder',async()=>{const r=await dialog.showOpenDialog({properties:['openDirectory','createDirectory']});return r.canceled?null:r.filePaths[0];});
ipcMain.handle('launcher:directory',()=>dataDir());
ipcMain.handle('system:metrics',()=>{
 const cpus=os.cpus();let idle=0,total=0;
 for(const cpu of cpus){for(const value of Object.values(cpu.times))total+=value;idle+=cpu.times.idle;}
 let cpuLoad=0;if(lastCpuSnapshot){const deltaTotal=total-lastCpuSnapshot.total;const deltaIdle=idle-lastCpuSnapshot.idle;if(deltaTotal>0)cpuLoad=Math.max(0,Math.min(100,(1-deltaIdle/deltaTotal)*100));}
 lastCpuSnapshot={total,idle};
 const totalMem=os.totalmem(),freeMem=os.freemem();
 return {totalMem,freeMem,usedMem:totalMem-freeMem,cpuCount:cpus.length,cpuLoad,processRss:process.memoryUsage().rss,platform:process.platform,uptime:os.uptime()};
});
ipcMain.handle('ai:ask',async(_e,p)=>{
 const prompt=String(p?.prompt||'').trim();if(!prompt)throw new Error('Напиши вопрос для CAT AI.');
 if(prompt.length>6000)throw new Error('Вопрос слишком длинный (максимум 6000 символов).');
 const context=JSON.stringify(p?.context||{}).slice(0,5000);
 const response=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(120000),body:JSON.stringify({model:'qwen3.5:4b',stream:false,think:false,options:{temperature:0.4,num_predict:700},messages:[{role:'system',content:'Ты CAT AI — помощник по Minecraft и CAT Launcher. Отвечай по-русски, конкретно и честно. Не утверждай, что изменил файлы или установил моды. Не проси секреты и пароли. Если данных недостаточно, задай уточняющий вопрос.'},{role:'user',content:'Контекст сборок: '+context+'\n\nВопрос: '+prompt}]})});
 if(!response.ok)throw new Error('Ollama ответила HTTP '+response.status+'. Проверь, что локальная модель запущена.');
 const data=await response.json();const answer=String(data.message?.content||'').trim();if(!answer)throw new Error('Модель вернула пустой ответ.');return {answer};
});

ipcMain.handle('updates:status',()=>updateState);
ipcMain.handle('updates:check',async()=>{if(!app.isPackaged){publishUpdate('dev','Проверка обновлений доступна в установленной версии CAT Launcher.');return updateState;}try{publishUpdate('checking','Проверяем наличие обновлений…');await autoUpdater.checkForUpdates();}catch(e){publishUpdate('error','Не удалось проверить обновления: '+e.message);}return updateState;});
ipcMain.handle('updates:download',async()=>{try{publishUpdate('downloading','Загружаем обновление…');await autoUpdater.downloadUpdate();return {ok:true};}catch(e){publishUpdate('error','Не удалось скачать обновление: '+e.message);throw e;}});
ipcMain.handle('updates:install',async()=>{try{await fs.mkdir(app.getPath('userData'),{recursive:true});await fs.writeFile(installedUpdateMarker(),JSON.stringify({version:updateState.version||null,from:app.getVersion(),requestedAt:new Date().toISOString()}),'utf8');publishUpdate('installing','Подготавливаем перезапуск для установки обновления…',updateState.version);autoUpdater.quitAndInstall(false,true);return {ok:true};}catch(e){publishUpdate('error','Не удалось подготовить установку: '+e.message);throw e;}});
ipcMain.handle('repair:scan',async(_e,id)=>{const {build,root}=await getBuildRoot(id);return {build,scan:await repair.scanBuild(root)};});
ipcMain.handle('repair:analyze',async(_e,id)=>{const {build,root}=await getBuildRoot(id);const scan=await repair.scanBuild(root);const diagnosis=await repair.askOllama(scan,build);return {build,scan,diagnosis};});
ipcMain.handle('repair:backup',async(_e,id)=>{const {root}=await getBuildRoot(id);return repair.createBackup(root,backupsDir(),id);});
ipcMain.handle('repair:restore',async(_e,p)=>{const {root}=await getBuildRoot(p.buildId);return repair.restoreBackup(root,backupsDir(),p.backupPath);});
ipcMain.handle('repair:apply',async(_e,p)=>{const {root}=await getBuildRoot(p.buildId);if(!p.confirmed||!p.backupPath)throw new Error('Сначала подтверди действие и создай резервную копию.');const backupRoot=path.resolve(backupsDir());const backupPath=path.resolve(p.backupPath);const backupRel=path.relative(backupRoot,backupPath);if(backupRel.startsWith('..')||path.isAbsolute(backupRel))throw new Error('Резервная копия находится вне каталога бэкапов CAT Launcher.');await fs.access(backupPath);const target=String(p.target||'');if(p.type==='remove_mod'){if(!target.toLowerCase().endsWith('.jar')||path.basename(target)!==target)throw new Error('Разрешено перемещать только конкретный JAR-файл.');const scan=await repair.scanBuild(root);if(!scan.mods.includes(target))throw new Error('Этот файл отсутствует в свежем списке модов. Повторно запусти диагностику.');const source=path.join(root,'mods',target);await fs.access(source);const quarantine=path.join(root,'cat-ai-quarantine');await fs.mkdir(quarantine,{recursive:true});const dest=path.join(quarantine,Date.now()+'-'+target);await fs.rename(source,dest);return {ok:true,message:'Мод перемещён в карантин, а не удалён.',path:dest};}if(p.type==='manual')return {ok:true,message:'Это рекомендация для ручного выполнения. CAT Launcher ничего не менял.'};throw new Error('Этот тип действия пока не поддерживается.');});
async function readContentManifest(root){try{return JSON.parse(await fs.readFile(path.join(root,'.cat-content.json'),'utf8'));}catch{return {};}}
async function writeContentManifest(root,data){await fs.writeFile(path.join(root,'.cat-content.json'),JSON.stringify(data,null,2),'utf8');}
ipcMain.handle('content:list',async(_e,p)=>{
 const {root}=await getBuildRoot(p.buildId); const kind=p.kind==='resourcepack'?'resourcepack':'mod';
 const folder=path.join(root,kind==='mod'?'mods':'resourcepacks'); let files=[];
 try{files=(await fs.readdir(folder,{withFileTypes:true})).filter(x=>x.isFile()).map(x=>x.name);}catch{}
 const manifest=await readContentManifest(root);
 return {files,installed:Object.entries(manifest).filter(([,v])=>v.kind===kind).map(([projectId,v])=>({projectId:v.projectId||projectId.split(':').pop(),file:v.file}))};
});
ipcMain.handle('content:remove',async(_e,p)=>{
 const {root}=await getBuildRoot(p.buildId); const kind=p.kind==='resourcepack'?'resourcepack':'mod';
 const manifest=await readContentManifest(root); const entry=manifest[String(p.projectId)]||manifest['modrinth:'+p.projectId]||manifest['curseforge:'+p.projectId];
 const folder=path.join(root,kind==='mod'?'mods':'resourcepacks');
 let filename=entry?.kind===kind?entry.file:null;
 if(!filename&&p.slug){
   let files=[];try{files=await fs.readdir(folder);}catch{}
   const slug=String(p.slug).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
   filename=files.find(name=>name.toLowerCase().includes(slug)&&name.toLowerCase().endsWith(kind==='mod'?'.jar':'.zip'));
 }
 if(!filename||path.basename(filename)!==filename||!filename.toLowerCase().endsWith(kind==='mod'?'.jar':'.zip'))throw new Error('Не удалось безопасно определить файл этого проекта в выбранной сборке.');
 const target=path.join(folder,filename); await fs.access(target); await fs.unlink(target);
 delete manifest[String(p.projectId)]; delete manifest['modrinth:'+p.projectId]; delete manifest['curseforge:'+p.projectId]; await writeContentManifest(root,manifest);
 return {ok:true,message:'Удалено из выбранной сборки: '+filename,file:filename};
});
async function fetchJson(url){const r=await fetch(url,{headers:{'User-Agent':'CAT-Launcher/0.1 (Minecraft launcher)'}});if(!r.ok)throw new Error('Сервер Modrinth ответил HTTP '+r.status);return r.json();}
ipcMain.handle('content:install',async(_e,p)=>{
 const {build,root}=await getBuildRoot(p.buildId); const kind=p.kind==='resourcepack'?'resourcepack':'mod';
 if(kind==='mod'&&String(build.loader||'Vanilla').toLowerCase()==='vanilla')throw new Error('Для модов сначала создай сборку с Fabric, Forge, NeoForge или Quilt. Ресурс-паки работают и на Vanilla.');
 const gameVersions=JSON.stringify([build.version]); const loaders=kind==='resourcepack'?null:JSON.stringify([String(build.loader||'vanilla').toLowerCase()]);
 const params=new URLSearchParams({game_versions:gameVersions}); if(loaders)params.set('loaders',loaders);
 const versions=await fetchJson('https://api.modrinth.com/v2/project/'+encodeURIComponent(p.projectId)+'/version?'+params.toString());
 if(!Array.isArray(versions)||!versions.length)throw new Error('Для '+build.version+' и '+build.loader+' не найден совместимый файл.');
 const selected=versions.find(v=>v.version_type==='release')||versions[0];
 const file=selected.files?.find(f=>f.primary)||selected.files?.[0]; if(!file?.url||!file.filename)throw new Error('В выбранной версии нет файла для загрузки.');
 const safeName=path.basename(file.filename); if(safeName!==file.filename||!safeName.toLowerCase().endsWith(kind==='mod'?'.jar':'.zip'))throw new Error('Modrinth вернул файл неожиданного типа.');
 const folder=path.join(root,kind==='mod'?'mods':'resourcepacks'); await fs.mkdir(folder,{recursive:true});
 const destination=path.join(folder,safeName); const manifest=await readContentManifest(root); try{await fs.access(destination);manifest[String(p.projectId)]={kind,file:safeName,slug:p.slug||''};await writeContentManifest(root,manifest);return {ok:true,message:'Уже установлено: '+safeName,file:safeName,buildId:build.id};}catch{}
 const response=await fetch(file.url,{signal:AbortSignal.timeout(120000)}); if(!response.ok)throw new Error('Не удалось скачать файл: HTTP '+response.status);
 const buffer=Buffer.from(await response.arrayBuffer()); if(file.size&&buffer.length!==file.size)throw new Error('Размер скачанного файла не совпал с размером на Modrinth.');
 if(file.hashes?.sha1){const hash=crypto.createHash('sha1').update(buffer).digest('hex');if(hash!==file.hashes.sha1)throw new Error('Проверка SHA-1 не пройдена. Файл не установлен.');}
 const temp=destination+'.download'; await fs.writeFile(temp,buffer,{flag:'wx'}); await fs.rename(temp,destination);
 const deps=(selected.dependencies||[]).filter(d=>d.dependency_type==='required'&&d.project_id); manifest[String(p.projectId)]={kind,file:safeName,slug:p.slug||''}; await writeContentManifest(root,manifest);
 return {ok:true,message:'Установлено в сборку «'+build.name+'»: '+safeName+(deps.length?' (есть обязательные зависимости: '+deps.length+' — установи их отдельно из каталога)':''),file:safeName,buildId:build.id};
});
ipcMain.handle('minecraft:launch',async(_e,p)=>{
 if(!p.username?.trim())throw new Error('Сначала выбери аккаунт.');
 let build=null,root;
 if(p.buildId){const result=await getBuildRoot(p.buildId);build=result.build;root=result.root;}
 else{root=path.join(dataDir(),'versions',String(p.version||'latest'));await fs.mkdir(root,{recursive:true});}
 const gameVersion=build?.version||p.version; const loader=build?.loader||'Vanilla';
 let profileVersion=gameVersion;
 if(build&&loader!=='Vanilla'){
   const versionsPath=path.join(root,'versions');
   if(loader==='Fabric'||loader==='Quilt'){
     let loaderVersion=String(build.loaderVersion||'').trim();
     const fabric=loader==='Fabric';
     const base=fabric?'https://meta.fabricmc.net/v2/versions/loader/':'https://meta.quiltmc.org/v3/versions/loader/';
     if(!loaderVersion){
       const available=await fetchJson(base+encodeURIComponent(gameVersion));
       const stable=available.find(v=>v.loader?.stable!==false);
       if(!stable)throw new Error('Не удалось найти совместимую версию '+loader+'.');
       loaderVersion=stable.loader.version;
     }
     const profile=await fetchJson(base+encodeURIComponent(gameVersion)+'/'+encodeURIComponent(loaderVersion)+'/profile/json');
     if(!profile?.id||!profile?.inheritsFrom)throw new Error('Сервер '+loader+' вернул некорректный профиль.');
     const profileDir=path.join(versionsPath,profile.id); await fs.mkdir(profileDir,{recursive:true});
     await fs.writeFile(path.join(profileDir,profile.id+'.json'),JSON.stringify(profile,null,2),'utf8');
     profileVersion=profile.id;
   }else{
     let dirs=[];try{dirs=await fs.readdir(versionsPath,{withFileTypes:true});}catch{}
     const key=String(loader).toLowerCase();const candidates=[];
     for(const d of dirs.filter(x=>x.isDirectory())){if(!d.name.toLowerCase().includes(key))continue;try{const meta=JSON.parse(await fs.readFile(path.join(versionsPath,d.name,d.name+'.json'),'utf8'));if(meta.inheritsFrom===gameVersion||d.name.includes(gameVersion))candidates.push(d.name);}catch{}}
     if(!candidates.length)throw new Error('Для этой сборки '+loader+' пока не установлен автоматически. Сейчас CAT Launcher умеет получать профили Fabric и Quilt; Forge и NeoForge добавим следующим этапом.');
     profileVersion=candidates[0];
   }
 }
 const versionMatch=String(gameVersion||'').match(/^(\d+)\.(\d+)/);
 const supportsQuickPlay=versionMatch&&(Number(versionMatch[1])>1||(Number(versionMatch[1])===1&&Number(versionMatch[2])>=20));
 let quickPlay;
 if(p.server){
   const host=String(p.server.host||'').trim();
   const port=Number(p.server.port||25565);
   if(!host||host.length>253||!/^[a-zA-Z0-9._:-]+$/.test(host))throw new Error('Некорректный адрес сервера.');
   if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Некорректный порт сервера.');
   const identifier=host+':'+port;
   quickPlay={type:supportsQuickPlay?'multiplayer':'legacy',identifier};
 }
 if(p.worldName){
   const worldFolder=String(p.worldName);
   if(path.basename(worldFolder)!==worldFolder||worldFolder==='.'||worldFolder==='..')throw new Error('Некорректное имя сохранения.');
   const levelPath=path.join(root,'saves',worldFolder,'level.dat');
   const stat=await fs.stat(levelPath).catch(()=>null);
   if(!stat?.isFile())throw new Error('Сохранение не найдено в папке выбранного профиля.');
   if(supportsQuickPlay)quickPlay={type:'singleplayer',identifier:worldFolder};
 }
 const opts={authorization:{access_token:'0',client_token:'cat-launcher',uuid:'00000000-0000-0000-0000-000000000000',name:p.username,user_properties:'{}'},root,version:{number:profileVersion,type:'release'},memory:{max:`${p.memory||4096}M`,min:'1024M'},...(quickPlay?{quickPlay}:{})};
 launcher.on('debug',s=>win?.webContents.send('minecraft:log',String(s))); launcher.on('data',s=>win?.webContents.send('minecraft:log',String(s))); launcher.on('progress',s=>win?.webContents.send('minecraft:progress',s));
 launcher.launch(opts); return {ok:true,root,version:gameVersion,build:build?.name||null};
});
createIntegrations({ ipcMain, safeStorage, shell, launcher, getBuildRoot, dataDir, sendLog: line => { if (win && !win.isDestroyed()) win.webContents.send('minecraft:log', line); }, sendProgress: value => { if (win && !win.isDestroyed()) win.webContents.send('minecraft:progress', value); } });
autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;
autoUpdater.on('checking-for-update',()=>publishUpdate('checking','Проверяем наличие обновлений…'));
autoUpdater.on('update-available',info=>publishUpdate('available','Найдена новая версия CAT Launcher Alpha '+info.version+'. Нажми «Скачать обновление».',info.version,0));
autoUpdater.on('update-not-available',info=>publishUpdate('not-available','У тебя уже установлена актуальная версия CAT Launcher Alpha '+app.getVersion()+'. Новых обновлений нет.',app.getVersion(),100));
autoUpdater.on('download-progress',p=>publishUpdate('downloading','Скачиваем CAT Launcher Alpha '+(updateState.version||'')+' — '+Math.round(p.percent)+'%',updateState.version,p.percent));
autoUpdater.on('update-downloaded',info=>publishUpdate('downloaded','CAT Launcher Alpha '+info.version+' скачан полностью. Нажми «Перезапустить и обновить».',info.version,100));
autoUpdater.on('error',e=>publishUpdate('error','Ошибка обновления: '+e.message));
app.whenReady().then(async()=>{createWindow();if(app.isPackaged){try{const marker=JSON.parse(await fs.readFile(installedUpdateMarker(),'utf8'));if(marker.version&&marker.version===app.getVersion()){publishUpdate('installed','Обновление успешно установлено! Теперь у тебя CAT Launcher Alpha '+app.getVersion()+'.',app.getVersion(),100);await fs.unlink(installedUpdateMarker());}else if(marker.version){await fs.unlink(installedUpdateMarker());}}catch{}}}); app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
