import {app,BrowserWindow,session,dialog} from 'electron';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {startServer} from './server/local.js';
const dir=dirname(fileURLToPath(import.meta.url));
const smoke=process.argv.includes('--smoke');
const smokeDir=smoke?mkdtempSync(join(tmpdir(),'vertomesh-smoke-')):null;
if(smokeDir)app.setPath('userData',smokeDir);
let instance,win,quitting=false;
if(!smoke&&!app.requestSingleInstanceLock()){app.quit();}
else{
 app.on('second-instance',()=>{if(win?.isMinimized())win.restore();win?.focus();});
 app.on('window-all-closed',()=>{if(!smoke&&process.platform!=='darwin')app.quit();});
 app.on('activate',()=>{if(!smoke&&!quitting&&instance&&!win)createWindow();});
 app.on('before-quit',()=>{quitting=true;if(instance){instance.server.closeAllConnections();instance.server.close();}});
 // Do not await app.whenReady() at the module top level: keep Electron's
 // ESM startup and app-ready event independent.
 app.whenReady().then(async()=>{
   instance=await startServer({port:smoke?0:5178,dataDir:join(app.getPath('userData'),'studio'),distDir:join(dir,'app-dist')});
   session.defaultSession.setPermissionRequestHandler((_wc,_permission,cb)=>cb(false));
   session.defaultSession.setPermissionCheckHandler(()=>false);
   if(smoke){
     const response=await fetch(instance.url,{signal:AbortSignal.timeout(10000)});
     if(!response.ok||!(await response.text()).includes('VertoMesh'))throw Error('Packaged editor HTTP smoke failed');
     createWindow();
     await win.loadURL(instance.url+'/?desktop=1');
     const ready=await win.webContents.executeJavaScript(`new Promise(resolve=>{let n=0;const tick=()=>{const ok=document.title.includes('VertoMesh')&&document.querySelector('#export')&&/triangles/.test(document.querySelector('#stats')?.textContent||'');if(ok||n++>40)resolve(!!ok);else setTimeout(tick,250);};tick();})`);
     if(!ready)throw Error('Packaged renderer did not initialize');
     console.log('VertoMesh packaged renderer and local server passed');
     await finishSmoke(0);
   }else{createWindow();await win.loadURL(instance.url+'/?desktop=1');}
 }).catch(async e=>{if(smoke){console.error(e.stack||e.message);await finishSmoke(1);}else{dialog.showErrorBox('VertoMesh could not start',e.message);app.quit();}});
}
function createWindow(){
 win=new BrowserWindow({width:1440,height:920,minWidth:780,minHeight:540,title:'VertoMesh',backgroundColor:'#15202d',show:false,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 const guard=(event,url)=>{if(!url.startsWith(instance.url+'/')&&url!==instance.url)event.preventDefault();};
 win.webContents.on('will-navigate',guard);win.webContents.on('will-redirect',guard);
 if(!smoke)win.once('ready-to-show',()=>win?.show());win.on('closed',()=>{win=null;});
}
async function finishSmoke(code){quitting=true;win?.destroy();if(instance){instance.server.closeAllConnections();await new Promise(ok=>instance.server.close(ok));}try{rmSync(smokeDir,{recursive:true,force:true});}catch{}app.exit(code);}
