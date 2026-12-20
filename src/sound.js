// Mono effects are built once, then spatialized per listener at playback time.
export const sampleRate=24000
const {PI,sin,exp,pow}=Math
const length={paw:.24,boot:.29,grit:.29,metal:.47,climb:.31,cut:.29,blade:.43,pick:.48,
 hurt:.26,hit:.18,ore:.61,ice:.77,shield:.69,shock:.46,swipe:.42,turn:.55,leap:.43,
 air:.85,land:.56,slam:.94,latch:.7,reward:.81,click:.12,roar:1.02,howl:1.39,shift:.68,hunt:.57,bullseye:.84,streak:1.09}
export const sounds=Object.keys(length)
export function synth(id){
 const out=new Float32Array(Math.ceil(length[id]*sampleRate))
 let seed=7301+sounds.indexOf(id)*637
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2147483648-1
 function layer(start,dur,amp,attack,decay,fn){
  const offset=Math.round(start*sampleRate),n=Math.min(out.length-offset,Math.ceil(dur*sampleRate))
  for(let i=0;i<n;i++){
   const t=i/sampleRate,u=i/n
   const env=Math.min(1,t/attack)*pow(1-u,decay)
   out[offset+i]+=amp*env*fn(t,u)
  }
 }
 function resonant(at,dur,gain,hz,drop=0){
  layer(at,dur,gain,.001,3.5,t=>sin(2*PI*(hz*t+drop*.023*(1-exp(-t/.023)))))
 }
 function noise(at,dur,gain,attack,hi,lo,end=hi,decay=2.4){
  let a=0,b=0
  const bass=1-exp(-2*PI*lo/sampleRate)
  layer(at,dur,gain,attack,decay,(t,u)=>{
   const cutoff=1-exp(-2*PI*(hi+(end-hi)*u)/sampleRate)
   a+=cutoff*(rand()-a);b+=bass*(a-b)
   return (a-b)/Math.sqrt(cutoff)
  })
 }
 function knock(at,gain,hz=73){
  resonant(at,.235,gain*.69,hz,128)
  noise(at,.148,gain,.002,610,63,190)
  noise(at+.006,.084,gain*.37,.001,3700,850,1100)
 }
 function scatter(at,n,gain){
  for(let i=0;i<n;i++){
   const time=at+.127*(rand()+1)**2*.5
   noise(time,.026+.012*rand(),gain*(1.15+rand()*.7),.001,6100+1300*rand(),860)
  }
 }
 function ring(at,hz,gain,dur){
  for(const [i,r] of [1,1.479,2.72,4.13].entries())resonant(at,dur/(1+.28*i),gain/(1+.85*i),hz*r)
 }
 function rush(at,dur,gain){
  noise(at,dur,gain,.33*dur,180,48,940,1.8)
  noise(at+.18*dur,dur*.69,gain*.46,.24*dur,3400,330,210,2)
  noise(at+.29*dur,dur*.65,gain*.99,.09*dur,320,36,85)
 }
 switch(id){
 case 'grit':case 'boot':case 'paw':case 'metal':
  knock(0,.61,id==='boot'?111:74)
  noise(.038,.162,.31,.008,id==='grit'?4700:1720,198,430)
  if(id==='paw'||id==='grit')scatter(.019,11,.156)
  if(id==='boot')knock(.049,.36,134)
  if(id==='metal'){knock(.039,.64,114);ring(.009,489,.21,.46)}
  break
 case 'climb':
  noise(0,.31,.8,.038,4850,760,350)
  for(let i=0;i<3;i++)resonant(.004+i*.018,.181,.085,830+i*97,592)
  knock(.092,.58,153);break
 case 'blade':case 'cut':case 'pick':
  rush(0,.24,1)
  if(id==='blade')ring(.081,1258,.097,.35)
  if(id==='cut')for(let i=0;i<3;i++)noise(.038+.018*i,.13,.48,.025,4800,1100,630)
  if(id==='pick'){knock(.131,.67,182);ring(.132,783,.18,.38)}
  break
 case 'hit':case 'hurt':
  knock(0,1,id==='hurt'?53:119);noise(.008,.17,.7,.002,4310,760,320);knock(.03,.41,129);break
 case 'ore':case 'ice':case 'shield':
  knock(0,.79);scatter(0,22,.35)
  ring(.002,id==='ore'?961:id==='ice'?1810:359,.39,.65)
  ring(.061,id==='ore'?1521:id==='ice'?2093:729,.21,.42)
  if(id==='ice')rush(0,.68,.8)
  break
 case 'shock':
  for(let i=0;i<13;i++)noise(.19*(1+rand()),.06,.68,.001,7600,950,360)
  resonant(0,.36,.23,104,680);break
 case 'swipe':case 'turn':case 'leap':case 'air':
  if(id==='leap'){knock(0,.68);scatter(.024,9,.16)}
  rush(0,length[id],1.1)
  if(id==='turn'){rush(.16,.36,.71);noise(.043,.28,.42,.036,1320,192,218)}
  if(id==='air')rush(.2,.62,.53)
  break
 case 'hunt':case 'bullseye':case 'streak':{
  const high=id==='bullseye',chain=id==='streak'
  resonant(0,.33,.66,63,127)
  noise(.01,.23,.39,.003,3650,360,180)
  if(high){ring(.025,1057,.23,.34);ring(.095,1584,.21,.64)}
  else if(chain){
   for(const [i,hz] of [147,220,294,440].entries()){
    resonant(i*.102,.56,.23,hz)
    ring(i*.102,hz*2,.11,.51)
   }
   rush(.07,.65,.39)
  }else ring(.054,493,.24,.47)
  break
 }
 case 'land':case 'slam':
  knock(0,1);knock(.045,.71,96)
  resonant(.006,length[id],.69,id==='slam'?39:57,62)
  noise(.024,length[id]-.04,.75,.01,430,42,102)
  scatter(.04,26,.24)
  if(id==='slam'){ring(.045,287,.24,.81);knock(.113,.64,62);scatter(.19,8,.14)}
  break
 case 'click':case 'latch':
  knock(0,.62,216);ring(.014,958,.16,.108)
  if(id==='latch'){knock(.11,.78,185);ring(.124,486,.24,.49);noise(.148,.53,.46,.11,1530,266,310)}
  break
 case 'reward':
  for(const [i,hz] of [525,789,1051,1315].entries())ring(.058*i,hz,.23,.59)
  scatter(.02,14,.102);break
 case 'shift':case 'roar':case 'howl':{
  const howl=id==='howl',dur=length[id]
  let phase=0
  layer(0,dur,.39,howl?.29:.15,howl?.85:1.25,(t,u)=>{
   const pitch=howl?217+127*sin(PI*u)+23*sin(u*PI*2)+6*sin(31*t):49+43*sin(PI*pow(u,.53))+4*sin(113*t)+rand()*9
   phase+=pitch*2*PI/sampleRate
   return (sin(phase)+.56*sin(2*phase)+.33*sin(3*phase)+.17*sin(6*phase))*(howl?.91:.79+.28*sin(phase*.49))
  })
  noise(0,dur,howl?.24:.94,.11,howl?1200:2230,201,354,1.6)
  if(!howl){rush(.031,.47,.77);noise(.1,dur-.11,.52,.086,820,67,282)}
  break
 }
 }
 // Early, low-passed reflections around the courtyard.
 if(id!=='click'){
  let echo=0
  for(let i=0;i<out.length;i++){
   echo+=.29*((out[i-1160]||0)*.19+(out[i-1799]||0)*.11+(out[i-2261]||0)*.07-echo)
   out[i]+=echo*Math.min(1,(out.length-1-i)/240)
  }
 }
 let peak=.001
 for(const v of out)peak=Math.max(peak,Math.abs(v))
 const gain=.85/peak
 for(let i=0;i<out.length;i++)out[i]*=gain
 return out
}

const bank=new Map(),live=new Set()
let ctx,bus,master,enabled=true,mix={},music
function channel(id){
 if(['roar','howl','shift'].includes(id))return 'wolfVolume'
 if(['reward','hunt','bullseye','streak'].includes(id))return 'rewardVolume'
 if(id==='click'||id==='latch')return 'menuVolume'
 return 'skillVolume'
}
const level=key=>(mix[key]??100)/100
function setGain(node,value){
 if(node.gain.setTargetAtTime)node.gain.setTargetAtTime(value,ctx.currentTime,.015)
 else node.gain.value=value
}
function updateMusic(){
 if(music)music.volume=enabled?.52*level('masterVolume')*level('musicVolume'):0
}
export function musicTrack(element){music=element;updateMusic()}
export function soundMix(config){
 mix=config
 soundEnabled(config.sound!==false)
 if(master)setGain(master,level('masterVolume'))
 for(const node of live)setGain(node.channelGain,node.baseVolume*level(node.channel))
}
export function soundEnabled(on){
 enabled=on
 updateMusic()
 if(!on)for(const node of live)node.stop()
}
export function play(id,volume=.52,rate=1,pan=0){
 if(!enabled||!length[id]||!window.AudioContext||volume<.012)return
 const group=channel(id)
 if(!level('masterVolume')||!level(group))return
 if(!ctx){
  ctx=new AudioContext()
  bus=ctx.createDynamicsCompressor()
  bus.threshold.value=-12;bus.ratio.value=5;bus.attack.value=.004;bus.release.value=.13
  master=ctx.createGain()
  master.gain.value=level('masterVolume')
  bus.connect(master);master.connect(ctx.destination)
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 if(live.size>26&&volume<.38)return
 if(!bank.has(id)){
  const data=synth(id),b=ctx.createBuffer(1,data.length,sampleRate)
  b.copyToChannel(data,0);bank.set(id,b)
 }
 const source=ctx.createBufferSource(),gain=ctx.createGain()
 source.buffer=bank.get(id)
 source.playbackRate.value=rate*(.962+Math.random()*.076)
 source.channel=group;source.channelGain=gain;source.baseVolume=volume
 gain.gain.value=volume*level(group)
 source.connect(gain)
 if(pan&&ctx.createStereoPanner){
  const side=ctx.createStereoPanner()
  side.pan.value=Math.min(1,Math.max(-1,pan));gain.connect(side);side.connect(bus)
 }else gain.connect(bus)
 source.onended=()=>live.delete(source);live.add(source);source.start()
}
const cues={roar:'roar',howl:'howl',jump:'leap',roll:'turn',touchdown:'land',climb:'climb',change:'shift',skill:'swipe',power:'shift',fire:'slam',ice:'ice',magnet:'shock',cast:'ice',block:'shield'}
export function eventSound(e,p,listener,own){
 if(!listener||!enabled)return
 if((e.type==='jump'||e.type==='touchdown')&&!p?.wolf)return
 if(e.type==='block'&&e.msg!=='Kalkan')return
 const type=e.type==='land'?(e.slam?'slam':'land'):e.type==='dive'?(p?.slam?'air':'turn'):cues[e.type]
 if(!type)return
 const dx=e.x-listener.x,dz=e.z-listener.z
 const d=own?0:Math.hypot(dx,e.y-listener.y,dz)
 if(!(d<23))return
 const side=own?0:(dx*Math.cos(listener.yaw)+dz*Math.sin(listener.yaw))/(d||1)
 const vol=own?.63:.43*(1-d/23)**2
 const scale=type==='roar'||type==='howl'?[.92,.86,1.16,1,.74,.84,1.22,.79,1.13,.69,1.24,.90,.93,1.17,.66,.81][p?.kind]||1:1
 play(type,vol*(e.type==='touchdown'?Math.min(1,e.n/21):1),scale,side)
}
export function movementSound(p,actor,t,volume,pan){
 if(!enabled||p.dead||!p.wolf)return
 if(p.vy< -18&&!p.slam&&t>(actor.airTime||0)){
  play('air',volume*.41,.82,pan);actor.airTime=t+.74
 }
}
