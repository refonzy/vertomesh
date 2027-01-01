// A bounded CPU viewport for environments with WebGL disabled.
// Model geometry and exports remain identical. Not a GPU-quality renderer.
import * as THREE from 'three';
export class CompatibilityRenderer{
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d');if(!this.ctx)throw Error('Canvas 2D unavailable');this.pixelRatio=1;this.width=1;this.height=1;this.compatibility=true;}
 setPixelRatio(r){this.pixelRatio=Math.min(r,1.25);}
 setSize(w,h){this.width=w;this.height=h;this.domElement.width=Math.max(1,Math.round(w*this.pixelRatio));this.domElement.height=Math.max(1,Math.round(h*this.pixelRatio));}
 render(scene,camera){
 const ctx=this.ctx,w=this.width,h=this.height;ctx.setTransform(this.pixelRatio,0,0,this.pixelRatio,0,0);ctx.fillStyle='#293746';ctx.fillRect(0,0,w,h);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const p=new THREE.Vector3(),project=(x,y,z,m)=>{p.set(x,y,z);if(m)p.applyMatrix4(m);p.project(camera);return [(p.x+1)*w/2,(1-p.y)*h/2,p.z];};
 const good=a=>a.every(Number.isFinite)&&a[2]>=-1&&a[2]<=1&&Math.abs(a[0])<w*40&&Math.abs(a[1])<h*40;
 const line=(a,b,c,weight=1)=>{if(!good(a)||!good(b))return;ctx.strokeStyle=c;ctx.lineWidth=weight;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();};
 const grid=scene.children.find(o=>o.type==='GridHelper');
 if(grid?.visible){for(let i=-12;i<=12;i++){line(project(i,0,-12),project(i,0,12),i===0?'#63808d':'#405362');line(project(-12,0,i),project(12,0,i),i===0?'#63808d':'#405362');}}
 line(project(0,0,0),project(1.2,0,0),'#e98b8b',2);line(project(0,0,0),project(0,1.2,0),'#a4d998',2);line(project(0,0,0),project(0,0,1.2),'#91bafd',2);
 const meshes=[],points=[];scene.traverseVisible(o=>{if(o.isMesh&&o.userData.id)meshes.push(o);if(o.isPoints)points.push(o);});
 const total=meshes.reduce((n,m)=>n+(m.geometry.index?.count||m.geometry.attributes.position.count)/3,0),step=Math.max(1,Math.ceil(total/18000));let faces=[];
 const light=new THREE.Vector3(.45,.85,.6).normalize(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),ab=new THREE.Vector3(),ac=new THREE.Vector3(),norm=new THREE.Vector3();
 for(const m of meshes){const att=m.geometry.attributes.position,idx=m.geometry.index,projected=new Map();const get=i=>{if(!projected.has(i)){projected.set(i,project(att.getX(i),att.getY(i),att.getZ(i),m.matrixWorld));}return projected.get(i);};const wp=(i,v)=>v.set(att.getX(i),att.getY(i),att.getZ(i)).applyMatrix4(m.matrixWorld);
 const count=idx?.count||att.count;for(let i=0;i+2<count;i+=3*step){const ia=idx?idx.getX(i):i,ib=idx?idx.getX(i+1):i+1,ic=idx?idx.getX(i+2):i+2;const q=[get(ia),get(ib),get(ic)];if(q.some(v=>!good(v)))continue;const [x,y,z]=q;wp(ia,a);wp(ib,b);wp(ic,c);norm.crossVectors(ab.subVectors(b,a),ac.subVectors(c,a)).normalize();const diffuse=.52+.48*Math.abs(norm.dot(light));const col=m.material.color.clone().multiplyScalar(diffuse);faces.push({q,depth:(x[2]+y[2]+z[2])/3,fill:'#'+col.getHexString(),wire:m.material.wireframe,alpha:m.material.opacity,selected:m.userData.selected});}}
 faces.sort((a,b)=>b.depth-a.depth);for(const f of faces){ctx.globalAlpha=f.alpha;ctx.beginPath();ctx.moveTo(f.q[0][0],f.q[0][1]);ctx.lineTo(f.q[1][0],f.q[1][1]);ctx.lineTo(f.q[2][0],f.q[2][1]);ctx.closePath();if(!f.wire){ctx.fillStyle=f.fill;ctx.fill();}ctx.strokeStyle=f.wire?f.fill:(f.selected?'#74cfbf75':f.fill);ctx.lineWidth=f.wire?.75:.45;ctx.stroke();}ctx.globalAlpha=1;
 for(const o of points){const at=o.geometry.attributes.position,step=Math.max(1,Math.ceil(at.count/10000));ctx.fillStyle='#'+o.material.color.getHexString();for(let i=0;i<at.count;i+=step){const q=project(at.getX(i),at.getY(i),at.getZ(i),o.matrixWorld);if(good(q)){ctx.beginPath();ctx.arc(q[0],q[1],o.material.size>6?4:2,0,Math.PI*2);ctx.fill();}}}
 }
}
