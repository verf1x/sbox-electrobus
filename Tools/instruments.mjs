import fs from 'node:fs'
export function instruments(){
 let s=''
 const rect=(x,y,w,h,c,r=0)=>s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
 const circ=(x,y,r,c)=>s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
 const line=(x,y,a,b,c,w)=>s+='<path d="M'+x+' '+y+' L'+a+' '+b+'" stroke="'+c+'" stroke-width="'+w+'"/>'
 const text=(x,y,t,size,c='#fff')=>s+='<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="'+size+'" fill="'+c+'">'+t+'</text>'
 const white='#fff9e7',amber='#ffb478'
 rect(0,125,2048,535,'#16191d')
 for(let x of [295,1305]){
  for(let [r,c] of [[251,'#07090b'],[239,'#777978'],[232,'#16171a'],[224,'#242528']])circ(x,386,r,c)
  for(let i=0;i<=50;i++){
   let a=Math.PI*(.75+i*.03),u=Math.cos(a),v=Math.sin(a),r=i%5?181:164
   line(x+215*u,386+215*v,x+r*u,386+r*v,x>800&&i>44?'#ff6339':white,i%5?6:11)
   if(i%5===0)text(x+136*u,398+136*v,i*2,30,white)
  }
  circ(x,386,22,'#acb0b3');circ(x,386,15,'#27272a')
  rect(x-79,510,158,51,'#10141a',8)
  text(x,470,x<800?'km/h':'%',26,white)
 }
 rect(566,187,468,376,'#080b0f',14)
 rect(588,218,424,50,'#bf301c')
 text(800,255,'KAMAZ    6282',35)

 text(800,502,'km/h',38,white)
 for(let i=0;i<21;i++)rect(599+i*19,528,15,12,i<4?'#ff953e':'#72cbcd')
 line(590,582,1010,582,'#b7b9ba',3)
 text(800,620,'76     •     430107',27,white)
 // A still from the model's passenger compartment.
 rect(0,672,610,350,'#f2f6fb')
 rect(0,672,610,32,'#25272a')
 text(76,695,'CAM  02',19);text(530,695,'6282',18)
 for(let i=0;i<8;i++)circ(26+i%2*52,743+Math.floor(i/2)*61,14,'#24a2d0')
 s+='<image x="108" y="709" width="495" height="307" href="data:image/png;base64,'+fs.readFileSync(new URL('./salon.png',import.meta.url)).toString('base64')+'"/>'
 rect(628,672,592,350,'#202023')
 for(let i=0;i<12;i++){
  let a=i*Math.PI/6
  line(907+Math.cos(a)*131,846+Math.sin(a)*131,907+Math.cos(a)*109,846+Math.sin(a)*109,white,8)
 }
 line(907,846,855,787,white,8);line(907,846,966,742,white,6);circ(907,846,10,white)
 for(let x of [672,1160])for(let i=0;i<6;i++){
 rect(x-25,690+i*53,51,39,'#0e1114',5);text(x,718+i*53,['+','−','1','2','3','4'][i],26,amber)
 }
 text(729,713,'FM',19,amber)
 for(let i=0;i<8;i++)text(1286+i*98,860,['D','N','R','△','1','2','3','P'][i],54,white)
 return s
}

