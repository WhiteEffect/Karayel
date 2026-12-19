import * as T from 'three'
import * as M from '../art/models.js'
import {vault} from './terrain.js'

const {front,back,half,gate,lintel}=vault
const pi=Math.PI,tau=pi*2,white='#ffffff',gold='#ffcc75',bronze='#ba7836',blue='#183347'
const box=new T.BoxGeometry(),plane=new T.PlaneGeometry()
const coin=new T.CylinderGeometry(.5,.5,1,12)
const ingot=new T.CylinderGeometry(.41,.55,1,4).rotateY(pi/4)

// Draw the heraldry once. The two sliding leaves share one continuous design.
function panel(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d')
 c.lineJoin='round'
 draw(c)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map})
}
function star(c,x,y,r,n,color,inner=.57){
 c.beginPath()
 for(let i=0;i<n*2;i++){
  const a=pi*i/n,d=i%2?r*inner:r
  c.lineTo(x+Math.sin(a)*d,y-Math.cos(a)*d)
 }
 c.closePath();c.fillStyle=color;c.fill()
}
function circle(c,x,y,r,col){
 c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function trim(c,w,h){
 for(const [d,t,col] of [[6,12,'#664526'],[16,3,'#ffe2a2'],[30,4,'#a3753e'],[38,1,'#e8c891']]){
  c.strokeStyle=col;c.lineWidth=t;c.strokeRect(d,d,w-2*d,h-2*d)
 }
}
function tablet(text){
 return panel(1024,160,c=>{
  c.fillStyle='#101d2a';c.fillRect(0,0,1024,160)
  trim(c,1024,160)
  for(const x of [88,936])star(c,x,80,27,8,gold)
  c.textAlign='center';c.fillStyle='#ffe3a3';c.font='76px Karayel, Georgia,serif'
  c.shadowColor='#ee9930';c.shadowBlur=8
  c.fillText(text,512,108,755)
 })
}
function doors(c){
 const g=c.createLinearGradient(0,0,1024,0)
 for(const [u,v] of [[0,'#081828'],[.25,'#1e4553'],[.5,'#172b38'],[.75,'#233d52'],[1,'#081828']])g.addColorStop(u,v)
 c.fillStyle=g;c.fillRect(0,0,1024,1024)
 for(let s=0;s<2;s++){
  c.save();c.translate(512*s,0);trim(c,512,1024)
  for(let j=0;j<9;j++)for(let k=0;k<4;k++){
   const x=88+112*k,y=64+112*j
   star(c,x,y,56,8,'#926f3a',.71);star(c,x,y,51,8,'#0e212f',.71)
   star(c,x,y,32,8,'#224151');star(c,x,y,12,4,'#bd904e')
  }
  c.restore()
 }
 c.save();c.translate(512,512)
 for(const [r,col] of [[367,'#080f1b'],[354,'#d69a52'],[342,'#634327'],[335,'#f3cb80'],[329,'#10222e']])circle(c,0,0,r,col)
 for(let n=0;n<32;n++){
  c.rotate(tau/32)
  star(c,0,296,n%4?18:26,4,n%4?'#d49148':'#fff0bf')
 }
 for(const [r,col] of [[262,'#dea24d'],[256,'#644222'],[249,'#efc47e'],[237,'#0d1c2c']])circle(c,0,0,r,col)
 star(c,0,0,234,16,'#e3ae62');star(c,0,0,209,16,'#693f24')
 star(c,0,0,184,8,'#ffe899',.78);star(c,0,0,169,8,'#162b38',.78)
 circle(c,0,0,113,'#fbc669');circle(c,0,0,99,'#101d32')
 star(c,0,0,89,4,'#f8d786',.32);star(c,0,0,62,4,'#8bf7df',.27)
 c.restore()
}
function carpet(c){
 c.fillStyle='#631f29';c.fillRect(0,0,512,1024)
 for(let i=0;i<10;i++)for(let j=0;j<5;j++){
  star(c,51+102*j,51+102*i,50,8,'#973739',.73)
  star(c,51+102*j,51+102*i,45,8,'#6f232d',.73)
  star(c,51+102*j,51+102*i,21,4,'#bb7140')
 }
 for(const x of [0,448]){
  c.fillStyle='#1d2833';c.fillRect(x,0,64,1024)
  for(let n=0;n<16;n++)star(c,x+32,n*64+32,25,8,'#ddb272')
  for(const a of [3,56]){c.fillStyle='#e2ad58';c.fillRect(x+a,0,5,1024)}
 }
}
function banner(moon){
 return panel(512,1024,c=>{
  const glow=c.createRadialGradient(256,300,4,256,300,520)
  glow.addColorStop(0,moon?'#67439e':'#c16a17')
  glow.addColorStop(1,moon?'#201737':'#461822')
  c.fillStyle=glow;c.fillRect(0,0,512,1024)
  trim(c,512,1024)
  const ink=moon?'#e8d4ff':'#ffe198'
  c.save();c.translate(256,270)
  for(let i=0;i<32;i++){
   c.rotate(pi/16);c.fillStyle=ink;c.fillRect(-2,154,4,i%2?22:47)
  }
  if(moon){
   circle(c,0,0,132,ink);circle(c,42,-24,113,'#583580')
   star(c,68,-28,43,8,ink,.45)
  }else{
   star(c,0,0,148,16,ink,.65);circle(c,0,0,77,'#9c521d');circle(c,0,0,68,ink)
  }
  c.restore()
  for(let i=0;i<6;i++)star(c,256,511+85*i,33-i*3,4,ink,.35)
 })
}
export function treasury(upper,{hearth,batch,group,round,orb,stone,masonry,armor,silver,wood,lit,floorMat,seal}){
 const hall=group(upper),b=batch(hall),doorArt=panel(1024,1024,doors)
 hall.name='hall'
 hall.userData.stationaryRoom=true
 const mid=(front+back)*.5,depth=front-back
 // Floating foundations and continuous tiled floor.
 b('#5b6578',0,-.72,mid,22.8,1.36,depth+.45,0,0,0,box,armor)
 b('#58423a',0,10.9,mid,22.8,.72,depth+.9,0,0,0,box,wood)
 for(let i=0;i<6;i++)for(let j=0;j<5;j++)
  b('#afb3c7',(i-2.5)*3.67,-.04,back+(j+.5)*depth/5,3.67,.078,depth/5,0,0,0,box,floorMat)
 b('#9b94a6',0,5.28,back-.38,22.48,10.65,.84,0,0,0,box,masonry)
 for(const y of [-.77,.46,1.11,9.45,10.43]){
  b(gold,0,y,back,22.9,.163,1.34,0,0,0,box,silver)
  for(const s of [-1,1])b(gold,s*half,y,mid,1.16,.161,depth+.63,0,0,0,box,silver)
 }
 const runner=panel(512,1024,carpet)
 for(let j=0;j<2;j++)b(white,0,.051,-24.7-8.8*j,4.4,8.8,1,0,0,-pi/2,plane,runner)
 // Inlaid compass and four-point route markers.
 for(const [r,y,col,mat] of [[6.95,.06,bronze,silver],[6.7,.075,blue,armor],[6.32,.09,gold,silver],[6.16,.105,white,seal]])
  b(col,0,y,-39.65,r,.022,r,0,0,0,round,mat)
 for(let i=0;i<24;i++){
  const a=i*tau/24
  b(gold,3.6*Math.sin(a),.03,-39.65+3.6*Math.cos(a),.128,.042,i%3?.21:.52,a,0,0,box,silver)
 }
 const post=(x,z)=>{
  b('#b8a69d',x,5.21,z,.84,10.51,.84,0,0,0,round,stone)
  for(let i=0;i<8;i++){
   const a=i*pi/4
   b(bronze,x+.412*Math.sin(a),5.11,z+.412*Math.cos(a),.064,7.62,.038,a,0,0,box,silver)
  }
  for(const [y,r,h] of [[.48,1.24,.95],[1.1,1.11,.17],[1.32,.94,.15],[8.92,1.05,.19],[9.32,1.26,.51],[9.75,1.49,.28]])
   b(y<1?'#56627b':gold,x,y,z,r,h,r,0,0,0,round,y<1?armor:silver)
 }
 const lantern=(x,y,z)=>hearth.place(x,y,z,.76,.62)
 const arch=(x,z,y,r,thick,mat,col)=>{
  for(let n=0;n<24;n++){
   const a=(n+.5)*pi/24
   b(col,x+r*Math.cos(a),y+r*Math.sin(a),z,r*.135,thick,.28,0,a-pi*.5,0,box,mat)
  }
 }
 const leaves=[]
 for(const s of [-1,1]){
  const violet=s>0,accent=violet?'#cb9cff':'#ffbc55',x=s*5.36
  b('#9a9eaa',s*(half+.39),5.13,mid,.88,10.84,depth,0,0,0,box,masonry)
  for(let i=0;i<5;i++){
   b('#715443',s*5.58,-1.53,back+1.8+i*3.55,11.38,.56,.54,0,0,0,box,armor)
   b('#ad8756',s*5.45,10.39,back+1.8+i*3.55,11.04,.55,.54,0,0,0,box,wood)
  }
  // Split sliding doors retract into pockets between inner and outer stone walls.
  for(const side of [-1,1]){
   b('#9daaba',s*(half+gate)/2,5.35,front+side*.614,half-gate,10.72,.426,0,0,0,box,masonry)
   b(blue,s*(gate+.52),3.5,front+side*.88,.98,7.08,.56,0,0,0,box,armor)
   for(const off of [.09,.85])b(gold,s*(gate+off),3.46,front+side*1.17,.13,6.92,.15,0,0,0,box,silver)
   b('#ffdc93',s*(gate+.22),3.36,front+side*1.17,.039,6.67,.13,0,0,0,box,lit)
   for(const y of [.48,6.43])b(bronze,s*(gate+.46),y,front+side*.94,1.31,.7,.88,0,0,0,box,silver)
   lantern(s*4.05,3.56,front+side*1.415,'#fff0b1')
  }
  const leaf=group(upper),metal=batch(leaf)
  const board=plane.clone(),uv=board.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*.5+(s>0?.5:0))
  metal(blue,s*gate/2,lintel/2,front,gate,lintel,.38,0,0,0,box,armor)
  for(const side of [-1,1]){
   metal(white,s*gate/2,lintel/2,front+side*.201,gate,lintel,1,0,0,side>0?0:pi,board,doorArt)
   metal(gold,s*.038,lintel*.5,front+side*.21,.076,lintel,.094,0,0,0,box,silver)
   for(const y of [.29,lintel-.29]){
    metal(bronze,s*gate/2,y,front+side*.236,gate-.05,.174,.088,0,0,0,box,silver)
    for(let n=0;n<7;n++)metal(gold,s*(.26+n*.502),y,front+side*.295,.11,.11,.09,0,0,0,orb,silver)
   }
   for(let i=0;i<12;i++){
    const a=(i+.5)*pi/12
    metal(gold,s*2.337*Math.sin(a),lintel/2+2.19*Math.cos(a),front+side*.234,.12,.12,.087,0,0,0,orb,silver)
   }
  }
  metal.end();leaves.push({leaf,s})
  // Each niche has a distinct standard and an arc of inset stones.
  b(blue,x,4.98,back+.2,8.75,9.96,.25,0,0,0,box,armor)
  b(white,x,4.92,back+.35,4.17,8.34,1,0,0,0,plane,banner(violet))
  arch(x,back+.57,5.05,4.42,.36,stone,'#aaa0a6')
  arch(x,back+.7,5.05,4.17,.087,silver,gold)
  arch(x,back+.71,5.05,4.02,.049,lit,accent)
  for(const k of [-1,1]){
   post(x+4.3*k,back+.62)
   lantern(x+k*3.43,4.26,back+.88,accent)
  }
  for(const z of [-34.25,-39.2,-44.15]){
   post(s*10.51,z)
   lantern(s*9.95,4.28,z,accent)
   b('#804c2a',s*10.68,2.14,z-2.38,.61,4.24,3.74,0,0,0,box,wood)
   for(let j=0;j<4;j++){
    b(gold,s*10.52,.82+j*1.08,z-2.38,.91,.103,3.81,0,0,0,box,silver)
    for(let k=-2;k<=2;k++){
     const Z=z-2.38+k*.57
     for(let m=0;m<2+(j+k+3)%3;m++)
      b(violet?'#b3a9dc':gold,s*10.29,.98+j*1.08+m*.175,Z,.73,.18,.74,0,0,0,ingot,silver)
    }
   }
  }
  // Low shelves of bullion frame the standards without obstructing the aisle.
  b('#754633',x,.418,back+.61,7.96,.82,1.12,0,0,0,box,wood)
  for(let j=-5;j<=5;j++)for(let k=0;k<2+Math.round(2*Math.cos(j*1.6));k++)
   b(gold,x+j*.656,.965+.248*k,back+.67,.77,.25,.86,0,0,0,ingot,silver)
  for(let i=0;i<16;i++){
   const a=i*tau/16,r=1.46
   b(accent,x+r*Math.sin(a),.483,-43.85+r*Math.cos(a),.15,.045,.15,a,0,0,coin,silver)
  }
 }
 b('#8b97a3',0,9.25,front,13.54,5.1,1.68,0,0,0,box,masonry)
 for(const s of [-1,1]){
  const z=front+s*1.1
  for(const y of [6.79,8.46])b(gold,0,y,z,9.49,.22,.48,0,0,0,box,silver)
  b(blue,0,7.62,z,9.25,1.58,.43,0,0,0,box,armor)
  b(white,0,7.62,z+s*.226,9.11,1.42,1,s>0?0:pi,0,0,plane,tablet(s>0?'KASA SALONU':'SIĞINAK'))
  for(const side of [-1,1]){
   b(blue,side*2.17,9.285,z,4.72,.31,.59,0,-side*.36,0,box,armor)
   b(gold,side*2.17,9.475,z,4.72,.098,.6,0,-side*.36,0,box,silver)
  }
  b(gold,0,9.19,z,.87,.87,.38,0,pi/4,0,box,silver)
  b('#ffe19a',0,9.19,z+s*.206,.49,.49,.077,0,pi/4,0,box,lit)
 }
 // Suspended brass wheel with a halo of teardrop lanterns.
 const hoop=new T.TorusGeometry(2.19,.077,8,56)
 for(const y of [7.74,8.16])b(gold,0,y,-39.65,1,1,1,0,0,pi/2,hoop,silver)
 for(let i=0;i<12;i++){
  const a=i*tau/12,x=2.19*Math.sin(a),z=-39.65+2.19*Math.cos(a)
  b(bronze,x,9.33,z,.043,2.57,.043,0,0,0,box,silver)
  lantern(x,7.59,z,'#ffe2a1')
 }
 b.end()
 return w=>{
  for(const {leaf,s} of leaves)leaf.position.x=s*gate*(w.vaultOpen||0)
 }
}
