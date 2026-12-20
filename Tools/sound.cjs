const fs=require('fs')
let seed=17,previous=0
const wave=(f,t)=>Math.sin(Math.PI*2*f*t),noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
function synth(name,duration,fn){
 const rate=44100,n=Math.round(rate*duration),b=Buffer.alloc(44+2*n)
 b.write('RIFF');b.writeUInt32LE(36+2*n,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(2*n,40)
 for(let i=0;i<n;i++){
 let t=i/rate,v=fn(t)*Math.min(1,t*150,(duration-t)*80)
 b.writeInt16LE(30000*Math.max(-1,Math.min(1,v)),44+2*i)
 }
 fs.writeFileSync('Assets/eb6282/'+name+'.wav',b)
}
synth('traction',4,t=>.26*wave(82,t)+.16*wave(164,t)+.08*wave(328,t)+.045*wave(656,t)+.03*wave(667,t)+.24*(previous=.91*previous+.09*noise()))
for(let close of [false,true])synth(close?'close':'open',1.33,t=>{
 let hiss=noise()*.35*Math.exp(-4*t),roll=.08*wave(97,t)*Math.sin(Math.PI*Math.min(1,t/1.18))
 let chime=close&&t<.55?.19*wave(930,t)*Math.max(0,wave(4,t)):0
 let knock=t>1.12?(.45*wave(65,t)+.21*noise())*Math.exp(-24*(t-1.12)):0
 return hiss+roll+chime+knock
})
synth('horn',5,t=>{
 const brass=f=>wave(f,t)+.53*wave(f*2,t)+.35*wave(f*3,t)+.24*wave(f*4,t)+.13*wave(f*5,t)
 return Math.tanh(.51*(brass(330)+brass(415)))*Math.min(1,t*42)
})
