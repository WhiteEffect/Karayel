import {announce} from './contests.js'
import {rankOf,banned,restoreQuiet,muted} from './authority.js'
import {action} from './world.js'

const targetId=v=>typeof v==='string'&&/^u[1-9]\d{0,15}$/.test(v)
const panel=/^staff:(mute10|mute|unmute|unsilence|ban10|ban|unban):(u[1-9]\d{0,15})$/
const chat=/^say:\s*\/(mute|unmute|ban|unban)(?:\s+(.+))?\s*$/iu
const grant=/^staff:([012]):(u[1-9]\d{0,15})$/
const code={spam:'spam',hakaret:'abuse',oyun:'play',kural:'rules'}
const errors={permission:'Bu işlem için yetkin yok.',member:'Oyuncu kaydı bulunamadı.',
 active:'Bu ceza zaten etkin.',inactive:'Ceza artık etkin değil.',conflict:'Ceza listesi değişti. Tekrar dene.'}
export const penaltyKey=k=>typeof k==='string'&&(panel.test(k)||chat.test(k))

function validate(value,id){
 if(value?.owner!==id||!Number.isSafeInteger(value.rev)||value.rev<0||!Number.isSafeInteger(value.now)||
    !Array.isArray(value.active)||value.active.some(s=>!targetId(s?.account)||!['mute','ban'].includes(s.type)||
    typeof s.name!=='string'||!Number.isSafeInteger(s.serial)||![1,2,4].includes(s.issuer)||
    !Number.isSafeInteger(s.until)||s.until<=value.now||s.until>value.now+86400))throw Error('discipline')
 return value
}
export async function checkDiscipline(api,id){
 // A pre-update Karayel host must be refreshed, otherwise it would
 // silently fall back to room-only sanctions after a client update.
 if(api.portraitVersion&&!api.discipline)throw Error('outdated-host')
 if(!api.discipline)return null
 let state
 try{state=validate(await api.discipline({owner:id,op:'read'}),id)}catch{throw Error('discipline')}
 if(state.active.some(s=>s.account===id&&s.type==='ban'))throw Error('banned')
 return state
}
// Room events are cache invalidations only. Every client checks the site,
// including at first login and when the owner has already left the room.
export function roomDiscipline(w,me,api,initial,post,disconnect){
 let rev=-1,closed=false,serial=Promise.resolve(),leased=false,lastRead=0,refreshing=false,unavailable=false
 const people=()=>Object.values(w.players)
 const inform=msg=>announce(w,msg)
 const label=s=>w.players[s.account]?.name||s.name
 function apply(state){
  validate(state,me.id)
  if(state.rev<rev||closed)return
  const prev=w.sanctions||[],now=Date.now()
  const rows=state.active.map(s=>({...s,until:now+(s.until-state.now)*1000}))
  if(rev!==-1){
   const before=new Set(prev.map(s=>s.serial)),after=new Set(rows.map(s=>s.serial))
   for(const s of rows)if(!before.has(s.serial)){
    const minutes=Math.ceil((s.until-now)/60000)
    inform(label(s)+' · '+(minutes===1440?'24 saat':minutes+' dakika')+(s.type==='mute'?' susturuldu.':' arenadan uzaklaştırıldı.'))
   }
   for(const s of prev)if(!after.has(s.serial))inform(label(s)+(s.type==='mute'?' tekrar konuşabilir.':' için giriş yasağı bitti.'))
  }
  rev=state.rev;w.sanctions=rows
  w.siteDiscipline='connected'
  for(const q of people())restoreQuiet(w,q)
  if(banned(w,me.id))disconnect('ban')
  unavailable=false
 }
 apply(initial)
 async function call(request){
  const v=await api.discipline({...request,owner:me.id,rev})
  apply(v)
 }
 function enqueue(task){
  serial=serial.then(async()=>{
   if(closed)return
   try{await task()}
   catch(err){
    if(closed)return
    inform(errors[err.message]||'Site işlemi doğrulanamadı. Ceza listesi yenileniyor.')
    try{await call({op:'read'})}catch{unavailable=true;w.siteDiscipline='offline'}
   }
  })
  return serial
 }
 function read(force=false){
  if(closed||refreshing||!force&&Date.now()-lastRead<900)return
  lastRead=Date.now();refreshing=true
  enqueue(async()=>{
   try{await call({op:'read'})}
   catch{
    if(!unavailable)inform('Site ceza listesine erişilemiyor. Tekrar denenecek.')
    unavailable=true;w.siteDiscipline='offline'
   }
  }).finally(()=>{refreshing=false})
 }
 function roles(){
  return Object.fromEntries(people().filter(q=>q!==me&&[1,2].includes(q.staff)&&!banned(w,q.id)).map(q=>[q.id,q.staff]))
 }
 function renew(){
  if(!me.roomOwner||closed)return
  enqueue(async()=>{
   const r=roles()
   if(!leased&&!Object.keys(r).length)return
   await call({op:'lease',roles:r})
   leased=Object.keys(r).length>0
  })
 }
 const timer=setInterval(()=>{read();if(leased)renew()},15000)
 timer.unref?.()
 function changeRank(key,match){
  if(!me.roomOwner)return
  const [,n,id]=match
  if(!w.players[id]||id===me.id||banned(w,id))return
  enqueue(async()=>{
   const r=roles()
   if(+n)r[id]=+n
   else delete r[id]
   await call({op:'lease',roles:r})
   leased=Object.keys(r).length>0
   if(closed)return
   if(!w.players[id]){renew();return}
   action(w,me,key)
   post({command:key})
  })
 }
 function command(key){
  const m=panel.exec(key),line=chat.exec(key)
  if(!rankOf(me)||muted(me,w))return inform('Bu işlem için yetkin yok.')
  let op=m?.[1]||line?.[1].toLowerCase(),target=m?.[2],cause='rules'
  const type=op.includes('ban')?'ban':'mute',undo=op.startsWith('un')
  if(line){
   const [name,reason,...extra]=(line[2]||'').split('|').map(s=>s.trim().toLocaleLowerCase('tr-TR'))
   if(extra.length||reason&&!Object.hasOwn(code,reason))return inform('Sebep seçenekleri · spam, hakaret, oyun, kural')
   cause=code[reason]||cause
   const candidates=undo?w.sanctions.filter(s=>s.type===type):people()
   const hits=candidates.filter(q=>q.name.toLocaleLowerCase('tr-TR')===name||q.account&&label(q).toLocaleLowerCase('tr-TR')===name)
   if(hits.length!==1)return inform(hits.length?'Yönetim menüsünden oyuncu seç.':'Oyuncu ya da etkin ceza bulunamadı.')
   target=hits[0].account||hits[0].id
  }
  const seconds=op.endsWith('10')?600:type==='ban'?86400:60
  const old=w.sanctions.find(s=>s.account===target&&s.type===type)
  if(undo&&!old)return inform(errors.inactive)
  if(!undo&&old)return inform(errors.active)
  if(!targetId(target)||target===me.id||!undo&&!w.players[target]||rankOf(w.players[target])>=rankOf(me))return inform(errors.permission)
  enqueue(async()=>{
   await call({op:(undo?'un':'')+type,target,seconds,cause,serial:old?.serial})
   if(!closed)post({ledger:rev})
  })
 }
 return {
  read,renew,settled:()=>serial,
  take(key){
   if(typeof key!=='string')return false
   const match=grant.exec(key)
   if(match)changeRank(key,match)
   else if(penaltyKey(key))command(key)
   else return false
   return true
  },
  close(){
   closed=true;clearInterval(timer)
   return serial.then(async()=>{
    if(me.roomOwner&&leased)try{await api.discipline({op:'lease',roles:{},owner:me.id,rev})}catch{}
   })
  }
 }
}
