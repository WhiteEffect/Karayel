// One snapshot per SDK member and game. Progress and its recent history
// move together. Never treat preference data as an authoritative reward.
const storage='karayel.practice.v1'
const totals=['xp','coins','keys','kills','blocks','healPoints']
const names=['XP','Altın','Anahtar','Av','Maden','Can']
const permitted=new Set(['join','leave','progress'])
const limit=18
function cleanEntry(v){
 if(!permitted.has(v?.type)||!Number.isSafeInteger(v.at)||v.at<1||v.at>8640000000000000)return null
 const e={type:v.type,at:v.at}
 if(v.type==='progress'){
  e.changes={}
  for(const k of totals)if(Number.isSafeInteger(v.changes?.[k])&&Math.abs(v.changes[k])<=1e9&&v.changes[k])e.changes[k]=v.changes[k]
  if(!Object.keys(e.changes).length)return null
 }
 return e
}
export function historyLabels(history){
 return history.map(e=>{
  const date=new Date(e.at).toLocaleString('tr-TR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
  const label=e.type==='join'?'Odaya giriş':e.type==='leave'?'Odadan çıkış':
   totals.map((key,i)=>{
    const n=e.changes[key]
    return n?names[i]+' '+(n>0?'+':'')+n:''
   }).filter(Boolean).join(' · ')
  return {date,label}
 })
}
export async function readMemberState(api,id,parse){
 if(!api?.preference?.get||!api.preference.set)throw Error('preference')
 const value=await api.preference.get(storage,null)
 if(value!=null&&(!value||typeof value!=='object'||Array.isArray(value)||
   (value.schema!=null&&value.schema!==2)||(value.owner!=null&&value.owner!==id)))throw Error('profile')
 return {save:parse(value),history:Array.isArray(value?.history)?value.history.slice(0,limit).map(cleanEntry).filter(Boolean):[]}
}
export function memberWriter(account,read,onError){
 const {api,id,history}=account
 let latest=read(),committed='',chain=Promise.resolve(),ended=false
 const add=e=>{history.unshift(e);history.length=Math.min(limit,history.length)}
 add({type:'join',at:Date.now()})
 function flush(leave=false){
  if(ended)return chain
  const next=read(),changes={}
  for(const k of totals)if(next[k]!==latest[k])changes[k]=next[k]-latest[k]
  if(Object.keys(changes).length)add({type:'progress',at:Date.now(),changes})
  if(leave){ended=true;add({type:'leave',at:Date.now()})}
  latest=next
  account.save=next
  const value={...next,schema:2,owner:id,history:history.slice()}
  const encoded=JSON.stringify(value)
  if(encoded!==committed){
   committed=encoded
   chain=chain.then(async()=>{
    const {player}=await api.identity.get()
    if(player?.player_type==='guest'||'u'+Number(player?.user_id)!==id)throw Error('session')
    await api.preference.set(storage,value)
   }).catch(()=>{if(committed===encoded)committed='';onError()})
  }
  return chain
 }
 flush()
 return {flush:()=>flush(),close:()=>flush(true),rows:()=>historyLabels(history)}
}
