import {talons,pigment} from './gear.js'
import * as T from 'three'
import {clawPose} from './claw-pose.js'

const {smoothstep,lerp}=T.MathUtils
const samples=24
export function clawFan(root,joints,blade,kind,toes){
 const {fingers,wrists}=joints
 const color=new T.Color(talons[kind].color)
 const geo=new T.BufferGeometry(),xyz=new Float32Array(6*samples*6),uv=[],idx=[]
 const attr=new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',attr)
 for(let n=0;n<6;n++)for(let j=0;j<samples;j++){
  const k=(n*samples+j)*2
  uv.push(j/(samples-1),0,j/(samples-1),1)
  if(j)idx.push(k-2,k-1,k,k,k-1,k+1)
 }
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
 const mat=new T.ShaderMaterial({
  uniforms:{edge:{value:color},alpha:{value:0},current:{value:0},bolt:{value:kind===3?1:0}},
  transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v; uniform vec3 edge; uniform float alpha,current,bolt;
   float jag(float x){
    vec2 q=floor(x)+vec2(0.,1.);
    vec2 z=fract(sin(q*31.17+floor(current*33.)*7.13)*4783.58);
    return mix(z.x,z.y,fract(x))-.5;
   }
   void main(){
    float path=.56+bolt*(.62*jag(v.x*15.)+.23*jag(v.x*41.));
    float line=abs(v.y-path);
    float g=exp(-line*6.0);
    float core=exp(-line*30.);
    float fade=pow(max(0.,1.-v.x),1.35);
    gl_FragColor=vec4(edge*1.85+vec3(.79)*core,alpha*fade*(g+.75*core));
   }`
 })
 const fan=new T.Mesh(geo,mat)
 fan.name='clawTrails';fan.userData.preload=true;fan.frustumCulled=false;fan.renderOrder=4;fan.visible=false
 fan.userData.dynamicMaterial=fan.userData.dynamicGeometry=true
 root.add(fan)
 const inverse=new T.Matrix4(),tip=new T.Vector3(),axis=new T.Vector3()
 const pitchLimit=x=>T.MathUtils.clamp(x,-1.47,1.72)
 const tracks=fingers.map(()=>[]),free=[]
 function recycle(track){
  while(track.length&&free.length<192)free.push(track.pop())
  track.length=0
 }
 const updateTips=clawPose(root,fingers.map(d=>d.joint))
 const v=new T.Vector3(),offset=new T.Vector3(),rotation=new T.Euler()
 function plant(w,i,weight){
  // Point the claws along the ground, then solve the wrist pitch needed
  // to clear the floor for the longest digit. Forearms rotate in 3D.
  w.updateWorldMatrix(true,false)
  const m=w.parent.matrixWorld.elements
  const y=w.matrixWorld.elements[13]-root.matrixWorld.elements[13]
  let angle=-Math.PI
  rotation.set(0,w.rotation.y,w.rotation.z)
  for(let k=i*3;k<i*3+3;k++){
   const {joint,end}=fingers[k]
   v.copy(end)
   for(let a=joint;a&&a!==w;a=a.parent)v.applyQuaternion(a.quaternion).add(a.position)
   v.applyEuler(rotation)
   const A=m[1]*v.x+y-.038,B=m[5]*v.y+m[9]*v.z,C=m[9]*v.y-m[5]*v.z
   const lift=Math.acos(T.MathUtils.clamp(A/Math.max(.01,Math.hypot(B,C)),-1,.46))
   const pitch=Math.atan2(-C,-B)+lift
   angle=Math.max(angle,pitch)
  }
  w.rotation.x=lerp(w.rotation.x,pitchLimit(angle),weight)
 }
 let clock=0
 return (p,dt,first,t=clock)=>{
  pigment(kind,t,color)
  clock+=Math.min(.2,dt)
  const u=p.dive?Math.min(1,p.dive/p.diveSpan):0
  const jump=p.launch?smoothstep(1.38-p.launch,0,.22):0
  const turn=Math.sin(Math.PI*u)
  const life=p.shot?.073:.131
  const fold=p.shield||p.slam||p.kind===4&&jump?1:.38*smoothstep(p.landing||0,0,.29)
  const spread=p.shot?.32:p.dive?.29+.27*turn:p.kind===4?0:jump*.16
  const cut=p.swing?Math.sin(Math.PI*smoothstep(p.swing,0,.36)):0
  const trail=!!(p.haste||p.rush||p.gallop||p.dive||p.shot)&&!p.landing&&!p.roar&&!p.slam
  const glow=Math.max(trail?.94:0,.39*jump,p.dive?1+.25*turn:0,cut*.78)
  if(toes)toes.emissive.copy(color).multiplyScalar(p.shot?1.72:p.dive?1.7+.8*Math.sin(Math.PI*u):.48*jump+1.45*spread)
  blade.emissive.copy(color).multiplyScalar((kind>=3?.18:.023)+glow*.88)
  wrists.forEach((w,i)=>{
   if(fold){w.rotation.set(-.22+.8*fold,(i?1:-1)*(.35+.06*fold),(i?1:-1)*.24*spread);return}
   if(p.shot){const s=i?1:-1;w.rotation.set(-1,s*.08,s*.11);return}
   if(p.dive){const s=i?1:-1;w.rotation.set(-.18+.34*u,-s*(.09+.33*turn),s*(.06+.22*turn));return}
   if(p.climb){w.rotation.set(-.34-.43*Math.sin(p.climb*13+i*Math.PI),0,0);return}
   w.rotation.set(.12*cut+(p.gallop?.28:-.23*spread),
      (i?1:-1)*(.35*spread+.24*cut),(i?1:-1)*(.24*spread-.08*cut))
  })
  for(const {joint,s,j,knuckle,middle} of fingers){
   const curl=.87*fold+.26*(1-spread)-.15*cut,fan=s*j*(.095+.21*spread)
   if(!knuckle){joint.rotation.set(curl,fan,s*j*(.03+.22*spread+.11*cut));continue}
   const pressure=joints.grasp[s>0?1:0]*(1-.12*j)
   knuckle.rotation.set(curl*.36+.19*pressure,fan,s*j*(.03+.22*spread+.11*cut))
   middle.rotation.set(curl*.43+.32*pressure,0,-s*.025*j)
   joint.rotation.set(curl*.21+.14*pressure,0,0)
  }
  if(p.gallop)wrists.forEach((w,i)=>plant(w,i,1))
  // Record both edges of every blade in world space. Old samples stay
  // behind when the character advances, turns or rotates through the air.
  const active=!first&&!fold&&!p.dead&&!p.veil&&!p.landing&&!p.launch&&!p.roar&&trail
  fan.visible=!!active
  const half=idx.length/2
  geo.setDrawRange(p.maimed===-1?half:0,p.maimed?half:idx.length)
  if(!active){
   for(const list of tracks)if(list.length)recycle(list)
   return
  }
  updateTips();inverse.copy(root.matrixWorld).invert()
  mat.uniforms.alpha.value=glow;mat.uniforms.current.value=t
  fingers.forEach(({joint,end,base},i)=>{
   const list=tracks[i]
   tip.copy(end).applyMatrix4(joint.matrixWorld)
   axis.copy(base).applyMatrix4(joint.matrixWorld).sub(tip).normalize()
   if(list.length&&list[0].point.distanceToSquared(tip)>16)recycle(list)
   // Retain one bracketing sample past the trail end for interpolation.
   while(list.length>1&&clock-list[list.length-2].at>life){
    const old=list.pop()
    if(free.length<192)free.push(old)
   }
   const sample=free.pop()||{point:new T.Vector3(),dir:new T.Vector3(),at:0}
   sample.point.copy(tip);sample.dir.copy(axis);sample.at=clock
   list.unshift(sample)
   let k=1
   for(let a=0;a<samples;a++){
    const age=life*a/(samples-1)
    while(k<list.length-1&&clock-list[k].at<age)k++
    const older=list[k]||list[0],newer=list[k-1]
    const f=T.MathUtils.clamp((newer.at-clock+age)/Math.max(.0001,newer.at-older.at),0,1)
    const width=lerp(kind===3&&(p.dive||p.shot)?.258:p.dive?.155:.133,.012,a/(samples-1))
    // Cubic interpolation rounds the fast direction changes during the flip.
    const prev=list[Math.max(0,k-2)].point,next=(list[k+1]||older).point
    tip.lerpVectors(newer.point,older.point,f*f*(3-2*f))
    tip.addScaledVector(offset.subVectors(older.point,prev),.5*f*(1-f)*(1-f))
    tip.addScaledVector(offset.subVectors(next,newer.point),-.5*f*f*(1-f))
    tip.applyMatrix4(inverse)
    axis.lerpVectors(newer.dir,older.dir,f).transformDirection(inverse)
    const vi=(i*samples+a)*2
    attr.setXYZ(vi,tip.x-axis.x*width,tip.y-axis.y*width,tip.z-axis.z*width)
    attr.setXYZ(vi+1,tip.x+axis.x*width,tip.y+axis.y*width,tip.z+axis.z*width)
   }
  })
  attr.needsUpdate=true
 }
}
