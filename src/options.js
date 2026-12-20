// The game profile and the device's renderer have different lifetimes. Only
// bounded, user-selected controls go to the member's private SDK preference.
export const sliders={
 fov:['Birinci şahıs FOV',68,50,100,1,'°'],
 chaseFov:['Üçüncü şahıs FOV',61,50,95,1,'°'],
 dynamicFov:['Hızla genişleme',100],
 cameraMotion:['Kamera sallantısı',100],
 sens:['Bakış hassasiyeti',1,.3,2.4,.1,'×'],
 zoomSens:['Yakınlaştırma hassasiyeti',28,5,100],
 masterVolume:['Genel ses',100],
 wolfVolume:['Kükreme ve dönüşüm',100],
 skillVolume:['Hareket ve yetenekler',100],
 rewardVolume:['Av, seri ve ödüller',100],
 menuVolume:['Menü sesleri',100],
 musicVolume:['Müze ve marş',100],
 sharpness:['Keskinlik',1,0,1,.01,'']
}
export const defaults=Object.fromEntries(Object.entries(sliders).map(([key,row])=>[key,row[1]]))
export function preferences(source){
 const clean={}
 for(const [key,[,,min=0,max=100,step=1]] of Object.entries(sliders)){
  const value=source?.[key]
  if(Number.isFinite(value))clean[key]=+Math.max(min,Math.min(max,Math.round(value/step)*step)).toFixed(2)
 }
 for(const key of ['sound','gore','autoRun','invertY'])if(typeof source?.[key]==='boolean')clean[key]=source[key]
 return clean
}
export function cameraAngle(cfg,view,aiming,p,run,transition,wide,zoom){
 const base=aiming?52:view?cfg.fov:cfg.chaseFov
 const mode=aiming||view?0:p.gallop?14:p.climb?4:p.dive?8:0
 const motion=mode+run*(p.sprint?5:1.6)+transition*3+(p.shot?13:p.haste?5:0)
 return Math.min(115,base+wide+motion*cfg.dynamicFov/100)*(1-.735*zoom)
}
export function optionStore(api,owner,onError){
 const key='karayel.settings.v1'
 let queued,timer,chain=Promise.resolve()
 async function load(){
  try{
   const saved=await api.preference.get(key,null)
   if(saved?.owner===owner)return preferences(saved.options)
  }catch{}
  return {}
 }
 function flush(){
  clearTimeout(timer)
  if(!queued)return chain
  const options=queued
  queued=null
  chain=chain.then(async()=>{
   const {player}=await api.identity.get()
   if(!player||player.player_type==='guest'||'u'+Number(player.user_id)!==owner)throw Error('session')
   await api.preference.set(key,{owner,options})
  }).catch(onError)
  return chain
 }
 return {load,flush,save(cfg){
  queued=preferences(cfg)
  clearTimeout(timer)
  timer=setTimeout(flush,400)
 }}
}
