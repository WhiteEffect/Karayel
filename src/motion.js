import {roarSeconds,roarPulse} from './stance.js'
import * as T from 'three'
import {healTime} from './recovery.js'
import {flight,pigment,talons} from './gear.js'
import {builds,reachHock,skeletons} from './rig.js'

const {sin,cos,PI}=Math
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const mix=T.MathUtils.lerp
// Three tapered streaks, swept outwards to inwards by the attacking paw.
function ribbonGeometry(){
 const xyz=[],uv=[],lane=[],tri=[]
 for(let j=-1;j<=1;j++)for(let n=0;n<=36;n++){
  const t=n/36,x=2.04-3.88*t,y=2.48-1.94*t+.39*sin(PI*t)+j*.181,z=-.36-1.57*sin(PI*t*.91)-j*.08
  const b=xyz.length/3
  for(let side of [-1,1]){
   const w=side*.171*sin(PI*t)
   xyz.push(x-w*.44,y+w,z)
   uv.push(t,side);lane.push(j)
  }
  if(n)tri.push(b-2,b-1,b,b,b-1,b+1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('lane',new T.Float32BufferAttribute(lane,1))
 geo.setIndex(tri)
 return geo
}
const ribbon=ribbonGeometry()
export function slash(parent,claw,eye){
 const mat=new T.ShaderMaterial({
  uniforms:{edge:{value:new T.Color(talons[claw].color)},phase:{value:0},kind:{value:claw},time:{value:0},closeView:{value:0}},
  transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'attribute float lane;varying float row;varying vec2 v; void main(){row=lane;v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;varying float row; uniform vec3 edge; uniform float phase,kind,time,closeView;
  float noise1(float x){
   vec2 q=floor(x)+vec2(0.,1.);
   vec2 z=fract(sin(q*17.17+row*8.213+floor(time*26.))*2415.53);
   return mix(z.x,z.y,fract(x))-.5;
  }
  void main(){
   float d=abs(v.y);
   float head=smoothstep(0.,.08,phase-v.x);
   float tail=1.-smoothstep(.18,1.06,phase-v.x);
   float core=1.-smoothstep(.015,.165,d);
   float glow=pow(1.-d,2.);
   float mask=head*tail*(1.-smoothstep(.82,1.,d))*mix(1.,.39*(1.-smoothstep(.18,.63,d)),closeView);
   if(kind==3.||kind==7.){
    float x=v.x*33.;
    float wire=kind==3.?noise1(x)*1.07+.41*noise1(x*2.7):.38*sin(x*.8+row+time*19.);
    float r=abs(v.y-wire);
    float branch=abs(v.y-wire*.5-noise1(x*.58)*1.42);
    float bolt=exp(-23.*r)+.42*exp(-29.*branch);
    gl_FragColor=vec4(edge*(.92+1.76*exp(-4.*r))+vec3(.76)*bolt,mask*(.19*glow+2.18*bolt+.49*exp(-6.*r)));
   }else if(kind==2.||kind==6.||kind==8.){
    float f=v.y-.21*noise1(v.x*26.);
    float flame=1.-smoothstep(.01,.84,abs(f)+.35*noise1(v.x*60.-f*.8)-.14*f);
    vec3 hot=kind==8.?vec3(.86,1.,.15):vec3(1.,.72,.14);
    gl_FragColor=vec4(mix(edge,hot,core)*1.54,mask*(flame*.65+core*.61));
   }else{
    gl_FragColor=vec4(edge*1.85+core*.85,mask*(.68*glow+.42*core));
   }
  }`
 })
 const arc=new T.Mesh(ribbon,mat)
 arc.userData.preload=true
 arc.visible=false;arc.renderOrder=3;arc.userData.dynamicMaterial=true;parent.add(arc)
 return (u,side,first,pitch,finisher,t)=>{
  arc.visible=u>.075&&u<.96&&!(first&&claw===0)
  if(!arc.visible)return
  mat.uniforms.time.value=t
  mat.uniforms.closeView.value=first?1:0
  pigment(claw,t,mat.uniforms.edge.value)
  mat.uniforms.phase.value=(u-.075)*2.29
  arc.scale.set(side*(first?.42:1.03),first?.38:1,first?.79:1)
  arc.rotation.x=first?-pitch:0
  arc.rotation.z=finisher?side*-.58:side<0?-.24:0
  if(finisher)arc.scale.y*=.78
  arc.position.set(sin(arc.rotation.z)*1.52*arc.scale.y+(first?side*.19:0),first?eye-.8*cos(pitch):.22,first?.8*sin(pitch)-.15:0)
 }
}

// Phase offsets give a four-beat gallop, with a gathered and a flying phase.
// Solve the elbows and rear knees from the reaching distance and shoulder height.
export function poseRunner(parts,t,amount,kind=3){
 if(amount<.0001)return
 const {pivot,arms,legs,elbows,knees,neck,spine,ankles}=parts
 const phase=parts.root?.userData.gallopPhase??t*15.6*builds[kind].tempo,arc=sin(phase),gather=cos(phase)
 const plan=skeletons[kind],tilt=1.24+.105*arc,hip=.763+.086*sin(phase-.56)+plan.heel*.33
 pivot.rotation.x=mix(pivot.rotation.x,-tilt,amount)
 pivot.rotation.y*=1-amount
 pivot.rotation.z=.054*gather*amount
 pivot.position.y=mix(pivot.position.y,hip-1-.927*cos(tilt)-.027*sin(tilt),amount)
 pivot.position.z=amount*(.49+.927*sin(tilt)-.027*cos(tilt))
 spine.rotation.set(amount*(.127*arc-.157*gather),amount*.088*sin(phase-.6),amount*.062*gather)
 neck.rotation.set(amount*(tilt-.19)-spine.rotation.x,amount*.08*sin(phase),0)
 for(let i=0;i<2;i++){
  const cycle=phase+i*1.13
  const reach=.19+.66*sin(cycle)
  const height=hip+.955*cos(tilt-spine.rotation.x)-.19*sin(tilt)
  const drop=Math.max(.25,height-.205-.265*Math.max(0,cos(cycle)))
  const bend=Math.acos(T.MathUtils.clamp((drop*drop+reach*reach-.552**2-.467**2)/(2*.552*.467),-.96,.99))
  const shoulder=tilt-spine.rotation.x+Math.atan2(reach,drop)-Math.atan2(.467*sin(bend),.552+.467*cos(bend))+.17
  const arm=arms[i],fore=elbows[i]
  arm.rotation.x=mix(arm.rotation.x,shoulder,amount)
  arm.rotation.z=mix(arm.rotation.z,(i?-.208:.208),amount)
  fore.rotation.x=mix(fore.rotation.x,bend-.34,amount)
  const rear=cycle+2.98,lift=Math.max(0,cos(rear))
  const flex=hip-.152-.19*lift-plan.heel*.78
  const kick=-.077+.63*sin(rear)
  const [thigh,knee]=reachHock(plan,flex,kick)
  legs[i].rotation.x=mix(legs[i].rotation.x,tilt+thigh,amount)
  legs[i].rotation.z=(i?-.115:.115)*amount
  knees[i].rotation.x=mix(knees[i].rotation.x,knee,amount)
  ankles[i].rotation.x=amount*(-knee-thigh-.34-.67*lift+.16*sin(rear))
 }
}

// Local origin is at the hips. Lean across the leading shoulder before
// rotating, fold the legs on different beats and absorb the landing.
export function poseMoves(j,roll,p,t){
 const {arms,legs,elbows,knees,pivot,neck,ankles,spine}=j
 function brace(i){
  const s=i?1:-1
  arms[i].rotation.set(-.5,-s*.62,s*.36,'YXZ')
  elbows[i].rotation.set(1.53,0,s*.15)
 }
 if(p.shot){
  const f=1-p.shot/flight.seconds
  roll.rotation.set(-2*PI*flight.turns*f,0,0)
  roll.position.y=1.09
  pivot.rotation.set(-.88,0,0);pivot.position.set(0,-.86,.89)
  spine.rotation.set(-.63,0,0);neck.rotation.set(-.93,0,0)
  for(let i=0;i<2;i++){
   brace(i)
   legs[i].rotation.set(2.51,0,(i?1:-1)*.12);knees[i].rotation.x=-2.21
   ankles[i].rotation.x=-.88
  }
  return
 }
 if(p.aimIce||p.castIce){
  const v=p.castIce?.4-p.castIce:0
  const wind=p.castIce?1:ease(p.aimIce,0,.24)
  const fire=ease(v,.035,.165),relax=1-ease(v,.2,.4)
  const a=wind*relax,tilt=p.castIce?p.icePitch:p.pitch
  spine.rotation.set(-.24*tilt-.24*fire*a,(.46-.83*fire)*a,.08*a)
  neck.rotation.set(-.53*tilt,-spine.rotation.y,0)
  pivot.rotation.y+=.2*a*(1-1.6*fire)
  arms[1].rotation.set((1.03+.76*fire-.61*tilt)*a,(-.83+1.45*fire)*a,.29*a,'YXZ')
  elbows[1].rotation.set((1.78-1.68*fire)*a,.15*a,0)
  arms[0].rotation.set((1.59-.94*fire-.64*tilt)*a,-.65*a,-.2*a,'YXZ')
  elbows[0].rotation.set(.18*a,0,0)
  if(p.kind===0){
   // Fire winds back from the hip. Ice steadies the casting wrist with the off hand.
   const windup=a*(1-fire)
   spine.rotation.y+=.32*windup
   arms[1].rotation.x-=.42*windup
   arms[0].rotation.z-=.57*windup
   pivot.position.y-=.069*windup
  }else{
   arms[0].rotation.y-=.36*a*(1-fire)
   elbows[0].rotation.x+=.64*a*(1-fire)
   neck.rotation.z-=.14*a
  }
  return
 }
 if(p.shield){
  const age=3-p.shield
  const weight=ease(p.shield,0,.19)
  spine.rotation.set(-.15,.09,0);neck.rotation.set(.12,-.09,0)
  for(let i=0;i<2;i++){
   const s=i?1:-1,w=ease(age,i?0:.07,i?.22:.29)*weight
   arms[i].rotation.set(.82*w,s*.31*w,-s*.16*w,'YXZ')
   elbows[i].rotation.set(.99*w,s*.14*w,0)
  }
  return
 }
 if(p.kind===4&&(p.launch||p.slam||p.landing)){
  // Raise both fists on take-off. The knuckles lead the descent.
  const rise=p.launch?ease(1.38-p.launch,0,.26):0
  const drive=p.launch?ease(1.38-p.launch,.235,.447):p.slam?ease(p.slam+(p.fromRun?.085:0),0,p.fromRun?.212:.125):p.landing?1:0
  const load=p.slam||p.landing?1:rise,recover=p.landing?ease(p.landing,0,.25):1
  const bend=(.8-1.02*load+1.08*drive)*recover
  const press=p.landing?.27*recover+.09*sin(PI*p.landing/.31):0
  pivot.position.set(0,-cos(bend)-press,sin(bend))
  pivot.rotation.set(-bend,0,0)
  spine.rotation.set((.15*load-.44*drive)*recover,0,0)
  neck.rotation.set(bend*.72,0,0)
  for(let i=0;i<2;i++){
   const s=i?1:-1
   arms[i].rotation.set((.87+1.74*load-1.52*drive)*recover,-s*.12*recover,s*(.24+.35*load-.22*drive)*recover,'YXZ')
   elbows[i].rotation.set((.62+.27*load-.74*drive)*recover,s*.14*recover,0)
   legs[i].rotation.set((.76+(i?.66:-.58)*load+(i?.12:1.53)*drive)*recover,0,s*.19*recover)
   knees[i].rotation.x=-(.87+(i?.61:.14)*load+.36*drive)*recover
   ankles[i].rotation.x=(-.72*load+1.12*drive)*recover
  }
  return
 }
 if(p.roar&&!p.roll&&!p.dive&&!p.climb&&!p.launch&&!p.approach&&!p.landing&&!p.gallop){
  const t=1-p.roar/roarSeconds
  const lift=ease(t,.08,.34)*(1-ease(t,.66,1)),load=sin(PI*ease(t,0,.29))
  neck.rotation.set(.98*lift-.33*load,.08*lift*sin(t*18),.02*lift)
  spine.rotation.x=mix(spine.rotation.x,.47*lift-.21*load,Math.max(lift,load))
  spine.rotation.y*=1-lift
  pivot.position.y+=.064*lift-.114*load
  arms.forEach((a,i)=>{
   a.rotation.z+=(i?1:-1)*.48*lift
   a.rotation.x=mix(a.rotation.x,-.83*lift+.26*load,Math.max(lift,load))
   elbows[i].rotation.x=.24*lift+.54*load
  })
 }
 if(p.magnet&&!p.gesture){
  const lift=sin(PI*p.magnet/.48)
  spine.rotation.x-=.26*lift
  for(let i=0;i<2;i++){
   arms[i].rotation.set(1.44*lift,(i?1:-1)*.28*lift,(i?1:-1)*.19*lift)
   elbows[i].rotation.x=lift*(1-p.magnet/.48)*1.55
  }
 }
 if(p.climb){
  const step=p.climb*13,side=p.shimmy||0
  const stroke=p.swing?sin(PI*Math.min(1,p.swing/.36)):0
  const twist=stroke*Math.atan2(sin(p.yaw-p.wallYaw),cos(p.yaw-p.wallYaw))
  pivot.position.set(.106*cos(step),-1-.042*cos(2*step),.31+.065*sin(step*2))
  pivot.rotation.set(-.084,.14*sin(step),.079*cos(step)-.11*side)
  neck.rotation.set(.5+.51*roarPulse(p.roar),-.12*sin(step),.038*cos(step))
  if(spine)spine.rotation.set(-.103,.23*sin(step),.096*cos(step))
  if(spine)spine.rotation.y-=twist*.52
  neck.rotation.y-=twist*.24
  for(let i=0;i<2;i++){
   const phase=step+i*PI,a=sin(phase),lift=Math.max(0,cos(phase)),s=i?1:-1
   arms[i].rotation.set(1.41+.81*a-.44*lift,s*.23+.18*side,s*.23+.35*side*lift)
   elbows[i].rotation.set(.74-.43*a+.59*lift,0,0)
   if(stroke&&s===p.hand){
    arms[i].rotation.x=mix(arms[i].rotation.x,1.16-p.pitch,stroke)
    arms[i].rotation.y-=twist*.42+s*.75*stroke
    elbows[i].rotation.x*=1-.8*stroke
   }
   legs[i].rotation.set(1.07-.68*a,0,s*.21)
   knees[i].rotation.x=-1.15+.62*a
   if(ankles)ankles[i].rotation.x=.44+.31*a
  }
 }else if(p.dive){
  const f=Math.min(1,p.dive/(p.diveSpan||.46)),g=ease(f,0,.14)*(1-ease(f,.84,1))
  const turn=Math.min(f/.96,1)
  const spin=2*PI*(turn-.07*sin(2*PI*turn))
  const lean=.41+.47*g
  // Turn around the character's centre. All paths finish at an upright multiple of 2π.
  switch(p.kind){
   case 2:case 6:case 15:{
    const sign=p.kind===6?-1:1
    roll.rotation.set(-.45*g,0,sign*spin*(p.kind===15?2:1),'ZXY')
    break
   }
   case 7:case 10:case 13:
    roll.rotation.set(-.25*g,(p.kind===7?-1:1)*spin*(p.kind===13?2:1),.31*g,'YXZ')
    break
   case 5:
    roll.rotation.set(-6*PI*f,0,.09*sin(f*PI*6),'ZXY')
    break
   case 8:case 14:
    roll.rotation.set(-spin,0,(p.kind===8?-1:1)*spin,'ZXY')
    break
   default:
    roll.rotation.set(-spin,0,.18*sin(f*PI*2),'ZXY')
  }
  pivot.rotation.set(-lean,.12*g,0)
  pivot.position.set(0,-cos(lean),sin(lean))
  if(spine)spine.rotation.set(-.52*g,.13*sin(f*PI*2),0)
  neck.rotation.x=.24-.97*g
  for(let i=0;i<2;i++){
   // Lead with the shoulders, sweep the claws past the hips and open the
   // lower legs again before touchdown. Keep some bend through both elbows.
   const s=i?1:-1,offset=f+.021*s
   const span=ease(offset,0,.23)*(1-ease(offset,.58,.93))
   const sweep=ease(offset,.16,.86),knee=ease(offset,.08,.43)*(1-ease(offset,.61,.98))
   arms[i].rotation.set(-.84+1.69*sweep+s*.08*g,-s*(.11+.23*span),s*(.12+.76*span-.13*sweep),'YXZ')
   if(p.kind===7||p.kind===10||p.kind===13){
    arms[i].rotation.z+=s*.31*span
    arms[i].rotation.x+=.32*span
   }
   elbows[i].rotation.set(.21+.29*sweep+.11*span,-s*.11*span,-s*(.05+.26*span))
   legs[i].rotation.set((i?.88:1.04)+knee*(i?1.25:1.34)+s*.28*sin(2*PI*f),-s*.14*g,s*(.1+.22*g))
   knees[i].rotation.x=-.94-knee*(i?.83:1.05)-s*.19*sin(PI*f)
   if(ankles)ankles[i].rotation.x=-.18-.38*g+.22*s*sin(2*PI*f)
  }
 }else if(p.launch){
  const elapsed=1.38-p.launch,wind=ease(elapsed,0,.27),fall=ease(elapsed,.58,1.26)
  const lean=1.04-.67*wind+.25*fall
  pivot.rotation.set(-lean,.13*sin(elapsed*6),.055*wind)
  pivot.position.set(0,-cos(lean),sin(lean)+.43*(1-wind))
  if(spine)spine.rotation.set(-.2+.34*wind-.38*fall,.16*wind,0)
  neck.rotation.x=.86-.55*wind+.53*roarPulse(p.roar)
  for(let i=0;i<2;i++){
   const s=i?1:-1
   arms[i].rotation.set(1.17-2.18*ease(elapsed,.012,.205)+.77*fall+s*.092*wind,s*.09,s*(-.14+.226*wind-.15*fall))
   elbows[i].rotation.set(.61-.44*wind+.19*fall,s*.09,-s*.08)
   legs[i].rotation.x=(i?.98:1.32)+(i?-1.25:.39)*wind+(i?1.11:-.65)*fall
   knees[i].rotation.x=-.4-(i?.61:1.1)*wind+.38*fall
   if(ankles)ankles[i].rotation.x=-.78*wind+.67*fall
  }
 }else if(p.landing){
  const weight=ease(p.landing,0,.31),press=sin(PI*ease(p.landing,.11,.31))
  const lean=.61*weight+.14*press
  pivot.position.set(0,-cos(lean)-.31*weight-.08*press,sin(lean))
  pivot.rotation.set(-lean,0,0)
  if(spine)spine.rotation.set(-.38*weight,0,0)
  neck.rotation.x=.72*weight
  for(let i=0;i<2;i++){
   const plan=skeletons[p.kind]
   const height=1+pivot.position.y+.927*cos(lean)+.027*sin(lean)+plan.lift
   const [hip,knee]=reachHock(plan,height-.168-plan.heel,plan.forward-plan.back+(i?.18:-.06)*weight)
   legs[i].rotation.set(lean+hip,0,(i?1:-1)*.068*weight)
   knees[i].rotation.x=knee
   if(ankles)ankles[i].rotation.x=-hip-knee
   const s=i?1:-1
   arms[i].rotation.set(.91*weight,s*.12*weight,-s*.115*weight,'YXZ')
   elbows[i].rotation.set(.68*weight,s*.09*weight,-s*.105*weight)
  }
 }else if(p.howl){
  const a=sin(PI*p.howl/healTime)
  neck.rotation.x=a*.9
  pivot.rotation.x+=a*.16
  for(let i=0;i<2;i++){arms[i].rotation.z+=(i?1:-1)*a*.42;arms[i].rotation.x-=a*.34}
 }
}

export function strike(u){
 const wind=ease(u,0,.18),cut=ease(u,.16,.55),relax=1-ease(u,.53,1)
 return {lift:(wind*2.12-cut*1.57)*relax,sweep:(-.83*wind+cut*1.99)*relax,twist:(-.4*wind+.94*cut)*relax}
}
