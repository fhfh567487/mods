/// <reference types="vite/client" />
declare global {
 interface Window { cat: {
  listBuilds: () => Promise<Build[]>;
  saveBuilds: (builds: Build[]) => Promise<boolean>;
  chooseFolder: () => Promise<string|null>;
  getDirectory: () => Promise<string>;
  getUpdateStatus: () => Promise<{state:string;message:string;version?:string}>;
  checkForUpdates: () => Promise<{state:string;message:string;version?:string}>;
  downloadUpdate: () => Promise<any>;
  installUpdate: () => Promise<any>;
  onUpdateStatus: (callback:(status:{state:string;message:string;version?:string})=>void)=>void;
  launch: (payload: any) => Promise<any>;
  installContent: (payload:{buildId:string;projectId:string;slug?:string;kind:'mod'|'resourcepack'})=>Promise<{ok:boolean;message:string;file?:string;buildId?:string}>;
  listInstalledContent: (payload:{buildId:string;kind:'mod'|'resourcepack'})=>Promise<{files:string[];installed:{projectId:string;file:string}[]}>;
  removeContent: (payload:{buildId:string;projectId:string;slug?:string;kind:'mod'|'resourcepack'})=>Promise<{ok:boolean;message:string;file?:string}>;
  repairScan: (id:string) => Promise<any>;
  repairAnalyze: (id:string) => Promise<any>;
  repairBackup: (id:string) => Promise<any>;
  repairRestore: (payload:{buildId:string;backupPath:string}) => Promise<any>;
  repairApply: (payload:{buildId:string;type:string;target?:string;confirmed:boolean;backupPath:string}) => Promise<any>;
  onLog: (callback: (line:string)=>void)=>void;
  onProgress: (callback:(value:any)=>void)=>void;
 } }
}
export interface Build { id:string; name:string; version:string; loader:string; loaderVersion:string; gameDir:string; createdAt:number }
export {};
