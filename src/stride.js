import {crouchDrop} from './stance.js'
import {MathUtils,Quaternion} from 'three'
const {sin,cos,PI,hypot,atan2,acos,abs}=Math
const {clamp,damp,smoothstep}=MathUtils
const cycle=2*PI
// The knee sits just in front of the hip and the ankle is under the heel.
// Solve in the thigh's swing plane, then undo the chain rotation at the boot.
const upper=hypot(.484,.016),lower=hypot(.361,.024)
const thighRest=atan2(.016,.484),shinRest=atan2(-.024,.361)
function placeBoot(leg,knee,boot,pivot,chain,x,down,forward,yaw,toe,pitch){
 const angle=pivot.rotation.y+yaw
 const lateral=x*cos(angle)+forward*sin(angle)
 const reach=forward*cos(angle)-x*sin(angle)
 const fall=hypot(lateral,down),length=clamp(hypot(fall,reach),.22,upper+lower-.0003)
 const thigh=atan2(reach,fall)+acos(clamp((upper*upper+length*length-lower*lower)/(2*length*upper),-1,1))
 const flex=acos(clamp((length*length-upper*upper-lower*lower)/(2*upper*lower),-1,1))
 leg.rotation.set(thigh-thighRest,yaw,atan2(lateral,down),'YZX')
 knee.rotation.set(thighRest-shinRest-flex,0,0)
 chain.copy(pivot.quaternion).multiply(leg.quaternion).multiply(knee.quaternion).invert()
 boot.rotation.set(pitch,toe,0,'YXZ')
 boot.quaternion.premultiply(chain)
}

export function humanStride(j,p){
 const {root,pivot,spine,neck,arms,elbows,wrists,collars,legs,knees,ankles}=j
 const chain=new Quaternion(),data=root.userData
 let phase=0,weight=0,sprint=0,forward=0,side=0,look=0,turn=0,heading=p.yaw||0
 let air=0,landing=0,fall=0,velocity=0,lastX,lastZ
 const ground=[0,0]
 return (p,t,dt,first,low,floorAt)=>{
  const yaw=p.yaw||0,delta=atan2(sin(yaw-heading),cos(yaw-heading))
  heading=first||!dt||p.swing?yaw:yaw-clamp(delta*Math.exp(-14*dt),-.62,.62)
  root.rotation.y=-heading
  turn=damp(turn,clamp(delta*1.9,-1,1),11,dt)
  look=damp(look,clamp(p.pitch||0,-1.1,1.26),15,dt)
  const moving=p.run&&!p.vy&&!p.dance
  const dx=p.strafe||0,dz=p.forward??(moving?1:0),norm=Math.max(1,hypot(dx,dz))
  const travel=lastX==null||!dt?0:hypot(root.position.x-lastX,root.position.z-lastZ)/dt
  lastX=root.position.x;lastZ=root.position.z
  const nominal=(p.sprint?7.29:5.4)*(p.haste?1.6:1)*(p.legHit?.72:1)
  // Discard teleports and network correction spikes when estimating stride length.
  const speed=travel>.1&&travel<nominal*1.55?travel:nominal
  velocity=damp(velocity,moving?speed:0,13,dt)
  weight=damp(weight,moving?1:0,moving?15:18,dt)
  sprint=damp(sprint,moving&&p.sprint?1:0,10,dt)
  forward=damp(forward,moving?dz/norm:0,16,dt)
  side=damp(side,moving?dx/norm:0,16,dt)
  const cadence=(10.75+2.45*sprint)*clamp(1+(velocity-5.4-1.89*sprint)*.057,.76,1.31)
  if(weight>.002)phase+=dt*cadence*(moving?1:weight)*(1+.16*(p.legHit||0)*sin(phase))
  data.step=Math.floor(phase/PI);data.phase=phase;data.stride=weight;data.turn=turn
  if(fall< -4&&!p.vy)landing=.25
  fall=p.vy||0
  landing=Math.max(0,landing-dt)
  const absorb=sin(PI*landing/.25)
  air=damp(air,p.vy?1:0,16,dt)
  const breath=sin(t*2.67+(p.hero||0)),idle=(1-weight)*(1-air)
  const beat=cos(phase-.41),load=cos(phase-.77)*weight
  const push=cos(phase*2-1.4)*weight
  const attack=sin(PI*clamp((p.swing||0)/(p.slot?.36:.315),0,1))
  const twist=-beat*forward*(.146+.046*sprint)-.48*side
  const drop=.034+crouchDrop(p)+.055*weight+.035*push+.144*absorb-.006*breath*idle
  const shift=-.029*idle-.05*load+.024*side
  pivot.position.x=shift;pivot.position.y-=drop
  pivot.rotation.y+=twist
  const lean=.31*(p.crouch||0)+(.12+.134*sprint)*Math.max(-.32,forward)+.28*absorb
  spine.rotation.x+=-.34*look-lean-.032*push+.023*breath*idle
  spine.rotation.y+=-.44*turn-.96*twist+.132*beat*forward
  spine.rotation.z+=-.11*side-.073*turn+.056*load+.032*idle
  neck.rotation.set(-.58*look+.8*lean+.028*push+.01*breath,
    -.48*turn-.115*beat*forward,-.84*spine.rotation.z)

  const stance=.288-.044*sprint
  const span=clamp(velocity*PI*stance/cadence,.23,.486)
  const main=j.toolSide
  for(let i=0;i<2;i++){
   const sign=i?1:-1,u=((phase+i*PI)%cycle)/cycle
   const support=u/stance,recover=clamp((u-stance)/(1-stance),0,1)
   // Stance moves back at ground speed. The heel folds up behind the knee
   // before the shin swings through and the toe rises for the next contact.
   const sweep=u<stance?1-2*support:-cos(PI*recover)-.265*sin(cycle*recover)-.084*sin(2*cycle*recover)
   const lift=sin(PI*recover)
   const up=lift*lift*(.21+.19*sprint)*(1+.65*cos(PI*recover))
   const heel=.15*(1-smoothstep(support,0,.24)+smoothstep(recover,.63,.92))
   const toe=.36*smoothstep(support,.64,1)*(1-smoothstep(recover,.23,.71))
   const pitch=(heel-toe-.7*lift*(1-smoothstep(recover,.25,.76)))*weight*(1-.76*abs(side))*(forward<0?-.42:1)
   const sole=Math.max(.105*sin(pitch),-.215*sin(pitch),0)
   const hip=legs[i].position.x
   // Give the boots an opposing pendulum arc, preserving heel contact
   // during the support part of each stride.
   const stride=span*(.52*sweep+.58*cos(phase+i*PI+PI*(.5-stance)))
   // Keep two separate foot lanes when shuffling sideways.
   const shuffle=side*(.132*sweep)
   const x=hip+sign*(.045*idle+.012*weight+.041*lift*weight+.103*abs(side))+shuffle
   const z=stride*forward+.035*idle*sign+.065*sign*turn+.088*sign*side+air*(i?-.24:.33)
   let level=0
   if(floorAt&&air<.01&&!first){
    const wx=p.x+x*cos(heading)+z*sin(heading),wz=p.z+x*sin(heading)-z*cos(heading)
    const h=floorAt(wx,wz,p.y)-p.y
    if(abs(h)<.29)level=h
   }
   ground[i]=damp(ground[i],level,25,dt)
   const height=.105+sole+up*weight+air*(i?.31:.165)+ground[i]
   placeBoot(legs[i],knees[i],ankles[i],pivot,chain,
    x-shift-hip*cos(pivot.rotation.y),.95-drop-height,z-hip*sin(pivot.rotation.y),
    -sign*.079-.13*side,-sign*.107-.43*side,pitch-air*(i?.53:.2))

   const tool=i===main,free=tool?1-attack:1
   const swing=sign*cos(phase-.52)*forward
   const pump=sign*sin(phase-.45)*weight
   const elbow=elbows[i],arm=arms[i],wrist=wrists[i],collar=collars[i]
   collar.rotation.set(0,-.09*beat*forward,sign*(.052*push+.019*breath+.085*air))
   arm.rotation.x+=free*((tool?.30:.57+.2*sprint)*swing-.12*weight+.042*breath*idle+.16*absorb)
   arm.rotation.z+=free*(sign*(.083*weight+.088*air+.048*pump)+.13*side)
   arm.rotation.y+=free*(-.14*turn+.095*side-sign*.13*Math.max(0,swing))
   elbow.rotation.x+=free*((tool?.17:.26+.34*sprint)*weight+.13*swing+.094*pump+.095*air)
   wrist.rotation.set(free*(.115*pump-.068*swing-.045*idle),sign*.05*weight,free*sign*(.08*swing+.053*push))
  }
  if(j.ponytail)j.ponytail.rotation.set(-.15-.31*weight+.075*push+.128*idle*cos(t*4)-.22*attack-clamp(fall*.024,-.4,.36),0,.195*load+.058*sin(t*3.1))
 }
}
