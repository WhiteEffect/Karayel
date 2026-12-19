import * as T from 'three'
import {roarPulse} from './stance.js'
import {bone} from './rig.js'

const {sin,cos,PI,hypot,abs,max,min,atan2,acos}=Math
const {clamp,lerp,damp,smoothstep}=T.MathUtils
const axisY=new T.Vector3(0,1,0)

// Two bends before the base of the hard talon. The talon stays rigid.
export function phalanx(wrist,x,y,z){
 const knuckle=bone(wrist,x,y,z),middle=bone(knuckle,0,-.061,-.016)
 return {knuckle,middle,joint:bone(middle,0,-.055,-.016)}
}

export function linkArms(j){
 j.grasp=[0,0]
 for(const [i,arm] of j.arms.entries()){
  const side=i?1:-1
  const collar=bone(arm.parent,side*.163,1.801,-.08)
  arm.position.sub(collar.position)
  collar.add(arm)
  j.collars.push(collar)
  // The forearm rolls about its actual elbow-to-wrist axis.
  const elbow=j.elbows[i],children=elbow.children.slice()
  const twist=bone(elbow)
  for(const child of children)twist.add(child)
  twist.userData.axis=j.wrists[i].position.clone().normalize()
  j.twists.push(twist)
 }
 for(const key of ['pelvis','spine','chest','neck','head','jaw'])if(j[key])j[key].name=key
 for(const key of ['collars','arms','elbows','twists','wrists','thumbs','legs','knees','ankles','paws','ears'])
  j[key].forEach((node,i)=>node.name=(i?'R.':'L.')+key)
 j.fingers.forEach(({knuckle,middle,joint},i)=>{
  const prefix=(i>2?'R.':'L.')+'finger.'+(i%3)+'.'
  knuckle.name=prefix+'base';middle.name=prefix+'middle';joint.name=prefix+'tip'
 })
 j.digits.forEach(({toe},i)=>toe.name='toe.'+i)
 j.tail.forEach((b,i)=>b.name='tail.'+i)
}

// Rigid parts sharing the same surface are drawn together per paw. Keep their
// transforms in the nearest wrist/foot space, even in the camera view.
export function groupDigits(j){
 const batches=[],links=[],spaces=new Map()
 // Every joint can support several meshes. Compose each wrist-to-joint
 // chain once per pose, in parent order, instead of once per painted part.
 function space(node,holder){
  if(node===holder)return null
  if(spaces.has(node))return spaces.get(node)
  const parent=space(node.parent,holder),matrix=new T.Matrix4()
  spaces.set(node,matrix)
  links.push({node,parent,matrix})
  return matrix
 }
 const color=new T.Color(),local=new T.Matrix4()
 for(const holder of [...j.wrists,...j.paws]){
  const groups=new Map()
  for(const start of holder.children){
   if(!start.isBone||!start.name.match(/finger|thumb|toe/))continue
   start.traverse(o=>{
    if(!o.isInstancedMesh)return
    const key=o.geometry.id+'-'+o.material.id
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(o)
   })
  }
  for(const items of groups.values()){
   if(items.length<2)continue
   const {geometry,material,receiveShadow,castShadow}=items[0]
   const result=new T.InstancedMesh(geometry,material,items.reduce((n,q)=>n+q.count,0))
   result.castShadow=castShadow;result.receiveShadow=receiveShadow
   // Only the individual digit transforms move inside this wrist/paw.
   result.matrixAutoUpdate=false
   result.frustumCulled=false;result.userData.flex=true;result.userData.rigid=true
   result.instanceMatrix.setUsage(T.DynamicDrawUsage)
   const parts=[]
   for(const item of items){
    for(let k=0;k<item.count;k++){
     item.getColorAt(k,color);result.setColorAt(parts.length,color)
     const transform=new T.Matrix4()
     item.getMatrixAt(k,transform)
     parts.push({mount:space(item.parent,holder),transform})
    }
    item.removeFromParent();item.dispose()
   }
   holder.add(result)
   batches.push({result,parts})
  }
 }
 return ()=>{
  for(const {node,parent,matrix} of links){
   node.updateMatrix()
   if(parent)matrix.multiplyMatrices(parent,node.matrix)
   else matrix.copy(node.matrix)
  }
  for(const {result,parts} of batches){
   for(let i=0;i<parts.length;i++){
    const {mount,transform}=parts[i]
    result.setMatrixAt(i,mount?local.multiplyMatrices(mount,transform):transform)
   }
   result.instanceMatrix.needsUpdate=true
  }
 }
}

// Bring the same wrist, thumb and finger pose into the first-person rig.
// Root placement remains camera-relative and is authored in art.js.
export function mirrorHands(elbows,hands){
 const pairs=[],buffers=[]
 function match(a,b){
  if(a.isBone)pairs.push([a,b])
  if(a.userData.flex)buffers.push([a.instanceMatrix,b.instanceMatrix])
  a.children.forEach((child,i)=>match(child,b.children[i]))
 }
 elbows.forEach((elbow,i)=>elbow.children.forEach((c,n)=>match(c,hands.children[i].children[n])))
 return ()=>{
  for(const [a,b] of pairs)b.quaternion.copy(a.quaternion)
  for(const [a,b] of buffers){b.array.set(a.array);b.needsUpdate=true}
 }
}

export function handMotion(j,p,t){
 const u=p.swing?clamp(1-p.swing/.36,0,1):0
 for(let i=0;i<2;i++){
  const s=i?1:-1
  const arc=p.hand===s?sin(PI*u):0
  const wall=p.climb?.5-.5*cos(p.climb*13+i*PI):0
  const gather=(p.castIce||p.aimIce)&&i?.44:0
  const grip=(p.shield||p.slam)?.94:p.shot?.24:p.dive?.035:p.climb?.31+.59*wall:
   p.gallop?.08:clamp(.12+.079*sin(3.2*t+.9*i)+gather-.28*arc-(p.roar?.32:0),-.22,.7)
  j.grasp[i]=grip
  j.thumbs[i].rotation.set(.16+.62*grip-.3*arc,-s*(.17+.55*grip),s*(.21*grip-.37*arc))
 }
}

// Split the authored large motions between anatomical pivots. Decouple the head
// and hands from trunk twist so the gaze and attack direction remain readable.
export function bodyMotion(j,kind){
 const {pelvis,chest,spine,neck,head,collars,arms,twists,paws,ankles,ears,root}=j
 const mechanical=kind===4
 const strength=mechanical?.49:kind===6?1.1:1
 const plant=footContact(j,mechanical)
 const drive=(p,t,dt,low,far)=>{
  const {phase=0,stride=0,turn=0}=root.userData
  const wall=p.climb?p.climb*13:0
  const f=p.dive?min(1,p.dive/p.diveSpan):0
  const roll=p.shot?1:sin(PI*f)
  const weight=p.landing?smoothstep(p.landing,0,.31):0
  const roar=roarPulse(p.roar)
  const wind=p.launch?smoothstep(1.38-p.launch,0,.24):0
  const casting=p.castIce?(.4-p.castIce):0
  const aim=p.aimIce?smoothstep(p.aimIce,0,.23):p.castIce?1-smoothstep(casting,.22,.4):0
  const toss=p.castIce?sin(PI*smoothstep(casting,0,.34)):0
  const u=p.swing?clamp(1-p.swing/.36,0,1):0
  const cut=sin(PI*smoothstep(u,.12,.76))
  const load=sin(PI*smoothstep(u,0,.26))
  const hit=(p.hand||1)*(cut-.52*load)
  const planted=!p.vy&&!p.climb&&!p.dive&&!p.slam&&!p.shot&&!p.launch
  const walk=planted?(1-low)*stride:0
  const rock=walk*sin(phase),step=walk*cos(phase)
  const air=planted?0:clamp((p.vy||0)/13,-1,1)
  const breath=(1-roll)*(1-low)*sin(t*2.67)
  const lateral=p.climb?cos(wall):0
  pelvis.rotation.set((-.12*weight+.07*low*cos(phase)-.06*roll)*strength,
   (.112*rock-.115*hit+.093*lateral)*strength,(-.069*step+.097*lateral-.05*turn)*strength)
  const x=spine.rotation.x,y=spine.rotation.y,z=spine.rotation.z
  spine.rotation.set(.67*x,.47*y,.61*z)
  chest.rotation.set(.33*x+strength*(.019*breath-.121*roll+.09*roar-.095*toss-.066*cut+.08*low*cos(phase-.3)),
   .53*y+strength*(.115*hit-.07*rock+.095*lateral-.085*turn),.39*z+strength*(.042*step+.047*hit))
  const nx=neck.rotation.x,ny=neck.rotation.y,nz=neck.rotation.z
  neck.rotation.set(.62*nx,.57*ny,.59*nz)
  head.rotation.set(.38*nx+.079*roar-.119*roll-.068*wind+.044*air-.018*breath,
   .43*ny-.086*hit+.067*rock-.078*lateral,.41*nz-.062*step-.041*turn)
  if(mechanical)j.jaw.rotation.x=-.25*roar-.16*weight-.055*cut
  for(let i=0;i<2;i++){
   const s=i?1:-1,active=p.hand===s
   const phaseI=phase+(p.gallop?i*1.13:i*PI)
   const wallReach=wall?sin(wall+i*PI):0
   const strike=active?cut-.64*load:-.33*cut
   const swing=clamp(arms[i].rotation.x,-1.1,2.7)
   const reach=strength*(.103*swing+.08*wallReach+.166*strike-.147*wind+.122*roll+.074*low*sin(phaseI))
   const shrug=strength*(.059+.099*roar+.095*roll+.21*wallReach+.145*strike+.16*aim*(i?1:.3)-.092*weight)
   collars[i].rotation.set(-.064*reach,s*reach,s*shrug,'YXZ')
   // Counter-rotation shares the shoulder load without straightening the elbow.
   arms[i].rotation.y-=s*reach*.48
   // Narrow builds need extra clearance when both claws fold in front of the ribs.
   const clearance=kind===6?.258:kind===2?.124:kind===3?.089:.038
   const closing=p.dive?smoothstep(f,.12,.46):roll
   arms[i].rotation.z+=s*(clearance*(closing+low)-shrug*.52)
   const pronation=.038*sin(t*3.05+i)+.14*rock*s+.19*roll-.21*wind+.23*wallReach+
    (active?.57*cut-.26*load:0)+(i?-.46*aim+.73*toss:.12*aim)+.17*low*cos(phaseI)
   twists[i].quaternion.setFromAxisAngle(twists[i].userData.axis,s*pronation*strength)
   const earTwitch=far?0:max(0,cos(2.55*t+i*1.1))**18*sin(17*t+i)*.147
   ears[i].rotation.set(strength*(-.48*roar-.22*roll-.26*wind-.24*low-.11*walk+.066*sin(phaseI)*walk+earTwitch),
    .27*turn+s*.093*breath,s*strength*(.19*roar+.12*roll-.08*aim+.049*step))
   const lift=max(0,cos(phaseI))*walk
   const bend=clamp(-.36*ankles[i].rotation.x,-.42,.32)
   paws[i].rotation.set(bend+.28*lift-.24*air-.28*roll+.14*weight+(p.climb?.38-.25*wallReach:0),
    -s*(mechanical?.075:.163)+.075*turn,s*(.055*lift+.042*lateral))
  }
  for(const {toe,s,j:lane} of j.digits){
   const a=phase+(s>0?(p.gallop?1.13:PI):0)
   const pad=max(0,-cos(a))*(walk+low)
   const push=max(0,-sin(a))*pad
   const cling=wall?.5+.5*sin(wall+(s>0?PI:0)):0
   toe.rotation.set(strength*(.08*pad+.28*push-.24*roll-.15*air+.2*weight-.41*cling+.031*lane*step),
    lane*(.045+.077*pad+.075*weight-.044*roll),lane*.041*pad)
  }
 }
 drive.contact=plant
 return drive
}

// Place each hind paw independently. Use world-space contact points on the
// support beat, then solve the knee angle and hip swing in pelvis space.
function footContact(j,steel){
 const {root,legs,knees,ankles,paws}=j
 const feet=legs.map((leg,i)=>{
  const a=knees[i].position,b=ankles[i].position
  return {x:0,z:0,held:false,slope:0,offset:0,depth:steel?.197:.177,
   upper:hypot(a.y,a.z),lower:hypot(b.y,b.z),side:a.x+b.x,
   rest:atan2(-a.z,-a.y)-atan2(-b.z,-b.y)}
 })
 const anklePoint=new T.Vector3(),goal=new T.Vector3(),tip=new T.Vector3(),reach=new T.Vector3()
 const worldToHips=new T.Matrix4(),scale=new T.Vector3()
 const rotation=new T.Quaternion(),base=new T.Quaternion(),solution=new T.Quaternion()
 const oldHip=new T.Quaternion(),oldAnkle=new T.Quaternion()
 const pitch=new T.Quaternion(),xAxis=new T.Vector3(1,0,0)
 return (p,dt,sample)=>{
  const {phase=0,stride=0}=root.userData
  if(p.dead||p.vy||p.climb||p.gallop||p.launch||p.shot||p.dive||p.slam||p.roll){
   for(const f of feet){f.held=false;f.offset=f.slope=0}
   return
  }
  const yaw=root.rotation.y
  const dx=-sin(yaw),dz=-cos(yaw)
  let support=null
  for(let i=0;i<2;i++){
   const foot=feet[i],hip=legs[i],knee=knees[i],ankle=ankles[i],paw=paws[i]
   const cycle=phase+i*PI
   const stance=1-smoothstep(max(0,cos(cycle))*stride,0,.61)
   if(stance<.001){foot.held=false;continue}
   // Both legs move relative to the same pelvis. Resolve its ancestors and
   // inverse once per pose, even when both paws are planted on a slope.
   if(support!==hip.parent){
    support=hip.parent
    support.updateWorldMatrix(true,false)
    worldToHips.copy(support.matrixWorld).invert()
   }
   hip.updateWorldMatrix(false,false)
   knee.updateWorldMatrix(false,false)
   ankle.updateWorldMatrix(false,false)
   anklePoint.setFromMatrixPosition(ankle.matrixWorld)
   if(!foot.held||!p.run||stride<.35||dt>.1){
    foot.x=anklePoint.x;foot.z=anklePoint.z
    foot.held=!!p.run&&stance>.75
   }
   // Break stance locks after an abrupt turn, a knockback or a teleport.
   const error=hypot(foot.x-anklePoint.x,foot.z-anklePoint.z)
   const lock=foot.held?.74*(1-smoothstep(error,.115,.33)):0
   if(error>.33)foot.held=false
   const x=lerp(anklePoint.x,foot.x,lock),z=lerp(anklePoint.z,foot.z,lock)
   const near=sample?sample(x,z,p.y)-p.y:0
   const far=sample?sample(x+dx*.39,z+dz*.39,p.y)-p.y:0
   const level=abs(near)<.34?near:0
   const slope=abs(far-level)<.19?atan2(far-level,.39):0
   foot.offset=dt?damp(foot.offset,level,35,dt):level
   foot.slope=dt?damp(foot.slope,slope,32,dt):slope
   base.setFromAxisAngle(axisY,yaw).multiply(pitch.setFromAxisAngle(xAxis,foot.slope))
   tip.copy(paw.position).applyQuaternion(base)
   goal.set(x,root.position.y+foot.offset+foot.depth-tip.y+foot.slope*.151,z)
   goal.applyMatrix4(worldToHips).sub(hip.position)
   const {upper:a,lower:b,side,rest}=foot
   const open=(goal.lengthSq()-side*side-a*a-b*b)/(2*a*b)
   const original=knee.rotation.x
   knee.rotation.x=rest-acos(clamp(open,-.92,.988))
   reach.copy(ankle.position).applyQuaternion(knee.quaternion).add(knee.position).applyQuaternion(hip.quaternion)
   oldHip.copy(hip.quaternion)
   solution.setFromUnitVectors(reach.normalize(),goal.normalize()).multiply(oldHip)
   hip.quaternion.slerp(solution,stance)
   knee.rotation.x=lerp(original,knee.rotation.x,stance)
   oldAnkle.copy(ankle.quaternion)
   hip.updateWorldMatrix(false,false)
   knee.updateWorldMatrix(false,false)
   knee.matrixWorld.decompose(anklePoint,rotation,scale)
   solution.copy(rotation).invert().multiply(base)
   ankle.quaternion.copy(oldAnkle).slerp(solution,stance)
   paw.rotation.x*=1-stance
   paw.rotation.z*=1-stance
  }
 }
}
