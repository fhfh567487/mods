const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { Client } = require('minecraft-launcher-core');
const repair = require('./repair.cjs');
const launcher = new Client(); let win;
const dataDir = () => path.join(app.getPath('appData'), 'CAT Launcher');
const buildsFile = () => path.join(dataDir(), 'builds.json');
const instancesDir = () => path.join(dataDir(), 'instances');
const backupsDir = () => path.join(dataDir(), 'backups');
async function readBuilds(){try{return JSON.parse(await fs.readFile(buildsFile(),'utf8'));}catch{return [];}}
async function writeBuilds(builds){await fs.mkdir(dataDir(),{recursive:true});await fs.writeFile(buildsFile(),JSON.stringify(builds,null,2),'utf8');return true;}
async function getBuildRoot(id) {
  const builds = await readBuilds();
  const build = builds.find(b => b.id === id);
  if (!build) throw new Error('Сборка не найдена.');
  const root = build.gameDir ? path.resolve(build.gameDir) : path.join(instancesDir(), String(build.id));
  const base = path.resolve(instancesDir());
  if (!build.gameDir && !root.startsWith(base + path.sep)) throw new Error('Недопустимый путь сборки.');
  await fs.mkdir(root, { recursive: true });
  return { build, root };
}
function createWindow(){win=new BrowserWindow({width:1320,height:850,minWidth:1050,minHeight:700,backgroundColor:'#100b20',title:'CAT Launcher',autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false}});const url=process.env.VITE_DEV_SERVER_URL;if(url)win.loadURL(url);else win.loadFile(path.join(__dirname,'../dist/index.html'));}
ipcMain.handle('builds:list',readBuilds);ipcMain.handle('builds:save',(_e,b)=>writeBuilds(b));
ipcMain.handle('dialog:folder',async()=>{const r=await dialog.showOpenDialog({properties:['openDirectory','createDirectory']});return r.canceled?null:r.filePaths[0];});
ipcMain.handle('launcher:directory',()=>dataDir());
ipcMain.handle('repair:scan',async(_e,id)=>{const {build,root}=await getBuildRoot(id);return {build,scan:await repair.scanBuild(root)};});
ipcMain.handle('repair:analyze',async(_e,id)=>{const {build,root}=await getBuildRoot(id);const scan=await repair.scanBuild(root);const diagnosis=await repair.askOllama(scan,build);return {build,scan,diagnosis};});
ipcMain.handle('repair:backup',async(_e,id)=>{const {root}=await getBuildRoot(id);return repair.createBackup(root,backupsDir(),id);});
ipcMain.handle('repair:restore',async(_e,p)=>{const {root}=await getBuildRoot(p.buildId);return repair.restoreBackup(root,backupsDir(),p.backupPath);});
ipcMain.handle('repair:apply',async(_e,p)=>{
  const {root}=await getBuildRoot(p.buildId);
  if (!p.confirmed || !p.backupPath) throw new Error('Сначала подтверди действие и создай резервную копию.');
  const target = String(p.target || '');
  if (p.type === 'remove_mod') {
    if (!target.toLowerCase().endsWith('.jar') || path.basename(target)!==target) throw new Error('Разрешено перемещать только конкретный JAR-файл из папки mods.');
    const source=path.join(root,'mods',target);
    await fs.access(source);
    const quarantine=path.join(root,'cat-ai-quarantine');
    await fs.mkdir(quarantine,{recursive:true});
    const dest=path.join(quarantine,Date.now()+'-'+target);
    await fs.rename(source,dest);
    return {ok:true,message:'Мод перемещён в карантин, а не удалён.',path:dest};
  }
  if (p.type === 'manual') return {ok:true,message:'Это рекомендация для ручного выполнения. CAT Launcher ничего не менял.'};
  throw new Error('Этот тип действия пока не поддерживается автоматическим Repair Engine.');
});
ipcMain.handle('minecraft:launch',async(_e,p)=>{if(!p.username?.trim())throw new Error('Сначала выбери аккаунт.');const root=p.gameDir||path.join(dataDir(),'instances',p.buildId||'default');await fs.mkdir(root,{recursive:true});if((p.loader||'Vanilla')!=='Vanilla')throw new Error('Этот прототип пока запускает Vanilla. Установщики Fabric/Forge/NeoForge добавим следующим этапом.');const opts={authorization:{access_token:'0',client_token:'cat-launcher',uuid:'00000000-0000-0000-0000-000000000000',name:p.username,user_properties:'{}'},root,version:{number:p.version,type:'release'},memory:{max:`${p.memory||4096}M`,min:'1024M'}};launcher.on('debug',s=>win?.webContents.send('minecraft:log',String(s)));launcher.on('data',s=>win?.webContents.send('minecraft:log',String(s)));launcher.on('progress',s=>win?.webContents.send('minecraft:progress',s));launcher.launch(opts);return {ok:true,root};});
app.whenReady().then(createWindow);app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
