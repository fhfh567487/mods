const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('cat',{
 listBuilds:()=>ipcRenderer.invoke('builds:list'),
 saveBuilds:b=>ipcRenderer.invoke('builds:save',b),
 chooseFolder:()=>ipcRenderer.invoke('dialog:folder'),
 getDirectory:()=>ipcRenderer.invoke('launcher:directory'),
 launch:p=>ipcRenderer.invoke('minecraft:launch',p),
 installContent:p=>ipcRenderer.invoke('content:install',p),
 repairScan:id=>ipcRenderer.invoke('repair:scan',id),
 repairAnalyze:id=>ipcRenderer.invoke('repair:analyze',id),
 repairBackup:id=>ipcRenderer.invoke('repair:backup',id),
 repairRestore:p=>ipcRenderer.invoke('repair:restore',p),
 repairApply:p=>ipcRenderer.invoke('repair:apply',p),
 onLog:cb=>ipcRenderer.on('minecraft:log',(_e,line)=>cb(line)),
 onProgress:cb=>ipcRenderer.on('minecraft:progress',(_e,value)=>cb(value))
});
