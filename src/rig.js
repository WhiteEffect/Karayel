import {newcomers} from './roster.js'
import * as T from 'three'

// Roles use the same collision radius. Their visible mass, leg shape and gait differ.
// Rib cage width, chest depth, thigh, calf and forearm scales, stride frequency.
export const builds=[
 {rib:1.12,depth:1.15,thigh:1.15,calf:1.19,arm:1.17,tempo:.95},
 {rib:1.21,depth:1.22,thigh:1.24,calf:1.25,arm:1.22,tempo:.91},
 {rib:.9,depth:.87,thigh:.85,calf:.83,arm:.89,tempo:1.12},
 {rib:.99,depth:1,thigh:.99,calf:1,arm:1,tempo:1},
 {rib:1.17,depth:1.18,thigh:1.15,calf:1.18,arm:1.18,tempo:.98},
 {rib:1.24,depth:1.23,thigh:1.12,calf:1.07,arm:1.25,tempo:1.09},
 {rib:.756,depth:.79,thigh:.83,calf:.77,arm:.73,tempo:1.19},
 {rib:1.31,depth:1.18,thigh:1.18,calf:1.12,arm:1.19,tempo:.88},
 ...newcomers.map(v=>v.build)
]
// The hock projects behind the knee. The paw is a separate, load-bearing joint.
export function hindLeg(kind){
 const scale=[.98,.96,1.08,1,1,1.025,1.115,1.033][kind]??newcomers[kind-8].scale
 const steel=kind===4
 const upper=steel?.401:.49*scale,lower=steel?.358:.37*scale
 const forward=steel?.143:.201,back=steel?.078:.254,heel=steel?0:.276*scale
 return {upper,lower,forward,back,heel,lift:upper+lower+heel-.759,
  thigh:Math.hypot(upper,forward),calf:Math.hypot(lower,back),
  hipAngle:Math.atan2(forward,upper),shinAngle:Math.atan2(back,lower)}
}
export const skeletons=builds.map((_,i)=>hindLeg(i))

export function reachHock(s,drop,reach){
 const {thigh:a,calf:b,hipAngle,shinAngle}=s
 const flex=Math.acos(T.MathUtils.clamp((drop*drop+reach*reach-a*a-b*b)/(2*a*b),-.976,.989))
 return [Math.atan2(reach,drop)+Math.atan2(b*Math.sin(flex),a+b*Math.cos(flex))-hipAngle,hipAngle+shinAngle-flex]
}

// Inertial transitions only on changes of support. Never filter the roll axis or hit timing.
export function transitions(j){
 const states=[j.pivot,j.spine,j.neck,...(j.pelvis?[j.pelvis,j.chest,j.head,...j.collars,...j.twists,...j.paws,...j.ears]:[]),...j.arms,...j.elbows,...j.legs,...j.knees,...j.ankles].map(node=>({
  node,pos:node.position.clone(),from:node.position.clone(),rot:node.quaternion.clone(),start:node.quaternion.clone()
 }))
 let previous,elapsed=1,duration=0
 return (p,dt)=>{
  const mode=p.shot?'shot':p.slam?'slam':p.dive?'roll':p.launch?'jump':p.landing?'land':p.climb?'wall':p.vy?'air':p.gallop?'run':'stand'
  if(mode!==previous){
   duration=previous&&dt>0&&dt<.12&&!p.shot?(p.dive?.074:p.slam?.055:p.landing?(p.kind===4?.065:.032):p.launch?.09:.11):0
   elapsed=0
   for(const a of states){a.from.copy(a.pos);a.start.copy(a.rot)}
   previous=mode
  }
  elapsed+=dt
  const t=duration?T.MathUtils.smoothstep(elapsed,0,duration):1
  for(const a of states){
   if(t<1&&!p.swing&&!p.shield&&!p.castIce){
    a.node.position.lerp(a.from,1-t)
    a.node.quaternion.slerp(a.start,1-t)
   }
   a.pos.copy(a.node.position);a.rot.copy(a.node.quaternion)
  }
 }
}
export function bone(parent,x=0,y=0,z=0){
 const joint=new T.Bone()
 joint.position.set(x,y,z);parent.add(joint)
 return joint
}
const cache=new WeakMap()
function weighted(source,kind){
 if(!cache.has(source))cache.set(source,[])
 const instances=cache.get(source)
 if(instances[kind])return instances[kind]
 const g=source.clone(),v=g.attributes.position,{rib,depth}=builds[kind]
 const indices=[],weights=[],smooth=T.MathUtils.smoothstep
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
  const upper=smooth(y,1.02,1.8)
  const hip=1-smooth(y,1.035,1.58)
  const collar=smooth(Math.abs(x),.175,.53)*smooth(y,1.54,1.94)
  const collarBone=x<0?3:4,shoulderBone=x<0?5:6
  // The strongest four influences vary by region. Shoulders slide around the
  // ribcage, while the centre of the coat at the nape follows the neck.
  if(y>1.58){
   const arm=.45*collar*smooth(Math.abs(x),.36,.63)
   const shoulder=.47*collar
   const neck=.47*smooth(y,1.83,2.18)*(1-collar)
   indices.push(2,collarBone,shoulderBone,7)
   weights.push(1-shoulder-arm-neck,shoulder,arm,neck)
  }else{
   const thorax=smooth(y,1.18,1.58)*(1-hip)
   indices.push(0,1,2,0)
   weights.push(hip,1-hip-thorax,thorax,0)
  }
  const waist=kind===6?1-.235*Math.exp(-(((y-1.21)/.26)**2)):1
  v.setXYZ(i,x*(1+(rib-1)*upper)*waist,y,z*(1+(depth-1)*upper)*waist)
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 if(!g.attributes.tip)g.computeVertexNormals()
 // A unique bind-space centre per body shape, shared by all its poses.
 g.computeBoundingSphere()
 return instances[kind]=g
}

export function skinRig({pivot,spine,arms,neck,pelvis=pivot,chest=spine,collars=[spine,spine]},kind){
 pivot.updateWorldMatrix(true,true)
 const bones=new T.Skeleton([pelvis,spine,chest,...collars,...arms,neck])
 return (geo,mat)=>{
  const mesh=new T.SkinnedMesh(weighted(geo,kind),mat)
  pivot.add(mesh)
  mesh.bind(bones,pivot.matrixWorld)
  mesh.frustumCulled=false
  // Three still evaluates a skinned sphere for depth sorting, even with
  // frustum culling disabled. Reuse the centre and the actor envelope.
  // A hit on a fallen rig recalculates its exact posed bounds separately.
  mesh.boundingSphere=mesh.geometry.boundingSphere.clone()
  mesh.boundingSphere.radius=Math.max(mesh.boundingSphere.radius,4.5)
  mesh.receiveShadow=true
  return mesh
 }
}
