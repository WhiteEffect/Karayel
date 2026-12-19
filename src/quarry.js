import * as T from 'three'
import {extent,platforms,ramps,sector} from './terrain.js'

// Formwork, grating and stencil plates share the same weathering grain.
// One texture per finish, reused by all instanced meshes in the pit.
function finish(kind,code=''){
 const canvas=document.createElement('canvas'),n=512
 canvas.width=canvas.height=n
 const c=canvas.getContext('2d')
 let seed=7421
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const rect=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 rect(kind==='steel'?'#79868b':'#c2bfb4',0,0,n,n)
 if(kind==='steel'){
  for(let j=0;j<n;j+=24){
   rect('#38434a',0,j,n,5)
   rect('#b4bec0',0,j+5,n,2)
  }
  for(let i=0;i<=n;i+=128){
   rect('#364550',i-8,0,16,n)
   rect('#95a0a2',i-4,0,9,n)
  }
 }else{
  for(let i=0;i<36;i++)rect('rgba(53,52,46,.04)',random()*n,0,random()*45,n)
  for(let i=0;i<450;i++)rect('rgba(58,48,43,.08)',random()*n,0,random()*4,random()**4*n)
  for(let i=0;i<380;i++)rect('rgba(255,251,245,.055)',random()*n,random()*n,random()*160,random()*5)
  for(let x of [42,470])for(let y of [43,256,469]){
   for(let [dy,color] of [[2,'#f4eddd'],[0,'#555350']]){
    c.beginPath();c.arc(x,y+dy,5,0,2*Math.PI);c.fillStyle=color;c.fill()
   }
  }
 }
 if(kind==='stripe'){
  rect('#e2a441',0,0,n,n)
  c.transform(1,0,-.46,1,0,0)
  for(let i=0;i<800;i+=128)rect('#232d33',i,0,58,n)
 }
 if(code){
  rect('#253645',0,0,n,n)
  rect('#e3a042',28,29,456,16)
  c.textAlign='center';c.fillStyle='#f1ebda';c.font='bold 320px Impact, Arial'
  c.fillText(code,256,342,428)
  rect('#253645',0,212,n,8)
  c.font='bold 53px Arial';c.fillText('K A R A Y E L',256,438,422)
 }
 c.resetTransform()
 c.strokeStyle='#23272b';c.lineWidth=7;c.strokeRect(0,0,n,n)
 const data=c.getImageData(0,0,n,n)
 for(let i=0;i<data.data.length;i+=4){
  const k=(random()+random()-1)*36-(random()<.016?random()*77:0)
  for(let j=0;j<3;j++)data.data[i+j]+=k
 }
 c.putImageData(data,0,0)
 const map=new T.CanvasTexture(canvas)
 map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
 return new T.MeshPhongMaterial({map,shininess:kind==='steel'?35:6,specular:kind==='steel'?0x444d54:0x121211})
}

export function quarry(b,cube,lit){
 const concrete=finish('concrete'),steel=finish('steel'),hazard=finish('stripe')
 const plates=['01','02','03','04'].map(id=>finish('sign',id))
 const dark='#324450',iron='#687987',orange='#e59943',white='#ffffff'
 const paint=['#d67542','#507d96','#ba904b','#497f7e']
 // u runs along the facade, z points out towards the player.
 function facade(x,z,a){
  const sin=Math.sin(a),cos=Math.cos(a)
  return (u,y,offset,w,h,d,col,mat,tilt=0)=>b(col,x+u*cos+offset*sin,y,z-u*sin+offset*cos,w,h,d,a,tilt,0,cube,mat)
 }
 for(const {x,z,w,d,h,style,color} of platforms){
  const depot=style==='depot',cover=style==='cover'
  const side=sector(x,z)
  const accent=color||paint[side]
  const nx=Math.ceil(w/4),nz=Math.ceil(d/4),ny=Math.ceil(h/3.1)
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const X=x-w/2+(i+.5)*w/nx,Z=z-d/2+(j+.5)*d/nz
   for(let k=0;k<ny;k++)if(!i||!j||i===nx-1||j===nz-1)
    b('#dde1e2',X,(h-.24)*(k+.5)/ny,Z,w/nx,(h-.24)/ny,d/nz,0,0,0,cube,concrete)
   b('#c2d1d7',X,h-.12,Z,w/nx,.24,d/nz,0,0,0,cube,steel)
  }
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2,span=j%2?d:w,r=(j%2?w:d)/2
   const face=facade(x+Math.sin(a)*r,z+Math.cos(a)*r,a)
   face(0,.16,.015,span,.32,.09,dark)
   face(0,h-.26,.025,span,.48,.12,dark)
   face(0,h-.52,.036,span,.12,.08,accent)
   if(span<4)continue
   for(const s of [-1,1]){
    face(s*(span/2-.3),h/2,.035,.51,h,.14,iron)
    face(s*(span/2-.3),h/2,.12,.22,h,.04,dark)
    face(s*(span/2-.3),1.07,.15,.32,1.28,.05,white,hazard)
   }
   if(cover){
    face(0,1.1,.03,span-1.2,.42,.09,white,hazard)
    continue
   }
   if(span<8)continue
   const sign=span/2-2.13
   face(-sign,h*.51,.034,2.74,2.74,.09,white,plates[side])
   face(-sign,h*.51+1.52,.1,2.44,.13,.18,'#ffe8bc',lit)
   if(depot||span>=14){
    const bay=span*.17,wide=span*.44
    face(bay,h*.415,.012,wide,h*.78,.08,'#889aaa',steel)
    for(let i of [-1,1])face(bay+i*wide*.5,h*.415,.062,.19,h*.78,.15,dark)
    face(bay,h*.805,.072,wide+.36,.42,.18,accent)
    for(let v=0;v<3;v++)face(bay+(v-1)*wide*.29,h*.59,.066,wide*.24,h*.09,.055,'#314857')
    face(bay,.45,.09,wide,.29,.08,white,hazard)
   }
   for(let s of [-1,1])face(s*(span/2-1),h-.22,.097,.91,.09,.046,accent,lit)
  }
  if(depot){
   for(let s of [-1,1]){
    b(orange,x+s*(w/2-.31),h+.014,z,.12,.026,d)
    b(orange,x,h+.014,z+s*(d/2-.31),w,.026,.12)
    for(let k=0;k<3;k++)b(color,x+Math.sign(x)*(k*.77-.6),h+.04,z+s*.72,1.96,.035,.22,s*Math.sign(x)*.9,0,0,cube,lit)
   }
  }
 }
 for(const r of ramps){
  const {x,z,w,d,h,sx}=r,a=Math.atan2(h,w)*sx,len=Math.hypot(w,h)
  // Custom triangular retaining walls have the same slope as the floor solver.
  const shape=new T.Shape()
  shape.moveTo(-sx*w/2,-.08);shape.lineTo(sx*w/2,-.08);shape.lineTo(sx*w/2,h-.04);shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{bevelEnabled:false,depth:d-.06}).translate(0,0,-(d-.06)/2)
  b('#485865',x,0,z,1,1,1,0,0,0,geo)
  for(let i=0;i<7;i++){
   const u=(i+.5)/7-.5
   b('#d4dcdf',x+u*w,h*(.5+sx*u)-.054,z,len/7,.1,d,0,a,0,cube,steel)
   for(const s of [-1,1]){
    b(orange,x+u*w,h*(.5+sx*u)+.026,z+s*(d/2-.25),len/7,.045,.18,0,a,0,cube)
    const H=h*(.5+sx*u)
    b(iron,x+u*w,H*.48,z+s*d/2,.18,H,.13)
   }
  }
  for(let s of [-1,1])b(orange,x,h/2-.23,z+s*d/2,len,.26,.1,0,a)
 }
 // Solid perimeter ends at the same height as the traversable boundary.
 for(let wall=0;wall<4;wall++){
  const a=wall*Math.PI/2,face=facade(-Math.sin(a)*extent,-Math.cos(a)*extent,a)
  for(let i=0;i<20;i++){
   const x=i*13-123.5
   const side=sector(x*Math.cos(a)-extent*Math.sin(a),-x*Math.sin(a)-extent*Math.cos(a))
   for(let k=0;k<4;k++)for(let j=0;j<2;j++)face(x+j*6.5-3.25,k*4+2,-.5,6.5,4,1,'#c6cbcf',concrete)
   face(x,19.5,-.51,13,7,1,paint[side],steel)
   face(x,16,.015,13,.52,.18,dark)
   face(x,22.7,.03,13,.62,.22,iron)
   face(x-6.5,11.5,.035,.69,23,.34,dark)
   face(x-6.5,11.5,.18,.34,23,.095,iron)
   face(x,1.26,.04,13,.34,.12,paint[side])
   if(i%4===1){
    face(x,9.2,.07,7.6,7.6,.19,white,plates[side])
    face(x,13.4,.17,8,.26,.3,iron)
    face(x,13.23,.18,6,.09,.24,'#ffe9bd',lit)
   }else{
    face(x,18.2,.06,11,1.94,.17,dark)
    for(let j=-3;j<=3;j++)face(x+j*1.54,18.2,.16,1.43,1.67,.06,'#58727e')
   }
  }
 }
}

