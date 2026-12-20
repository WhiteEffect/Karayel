import {crouchDrop} from './stance.js'
import {humanStride} from './stride.js'
import {MathUtils as M} from 'three'
import {builds,skeletons,reachHock} from './rig.js'
const {sin,cos,PI}=Math
const delta=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
export function gait(j,p){
 if(!p.wolf)return humanStride(j,p)
 const {root,spine,neck,legs,elbows,knees,pivot,arms,ankles}=j
 let heading=p.yaw,phase=0,gallopPhase=0,stride=0,side=0,drive=0,turn=0,air=0,vertical=0,look=0
 return (p,t,dt,first,low)=>{
  const {damp,clamp}=M
  const planted=!p.vy&&!p.roll&&!p.climb&&!p.dive&&!p.launch&&!p.gallop
  const free=planted&&!first
  const yaw=p.shot?p.shotYaw:p.roll?p.rollYaw:p.dive?p.diveYaw:p.climb?p.wallYaw:p.yaw
  const error=delta(yaw,heading)
  turn=damp(turn,free?clamp(error*2.1,-1,1):0,12,dt)
  heading=free&&dt&&!p.swing?yaw-clamp(error*Math.exp(-10*dt),-.79,.79):yaw
  root.rotation.y=-heading
  const strafe=p.strafe||0,forward=p.forward||0
  const norm=Math.max(1,Math.hypot(strafe,forward))
  side=damp(side,free&&p.run?strafe/norm:0,12,dt)
  drive=damp(drive,planted&&p.run?forward/norm:0,14,dt)
  stride=damp(stride,planted&&p.run?1:Math.abs(turn)*.5,15,dt)
  const tempo=builds[p.kind].tempo
  const limp=p.legHit&&planted?1-.12*stride+.23*p.legHit*sin(phase)*stride:1
  phase+=dt*limp*(p.pacing?.61:p.crouch?.72:1)*(p.haste?1.34:1)*(p.sprint?14.1:10.75)*tempo
  if(p.gallop)gallopPhase+=dt*15.6*tempo*(p.pacing?.55:1)*(forward<0?-1:1)
  else if(low<.001)gallopPhase=phase
  root.userData.gallopPhase=gallopPhase
  const contactPhase=p.gallop?gallopPhase:phase
  root.userData.step=Math.floor((contactPhase-PI*.5)/PI)
  root.userData.phase=contactPhase;root.userData.stride=stride;root.userData.turn=turn
  const walk=sin(phase)*stride,pace=p.sprint?1.18:1
  const moving=Math.min(1,stride+Math.abs(turn)*.17)
  look=damp(look,clamp(p.pitch||0,-1.05,1.28),12,dt)
  const cushion=p.cushion&&!p.vy&&!p.gallop?M.smoothstep(.32-p.cushion,0,.075)*M.smoothstep(p.cushion,0,.245)*(p.compression??1):0
  const brake=p.braking?M.smoothstep(-vertical,0,.25):0
  air=damp(air,!planted&&p.vy&&!p.roll&&!p.climb&&!p.gallop?1:0,15,dt)
  vertical=damp(vertical,clamp((p.vy||0)*.08,-1,1),9,dt)
  const inhale=sin(2.67*t),body=1-low
  spine.rotation.set(0,0,0);neck.rotation.set(0,0,0)
  pivot.position.x=0
  legs.forEach(l=>{l.rotation.z=0;l.rotation.y=0})
  ankles.forEach(a=>a.rotation.set(0,0,0))
  if(p.slam||p.shot||p.roll||p.climb||p.dive||p.launch||p.howl||p.landing)return
  // Transfer weight onto the lead foot, plant it and turn the other heel.
  // Use the existing hock solver for contact instead of sliding the whole rig.
  const strike=p.swing&&planted?clamp(1-p.swing/.36,0,1):0
  const load=sin(PI*clamp(strike/.46,0,1)),push=sin(PI*clamp((strike-.23)/.77,0,1))
  const hand=p.hand||1
  const changing=p.swap>.55?sin(PI*(1-p.swap)/.45):0
  spine.rotation.set(body*(-.32*(p.crouch||0)-.36*look-.245*drive*pace-.39*cushion-.23*changing+.035*inhale-.032*moving*cos(phase*2)),
      body*(-.38*walk-.61*turn+.17*side),body*(-.07*side-.083*turn+.026*walk))
  pivot.position.x=body*(.061*walk+hand*(.066*load-.086*push))
  pivot.position.y+=body*(-.095*load-.044*push-crouchDrop(p)+.013*inhale-.28*cushion-.065*moving-.056*stride*cos(phase*2)-.118*changing)
  pivot.rotation.y+=body*(.19*walk-.29*side)
  neck.rotation.set(.27*(p.crouch||0)-.47*look+.182*drive+.042*inhale+.107*vertical+.26*cushion,-.49*turn+.2*walk-.05*side,-.066*turn)
  for(let i=0;i<2;i++){
   const s=i?1:-1,beat=phase+i*PI,lift=Math.max(0,cos(beat))*moving
   const lead=s===hand,plant=lead?push:load
   const advance=sin(beat)*drive*pace*1.13+(lead?.43*push:-.21*load)
   legs[i].rotation.y=s*(.13*load+.23*push)
   const falling=M.smoothstep(-vertical,.32,1)
   const fold=lift*(p.sprint?1.07:.83)+.48*cushion+air*((i?.43:.95)-falling*(i?.17:.35))+.45*changing
   legs[i].rotation.x=body*(advance*.63+fold*.53+air*(i?-.34+.42*falling:.53-.32*falling)+.15*turn*s)
   legs[i].rotation.z=body*(s*.065*plant-sin(beat)*side*.55+.10*lift*s)
   if(knees[i])knees[i].rotation.x=-fold
   {
    // Keep the planted paw low as the other ankle passes under the hip.
    const plan=skeletons[p.kind]
    const flex=plan.upper+plan.lower+pivot.position.y+1-lift*(p.sprint?.32:.229)-(lead?.091*load:.063*push)
    const reach=plan.forward-plan.back+(p.sprint?.44:.378)*advance+s*.088*cushion
    const [thigh,knee]=reachHock(plan,flex,reach)
    const contact=body*(1-air)
    legs[i].rotation.x=M.lerp(legs[i].rotation.x,thigh,contact)
    knees[i].rotation.x=M.lerp(knees[i].rotation.x,knee,contact)
    ankles[i].rotation.x=-(legs[i].rotation.x+knees[i].rotation.x)*(1-.5*air)-lift*.45-.29*air+.16*falling*air
    ankles[i].rotation.y=s*(.07+.14*lift)
   }
   arms[i].rotation.x-=body*look*.37
   arms[i].rotation.y-=body*.24*turn
   elbows[i].rotation.x+=body*(.14*look+.085*sin(t*3+s))
   if(p.swing)continue
   arms[i].rotation.z+=s*(.71*brake+.2*cushion)
   arms[i].rotation.x+=.41*cushion-.19*brake
   elbows[i].rotation.x+=.32*cushion+.23*brake
   arms[i].rotation.x+=body*(-advance*.54-(.085+.23*falling)*air+.33*changing+.046*sin(t*2.67+s*.7))
   arms[i].rotation.z+=body*(s*(.072*air+.088*lift+.019*inhale)+.14*side+.16*turn)
   elbows[i].rotation.x+=body*(.27*moving+.21*Math.max(0,-advance)+.22*air+.048*inhale)
  }
 }
}
