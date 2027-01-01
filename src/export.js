import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {OBJExporter} from 'three/addons/exporters/OBJExporter.js';
import {meshFrom} from './geometry.js';
import {validateScene} from './model.js';
export function buildGroup(data){const scene=validateScene(data);const group=new THREE.Group();group.name=scene.name;for(const o of scene.objects)if(o.visible)group.add(meshFrom(o));return group;}
export function disposeGroup(g){g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
export async function glb(data){const g=buildGroup(data);try{return await new GLTFExporter().parseAsync(g,{binary:true,onlyVisible:true});}finally{disposeGroup(g);}}
export function obj(data){const g=buildGroup(data);try{g.updateMatrixWorld(true);return new OBJExporter().parse(g);}finally{disposeGroup(g);}}
export function threeModule(data){const s=validateScene(data);const json=JSON.stringify(s).replace(/</g,'\\u003c');return `// VertoMesh scene. Install three and import this ES module. Units: meters; rotation: radians.
import * as THREE from 'three';
export const data = ${json};
export function createScene(){
 const group=new THREE.Group(); group.name=data.name;
 for(const o of data.objects){if(!o.visible)continue;
 let g;
 switch(o.type){
 case 'box':g=new THREE.BoxGeometry(1,1,1);break;
 case 'sphere':g=new THREE.SphereGeometry(.5,40,24);break;
 case 'cylinder':g=new THREE.CylinderGeometry(.5,.5,1,40);break;
 case 'cone':g=new THREE.ConeGeometry(.5,1,40);break;
 case 'torus':g=new THREE.TorusGeometry(.4,.15,24,48);break;
 case 'plane':g=new THREE.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);break;
 case 'capsule':g=new THREE.CapsuleGeometry(.33,.5,12,24);break;
 case 'mesh':g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.mesh.positions,3));g.setIndex(o.mesh.indices);g.computeVertexNormals();break;
 }
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:o.color,roughness:o.roughness,metalness:o.metalness,opacity:o.opacity,transparent:o.opacity<1,wireframe:o.wireframe,side:THREE.DoubleSide}));m.name=o.name;m.position.fromArray(o.position);m.rotation.set(...o.rotation);m.scale.fromArray(o.scale);group.add(m);
 }
 return group;
}
`;}
