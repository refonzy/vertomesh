import {app,BrowserWindow,session} from 'electron';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer} from './server/local.js';
const dir=dirname(fileURLToPath(import.meta.url));
let instance,win,quitting=false;
if(!app.requestSingleInstanceLock()){app.quit();}
else{
 app.on('second-instance',()=>{if(win?.isMinimized())win.restore();win?.focus();});
 app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
 app.on('activate',()=>{if(!quitting&&instance&&!win)createWindow();});
 app.on('before-quit',()=>{quitting=true;if(instance){instance.server.closeAllConnections();instance.server.close();}});
 await app.whenReady();
 try{
   instance=await startServer({port:5178,dataDir:join(app.getPath('userData'),'studio'),distDir:join(dir,'app-dist')});
   session.defaultSession.setPermissionRequestHandler((_wc,_permission,cb)=>cb(false));
   session.defaultSession.setPermissionCheckHandler(()=>false);
   if(process.argv.includes('--smoke')){const response=await fetch(instance.url);if(!response.ok||!(await response.text()).includes('VertoMesh'))throw Error('Packaged editor failed smoke test');app.quit();}else createWindow();
 }catch(e){const {dialog}=await import('electron');dialog.showErrorBox('VertoMesh could not start',e.message);app.quit();}
}
function createWindow(){
 win=new BrowserWindow({width:1440,height:920,minWidth:780,minHeight:540,title:'VertoMesh',backgroundColor:'#15202d',show:false,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith(instance.url+'/')&&url!==instance.url)event.preventDefault();});
 win.webContents.on('will-redirect',(event,url)=>{if(!url.startsWith(instance.url+'/')&&url!==instance.url)event.preventDefault();});
 win.once('ready-to-show',()=>win?.show());win.on('closed',()=>{win=null;});win.loadURL(instance.url+'/?desktop=1');
}
