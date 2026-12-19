import * as T from 'three'
import {separateNeck} from '../art/operators.js'
import {tear,scatter} from '../art/wounds.js'
import {extent} from './terrain.js'

// Local, fixed-step position-based dynamics. A body never participates in
// gameplay collision or sends skeleton transforms over the network.
const step=1/60
const {sin,cos,abs,max,min,atan2,hypot}=Math
const {clamp,smoothstep}=T.MathUtils
const V=T.Vector3
const xAxis=new V(1,0,0),zAxis=new V(0,0,1)
const delta=new V(),dir=new V(),basis=new T.Quaternion(),local=new T.Quaternion()
const world=new V()
function link(a,b,length,share=0){
 delta.subVectors(b.pos,a.pos)
 const d=delta.length()
 if(d<.00001)return
 delta.multiplyScalar((d-length)/d)
 a.pos.addScaledVector(delta,share)
 b.pos.addScaledVector(delta,share-1)
}

export function collapse(actor,b,surface){
 const {root,roll,joints:j}=actor
 const wolf=b.wolf
 const hard=wolf&&b.kind===4
 const sign=String(b.id).charCodeAt(String(b.id).length-1)%2?1:-1
 // Leave room for the skull near tall walls while preserving the direction
 // of the impact in open space. Ordinary ramp slopes are traversable.
 let yaw=b.yaw
 for(const turn of [0,sign*1.21,-sign*1.21,sign*Math.PI/2,-sign*Math.PI/2,Math.PI]){
  const a=b.yaw+turn
  if([.65,1.5,2.14].every(d=>surface(b.x+sin(a)*d,b.z+cos(a)*d)<=b.base+.2+.4*d)){
   yaw=a;break
  }
 }
 const cs=cos(yaw),sn=sin(yaw)
 const height=max(0,b.y-b.base),hipY=wolf?(hard?.946:1.307):.95
 const length=wolf?.95:.69
 const particles=[],chains=[],debris=[]
 const torn=!hard&&b.rupture?(b.side>0?1:0):-1
 if(torn>=0){
  tear(j,b,torn)
  if(b.missing){j.elbows[torn].visible=false;j.elbows[torn].scale.setScalar(.0001)}
 }
 const offset=new V(0,height+hipY,0)
 // Bind in the neutral pose, never copy an active attack, grip or shield.
 root.position.set(0,0,0);root.rotation.set(0,0,0)
 roll.rotation.set(0,0,0);roll.position.set(0,hipY,0)
 j.pivot.position.set(0,-(wolf?(hard?.946:.927):.95),0)
 for(const n of [j.pivot,j.pelvis,j.spine,j.chest,j.neck,j.head,...j.collars,...j.arms,...j.elbows,...j.twists,...j.wrists,
   ...j.legs,...j.knees,...j.ankles,...j.paws,...j.digits.map(d=>d.toe)])if(n)n.quaternion.identity()
 for(const {knuckle,middle,joint} of j.fingers){
  knuckle.rotation.set(.046,0,0);middle.rotation.set(.079,0,0);joint.rotation.set(.03,0,0)
 }
 actor.flexDigits?.()
 root.updateMatrixWorld(true)
 function node(pos,r,vx,vy,vz){
  const q={pos,old:pos.clone().addScaledVector(new V(vx,vy,vz),-step),r,ground:0}
  particles.push(q)
  return q
 }
 const vy=clamp(b.fallSpeed||0,-13,4)
 // Move the actual head joint, including the face, ears, hair and headgear.
 // The wolf neck still drives its shoulder skin.
 const head=!hard&&b.severed?node(new V(0,height+(wolf?2.16:1.78),wolf?-.45:0),
   wolf?.335:.17,sign*3.16,vy*.23+2.68,2.42):null
 if(head&&!wolf)separateNeck(j.operator)
 const pelvis=node(offset.clone(),wolf?.278:.207,.13*sign,vy+.73,.17)
 const chest=node(offset.clone().add(new V(0,length,0)),hard?.456:wolf?.367:.267,-.16*sign,vy+.05,3.64)
 if(!wolf){
  const item=j.elbows[1].getObjectByName('held-tool')
  if(item){
   const o=new T.Group();root.add(o);o.add(item)
   item.visible=true;item.rotation.set(0,0,0)
   item.position.set(0,.77*item.scale.y,item.scale.z*(b.slot===1?.77:1.04))
   const q=node(offset.clone().add(new V(.37,.1,-.28)),.094,1.88,vy+1.4,-1.6)
   debris.push({o,q,piece:-1,a:.47})
  }
 }
 if(torn>=0){
  // Same initial velocities on every client. Resolve pieces against the same surface as the ragdoll.
  for(let i=0;i<(b.rupture===2?10:3);i++){
   const piece=i+(b.rupture===2?0:4),o=scatter(root,piece)
   const a=i*2.4+sign*.75,speed=2.7+1.88*Math.abs(cos(7.28*i))
   const q=node(offset.clone().add(new V(.08*sin(a),.25,-.17)),[.135,.057,.11,.048][piece]??.045,
    speed*sin(a),vy+1.1+2.46*Math.abs(sin(5*a)),speed*cos(a)+1.4)
   debris.push({q,o,piece,a})
  }
 }
 // Anchors move with the torso. Each subsequent segment keeps its bind length.
 for(let i=0;i<2;i++){
  const s=i?1:-1
  for(const hand of [true,false]){
   const mount=hand?j.arms[i]:j.legs[i]
   const anchor={pos:mount.getWorldPosition(new V())}
   const relative=anchor.pos.clone();relative.y-=hipY
   anchor.pos.y+=height
   let chain={anchor,relative,side:s,hand,segments:[]}
   chains.push(chain)
   function segment(joint,bone,r,vx,vz){
    const last=chain.segments.at(-1)?.q||anchor
    const q=node(last.pos.clone().add(bone),r,s*vx,vy+.1,vz)
    chain.segments.push({joint,bone:bone.clone().normalize(),length:bone.length(),q})
   }
   if(hand){
    const open=s===sign?1.85:1.13
    segment(mount,j.elbows[i].position,hard?.21:.16,open,1.1)
    if(i===torn){
     const free=node(chain.segments[0].q.pos.clone(),wolf?.164:.08,s*4.85,vy+3.22,2.37)
     chain={anchor:free,detached:true,side:s,hand,segments:[]}
     chains.push(chain)
    }
    segment(j.elbows[i],wolf?j.wrists[i].position:new V(0,-.37,-.13),hard?.172:.122,open*1.49,s===sign?1.83:-.35)
    if(wolf){
     const mid=j.fingers[i*3+1],tip=mid.joint.localToWorld(mid.end.clone())
     const palm=j.wrists[i].worldToLocal(tip)
     segment(j.wrists[i],palm,.047,open*1.98,s===sign?.83:-.86)
    }
   }else{
    segment(mount,j.knees[i].position,.156,.41,-1.09)
    segment(j.knees[i],wolf?j.ankles[i].position:new V(0,-.39,-.035),hard?.191:.127,.88,-1.95)
    if(wolf&&!hard)segment(j.ankles[i],j.paws[i].position,.128,.87,-2.33)
   }
  }
 }
 root.rotation.y=yaw
 root.position.set(b.x,b.base,b.z)
 const neckZ=j.neck.position.z
 let frame=0,rested=false,settled=0,posed=-1
 const angle=new T.Quaternion()
 const groundAt=v=>{
  const x=b.x+cs*v.x+sn*v.z,z=b.z-sn*v.x+cs*v.z
  return Math.max(abs(x),abs(z))>extent-.17?Infinity:surface(x,z)-b.base
 }
 function floor(q){
  const gap=q.pos.y-q.ground-q.r
  if(gap<0)q.pos.y-=gap
 }
 function solve(){
  for(const q of particles){
   const a=q.pos,prev=q.old
   const contact=a.y<=q.ground+q.r+.002
   delta.subVectors(a,prev).multiplyScalar(contact?.71:.987)
   if(contact&&delta.y<0)delta.y*=-.12
   prev.copy(a);a.add(delta);a.y-=19.8*step*step
   const h=groundAt(a)
   if(h>a.y+.29&&h-q.ground>.42){a.x=prev.x;a.z=prev.z}
   else if(Number.isFinite(h))q.ground=h
   floor(q)
  }
  for(let i=0;i<6;i++){link(pelvis,chest,length,.32);floor(chest);floor(pelvis)}
  // Once supported, align the spine with the floor, independent of the
  // different hip and rib cage radii used during the fall.
  settled=smoothstep(frame*step-Math.sqrt(height/10),.54,1.19)
  const slope=clamp((chest.ground-pelvis.ground)/length,-.6,.6)
  const tilt=T.MathUtils.lerp(atan2(chest.pos.z-pelvis.pos.z,chest.pos.y-pelvis.pos.y),Math.acos(slope),settled)
  const lean=clamp((pelvis.pos.x-chest.pos.x)/length,-.22,.22)*(1-settled)
  if(wolf){
   j.chest.position.z=T.MathUtils.lerp(-.032,.019,settled)
   j.neck.position.z=T.MathUtils.lerp(neckZ,-.077,settled)
  }
  angle.setFromAxisAngle(xAxis,tilt).multiply(local.setFromAxisAngle(zAxis,lean))
  for(const c of chains){
   if(!c.detached)c.anchor.pos.copy(c.relative).applyQuaternion(angle).add(pelvis.pos)
   const points=c.segments
   for(let pass=0;pass<9;pass++){
    for(let k=0;k<points.length;k++){
     const {q,length:l}=points[k]
     const parent=k?points[k-1].q:c.anchor
     link(parent,q,l,k?.4:c.detached?.5:0)
     if(!k&&c.detached)floor(parent)
     // Avoid the chest and prevent the inner knee from crossing the other leg.
     const spread=c.hand?(wolf?.565:.45)+.048*k:.142+.06*k
     if(q.pos.x*c.side<spread)q.pos.x=c.side*spread
     floor(q)
    }
   }
  }
 }
 function pose(){
  roll.position.copy(pelvis.pos)
  roll.quaternion.copy(angle)
  const rest=smoothstep(frame*step,.23,.8)
  j.neck.rotation.set(-.36*rest+.51*settled,sign*(.91*rest+.32*settled),.14*rest)
  if(head){
   const joint=j.head
   world.copy(head.pos).applyQuaternion(root.quaternion).add(root.position)
   joint.position.copy(joint.parent.worldToLocal(world))
   joint.parent.getWorldQuaternion(basis).invert()
   const turn=Math.min(frame*step,.82)
   joint.rotation.set(turn*7.9,turn*3*sign,turn*1.92*sign)
   joint.quaternion.premultiply(root.quaternion).premultiply(basis)
  }
  if(j.jaw)j.jaw.rotation.x=-.19*rest
  j.ears.forEach((ear,i)=>ear.rotation.set(-.37*rest,0,(i?1:-1)*.22*rest))
  // Use the current parent frame for every swing. This keeps wrist rotations
  // independent of elbow roll and aligns the middle talon with its own tip.
  for(const {q,o,piece,a} of debris){
   o.position.copy(q.pos)
   const roll=min(frame/60,.74+Math.sqrt(height/10))
   const down=smoothstep(roll,.54,.74)
   o.rotation.set((1-down)*roll*11+(piece===3?down*1.55:0),a+roll*7,(1-down)*roll*8+(piece===0?down*.88:0))
  }
  for(const chain of chains){
   if(chain.detached){
    const joint=chain.segments[0].joint
    world.copy(chain.anchor.pos).applyQuaternion(root.quaternion).add(root.position)
    joint.position.copy(joint.parent.worldToLocal(world))
   }
   for(const {joint,bone,q} of chain.segments){
    joint.parent.getWorldQuaternion(basis).invert()
    joint.getWorldPosition(world)
    dir.copy(q.pos).applyQuaternion(root.quaternion).add(root.position).sub(world).applyQuaternion(basis)
    if(dir.lengthSq()>.00001)joint.quaternion.setFromUnitVectors(bone,dir.normalize())
   }
  }
 }
 return age=>{
  // The final pose still needs one full world update. Reuse the resulting
  // transforms until the body starts sinking, even when the camera moves.
  root.userData.fixedPose=rested&&age<9.5
  if(!rested){
   const n=Math.min(Math.ceil(age/step),Math.ceil((1.95+Math.sqrt(height/8))/step))
   while(frame<n){solve();frame++}
   if(frame!==posed){pose();posed=frame}
   rested=frame*step>=1.94+Math.sqrt(height/8)
  }
  root.position.y=b.base-1.67*smoothstep(age,9.5,10)
 }
}
