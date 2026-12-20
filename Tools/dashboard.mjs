// Curved instrument brow, rocker banks and angled passenger monitor.
export function dashboard({box,tube,decal,point,mul,plus,X,Y,Z}){
 const dark=12, grey=3, black=6, white=5
 box(2,[217,24,37],12,41,21,2)
 box(2,[216,24,49],15,42,6,2)
 box(3,[214,24.5,53.8],7,39,11.4,2.1)
 box(2,[211,24.5,54.2],3,38.6,10.6,1.8)
 // Deep blue curved trim above the instruments.
 const top=t=>[208.7+3.1*Math.cos(t),24.5+19.3*Math.sin(t),57.8+2.7*Math.cos(t)]
 for(let i=0;i<32;i++){
  const p=top(-1.3+2.6*i/32),q=top(-1.3+2.6*(i+1)/32)
  tube(10,p,q,.56,10)
  tube(14,plus(p,[0,0,.4]),plus(q,[0,0,.4]),.13,8)
 }
 box(black,[209.85,24.5,55],.65,19.5,7.9,.8)
 decal([0,135,1600,515],[209.49,24.5,55],18.4,6.65)
 for(let y of [36,13]){
  tube(dark,[210,y,56],[208.84,y,56],1.93,32)
  tube(4,[208.84,y,56],[208.67,y,56],1.78,32)
  tube(black,[208.67,y,56],[208.6,y,56],1.65,32)
  for(let i=-2;i<=2;i++)box(2,[208.5,y+i*.52,56],.19,.16,2*Math.sqrt(2.46-i*i*.27),.07)
 }
 function rocker(p,A=X,B=Y,C=Z,mark=-1){
  box(4,p,.36,1.5,2.55,.16,A,B,C)
  box(dark,plus(p,mul(A,-.24)),.45,1.34,2.4,.15,A,B,C)
  let key=plus(p,mul(A,-.49))
  if(mark>=0)decal([1240+mark*98,787,92,99],key,1.17,1.24,B,C)
  else {
   box(white,plus(key,mul(C,.4)),.08,.56,.11,.05,A,B,C)
   box(3,plus(key,mul(C,-.67)),.09,.97,.18,.05,A,B,C)
  }
 }
 for(let y of [7.6,9.52,39.58,41.45])rocker([209.36,y,55.8])
 // Tilt the switches up and inward toward the driver.
 for(let side of [-1,1]){
  const A=[.72,.35*side,-.6],B=[-.437*side,.899,0],C=[.54,.262*side,.8]
  const origin=[204.5,24.5+side*14.15,49.3]
  box(3,origin,6.2,10.1,10.2,1.2,A,B,C)
  let front=plus(origin,mul(A,-3.18))
  box(2,front,.36,9.54,9.5,.87,A,B,C)
  for(let row=0;row<2;row++)for(let i=0;i<4;i++){
   rocker(point(plus(front,mul(A,-.28)),B,3.21-i*2.14,C,2.94-row*3.1),A,B,C,side===-1&&row===1?i:-1)
  }
  for(let i=0;i<4;i++){
   let p=point(front,B,3.21-i*2.14,C,-3.14)
   tube(dark,p,plus(p,mul(A,-.4)),.99,24)
   tube(side<0||i===0?9:2,plus(p,mul(A,-.4)),plus(p,mul(A,-.77)),.81,24)
   if(side<0)decal([1240+(4+i)*98,787,92,99],plus(p,mul(A,-.8)),1.18,1.18,B,C)
  }
 }
 box(2,[184,41,39],36,8,7,1)
 tube(0,[188,41,42],[188,41,43],1.7)
 tube(9,[188,41,43],[188,41,43.6],1.45)
 const A=[.77,-.575,-.276],B=[.598,.801,0],C=[.221,-.165,.961]
 const stack=[207,-4.8,52]
 box(4,plus(stack,mul(A,3)),6,14.4,18,1.4,A,B,C)
 for(let i=0;i<2;i++){
  const p=plus(stack,mul(C,i===0?4.3:-4))
  box(dark,p,1.3,13.3,8.2,.7,A,B,C)
  box(black,plus(p,mul(A,-.68)),.12,12.7,7.6,.38,A,B,C)
  decal(i===0?[2,674,606,344]:[630,674,586,344],plus(p,mul(A,-.77)),12.1,6.96,B,C)
  if(i===1){
   let knob=point(p,B,-4.31,C,1.69)
   tube(4,plus(knob,mul(A,-.79)),plus(knob,mul(A,-1.02)),.97)
   tube(0,plus(knob,mul(A,-1.02)),plus(knob,mul(A,-1.49)),.89)
  }
 }
 tube(1,[213,24.5,31],[201,24.5,47.6],2.35)
 for(let s of [-1,1]){
  tube(1,[203,24.5,45],[202,24.5+s*9,47],.32)
  tube(2,[202,24.5+s*7,47],[202,24.5+s*10,47],.63)
  box(0,[204,24.5+s*4,28],5,3,1,.4)
 }
}

