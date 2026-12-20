// High keeps a stable, physical-pixel buffer. Only the lighter presets adapt.
export const preset=q=>q>=1?'Yüksek':q>=.9?'Dengeli':'Performans'
export const nextPreset=q=>q>=1?.9:q>=.9?.68:1
export function latencyReading(ms){
 if(!Number.isFinite(ms)||ms<0||ms>30000)return {text:'— ms',tone:''}
 const value=Math.max(1,Math.round(ms))
 return {text:(value>999?'999+':value)+' ms',tone:value<=65?'fast':value<=120?'normal':value<=180?'slow':'poor'}
}
export function renderRatio(width,height,dpr,quality,scale=1,mobile=false){
 const limit=mobile?(quality>=1?1920*1080:quality>=.9?1280*800:960*600):quality>=1?4096*2160:quality>=.9?2560*1440:1920*1080
 const native=Math.min(dpr,Math.sqrt(limit/(width*height)),mobile&&quality<.9?1.45:Infinity)
 if(quality>=1)return native
 return native*(quality>=.9?1:.86)*scale
}
export function adaptiveScale(quality,scale,ms,headroom,mobile=false){
 if(quality>=1)return 1
 if(mobile){
  const floor=quality>=.9?.75:.66
  if(ms>22)return Math.max(floor,scale-(ms>45?.2:ms>29?.1:.05))
  return headroom>=4?Math.min(1,scale+.05):scale
 }
 if(ms>22.5)return Math.max(quality>=.9?.84:.82,scale-.06)
 return headroom>=3?Math.min(1,scale+.04):scale
}

// Measure presented frames over real time, independently of the simulation's dt cap.
export function frameMeter(){
 let start,frames=0
 return now=>{
  if(start==null||now==null||now<start){start=now;frames=0;return}
  frames++
  const elapsed=now-start
  if(elapsed<500)return
  const fps=Math.round(frames*1000/elapsed)
  start=now;frames=0
  return fps
 }
}

// Wheel devices report pixels, lines or pages. Retain fractional trackpad movement.
export function wheelPixels(e,page=400){
 const mode=e.deltaMode
 return e.deltaY*(mode===1?32:mode===2?page:1)
}
export function skillWheel(){
 let sum=0,last=-Infinity,owner
 return (event,kind)=>{
  if(!event){sum=0;return 0}
  const delta=wheelPixels(event)
  if(owner!==kind||event.timeStamp-last>175||delta*sum<0)sum=0
  owner=kind;last=event.timeStamp
  sum+=delta
  if(!event.deltaMode&&Math.abs(sum)<50)return 0
  sum=0
  return Math.sign(delta)
 }
}

// Protect HUD, hands and the on-screen resolution. Sustained load can
// reduce only the HDR scene target. Isolated shader or GC spikes are ignored.
export function sceneBudget(){
 let level=0,slow=0,free=0,time=0,count=0,over=0,fast=0
 const scales=[1,.88,.76]
 return (dt,active=true)=>{
  if(!active){
   level=slow=free=time=count=over=fast=0
   return 1
  }
  if(!(dt>0))return scales[level]
  time+=Math.min(dt,.05)
  count++
  if(dt>.018)over++
  if(dt<.0125)fast++
  if(time>=1.05){
   slow=over/count>.56?slow+1:0
   free=fast/count>.70?free+1:0
   if(slow>=2&&level<2){level++;slow=0}
   if(free>=4&&level>0){level--;free=0}
   time=count=over=fast=0
  }
  return scales[level]
 }
}

// rAF timestamps, not simulation steps. Store only visible gameplay since the
// last interruption. Sort the small sample only while the F3 panel is open.
export function frameWindow(){
 const end=new Float64Array(2048),ms=new Float32Array(2048)
 let first=0,n=0,previous
 function reset(){first=n=0;previous=undefined}
 function record(t){
  if(previous!=null&&t>previous){
   if(n===ms.length){first=(first+1)%ms.length;n--}
   const at=(first+n)%ms.length
   end[at]=t;ms[at]=t-previous;n++
   while(n>1&&t-end[first]>=5000){first=(first+1)%ms.length;n--}
  }
  previous=t
 }
 function read(){
  if(n<2)return null
  let sum=0
  const sorted=new Float32Array(n)
  for(let i=0;i<n;i++)sum+=sorted[i]=ms[(first+i)%ms.length]
  sorted.sort()
  return {fps:Math.round(n*1000/sum),p95:sorted[Math.ceil(.95*n)-1],worst:sorted[n-1],n}
 }
 return {record,read,reset}
}
