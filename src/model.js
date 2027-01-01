export const TYPES=['box','sphere','cylinder','cone','torus','plane','capsule','mesh'];
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const vec=(v,min,max)=>Array.isArray(v)&&v.length===3&&v.every(n=>finite(n,min,max));
export const newId=()=>globalThis.crypto.randomUUID();
export function objectOf(type='box',overrides={}){
 if(!TYPES.includes(type))throw Error('Unknown shape');
 return {id:newId(),name:type[0].toUpperCase()+type.slice(1),type,position:[0,0.5,0],rotation:[0,0,0],scale:[1,1,1],color:'#7396bd',roughness:.62,metalness:.08,opacity:1,visible:true,wireframe:false,...overrides};
}
export const emptyScene=()=>({version:1,name:'Untitled scene',objects:[]});
export function starterScene(){return {version:1,name:'Studio sample',objects:[objectOf('box',{name:'Plinth',position:[0,.25,0],scale:[3,.5,2.4],color:'#2c4053'}),objectOf('torus',{name:'Sculpture',position:[0,1.42,0],rotation:[.15,.4,.3],scale:[1.4,1.4,1.4],color:'#58d5c4',metalness:.55,roughness:.28}),objectOf('sphere',{name:'Accent',position:[1.03,.78,.48],scale:[.52,.52,.52],color:'#ffb36b',metalness:.3})]};}
function cleanMesh(m){
 if(!m||!Array.isArray(m.positions)||m.positions.length<9||m.positions.length>360000||m.positions.length%3||!m.positions.every(n=>finite(n,-1e5,1e5)))throw Error('Invalid mesh vertices');
 if(!Array.isArray(m.indices)||m.indices.length<3||m.indices.length>600000||m.indices.length%3||m.indices.some(n=>!Number.isInteger(n)||n<0||n>=m.positions.length/3))throw Error('Invalid mesh indices');
 return {positions:[...m.positions],indices:[...m.indices]};
}
export function validateObject(o){
 if(!o||!TYPES.includes(o.type)||typeof o.id!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(o.id)||typeof o.name!=='string'||!o.name.trim()||o.name.length>80)throw Error('Invalid object');
 if(!vec(o.position,-10000,10000)||!vec(o.rotation,-1000,1000)||!vec(o.scale,.001,1000))throw Error('Invalid transform');
 if(typeof o.color!=='string'||!/^#[0-9a-f]{6}$/i.test(o.color)||!finite(o.roughness,0,1)||!finite(o.metalness,0,1)||!finite(o.opacity,.01,1)||typeof o.visible!=='boolean'||typeof o.wireframe!=='boolean')throw Error('Invalid material');
 const result={id:o.id,name:o.name.trim(),type:o.type,position:[...o.position],rotation:[...o.rotation],scale:[...o.scale],color:o.color,roughness:o.roughness,metalness:o.metalness,opacity:o.opacity,visible:o.visible,wireframe:o.wireframe};
 if(o.type==='mesh')result.mesh=cleanMesh(o.mesh);
 return result;
}
export function validateScene(s){
 if(!s||s.version!==1||typeof s.name!=='string'||!s.name.trim()||s.name.length>100||!Array.isArray(s.objects)||s.objects.length>250)throw Error('Invalid scene (max 250 objects)');
 const objects=s.objects.map(validateObject);if(new Set(objects.map(o=>o.id)).size!==objects.length)throw Error('Duplicate object ID');
 if(objects.reduce((n,o)=>n+(o.mesh?.positions.length||0),0)>600000||objects.reduce((n,o)=>n+(o.mesh?.indices.length||0),0)>1000000)throw Error('Scene mesh budget exceeded');
 return {version:1,name:s.name.trim(),objects};
}
const editable=['name','position','rotation','scale','color','roughness','metalness','opacity','visible','wireframe'];
export function applyCommand(scene,cmd){
 const s=validateScene(scene);
 if(!cmd||typeof cmd!=='object')throw Error('Invalid command');
 if(cmd.op==='add'||cmd.op==='mesh_add'){const props=cmd.props||{};if(Object.keys(props).some(k=>!editable.includes(k)))throw Error('Invalid property');if(cmd.op==='mesh_add')s.objects.push(objectOf('mesh',{...props,mesh:cleanMesh(cmd.mesh)}));else s.objects.push(objectOf(cmd.type,props));}
 else {const i=s.objects.findIndex(o=>o.id===cmd.id);if(i<0)throw Error('Object not found');
 if(cmd.op==='update'){if(!cmd.props||Object.keys(cmd.props).some(k=>!editable.includes(k)))throw Error('Invalid property');s.objects[i]={...s.objects[i],...cmd.props};}
 else if(cmd.op==='duplicate'){const o=s.objects[i];s.objects.push({...structuredClone(o),id:newId(),name:(o.name.slice(0,73)+' copy'),position:[o.position[0]+.4,...o.position.slice(1)]});}
 else if(cmd.op==='delete')s.objects.splice(i,1);else throw Error('Unknown operation');}
 return validateScene(s);
}
