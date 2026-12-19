import {changeMist} from './mist.js'
import {talons} from './gear.js'
import * as T from 'three'

// One dynamic buffer for sparks, chipped ice and dust. The tail follows
// velocity, so a ricochet and a rising ember have different silhouettes.
export function particles(scene){
 const mist=changeMist(scene)
 const count=768,slots=[],positions=new Float32Array(count*6),colors=new Float32Array(count*6)
 const geo=new T.BufferGeometry(),rgb=new T.Color()
 geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage))
 const lines=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 lines.frustumCulled=false;lines.userData.preload=lines.userData.skipMirror=true;scene.add(lines)
 let cursor=0
 function emit(x,y,z,vx,vy,vz,gravity,life,length,color){
  slots[cursor]={x,y,z,vx,vy,vz,gravity,life,length,color,age:0};cursor=(cursor+1)%count
 }
 function spray(e,color){
  const ground=['ore','gallop','climb'].includes(e.type),heal=['howl','heal'].includes(e.type)
  const n=34
  for(let i=0;i<n;i++){
   let a=i*2.4,c=Math.cos(a),s=Math.sin(a),speed=heal?.12:.5+Math.random()*3
   const r=heal?.7:ground?.18:.39
   emit(e.x+r*c,e.y+(ground?.11:heal?.24:1.25),e.z+r*s,c*speed,heal?2+Math.random()*2:Math.random()*(ground?4:5)-.5,s*speed,heal?1:ground?12:7,.22+Math.random()*.42,.045+Math.random()*.05,i%4?color:'#ffeac2')
  }
 }
 function spark(point,claw,side){
  const r=Math.random()
  emit(point.x,point.y,point.z,side*(r-.62)*3,(claw===2||claw===6)?1.3+r:1-r,r*1.65,(claw===2||claw===6)?-.73:6,.13+r*.17,claw===1?.11:.046,talons[claw].color)
 }
 function update(dt,eye){
  mist.update(dt)
  let n=0
  for(let i=0;i<slots.length;i++){
   const a=slots[i]
   if(!a)continue
   if((a.age+=dt)>a.life){slots[i]=null;continue}
   a.vy-=dt*a.gravity;a.y+=dt*a.vy;a.x+=dt*a.vx;a.z+=dt*a.vz
   if(eye&&(a.x-eye.x)**2+(a.y-eye.y)**2+(a.z-eye.z)**2<.95)continue
   let alpha=1-a.age/a.life,tail=a.length*alpha
   positions[n]=a.x;positions[n+1]=a.y;positions[n+2]=a.z
   positions[n+3]=a.x-tail*a.vx;positions[n+4]=a.y-tail*a.vy;positions[n+5]=a.z-tail*a.vz
   rgb.set(a.color).multiplyScalar(alpha*1.8).toArray(colors,n)
   rgb.multiplyScalar(.05).toArray(colors,n+3)
   n+=6
  }
  geo.setDrawRange(0,n/3);lines.visible=n>0
  if(n)geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
 }
 return {spray,spark,update,mist:mist.emit,reset(){mist.reset();slots.length=cursor=0;geo.setDrawRange(0,0)}}
}
