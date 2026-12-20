import {parts,materials} from './read.mjs'
import {groups} from './islands.mjs'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const folder='Assets/eb6282/'
fs.mkdirSync(folder,{recursive:true})
const write=(name,data)=>{if(!fs.existsSync(folder+name)||!fs.readFileSync(folder+name).equals(Buffer.from(data)))fs.writeFileSync(folder+name,data)}
const scale=1/.0254
let opacity=execFileSync('ffmpeg',['-loglevel','error','-i','Tools/m9.png','-vf','format=rgba,alphaextract','-f','image2pipe','-vcodec','png','-'])
write('opacity.png',opacity)
for(let [i,m] of materials.entries()){
 write('eb'+i+'.png',m.getBaseColorTexture().getImage())
 write('eb'+i+'.vmat',`Layer0
{
 shader "standard.vfx"
 F_RENDER_BACKFACES ${i===14?0:1}
 ${i===9?'F_TRANSLUCENT 1\n TextureTranslucency "eb6282/opacity.png"':''}
 TextureColor "eb6282/eb${i}.png"
 TextureNormal "materials/default/default_normal.tga"
 TextureRoughness "materials/default/default_rough.tga"
 TextureAmbientOcclusion "materials/default/default_ao.tga"
}`)
}
write('eb17.vmat',`Layer0
{
 shader "standard.vfx"
 F_UNLIT 1
 F_RENDER_BACKFACES 1
 TextureColor "eb6282/eb8.png"
 g_vColorTint "[2.5 1.3 1.2 1]"
 TextureNormal "materials/default/default_normal.tga"
 TextureRoughness "materials/default/default_rough.tga"
 TextureAmbientOcclusion "materials/default/default_ao.tga"
}`)
const meshes={},centers=[-4.164,-.0945,4.731],origin={body:[0,0,0],rudder:[.622,1.388,5.21]}
const prop='electrobus_6282'
// Keep all source primitives, including the original cab, lettering and glazing.
const ground=Math.min(...parts.map(p=>p.min[1]))
origin[prop]=[0,ground,0]
for(const p of parts){
 const vertices=p.xyz.map((v,i)=>[...v,...p.uv[i],...p.normals[i]])
 for(let i=0;i<p.indices.length;i+=3)
   emit(prop,p.mat,p.indices.slice(i,i+3).map(j=>vertices[j]))
}
// One rigid prop. Keep the space under the chassis clear between the tires.
const boxes=[[0,0,65,468,92,106],[0,0,123,390,82,10]]
for(const axle of [122,-101])for(const side of [-1,1])
 boxes.push([axle,side*37,10,30,16,20])
const physics=`,{ _class = "PhysicsShapeList" children = [
 ${boxes.map(([x,y,z,l,w,h])=>`{ _class = "PhysicsShapeBox" origin = [ ${x}, ${y}, ${z} ] dimensions = [ ${l}, ${w}, ${h} ] surface_prop = "metal" }`).join(',')}
] }`
for(let [i,d] of centers.entries())for(let s of [-1,1])origin['door'+i+(s>0?'b':'a')]=[-1.16,1.37,d+s*.335]
for(let x of [-1,1])for(let f of [false,true])origin[(f?'front':'rear')+(x<0?'r':'l')]=[f?(x<0?-.981:.939):x*.9,.505,f?3.093:-2.554]
function split(poly,axis,val){
 let low=[],high=[]
 for(let i=0;i<poly.length;i++){
 let a=poly[i],b=poly[(i+1)%poly.length],da=a[axis]-val,db=b[axis]-val
 if(da<=0)low.push(a)
 if(da>=0)high.push(a)
 if(da*db<0){let v=a.map((u,j)=>u+(b[j]-u)*da/(da-db));low.push(v);high.push(v)}
 }
 return [low,high]
}
function emit(name,mat,poly){
 if(poly.length<3)return
 let list=(meshes[name]??={})[mat]??=[]
 for(let i=2;i<poly.length;i++)list.push([poly[0],poly[i-1],poly[i]])
}
// Cut the continuous right-hand glass at each jamb and meeting stile, interpolating UVs.
function glazing(poly,mat,i=0){
 if(poly.length<3)return
 if(i===3)return emit('body',mat,poly)
 let d=centers[i],w=i===0?.68:.67
 for(let [axis,v,keep] of [[2,d-w,1],[2,d+w,0],[1,2.34,0]]){
 let halves=split(poly,axis,v)
 glazing(halves[1-keep],mat,i+1)
 poly=halves[keep]
 if(poly.length<3)return
 }
 split(poly,2,d).forEach((a,j)=>emit('door'+i+(j?'b':'a'),mat,a))
}
for(let [k,g] of groups.entries()){
 let p=parts[g.n],name='body'
 if(p.name.startsWith('wheel'))name=(g.c[2]>0?'front':'rear')+(g.c[0]<0?'r':'l')
 if((k>=327&&k<=340)||(k>=608&&k<=621))continue // duplicate inner copies of exterior lettering
 if(k===127 || k===130 || (k>=134 && k<=139))continue
 if(k>=99&&k<=110){
 let i=2-Math.floor((k-99)/4)
 name='door'+i+(g.c[2]>centers[i]?'b':'a')
 }
 for(let i=0;i<g.idx.length;i+=3){
 let tri=g.idx.slice(i,i+3).map(j=>[...p.xyz[j],...p.uv[j],...p.normals[j]])
 // Match the source lens, including the asymmetric side marker layout.
 if(g.n===45 && Math.abs(g.c[0])>1.16){
   let side=Math.sign(g.c[0])
   emit(side>0?'lampleft':'lampright',17,tri.map(([x,y,z,u,v,...n])=>[x+side*.0018,y,z,u,v,...n]))
 }
 if(k===133)emit("body",p.mat,split(tri,0,.085)[0])
 else if((p.mat===9||g.n===57)&&tri.every(v=>v[0]<-1.08))glazing(tri,p.mat)
 else emit(name,p.mat,tri)
 }
}
import {cab} from "./cab.mjs"
cab(emit,origin,write)
const fmt=a=>a.map(v=>+v.toFixed(6)).join(' ')
for(let [name,layers] of Object.entries(meshes)){
 const files=[],mtl=[],remaps=[]
 let n=0
 for(let [m,tris] of Object.entries(layers)){

 mtl.push('newmtl eb'+m,'Kd 1 1 1')
 remaps.push(`{ from = "eb${m}.vmat" to = "eb6282/eb${m}.vmat" }`)
 for(let b=0;b<tris.length;b+=4000){
 const file=name+'_'+m+'_'+b,lines=[],faces=[]
 n=0
 const cache=new Map()
 for(let tri of tris.slice(b,b+4000)){
 const ids=tri.map(v=>{
 const key=fmt(v)
 if(cache.has(key))return cache.get(key)
 lines.push('v '+fmt(v.slice(0,3).map((x,i)=>(x-origin[name][i])*scale)),'vt '+fmt([v[3],1-v[4]]),'vn '+fmt(v.slice(5)))
 cache.set(key,++n);return n
 })
 if(new Set(ids).size===3)faces.push('f '+ids.map(i=>[i,i,i].join('/')).join(' '))
 }


 write(file+'.obj',['mtllib '+name+'.mtl',...lines,'usemtl eb'+m,...faces].join('\n')+'\n')
 files.push('{ _class = "RenderMeshFile" name = "'+file+'" filename = "eb6282/'+file+'.obj" import_scale = 1.0 }')
 }
 }
 write(name+'.mtl',mtl.join('\n')+'\n')
 write(name+'.vmdl',`<!-- kv3 encoding:text:version{e21c7f3c-8a33-41c5-9977-a76d3a32aa0d} format:modeldoc29:version{3cec427c-1b0e-4d48-a90a-0436f33a6041} -->
 { rootNode = { _class = "RootNode" children = [
 { _class = "MaterialGroupList" children = [ { _class = "DefaultMaterialGroup" remaps = [${remaps.join(',')}] use_global_default = false } ] },
 { _class = "RenderMeshList" children = [ ${files.join(",")} ] }${name===prop?physics:''}
 ] } }`)
 console.log(name,n)
}

