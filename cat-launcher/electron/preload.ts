import { contextBridge, ipcRenderer } from 'electron';
contextBridge.exposeInMainWorld('cat', {
  listBuilds: () => ipcRenderer.invoke('builds:list'),
  saveBuilds: (builds: unknown[]) => ipcRenderer.invoke('builds:save', builds),
  chooseFolder: () => ipcRenderer.invoke('dialog:folder'),
  getDirectory: () => ipcRenderer.invoke('launcher:directory'),
  launch: (payload: unknown) => ipcRenderer.invoke('minecraft:launch', payload),
  onLog: (callback: (line: string) => void) => ipcRenderer.on('minecraft:log', (_e, line) => callback(line)),
  onProgress: (callback: (value: unknown) => void) => ipcRenderer.on('minecraft:progress', (_e, value) => callback(value))
});
