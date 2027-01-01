import http from 'node:http';
import {readFile,writeFile,mkdir,rename,stat,unlink} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {validateScene,starterScene,applyCommand} from '../src/model.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const defaultData=existsSync(resolve(root,'.meshdock'))&&!existsSync(resolve(root,'.vertomesh'))?resolve(root,'.meshdock'):resolve(root,'.vertomesh');
const MAX_BODY=10*1024*1024;
const token=()=>randomBytes(32).toString('hex');
const equal=(a,b)=>typeof a==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const mime={'html':'text/html; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json'};
const reply=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
async function body(req){if(req.headers['content-type']?.split(';')[0]!=='application/json')throw Error('JSON content type required');let n=0;const chunks=[];for await(const c of req){n+=c.length;if(n>MAX_BODY)throw Error('Request too large');chunks.push(c);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
export async function startServer({port=5177,dataDir=defaultData,distDir=resolve(root,'dist')}={}){
 dataDir=resolve(dataDir);distDir=resolve(distDir);await mkdir(dataDir,{recursive:true,mode:0o700});
 const scenePath=resolve(dataDir,'scene.json'),sessionPath=resolve(dataDir,'session.json');let scene;
 try{scene=validateScene(JSON.parse(await readFile(scenePath,'utf8')));}catch(e){if(e.code!=='ENOENT')throw new Error('Saved scene is invalid. Back up '+scenePath+' before restarting.');scene=starterScene();}
 let revision=0,allowAI=false,browserToken=token(),agentToken=token(),serial=Promise.resolve();
 async function atomic(path,data){const tmp=path+'.'+token().slice(0,12)+'.tmp';try{await writeFile(tmp,JSON.stringify(data,null,2),{mode:0o600,flag:'wx'});await rename(tmp,path);}finally{await unlink(tmp).catch(()=>{});}}
 async function mutate(fn){const op=serial.then(async()=>{const next=validateScene(fn());await atomic(scenePath,next);scene=next;revision++;return {revision,scene,allowAI};});serial=op.catch(()=>{});return op;}
 const server=http.createServer(async(req,res)=>{try{
 const actual=server.address().port,host='127.0.0.1:'+actual,origin='http://'+host;
 if(req.headers.host!==host){reply(res,403,{error:'Invalid host. Use '+origin});return;}
 if(req.headers.origin&&req.headers.origin!==origin){reply(res,403,{error:'Invalid origin'});return;}
 const path=new URL(req.url,origin).pathname,method=req.method||'GET';
 if(path.startsWith('/api/')){
 if(path==='/api/session'&&method==='GET'){if(req.headers['sec-fetch-site']!=='same-origin'){reply(res,403,{error:'Open the local editor first'});return;}reply(res,200,{token:browserToken,sessionFile:sessionPath});return;}
 const auth=req.headers.authorization?.startsWith('Bearer ')?req.headers.authorization.slice(7):'';const browser=equal(auth,browserToken),agent=equal(auth,agentToken);if(!browser&&!agent){reply(res,401,{error:'Invalid session token'});return;}
 if(path==='/api/scene'&&method==='GET'){reply(res,200,{scene,revision,allowAI});return;}
 if(browser&&path==='/api/scene'&&method==='PUT'){const data=await body(req);try{const result=await mutate(()=>{if(data.revision!==revision)throw Error('Scene changed elsewhere. Reconnect to inspect it.');return data.scene;});reply(res,200,result);}catch(e){reply(res,409,{error:e.message});}return;}
 if(browser&&path==='/api/settings'&&method==='PUT'){const data=await body(req);if(typeof data.allowAI!=='boolean')throw Error('Invalid setting');allowAI=data.allowAI;reply(res,200,{allowAI});return;}
 if(agent&&path==='/api/tool'&&method==='POST'){const data=await body(req);if(!allowAI){reply(res,403,{error:'MCP edits disabled. Enable them in VertoMesh AI / MCP.'});return;}try{const result=await mutate(()=>{if(!allowAI)throw Error('MCP edits disabled');if(data.revision!==revision)throw Error('Scene changed; inspect it and retry');return applyCommand(scene,data.command);});reply(res,200,result);}catch(e){reply(res,409,{error:e.message});}return;}
 reply(res,404,{error:'Unknown or unavailable operation'});return;}
 if(method!=='GET'&&method!=='HEAD'){reply(res,405,{error:'Method not allowed'});return;}
 const rel=decodeURIComponent(path==='/'?'/index.html':path);const target=resolve(distDir,'.'+rel);if(!target.startsWith(distDir+sep)||!Object.hasOwn(mime,extname(target))){reply(res,404,{error:'Not found'});return;}
 const info=await stat(target).catch(()=>null);if(!info?.isFile()){reply(res,404,{error:'Not found. Run npm run build first.'});return;}
 res.writeHead(200,{'Content-Type':mime[extname(target)],'Content-Length':info.size,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' blob: data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; worker-src 'self' blob:",'Referrer-Policy':'no-referrer','Cache-Control':'no-cache'});res.end(method==='HEAD'?undefined:await readFile(target));
 }catch(e){if(!res.headersSent)reply(res,400,{error:e.message});else res.end();}});
 server.requestTimeout=20000;server.headersTimeout=10000;
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok);});
 const url='http://127.0.0.1:'+server.address().port;
 try{await atomic(sessionPath,{url,token:agentToken});}catch(e){server.close();throw e;}
 return {server,url,sessionPath,scenePath};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const port=Number(process.env.VERTOMESH_PORT||process.env.MESHDOCK_PORT||5177);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid VERTOMESH_PORT');const instance=await startServer({port,dataDir:process.env.VERTOMESH_DATA_DIR||process.env.MESHDOCK_DATA_DIR});console.log('VertoMesh local studio: '+instance.url+'\nMCP session: '+instance.sessionPath+'\nAI editing is disabled until enabled in the editor.');}
