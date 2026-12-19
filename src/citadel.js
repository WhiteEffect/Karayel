import * as T from 'three'
import {platforms,ramps,approaches,extent,sector} from './terrain.js'

// The retaining walls, ramps and parapet tops share dimensions with the server.
export function citadel(b,{cube,round,gem,spike,lit,masonry,stone,silver,wood,flag,seal,armor}){
 const gold='#dbad64',iron='#454154',ash='#b6b6bd',base='#6d727e',jade='#66dacb'
 const heraldry=['#b94f42','#527f97','#8967a0','#377e74']
 const disk=new T.CircleGeometry(.5,32)
 function facade(x,z,a){
  const s=Math.sin(a),c=Math.cos(a)
  return (u,y,v,w,h,d,col,geo=cube,mat=masonry,roll=0)=>
   b(col,x+c*u+s*v,y,z-s*u+c*v,w,h,d,a,roll,0,geo,mat)
 }
 function tower(x,z,h,r,paint){
  b(base,x,h/2,z,r,h,r,0,0,0,round,masonry)
  for(const [y,w,l,mat,col] of [[h-.16,1.2,.64,stone,ash],[h+.22,1.28,.19,silver,gold],[h+1.21,1.04,1.94,wood,paint],[h+2.24,1.19,.21,silver,gold]]){
   b(col,x,y,z,r*w,l,r*w,0,0,0,round,mat)
  }
  for(let n=0;n<10;n++){
   const a=n*Math.PI/5
   b('#f9bd6d',x+Math.sin(a)*r*.521,h+1.23,z+Math.cos(a)*r*.521,.23,1.29,.24,a,0,0,cube,lit)
  }
  b(iron,x,h+3.67,z,r*1.52,3.27,r*1.52,0,0,0,spike,armor)
  b(gold,x,h+5.25,z,.44,1.89,.44,0,0,0,gem,silver)
 }
 for(const {x,z,w,d,h,style} of platforms){
  const paint=heraldry[sector(x,z)]
  b(ash,x,h*.5,z,w,h,d,0,0,0,cube,masonry)
  const nx=Math.ceil(w/3.3),nz=Math.ceil(d/3.3)
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
   b('#aaa6ac',x+w*((i+.5)/nx-.5),h-.049,z+d*((j+.5)/nz-.5),w/nx,.1,d/nz,0,0,0,cube,stone)
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2,span=j%2?d:w,r=(j%2?w:d)/2
   const face=facade(x+Math.sin(a)*r,z+Math.cos(a)*r,a)
   face(0,.32,.035,span,.64,.13,base,cube,stone)
   face(0,h-.326,.071,span+.18,.58,.21,iron,cube,armor)
   face(0,h-.54,.142,span+.18,.095,.13,gold,cube,silver)
   face(0,h-.12,.153,span+.18,.073,.14,gold,cube,silver)
   const bays=Math.max(1,Math.floor(span/4.1))
   for(let k=0;k<bays;k++){
    const width=span/bays,u=-span*.5+width*(k+.5)
    face(u,h/2,.014,width-.23,h-.61,.071,ash)
    if(width>3.4&&h>3){
     face(u,h*.51,.072,Math.min(2.6,width-.42),h*.67,.088,paint,cube,flag)
     face(u,h*.565,.145,1.34,1.34,.087,gold,cube,silver,Math.PI/4)
     face(u,h*.565,.198,1.19,1.19,.077,iron,cube,wood,Math.PI/4)
     face(u,h*.565,.25,.45,.81,.154,jade,gem,lit)
    }
    for(const side of [-1,1]){
     const off=u+side*(width*.5-.18)
     face(off,h/2,.098,.31,h-.08,.22,iron,cube,wood)
     face(off,h-.36,.171,.37,.49,.15,gold,cube,silver)
    }
   }
  }
  if(style==='bastion')b('#fbebbf',x,h+.026,z,5.85,5.85,1,0,0,-Math.PI/2,disk,seal)
 }
 const wedges=new Map()
 for(const r of [...ramps,...approaches]){
  const {x,z,w,d,h,sx}=r,a=Math.atan2(h,w)*sx,len=Math.hypot(w,h),n=Math.ceil(w/1.15)
  const key=[sx,w,d,h].join()
  if(!wedges.has(key)){
   const shape=new T.Shape()
   shape.moveTo(-sx*w/2,-.07);shape.lineTo(sx*w/2,-.07);shape.lineTo(sx*w/2,h-.04);shape.closePath()
   const wall=new T.ExtrudeGeometry(shape,{depth:d-.08,bevelEnabled:false}).translate(0,0,-(d-.08)/2)
   const uv=wall.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/(w*1.1),.08+uv.getY(i)/(h*1.3))
   wedges.set(key,wall)
  }
  b('#505462',x,0,z,1,1,1,0,0,0,wedges.get(key),masonry)
  for(let i=0;i<n;i++){
   const u=(i+.5)/n-.5,X=x+u*w,H=h*(.5+sx*u)
   b(i%2?ash:'#9c9fad',X,H-.05,z,len/n,.094,d,0,a,0,cube,stone)
   for(const side of [-1,1]){
    b(gold,X,H+.02,z+side*(d/2-.24),len/n,.06,.16,0,a,0,cube,silver)
    if(i%3===1)b(jade,X,H+.053,z+side*(d/2-.48),.47,.03,.09,0,a,0,cube,lit)
   }
  }
 }
 // Wall walk and towers stand beyond the playable boundary.
 for(let j=0;j<4;j++){
  const a=j*Math.PI/2,f=facade(-Math.sin(a)*extent,-Math.cos(a)*extent,a)
  for(let n=0;n<20;n++){
   const u=n*13-123.5
   for(let k=0;k<4;k++)f(u,k*5.75+2.875,-.61,13,5.75,1.22,k%2?ash:'#a4aaae')
   f(u,15.6,.075,3.62,12,.16,heraldry[j],cube,flag)
   f(u,16.15,.21,2.25,2.25,.21,gold,cube,silver,Math.PI/4)
   f(u,16.15,.35,1.74,1.74,.22,iron,cube,wood,Math.PI/4)
   f(u,16.15,.5,.84,1.62,.21,jade,gem,lit)
   f(u-6.32,11.5,.011,.97,23,.36,iron,cube,stone)
   for(let k=-1;k<=1;k++)f(u+k*4.3,24,-.46,2.3,2,1.4,base,cube,stone)
   f(u,22.49,.09,13,.81,.43,iron,cube,wood)
   f(u,22.07,.31,13,.19,.15,gold,cube,silver)
   if(n%4===1){
    const r=extent+3.84
    tower(u*Math.cos(a)-Math.sin(a)*r,-u*Math.sin(a)-Math.cos(a)*r,26.6+(n%3),7.3,heraldry[j])
   }
  }
 }
}

