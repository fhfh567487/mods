/// <reference types="vite/client" />
declare global {
 interface Window { cat: { listBuilds: () => Promise<Build[]>; saveBuilds: (builds: Build[]) => Promise<boolean>; chooseFolder: () => Promise<string|null>; getDirectory: () => Promise<string>; launch: (payload: any) => Promise<any>; onLog: (callback: (line:string)=>void)=>void; onProgress: (callback:(value:any)=>void)=>void } }
}
export interface Build { id:string; name:string; version:string; loader:string; loaderVersion:string; gameDir:string; createdAt:number }
export {};
