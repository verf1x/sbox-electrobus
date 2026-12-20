import {parts,materials} from './read.mjs'
import fs from 'node:fs'
export const groups=[]
for(let [n,p] of parts.entries()){
 const map=new Map(),parent=p.xyz.map((_,i)=>i),find=i=>parent[i]===i?i:parent[i]=find(parent[i])
 p.xyz.forEach((v,i)=>{const k=v.map(x=>x.toFixed(5)).join();if(map.has(k))parent[i]=map.get(k);else map.set(k,i)})
 for(let i=0;i<p.indices.length;i+=3){
 let [a,b,c]=p.indices.slice(i,i+3)
 parent[find(b)]=find(a);parent[find(c)]=find(a)
 }
 let islands=new Map()
 for(let i=0;i<p.indices.length;i+=3){
 let k=find(p.indices[i])
 if(!islands.has(k))islands.set(k,[])
 islands.get(k).push(...p.indices.slice(i,i+3))
 }
 for(let idx of islands.values()){
 let min=[1e6,1e6,1e6],max=min.map(x=>-x)
 for(let i of idx)p.xyz[i].forEach((v,j)=>{min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v)})
 groups.push({n,idx,min,max,c:min.map((v,j)=>(v+max[j])/2)})
 }
}
fs.writeFileSync('Tools/groups.txt',groups.map(({n,idx,min,max},i)=>[i,n,idx.length/3,...min,...max].map(v=>+v.toFixed(3)).join(' ')).join('\n'))
for(let [i,m] of materials.entries())fs.writeFileSync('Tools/m'+i+'.png',m.getBaseColorTexture().getImage())
