import {MathUtils as M,Vector3} from 'three'
import {cameraHit} from './collision.js'
import {terrace,extent,onDeck} from './terrain.js'
import {stations,ground} from './world.js'

// The trace includes the shoulder offset, so sliding along a wall on the
// camera side cannot put the near plane through a column or a corner.
function clearance(w,origin,arm,reach){
 const blocked=t=>{
  const x=origin.x+t*arm.x,y=origin.y+t*arm.y,z=origin.z+t*arm.z
  return Math.abs(x)>=extent-.28||Math.abs(z)>=extent-.28||cameraHit(w,x,y,z,stations)||
   y<=ground(w,x,z)+.19||y>=terrace-2.35&&y<=terrace+1.1&&onDeck(x*1.022,z*1.022)
 }
 const steps=Math.max(1,Math.ceil(arm.length()/.13))
 for(let i=1;i<=steps;i++){
  const t=i/steps
  if(blocked(t)){
   // The coarse step count changes at corners. Refine the first crossing
   // to millimetre precision so this never becomes camera vibration.
   let lo=(i-1)/steps,hi=t
   for(let k=0;k<6;k++){
    const mid=(lo+hi)*.5
    if(blocked(mid))hi=mid
    else lo=mid
   }
   return Math.max(.015,lo*reach-.21)
  }
 }
 return reach
}

export function chaseCamera(){
 const arm=new Vector3(),lastArm=new Vector3(),lastAim=new Vector3()
 const drift=new Vector3(),swing=new Vector3(),origin=new Vector3(),ray=new Vector3()
 let delay=0,ready=false,held=0,returnSpeed=0
 function reset(){ready=false;delay=0;returnSpeed=0}
 function follow(w,aim,direction,yaw,reach,shift,boom,dt){
  if(!reach){reset();return 0}
  arm.copy(direction).multiplyScalar(-reach)
  arm.x+=Math.cos(yaw)*shift;arm.z+=Math.sin(yaw)*shift
  const limit=clearance(w,aim,arm,reach)
  const cut=!ready||!boom||aim.distanceToSquared(lastAim)>12
  let target=limit
  if(!cut&&dt>.0001){
   // Anticipate travel and orbit before the actual ray is pinched. A second
   // short look-ahead catches thin obstacles. Never extrapolate a teleport.
   drift.subVectors(aim,lastAim).multiplyScalar(1/dt).clampLength(0,14)
   swing.subVectors(arm,lastArm).multiplyScalar(1/dt).clampLength(0,24)
   if(drift.lengthSq()+swing.lengthSq()>.34){
    for(const time of [.065,.14,.235]){
     origin.copy(aim).addScaledVector(drift,time)
     ray.copy(arm).addScaledVector(swing,time)
     const future=clearance(w,origin,ray,reach)
     target=Math.min(target,M.lerp(limit,future,time<.1?.92:time<.18?.65:.32))
    }
   }
  }
  lastAim.copy(aim);lastArm.copy(arm);ready=true
  if(cut){delay=0;returnSpeed=0;held=limit;return limit}
  // Keep the shortest recent contact even when the ray briefly clears a corner.
  if(limit<=held+.045&&limit<reach-.01){
   delay=.16
   held=Math.min(held,limit)
  }else if(delay>0)delay=Math.max(0,delay-dt)
  else held=limit
  target=Math.min(target,held)
  if(target<=boom+.02)returnSpeed=0
  else returnSpeed=Math.min(6.8,returnSpeed+24*dt)
  const eased=target<boom?M.damp(boom,target,15,dt):
   Math.min(boom+returnSpeed*dt,M.damp(boom,target,4.2,dt))
  return Math.min(limit,eased)
 }
 return {follow,reset}
}
