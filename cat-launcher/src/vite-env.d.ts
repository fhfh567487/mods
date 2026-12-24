/// <reference types="vite/client" />
declare global {
 interface Window { cat: {
  listBuilds: () => Promise<Build[]>;
  importPrismInstances: () => Promise<{cancelled:boolean;builds:Build[];imported:Build[]}>;
  listWorlds: (payload:{buildId?:string;version:string}) => Promise<{folder:string;name:string;version:string;modifiedAt?:number;buildId?:string}[]>;
  saveBuilds: (builds: Build[]) => Promise<boolean>;
  chooseFolder: () => Promise<string|null>;
  getDirectory: () => Promise<string>;
  getSystemMetrics: () => Promise<{totalMem:number;freeMem:number;usedMem:number;cpuCount:number;cpuLoad:number;processRss:number;platform:string;uptime:number}>;
  askAssistant: (payload:{prompt:string;context?:any}) => Promise<{answer:string}>;
  getUpdateStatus: () => Promise<{state:string;message:string;version?:string;progress?:number}>;
  checkForUpdates: () => Promise<{state:string;message:string;version?:string;progress?:number}>;
  downloadUpdate: () => Promise<any>;
  installUpdate: () => Promise<any>;
  onUpdateStatus: (callback:(status:{state:string;message:string;version?:string;progress?:number})=>void)=>void;
  launch: (payload: any) => Promise<any>;
  searchContent: (payload:{buildId:string;kind:'mod'|'resourcepack';source:'modrinth'|'curseforge';query?:string;sort?:string;limit?:number;category?:string})=>Promise<any[]>;
  installContent: (payload:{buildId:string;projectId:string;slug?:string;kind:'mod'|'resourcepack';source?:'modrinth'|'curseforge'})=>Promise<{ok:boolean;message:string;file?:string;files?:string[];buildId?:string}>;
  installLoader: (payload:{buildId:string})=>Promise<{ok:boolean;profile:string;loaderVersion:string;message:string}>;
  getIntegrationConfig:()=>Promise<{microsoftClientId:string;hasCurseForgeKey:boolean}>;
  saveIntegrationConfig:(payload:{microsoftClientId?:string;curseforgeApiKey?:string})=>Promise<{microsoftClientId:string;hasCurseForgeKey:boolean}>;
  beginMicrosoftLogin:()=>Promise<{userCode:string;url:string;message:string}>;
  pollMicrosoftLogin:()=>Promise<{pending:boolean;message?:string;account?:{name:string;uuid:string}}>;
  getMicrosoftStatus:()=>Promise<{connected:boolean;account?:{name:string;uuid:string}}>;
  logoutMicrosoft:()=>Promise<{ok:boolean}>;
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
export interface Build { id:string; name:string; version:string; loader:string; loaderVersion:string; gameDir:string; createdAt:number; external?:boolean; importedFrom?:string }
export {};
