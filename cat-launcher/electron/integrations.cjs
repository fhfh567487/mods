const fs=require('node:fs/promises'),fsSync=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const MR='https://api.modrinth.com/v2',CF='https://api.curseforge.com/v1';
const lid=l=>({Fabric:'fabric',Forge:'forge',NeoForge:'neoforge',Quilt:'quilt'}[l]||'vanilla');
async function get(url,opts={}){const headers={'User-Agent':'CAT-Launcher/0.2 (desktop mod manager)',...(opts.headers||{})};const r=await fetch(url,{...opts,headers,signal:opts.signal||AbortSignal.timeout(60000)});const d=await r.json();if(!r.ok)throw new Error(d.error_description||d.message||('HTTP '+r.status));return d;}
async function saveFile(f,dir,ext){if(!f?.url||!f.filename||path.basename(f.filename)!==f.filename||!f.filename.toLowerCase().endsWith(ext))throw new Error('Источник вернул небезопасный файл.');await fs.mkdir(dir,{recursive:true});const dest=path.join(dir,f.filename),h=f.hashes?.sha1||f.sha1;try{const old=await fs.readFile(dest);const valid=(!f.size||old.length===f.size)&&(!h||crypto.createHash('sha1').update(old).digest('hex').toLowerCase()===String(h).toLowerCase());if(valid)return f.filename;throw Error('Файл с таким именем уже существует, но его содержимое отличается: '+f.filename);}catch(e){if(e.code!=='ENOENT')throw e;}const r=await fetch(f.url,{signal:AbortSignal.timeout(120000)});if(!r.ok)throw new Error('Ошибка скачивания HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(f.size&&b.length!==f.size)throw new Error('Размер файла не совпал.');if(h&&crypto.createHash('sha1').update(b).digest('hex').toLowerCase()!==String(h).toLowerCase())throw new Error('SHA-1 не совпал.');const tmp=dest+'.'+crypto.randomUUID()+'.tmp';await fs.writeFile(tmp,b,{flag:'wx'});await fs.rename(tmp,dest);return f.filename;}
function createIntegrations({ipcMain,safeStorage,shell,launcher,getBuildRoot,dataDir,sendLog,sendProgress}){
 let launchInProgress=false;
 let minecraftProcessStarted=false;
 launcher.on('debug',value=>{
   const line=String(value);
   sendLog?.(line);
   const failure=line.match(/\\[MCLC\\]: Failed to start due to (.*), closing\\.\\.\\./i);
   if(failure)sendProgress?.({kind:'startup-failed',message:failure[1]});
 });
 launcher.on('data',value=>sendLog?.(String(value)));
 launcher.on('progress',value=>sendProgress?.({kind:'phase',...value}));
 launcher.on('download-status',value=>sendProgress?.({kind:'file',...value}));
 launcher.on('arguments',()=>sendProgress?.({kind:'launching'}));
 launcher.on('close',code=>{
   if(minecraftProcessStarted){
     minecraftProcessStarted=false;
     sendProgress?.({kind:'closed',code:Number(code)});
   }else if(Number(code)!==0){
     sendProgress?.({kind:'startup-failed',message:'Java завершилась до запуска Minecraft (код '+Number(code)+').'});
   }
 });

 const originalLaunch=launcher.launch.bind(launcher);
 launcher.launch=async function(options){
   const root=path.resolve(options.root);
   const validationCacheFile=path.join(root,'cache','cat-file-validation.json');
   let validatedFiles={};
   try{
     const saved=JSON.parse(await fs.readFile(validationCacheFile,'utf8'));
     if(saved&&saved.schema===1&&saved.files&&typeof saved.files==='object')validatedFiles=saved.files;
   }catch{}
   const activeChecks=new Set();
   let cacheDirty=false;

   // MCLC creates its handler before its first await, so it is safe to patch this
   // handler immediately after starting the original launch operation.
   const launchPromise=originalLaunch(options);
   const handler=launcher.handler;
   if(handler&&typeof handler.checkSum==='function'){
     const originalCheckSum=handler.checkSum.bind(handler);
     handler.checkSum=(expectedHash,file)=>{
       const task=(async()=>{
         let absolute;
         try{absolute=path.resolve(file);}catch{return originalCheckSum(expectedHash,file);}
         let stat;
         try{stat=fsSync.statSync(absolute);}catch{return false;}
         const cacheKey=path.relative(root,absolute).split(path.sep).join('/');
         const previous=validatedFiles[cacheKey];
         if(previous&&previous.hash===expectedHash&&previous.size===stat.size&&previous.mtimeMs===stat.mtimeMs&&previous.ctimeMs===stat.ctimeMs){
           return true;
         }
         const valid=await originalCheckSum(expectedHash,absolute);
         if(valid){
           try{
             const latest=fsSync.statSync(absolute);
             validatedFiles[cacheKey]={hash:expectedHash,size:latest.size,mtimeMs:latest.mtimeMs,ctimeMs:latest.ctimeMs};
             cacheDirty=true;
           }catch{}
         }
         return valid;
       })();
       activeChecks.add(task);
       task.then(()=>activeChecks.delete(task),()=>activeChecks.delete(task));
       return task;
     };
   }

   const saveValidationCache=async()=>{
     while(activeChecks.size)await Promise.allSettled([...activeChecks]);
     if(!cacheDirty)return;
     try{
       await fs.mkdir(path.dirname(validationCacheFile),{recursive:true});
       const temporary=validationCacheFile+'.'+process.pid+'.tmp';
       await fs.writeFile(temporary,JSON.stringify({schema:1,files:validatedFiles}),'utf8');
       await fs.rename(temporary,validationCacheFile);
     }catch(error){
       sendLog?.('[CAT Launcher] Не удалось сохранить кэш проверки файлов: '+(error?.message||String(error)));
     }
   };

   try{
     const child=await launchPromise;
     await saveValidationCache();
     return child;
   }catch(error){
     await saveValidationCache();
     throw error;
   }
 };

 const cfgFile=()=>path.join(dataDir(),'integrations.secure.json');
 async function read(){try{const x=JSON.parse(await fs.readFile(cfgFile(),'utf8'));if(!safeStorage.isEncryptionAvailable())throw Error('Windows secure storage недоступен.');return JSON.parse(safeStorage.decryptString(Buffer.from(x.payload,'base64')));}catch(e){if(e.code==='ENOENT')return {};throw e;}}
 async function write(x){if(!safeStorage.isEncryptionAvailable())throw Error('Windows secure storage недоступен.');await fs.mkdir(dataDir(),{recursive:true});await fs.writeFile(cfgFile(),JSON.stringify({payload:safeStorage.encryptString(JSON.stringify(x)).toString('base64')}));}
 async function token(url,body){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body)});const d=await r.json();if(!r.ok&&!['authorization_pending','slow_down'].includes(d.error))throw Error(d.error_description||d.error);return d;}
 async function mcAccount(){const c=await read(),a=c.minecraftAccount;if(!a)return null;if(a.expiresAt>Date.now()+120000)return a;if(!c.microsoftClientId||!a.refreshToken)return null;const t=await token('https://login.microsoftonline.com/consumers/oauth2/v2.0/token',{client_id:c.microsoftClientId,grant_type:'refresh_token',refresh_token:a.refreshToken,scope:'XboxLive.signin offline_access'});if(!t.access_token)return null;const n=await xbox(t);c.minecraftAccount=n;await write(c);return n;}
 async function xbox(msa){const x=await get('https://user.auth.xboxlive.com/user/authenticate',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({Properties:{AuthMethod:'RPS',SiteName:'user.auth.xboxlive.com',RpsTicket:'d='+msa.access_token},RelyingParty:'http://auth.xboxlive.com',TokenType:'JWT'})});const s=await get('https://xsts.auth.xboxlive.com/xsts/authorize',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({Properties:{SandboxId:'RETAIL',UserTokens:[x.Token]},RelyingParty:'rp://api.minecraftservices.com/',TokenType:'JWT'})});const u=s.DisplayClaims?.xui?.[0]?.uhs;if(!u)throw Error('Не удалось получить Xbox XSTS.');const m=await get('https://api.minecraftservices.com/authentication/login_with_xbox',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identityToken:'XBL3.0 x='+u+';'+s.Token})});const auth={Authorization:'Bearer '+m.access_token};const ent=await get('https://api.minecraftservices.com/entitlements/mcstore',{headers:auth});if(!Array.isArray(ent.items)||ent.items.length===0)throw Error('У этого Microsoft-аккаунта не найдена лицензия Minecraft. Проверь покупку Java Edition или Game Pass.');const p=await get('https://api.minecraftservices.com/minecraft/profile',{headers:auth});return {accessToken:m.access_token,expiresAt:Date.now()+(m.expires_in||3600)*1000,uuid:p.id,name:p.name,refreshToken:msa.refresh_token};}
 ipcMain.handle('integration:config',async()=>{const c=await read();return {microsoftClientId:c.microsoftClientId||'',hasCurseForgeKey:!!c.curseforgeApiKey};});
 ipcMain.handle('integration:save-config',async(_e,p)=>{const c=await read();for(const k of ['microsoftClientId','curseforgeApiKey'])if(k in (p||{})){const v=String(p[k]||'').trim();if(v.length>512)throw Error('Слишком длинная настройка.');c[k]=v;}await write(c);return {microsoftClientId:c.microsoftClientId||'',hasCurseForgeKey:!!c.curseforgeApiKey};});
 ipcMain.handle('auth:microsoft-begin',async()=>{const c=await read();if(!c.microsoftClientId)throw Error('Добавь Microsoft Client ID в настройках.');const d=await token('https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode',{client_id:c.microsoftClientId,scope:'XboxLive.signin offline_access'});await fs.mkdir(dataDir(),{recursive:true});await fs.writeFile(path.join(dataDir(),'ms-device.json'),JSON.stringify({code:d.device_code,expires:Date.now()+(d.expires_in||900)*1000,id:c.microsoftClientId}));await shell.openExternal(d.verification_uri||'https://microsoft.com/devicelogin');return {userCode:d.user_code,url:d.verification_uri||'https://microsoft.com/devicelogin',message:d.message};});
 ipcMain.handle('auth:microsoft-poll',async()=>{let p;try{p=JSON.parse(await fs.readFile(path.join(dataDir(),'ms-device.json'),'utf8'));}catch{throw Error('Сначала начни вход Microsoft.');}if(Date.now()>p.expires){await fs.unlink(path.join(dataDir(),'ms-device.json')).catch(()=>{});throw Error('Код истёк. Начни вход заново.');}const t=await token('https://login.microsoftonline.com/consumers/oauth2/v2.0/token',{client_id:p.id,grant_type:'urn:ietf:params:oauth:grant-type:device_code',device_code:p.code});if(t.error)return {pending:true,message:'Ожидаем подтверждения в браузере…'};const a=await xbox(t),c=await read();c.minecraftAccount=a;await write(c);await fs.unlink(path.join(dataDir(),'ms-device.json')).catch(()=>{});return {pending:false,account:{name:a.name,uuid:a.uuid}};});
 ipcMain.handle('auth:microsoft-status',async()=>{const a=await mcAccount();return a?{connected:true,account:{name:a.name,uuid:a.uuid}}:{connected:false};});
 ipcMain.handle('auth:microsoft-logout',async()=>{const c=await read();delete c.minecraftAccount;await write(c);return {ok:true};});
 async function cf(url,c){if(!c.curseforgeApiKey)throw Error('Добавь CurseForge API key в настройках.');return get(url,{headers:{'x-api-key':c.curseforgeApiKey,Accept:'application/json'}});}
 ipcMain.handle('content:search',async(_e,p)=>{const {build}=await getBuildRoot(p.buildId),kind=p.kind==='resourcepack'?'resourcepack':'mod',limit=Math.min(50,Math.max(1,Number(p.limit)||30));if(p.source==='curseforge'){const c=await read(),q=new URLSearchParams({gameId:'432',classId:kind==='mod'?'6':'12',gameVersion:build.version,searchFilter:p.query||'',sortField:p.sort==='updated'?'3':p.sort==='newest'?'11':'2',sortOrder:'desc',pageSize:String(limit)}),loader=({Forge:1,Fabric:4,Quilt:5,NeoForge:6})[build.loader];if(kind==='mod'&&loader)q.set('modLoaderType',String(loader));if(p.category){const cats=await cf(CF+'/categories?gameId=432&classId='+(kind==='mod'?'6':'12'),c);const cat=(cats.data||[]).find(x=>String(x.slug||'').toLowerCase()===String(p.category).toLowerCase()||String(x.name||'').toLowerCase()===String(p.category).toLowerCase());if(cat)q.set('categoryId',String(cat.id));}const d=await cf(CF+'/mods/search?'+q,c);return (d.data||[]).map(m=>({project_id:String(m.id),title:m.name,description:m.summary,downloads:m.downloadCount,author:m.authors?.[0]?.name||'CurseForge',icon_url:m.logo?.url||'',slug:m.slug,source:'curseforge'}));}const facets=[['versions:'+build.version],['project_type:'+kind]],loader=lid(build.loader);if(kind==='mod'&&loader!=='vanilla')facets.push(['categories:'+loader]);if(kind==='mod'&&p.category)facets.push(['categories:'+p.category]);const q=new URLSearchParams({query:p.query||'',facets:JSON.stringify(facets),index:p.sort==='newest'?'newest':p.sort==='updated'?'updated':p.query?'relevance':'downloads',limit:String(limit)}),d=await get(MR+'/search?'+q);return (d.hits||[]).map(m=>({...m,source:'modrinth'}));});
 async function installMR(id,root,kind,b,seen,out){if(seen.has('mr:'+id))return;if(seen.size>80)throw Error('Слишком много зависимостей.');seen.add('mr:'+id);const q=new URLSearchParams({game_versions:JSON.stringify([b.version])});if(kind==='mod')q.set('loaders',JSON.stringify([lid(b.loader)]));const vs=await get(MR+'/project/'+encodeURIComponent(id)+'/version?'+q),v=vs.find(x=>x.version_type==='release')||vs[0];if(!v)throw Error('Нет совместимой версии '+id);const f=v.files?.find(x=>x.primary)||v.files?.[0],file=await saveFile(f,path.join(root,kind==='mod'?'mods':'resourcepacks'),kind==='mod'?'.jar':'.zip');out.push({provider:'modrinth',projectId:id,file,kind});for(const dep of v.dependencies||[])if(dep.dependency_type==='required'&&dep.project_id&&!seen.has('mr:'+dep.project_id)){if(dep.version_id){seen.add('mr:'+dep.project_id);const dv=await get(MR+'/version/'+dep.version_id),df=dv.files?.find(x=>x.primary)||dv.files?.[0],dn=await saveFile(df,path.join(root,'mods'),'.jar');out.push({provider:'modrinth',projectId:dep.project_id,file:dn,kind:'mod',dependency:true});}else await installMR(dep.project_id,root,'mod',b,seen,out);}}
 async function installCF(id,root,kind,b,seen,out,c){if(seen.has('cf:'+id))return;if(seen.size>80)throw Error('Слишком много зависимостей.');seen.add('cf:'+id);const loader=({Forge:1,Fabric:4,Quilt:5,NeoForge:6})[b.loader],q=new URLSearchParams({gameVersion:b.version,pageSize:'50',index:'0'});if(kind==='mod'&&loader)q.set('modLoaderType',String(loader));const d=await cf(CF+'/mods/'+id+'/files?'+q,c),f=(d.data||[]).find(x=>x.isAvailable&&x.downloadUrl)||(d.data||[]).find(x=>x.isAvailable);if(!f)throw Error('Нет совместимого файла CurseForge '+id);let url=f.downloadUrl;if(!url){const x=await cf(CF+'/mods/'+id+'/files/'+f.id+'/download-url',c);url=x.data;}const sha=f.hashes?.find(x=>x.algo===1)?.value,file=await saveFile({url,filename:f.fileName,size:f.fileLength,hashes:{sha1:sha}},path.join(root,kind==='mod'?'mods':'resourcepacks'),kind==='mod'?'.jar':'.zip');out.push({provider:'curseforge',projectId:String(id),file,kind});for(const dep of f.dependencies||[])if(dep.relationType===3)await installCF(dep.modId,root,'mod',b,seen,out,c);}
 ipcMain.removeHandler('content:install');ipcMain.handle('content:install',async(_e,p)=>{const {build,root}=await getBuildRoot(p.buildId),kind=p.kind==='resourcepack'?'resourcepack':'mod';if(kind==='mod'&&build.loader==='Vanilla')throw Error('Модам нужен загрузчик.');const seen=new Set(),out=[];if(p.source==='curseforge')await installCF(p.projectId,root,kind,build,seen,out,await read());else await installMR(p.projectId,root,kind,build,seen,out);const file=path.join(root,'.cat-content.json');let manifest={};try{manifest=JSON.parse(await fs.readFile(file,'utf8'));}catch{}for(const x of out)manifest[x.provider+':'+x.projectId]=x;await fs.writeFile(file,JSON.stringify(manifest,null,2));return {ok:true,message:'Установлено файлов: '+out.length+', включая обязательные зависимости.',files:out.map(x=>x.file)};});
 ipcMain.handle('loader:install',async(_e,p)=>{const {build,root}=await getBuildRoot(p.buildId);if(!['Forge','NeoForge'].includes(build.loader))throw Error('Поддерживаются Forge и NeoForge.');await new Promise((ok,no)=>{const c=spawn('java',['-version'],{windowsHide:true});c.on('error',()=>no(Error('Не найдена Java 21.')));c.on('close',n=>n===0?ok():no(Error('Не найдена Java 21.')));});let v=String(build.loaderVersion||'').trim(),url;if(build.loader==='Forge'){if(!v){const p=await get('https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json');v=p.promos?.[build.version+'-recommended']||p.promos?.[build.version+'-latest'];}if(!v)throw Error('Не найдена версия Forge для Minecraft '+build.version+'.');url='https://maven.minecraftforge.net/net/minecraftforge/forge/'+build.version+'-'+v+'/forge-'+build.version+'-'+v+'-installer.jar';}else{if(!v){const x=await (await fetch('https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml')).text(),all=[...x.matchAll(/<version>([^<]+)<\/version>/g)].map(z=>z[1]),prefix=({'1.21.1':'21.1.','1.21.4':'21.4.','1.21.5':'21.5.','1.21.6':'21.6.','1.21.7':'21.7.','1.21.8':'21.8.'})[build.version]||build.version;v=all.filter(z=>z.startsWith(prefix)).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}))[0];}if(!v)throw Error('Не удалось подобрать NeoForge для '+build.version+'.');url='https://maven.neoforged.net/releases/net/neoforged/neoforge/'+v+'/neoforge-'+v+'-installer.jar';}const r=await fetch(url);if(!r.ok)throw Error('Установщик '+build.loader+' недоступен HTTP '+r.status);const dir=path.join(dataDir(),'installers');await fs.mkdir(dir,{recursive:true});const jar=path.join(dir,build.loader.toLowerCase()+'-'+build.version+'-'+v+'.jar');await fs.writeFile(jar,Buffer.from(await r.arrayBuffer()));await new Promise((ok,no)=>{const c=spawn('java',['-jar',jar,'--installClient',root],{cwd:root,windowsHide:true});let log='';c.stderr.on('data',x=>log+=x);c.stdout.on('data',x=>log+=x);c.on('error',no);c.on('close',n=>n===0?ok():no(Error('Установщик завершился с кодом '+n+': '+log.slice(-1200))));});let dirs=[];try{dirs=await fs.readdir(path.join(root,'versions'),{withFileTypes:true});}catch{}for(const d of dirs.filter(x=>x.isDirectory()))try{const m=JSON.parse(await fs.readFile(path.join(root,'versions',d.name,d.name+'.json'),'utf8'));if(m.inheritsFrom===build.version&&d.name.toLowerCase().includes(build.loader.toLowerCase()))return {ok:true,profile:d.name,loaderVersion:v,message:build.loader+' установлен: '+d.name};}catch{}throw Error('Установщик отработал, но профиль запуска не найден.');});
 function offlinePlayerUuid(name){
    const bytes=crypto.createHash('md5').update('OfflinePlayer:'+name,'utf8').digest();
    bytes[6]=(bytes[6]&0x0f)|0x30;
    bytes[8]=(bytes[8]&0x3f)|0x80;
    const hex=bytes.toString('hex');
    return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
  }
 
 ipcMain.removeHandler('minecraft:launch');
 ipcMain.handle('minecraft:launch',async(_e,p)=>{
   if(launchInProgress)throw Error('Minecraft уже подготавливается к запуску.');
   launchInProgress=true;
   sendProgress?.({kind:'state',state:'preparing',phase:'Проверяем аккаунт и сборку',percent:null});
   try{
     const authMode=p.authMode==='microsoft'?'microsoft':'offline';
     let authorization,playerName;
     if(authMode==='microsoft'){
       sendProgress?.({kind:'state',state:'preparing',phase:'Проверяем Microsoft-аккаунт',percent:null});
       const a=await mcAccount();
       if(!a)throw Error('Microsoft выбран как способ входа, но аккаунт не подключён или сессия истекла. Подключи его в разделе «Аккаунты» либо переключись на офлайн-режим.');
       playerName=a.name;
       authorization={access_token:a.accessToken,client_token:'cat-launcher',uuid:a.uuid,name:a.name,user_properties:'{}'};
     }else{
       playerName=String(p.username||'').trim();
       if(!/^[A-Za-z0-9_]{3,16}$/.test(playerName))throw Error('Офлайн-ник должен содержать от 3 до 16 символов: латинские буквы, цифры или подчёркивание.');
       authorization={access_token:'0',client_token:'cat-launcher',uuid:offlinePlayerUuid(playerName),name:playerName,user_properties:'{}'};
     }
     let build=null,root;
     if(p.buildId){const x=await getBuildRoot(p.buildId);build=x.build;root=x.root;}
     else{root=path.join(dataDir(),'versions',String(p.version||'latest'));await fs.mkdir(root,{recursive:true});}
     const gameVersion=build?.version||p.version;let profile=gameVersion;
     if(build&&build.loader!=='Vanilla'){
       sendProgress?.({kind:'state',state:'preparing',phase:'Проверяем загрузчик '+build.loader,percent:null});
       const vd=path.join(root,'versions');let dirs=[];try{dirs=await fs.readdir(vd,{withFileTypes:true});}catch{}
       const candidates=[];
       for(const d of dirs.filter(x=>x.isDirectory()))try{
         const m=JSON.parse(await fs.readFile(path.join(vd,d.name,d.name+'.json'),'utf8'));
         if(m.inheritsFrom===gameVersion&&d.name.toLowerCase().includes(build.loader.toLowerCase()))candidates.push(d.name);
       }catch{}
       if(candidates.length)profile=candidates[0];
       else if(['Forge','NeoForge'].includes(build.loader))throw Error('Сначала нажми «Установить загрузчик» в карточке сборки.');
       else if(['Fabric','Quilt'].includes(build.loader)){
         const base=build.loader==='Fabric'?'https://meta.fabricmc.net/v2/versions/loader/':'https://meta.quiltmc.org/v3/versions/loader/';
         let lv=String(build.loaderVersion||'').trim();
         if(!lv){const list=await get(base+encodeURIComponent(gameVersion)),pick=list.find(x=>x.loader?.stable!==false);if(!pick)throw Error('Не найдена версия '+build.loader);lv=pick.loader.version;}
         const meta=await get(base+encodeURIComponent(gameVersion)+'/'+encodeURIComponent(lv)+'/profile/json');
         await fs.mkdir(path.join(vd,meta.id),{recursive:true});
         await fs.writeFile(path.join(vd,meta.id,meta.id+'.json'),JSON.stringify(meta,null,2));
         profile=meta.id;
       }
     }
     sendProgress?.({kind:'state',state:'downloading',phase:'Подготавливаем файлы Minecraft',percent:null});
     const child=await launcher.launch({
       authorization,root,version:{number:profile,type:'release'},
       memory:{max:(p.memory||4096)+'M',min:'1024M'},
       overrides:{maxSockets:12}
     });
     if(!child)throw Error('Minecraft не удалось подготовить к запуску. Открой «Журнал запуска» — там должна быть причина.');
     minecraftProcessStarted=true;
     launchInProgress=false;
     sendProgress?.({kind:'state',state:'started',phase:'Minecraft запущен',percent:100});
     return {ok:true,root,version:gameVersion,build:build?.name||null,account:playerName,authMode,pid:child.pid||null};
   }catch(error){
     launchInProgress=false;
     const message=error?.message||String(error);
     sendProgress?.({kind:'state',state:'error',phase:'Не удалось запустить Minecraft',percent:null,message});
     throw error;
   }
 });
}
module.exports={createIntegrations};
