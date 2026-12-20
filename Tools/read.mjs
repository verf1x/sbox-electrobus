import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import draco from 'draco3dgltf';
import {MeshoptDecoder} from 'meshoptimizer';
import {vec3} from 'gl-matrix';
import fs from 'node:fs';
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule(),'meshopt.decoder':MeshoptDecoder});
const document=await io.read(process.argv[2]);
const root=document.getRoot();
export const materials=root.listMaterials(),parts=[];
for(let node of root.listNodes()){
 const mesh=node.getMesh();
 if(!mesh)continue;
 for(let primitive of mesh.listPrimitives()){
 const a=primitive.getAttribute('POSITION'),t=primitive.getAttribute('TEXCOORD_0'),idx=primitive.getIndices(),mat=materials.indexOf(primitive.getMaterial());
 const normals=[],xyz=[],uv=[],min=[Infinity,Infinity,Infinity],max=min.map(x=>-x),matrix=node.getWorldMatrix();
 for(let i=0;i<a.getCount();i++){
 const v=vec3.transformMat4([],a.getElement(i,[]),matrix);
 const normal=primitive.getAttribute("NORMAL")?.getElement(i,[])||[0,1,0]; normals.push(vec3.normalize([],vec3.subtract([],vec3.transformMat4([],normal,matrix),matrix.slice(12,15))));
 xyz.push(v);uv.push(t?t.getElement(i,[]):[0,0]);
 v.forEach((x,j)=>{min[j]=Math.min(min[j],x);max[j]=Math.max(max[j],x)})
 }
 parts.push({name:node.getName()||mesh.getName(),mat,normals,xyz,uv,min,max,indices:idx?Array.from(idx.getArray()):xyz.map((_,i)=>i)});
 }
}
const fmt=a=>a.map(v=>+v.toFixed(4)).join(' ');
fs.writeFileSync('Tools/info.txt',materials.map((m,i)=>[i,m.getName(),m.getAlphaMode(),m.getBaseColorTexture()?.getSize(),m.getBaseColorFactor()].join(' ')).join('\n')+'\n-----\n'+parts.map((p,i)=>[i,p.name,p.mat,p.xyz.length,fmt(p.min),fmt(p.max)].join(' | ')).join('\n'));

