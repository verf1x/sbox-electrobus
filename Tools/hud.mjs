import {Resvg} from '@resvg/resvg-js'
import fs from 'node:fs'
// Side elevation of the bus. The three door pairs slide apart when open.
for(const open of [false,true]){
 let doors=''
 for(const x of [19,86,154]){
  let dx=open?6:0
  doors+=`<path d="M${x-dx} 40V15h6v25z M${x+7+dx} 40V15h6v25z" fill="${open?'#ffbf57':'#78dcfa'}"/>`
 }
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="552" height="144" viewBox="0 0 184 48">
 <g stroke="#c6ecff" stroke-width="2" fill="none" stroke-linejoin="round">
 <path d="M4 40V14Q4 7 11 7H168Q177 7 178 16L180 39H150M4 40H38M58 40H130"/>
 <path d="M18 7L22 3H114L120 7M7 12H176M7 29H178" opacity=".8"/>
 <circle cx="48" cy="39" r="7"/><circle cx="140" cy="39" r="7"/>
 <path d="M52 13V28M73 13V28M111 13V28M132 13V28" opacity=".4"/>
 </g>${doors}</svg>`
 fs.writeFileSync('Assets/eb6282/'+(open?'doorsopen':'doorsclosed')+'.png',new Resvg(svg).render().asPng())
}
const symbols=[
 'M4 21V4Q4 2 6 2H18Q20 2 20 4V21H4ZM12 3V21M7 6V12H9V6ZM15 6V12H17V6Z',
 'M2 12L11 4V9H22V15H11V20Z',
 'M12 3L22 21H2ZM12 9V14M12 17.5V18',
 'M22 12L13 4V9H2V15H13V20Z',
 'M3 9H8L15 4V20L8 15H3ZM18 9Q21 12 18 15M20 6Q26 12 20 18',
 'M12 5Q22 4 22 12Q22 20 12 19ZM8 6L2 8M8 11L2 13M8 16L2 18',
 'M3 6H14Q16 6 16 8V16Q16 18 14 18H3Q2 18 2 17V7ZM16 10L22 7V17L16 14Z'
]
symbols.forEach((d,i)=>{
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24"><path d="${d}" stroke="#e0f3ff" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`
 fs.writeFileSync('Assets/eb6282/control'+i+'.png',new Resvg(svg).render().asPng())
})
for(const [name,color] of [['speedtrack','#d2ecff'],['speedfill','#68deff']]){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="528" height="528" viewBox="0 0 132 132"><path d="M5 66A61 61 0 0 1 127 66" fill="none" stroke="${color}" stroke-width="4"/></svg>`
 fs.writeFileSync('Assets/eb6282/'+name+'.png',new Resvg(svg).render().asPng())
}
