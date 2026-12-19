// One snapshot per SDK member and game. Progress and its recent history
// move together. Never treat preference data as an authoritative reward.
const storage='karayel.practice.v1'
const partSize=4600
// Large 3D paintings live in their own preferences. Switch banks only
// after every chunk is acknowledged so a failed save keeps the last set.
const partKey=(bank,i)=>'karayel.dye.'+bank+'.'+i
async function memberCheck(api,id){
 const {player}=await api.identity.get()
 if(player?.player_type==='guest'||'u'+Number(player?.user_id)!==id)throw Error('session')
}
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
 let paintBank=0,paintText=''
 if(value?.paint){
  const {bank,parts,size}=value.paint
  if(![0,1].includes(bank)||!Number.isInteger(parts)||parts<1||parts>32||!Number.isInteger(size)||size>parts*partSize)throw Error('paint')
  const rows=[]
  for(let i=0;i<parts;i+=4){
   const batch=await Promise.all(Array.from({length:Math.min(4,parts-i)},(_,j)=>api.preference.get(partKey(bank,i+j),null)))
   for(const row of batch){
    if(row?.owner!==id||typeof row.text!=='string'||row.text.length>partSize)throw Error('paint')
    rows.push(row.text)
   }
  }
  paintBank=bank;paintText=rows.join('')
  if(paintText.length!==size)throw Error('paint')
  const {designs,costumes}=JSON.parse(paintText)
  value.designs=designs;value.costumes=costumes
 }
 return {save:parse(value),paintBank,paintText,history:Array.isArray(value?.history)?value.history.slice(0,limit).map(cleanEntry).filter(Boolean):[]}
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
    await memberCheck(api,id)
    const paint=JSON.stringify({designs:value.designs,costumes:value.costumes})
    let bank=account.paintBank
    if(paint.length>1100){
     const parts=Math.ceil(paint.length/partSize)
     if(paint!==account.paintText){
      bank=bank===1?0:1
      for(let i=0;i<parts;i++){
       await memberCheck(api,id)
       await api.preference.set(partKey(bank,i),{owner:id,text:paint.slice(i*partSize,(i+1)*partSize)})
      }
     }
     delete value.designs;delete value.costumes
     value.paint={bank,parts,size:paint.length}
     await memberCheck(api,id)
    }
    await api.preference.set(storage,value)
    account.paintText=value.paint?paint:''
    account.paintBank=bank
   }).catch(()=>{if(committed===encoded)committed='';onError()})
  }
  return chain
 }
 flush()
 return {flush:()=>flush(),close:()=>flush(true),rows:()=>historyLabels(history)}
}
