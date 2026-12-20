import {parts} from './read.mjs'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
const root=JSON.parse(fs.readFileSync('Assets/entity/electrobus.prefab')).RootObject
const driver=root.Children.find(x=>x.Name==='Driver chair')
const component=type=>({...driver.Components.find(x=>x.__type==='Sandbox.'+type),__guid:randomUUID()})
const obj=(Name,...coords)=>({...driver.Children[0],__guid:randomUUID(),Name,Position:coords.map(x=>+x.toFixed(2)).join(',')})
const ref=g=>({_type:'gameobject',go:g.__guid})
const chairs=[]
for(let p of parts.filter(p=>p.name.startsWith('seat_'))){
 let hi=p.xyz.filter(v=>v[1]>p.max[1]-.12),mid=(p.min[2]+p.max[2])/2
 let sign=hi.reduce((s,v)=>s+v[2],0)/hi.length>mid?-1:1
 let x=mid*39.37,y=(p.min[0]+p.max[0])*19.685,z=p.min[1]*39.37+3
 console.log(p.name,...[x,y,z,sign].map(Math.round))
 let g=obj('Passenger '+(chairs.length+1),x,y,z)
 if(sign<0)g.Rotation='0,0,1,0'
 let anchor=obj('Anchor',2,0,-18),eye=obj('Eyes',0,0,30),exit=obj('Aisle',0,-y*sign,16-z)
 g.Children=[anchor,eye,exit]
 g.Components=[{...component('BaseChair'),SeatPosition:ref(anchor),EyePosition:ref(eye),ExitPoints:[ref(exit),...component('BaseChair').ExitPoints],TooltipTitle:'#eb6282.sit',TooltipIcon:'event_seat'},
 {...component('BoxCollider'),Center:'0,0,1',Scale:'15,14,5'}]
 chairs.push(g)
}
fs.writeFileSync('Tools/seats.tmp',JSON.stringify(chairs))
