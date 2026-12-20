import {dashboard} from './dashboard.mjs'
import {instruments} from './instruments.mjs'
import {Resvg} from '@resvg/resvg-js'

// Driver-side mesh in inches. Work in bus coordinates, then map to the GLB axes.
export function cab(emit,origin,write){
const palette=['121923','202833','303b47','495863','8996a3','d3e2ec','0a121b','39e6ba','faab38','ff302a','125bcc','173252','111518','23323e','1280c1','34495e']
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1024"><rect width="2048" height="1024" fill="#091522"/>'
palette.forEach((v,i)=>svg+='<rect x="'+128*i+'" width="128" height="120" fill="#'+v+'"/>')
svg+=instruments()
svg+='</svg>'
write('cluster6282.png',new Resvg(svg).render().asPng())
for(let i of [15,16])write('eb'+i+'.vmat',`Layer0
{
 shader "standard.vfx"
 F_RENDER_BACKFACES 1
 F_UNLIT ${i===16?1:0}
 TextureColor "eb6282/cluster6282.png"
 TextureNormal "materials/default/default_normal.tga"
 TextureRoughness "materials/default/default_rough.tga"
 TextureAmbientOcclusion "materials/default/default_ao.tga"
}`)
let mesh='body'
const plus=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(x=>x*n),sub=(a,b)=>plus(a,mul(b,-1))
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u],unit=a=>mul(a,1/(Math.hypot(...a)||1))
const {sin,cos,PI}=Math,X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
const point=(p,a,x,b,y)=>plus(plus(p,mul(a,x)),mul(b,y))
function face(col,pts,ns){
 let n=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])))
 const uv=Array.isArray(col)?col:[128*col+60,55,1,1]
 const verts=pts.map(([x,y,z],i)=>{
 let [nx,ny,nz]=ns?ns[i]:n
 return [...plus(mul([y,z,x],.0254),origin[mesh]),(uv[0]+(i===1||i===2?uv[2]:0))/2048,(uv[1]+(i>=2?uv[3]:0))/1024,ny,nz,nx]
 })
 emit(mesh,Array.isArray(col)||mesh==="needle"||mesh.startsWith("lamp")||col===9?16:15,verts)
}
// Rounded mouldings extruded along the local depth axis, with chamfered rims.
function box(col,o,d,w,h,r=.1,A=X,B=Y,C=Z){
 r=Math.min(w*.49,h*.49,r)
 let bevel=Math.min(.18,r*.55,d*.25),last
 for(let [x,cut] of [[-d/2,bevel],[-d/2+bevel,0],[d/2-bevel,0],[d/2,bevel]]){
 let loop=[],center=plus(o,mul(A,x))
 for(let i=0;i<4;i++)for(let j=0;j<=4;j++){
 let t=(i+j/4)*PI/2
 loop.push(point(center,B,(i===0||i===3?1:-1)*(w/2-r)+cos(t)*(r-cut),C,(i<2?1:-1)*(h/2-r)+sin(t)*(r-cut)))
 }
 for(let i=0;i<loop.length;i++){
 let j=(i+1)%loop.length
 if(last)face(col,[last[i],last[j],loop[j],loop[i]])
 if(x===-d/2)face(col,[center,loop[j],loop[i]])
 if(x===d/2)face(col,[center,loop[i],loop[j]])
 }
 last=loop
 }
}
function decal(uv,p,w,h,B=Y,C=Z){
 face(uv,[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y])=>point(p,B,x*w/2,C,y*h/2)))
}
function tube(col,p,q,r,n=16){
 let a=unit(sub(q,p)),b=unit(cross(a,Math.abs(a[2])>.94?Y:Z)),c=cross(a,b)
 let v=i=>plus(mul(b,cos(i*2*PI/n)),mul(c,sin(i*2*PI/n)))
 for(let i=0;i<n;i++){
 let u=v(i),w=v(i+1),f=mul(u,r),g=mul(w,r)
 face(col,[plus(p,f),plus(p,g),plus(q,g),plus(q,f)],[u,w,w,u])
 face(col,[p,plus(p,g),plus(p,f)])
 face(col,[q,plus(q,f),plus(q,g)])
 }
}
// Rear bulkhead and glazed diagonal partition
box(2,[158,31,57],1.7,29,84,.8)
box(11,[159,31,53],.6,26,69,2)
box(1,[159.4,31,70],.6,24,32,1.3)
for(let z=75;z<83;z+=.85)box(6,[159.78,31,z],.18,20,.43,.2)
for(let z of [49,88])box(10,[159.8,31,z],.35,27,1.5,.4)
for(let y of [19,43])for(let z of [55,85])tube(4,[159.6,y,z],[159.95,y,z],.28)
const wallA=[.58,.815,0],wallB=[-.815,.58,0]
for(let [z,h,col] of [[32,32,2],[48,2,10],[50,2,0],[96,6,1]]){
 box(col,[184.5,-1,z],1.4,63,h,.5,wallA,wallB)
}
for(let s of [-1,1]){
 let a=point([184.5,-1,17],wallB,s*31,X,0)
 tube(1,a,plus(a,[0,0,81]),1.2)
}
tube(4,[160,18,51],[209,-17,51],.42)
tube(4,[162,17,57],[162,17,78],.65)
for(let z of [57,78])tube(0,[159,17,z],[162,17,z],.8)
box(1,[188,30,97],57,33,3,1)
box(4,[186,33,95.3],29,3,.4,.18)
box(5,[186,33,95],28,2,.3,.14)
// Floor, seat suspension, upholstered back and headrest.
box(1,[190,24,25],65,41,2,1)
box(0,[184,24.5,31],13,14,9,1)
for(let z=28;z<35;z+=1.3)box(2,[184,24.5,z],14,15,.7,.33)
box(11,[185,24.5,37],18,19,4.2,2)
box(11,[175,24.5,49],3.7,18,24,3)
box(10,[177,24.5,50],1,13,20,2)
for(let s of [-1,1]){
 tube(4,[175,24+s*3,59],[175,24+s*3,64],.4)
 box(1,[183,24.5+s*10,44],14,2,2,.8)
}
box(1,[175,24.5,65],4,13,7,2)
dashboard({box,tube,decal,point,mul,plus,X,Y,Z})
// Smooth steering rim and padded three-spoke hub, relative to the pivot.
mesh='rudder'
const N=[.6,0,-.8],U=[.8,0,.6],O=[0,0,0]
const rim=(i,j)=>{
 let a=i*PI/36,t=j*PI/6
 let radial=plus(mul(Y,cos(a)),mul(U,sin(a)))
 let n=plus(mul(radial,cos(t)),mul(N,sin(t)))
 return [plus(mul(radial,8.35),mul(n,.72)),n]
}
for(let i=0;i<72;i++)for(let j=0;j<12;j++){
 let vs=[rim(i,j),rim(i+1,j),rim(i+1,j+1),rim(i,j+1)]
 face(12,vs.map(v=>v[0]),vs.map(v=>v[1]))
}
for(let s of [-1,1]){
 const T=plus(mul(Y,.985),mul(U,.172*s)),V=plus(mul(U,.985),mul(Y,-.172*s))
 box(12,point(O,Y,5*s,U,.6),1.4,7.2,2.2,.8,N,T,V)
}
box(12,mul(U,-5),1.45,3.1,6.4,1,N,Y,U)
box(12,mul(N,-.5),2,8.8,5.6,2,N,Y,U)
box(0,mul(N,-1.55),.28,7.6,4.7,1.8,N,Y,U)
tube(1,mul(N,-1.72),mul(N,-1.85),1.38,36)
tube(12,mul(N,-1.87),mul(N,-1.92),1.26,36)
mesh='needle'
origin.needle=[0,0,0]
box(5,[0,0,.74],.035,.105,2.2,.04)
tube(4,[-.04,0,0],[.04,0,0],.17,20)

for(let s of [-1,1]){
 mesh='lampbeam';origin[mesh]=[0,0,0]
 for(let [x,y,z] of [[224.55,36.5,28.23],[223.8,38.53,33.9]])tube(5,[x-1.6,s*y,z],[x,s*y,z],1.45,24)
 tube(9,[-234,41.65*s,32],[-236,41.65*s,32],1.45,24)
 mesh=s>0?'lampleft':'lampright';origin[mesh]=[0,0,0]
 const arrow=(y,z)=>[209.12,24.5+s*(4.65+y*.84),59.03+z*.8]
 tube(7,arrow(-.78,0),arrow(.64,0),.145,10)
 for(let h of [-1,1])tube(7,arrow(.68,0),arrow(.1,.46*h),.15,10)
 tube(8,[220,40.2*s,39.25],[223,40.2*s,39.25],1.5,24)
 tube(8,[-234,41.65*s,46.7],[-236,41.65*s,46.7],1.6,24)
 mesh='lampstop';origin[mesh]=[0,0,0]
 for(let z of [41.35,36.6])tube(9,[-234,41.65*s,z],[-236,41.65*s,z],1.6,24)
}

mesh='lampstrip';origin[mesh]=[0,0,0]
box(6,[209.32,24.5,59.03],.16,12.55,1.42,.45)
for(let y of [-3.45,-1.12,1.12,3.45])box(2,[209.21,24.5+y,59.03],.03,.04,.74,.01)
const icon=(y,z)=>[209.12,24.5+y,59.03+z*.85]
mesh='lampwarning';origin[mesh]=[0,0,0]
for(let s of [-1,1])tube(9,icon(.62*s,-.38),icon(0,.55),.102)
tube(9,icon(-.62,-.38),icon(.62,-.38),.102)
mesh='lampdoors';origin[mesh]=[0,0,0]
for(let s of [-1,1])box(8,icon(-2.1+s*.27,0),.07,.42,.89,.06)
mesh='lampbeam'
for(let i=0;i<14;i++){
 const arc=i=>icon(2.07-.52*sin(PI*i/14),.45*cos(PI*i/14))
 tube(7,arc(i),arc(i+1),.09,8)
}
tube(7,icon(2.07,.45),icon(2.07,-.45),.09)
for(let z of [-.32,0,.32])tube(7,icon(2.28,z),icon(2.84,z-.15),.067)
}

