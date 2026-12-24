const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { Client } = require('minecraft-launcher-core');
const launcher = new Client(); let win;
const dataDir = () => path.join(app.getPath('appData'), 'CAT Launcher');
const buildsFile = () => path.join(dataDir(), 'builds.json');
async function readBuilds(){try{return JSON.parse(await fs.readFile(buildsFile(),'utf8'));}catch{return [];}}
async function writeBuilds(builds){await fs.mkdir(dataDir(),{recursive:true});await fs.writeFile(buildsFile(),JSON.stringify(builds,null,2),'utf8');return true;}
function createWindow(){win=new BrowserWindow({width:1320,height:850,minWidth:1050,minHeight:700,backgroundColor:'#100b20',title:'CAT Launcher',autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false}});const url=process.env.VITE_DEV_SERVER_URL;if(url)win.loadURL(url);else win.loadFile(path.join(__dirname,'../dist/index.html'));}
ipcMain.handle('builds:list',readBuilds);ipcMain.handle('builds:save',(_e,b)=>writeBuilds(b));
ipcMain.handle('dialog:folder',async()=>{const r=await dialog.showOpenDialog({properties:['openDirectory','createDirectory']});return r.canceled?null:r.filePaths[0];});
ipcMain.handle('launcher:directory',()=>dataDir());
ipcMain.handle('minecraft:launch',async(_e,p)=>{if(!p.username?.trim())throw new Error('Сначала выбери аккаунт.');const root=p.gameDir||path.join(dataDir(),'instances',p.buildId||'default');await fs.mkdir(root,{recursive:true});if((p.loader||'Vanilla')!=='Vanilla')throw new Error('Этот прототип пока запускает Vanilla. Установщики Fabric/Forge/NeoForge добавим следующим этапом.');const opts={authorization:{access_token:'0',client_token:'cat-launcher',uuid:'00000000-0000-0000-0000-000000000000',name:p.username,user_properties:'{}'},root,version:{number:p.version,type:'release'},memory:{max:`${p.memory||4096}M`,min:'1024M'}};launcher.on('debug',s=>win?.webContents.send('minecraft:log',String(s)));launcher.on('data',s=>win?.webContents.send('minecraft:log',String(s)));launcher.on('progress',s=>win?.webContents.send('minecraft:progress',s));launcher.launch(opts);return {ok:true,root};});
app.whenReady().then(createWindow);app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
