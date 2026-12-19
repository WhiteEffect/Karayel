import {MathUtils as M} from 'three'

// Keep the direction used for hits and the view in agreement. Only a small
// part of each mouse delta travels into the next frame. Never lose a turn.
export function lookFilter(){
 let trailX=0,trailY=0
 function push(x,y){
  trailX+=x;trailY+=y
 }
 function take(dt,immediate=false){
  const decay=immediate?0:.72*Math.exp(-dt*30)
  const x=trailX,y=trailY
  trailX=M.clamp(x*decay,-.056,.056)
  trailY=M.clamp(y*decay,-.04,.04)
  if(Math.abs(trailX)<.00003)trailX=0
  if(Math.abs(trailY)<.00003)trailY=0
  return [x-trailX,y-trailY]
 }
 return {push,take,reset(){trailX=trailY=0}}
}

// Analytical critically damped spring. Match the same turn at 30 or 165 Hz.
export function lensMotion(){
 let velocity=0
 return (value,target,dt,speed)=>{
  if(!speed){velocity=0;return target}
  const decay=Math.exp(-speed*dt),gap=value-target,j=velocity+gap*speed
  velocity=(velocity-speed*j*dt)*decay
  return target+(gap+j*dt)*decay
 }
}

// Three cuts per hand. The long talons carry a wider arc, with a shorter
// wrist flick on the electric and ice claws. Time is the actual attack clock.
export function clawStroke(p,phase){
 const cut=((p.swipe||0)+[0,2,0,1,2,1,0,2,1][p.claw||0])%3
 const quick=p.claw===3||p.claw===1
 const u=M.clamp(phase,0,1),prep=M.smoothstep(u,0,.19),slice=M.smoothstep(u,.16,quick?.42:.54)
 const release=1-M.smoothstep(u,.55,1),pull=(prep-slice)*release,strike=slice*release
 const crest=Math.sin(Math.PI*M.smoothstep(u,.1,.61))
 const weight=1+(p.claw===4||p.claw===6||p.claw===2?.12:0)
 const reach=(.10*strike+.08*crest)*weight
 const open=crest+.48*pull
 if(cut===0)return {across:.41*strike-.09*pull,up:.17*pull+.20*crest-.058*strike,reach,yaw:.43*strike-.18*pull,lift:.14*pull-.21*strike,bank:-.88*strike+.28*pull,open}
 if(cut===1)return {across:.26*strike-.13*pull,up:-.089*pull+.31*strike,reach:reach*.72,yaw:.39*strike-.17*pull,lift:.24*strike-.17*pull,bank:.71*strike-.19*pull,open}
 return {across:.49*strike-.04*pull,up:.046*pull+.074*crest+.043*strike,reach:reach*.55,yaw:.77*strike-.23*pull,lift:.061*crest,bank:-.39*strike-.48*crest,open}
}