import {action} from './world.js'
import {rankOf,mayFly,expireSanctions,restoreQuiet,banned} from './authority.js'
import {announce,modes,enrol} from './contests.js'
import {release} from './edition.js'
import {penaltyKey,roomDiscipline} from './room-discipline.js'

// Practice-only controls. The gateway supplies the sender/session, never
// the message body. No browser packet can write site roles or site bans.
const channel='karayel.office'
const command=/^(?:staff:(?:(?:gift3?|mute(?:10)?|ban(?:10)?|unmute|unban|unsilence|[012]):(?:u[1-9]\d{0,15}|all)|(?:start|end):(?:team|raid|hold))|say:\s*\/(?:alert|duyuru|ban|mute|unban|unmute)\s+[^<>\r\n]{1,120})$/iu
const trusted=packet=>packet?.sender?.player_type==='server'&&!Number(packet.sender.user_id)
const text=v=>typeof v==='string'?v.replace(/[<>\p{C}]/gu,'').trim().slice(0,120):''
export function roomControls(w,me,api,member,peers,ownerId,onExit,ledger){
 const listeners=[],grants=new Map()
 let sequence=0,refresh=false,stopped=false,checked=-1,lastRefresh=-Infinity
 const entrants=new Set()
 const uid=s=>typeof s==='string'&&/^u[1-9]\d{0,15}$/.test(s)
 const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e6?n:0
 function on(topic,fn){api.on(topic,fn);listeners.push([topic,fn])}
 function post(data){api.event(channel,{version:release.version,number:++sequence,...data})}
 function disconnect(type){
  if(stopped)return
  stopped=true
  queueMicrotask(()=>onExit?.(type))
 }
 const site=ledger&&roomDiscipline(w,me,api,ledger,post,disconnect)
 function notice(packet,banner){
  if(!trusted(packet))return
  const body=packet.data
  const message=text(body?.message)||text(body?.text)||text(body?.title)
  if(!message)return
  announce(w,message)
  if(banner)w.alert={serial:w.chatId,at:w.time,text:message}
 }
 for(const type of ['title','announcement','message'])on('server.'+type,p=>notice(p,type!=='message'))
 for(const type of ['mute','unmute','ban','kick','disconnect'])on('moderation.'+type,packet=>{
  if(!trusted(packet))return
  const data=packet.data||{},subject=Number(data.target_user_id??data.user_id)
  if(!Number.isSafeInteger(subject)||subject<=0)return
  const q=w.players['u'+subject]
  if(!q)return
  if(type==='mute'||type==='unmute'){
   const seconds=Number(data.duration_seconds??data.seconds)
   if(type==='mute'&&(!Number.isFinite(seconds)||seconds<=0))return
   q.gatewayQuiet=type==='mute'?w.time+Math.min(seconds,86400):0
   announce(w,q.name+(type==='mute'?' sohbetten susturuldu.':' için sohbet açıldı.'))
  }else if(q===me)disconnect(type)
 })
 function applyGrant(q){
  if(!q||q.id===ownerId)return
  q.staff=grants.get(q.id)||0
  if(!mayFly(q)&&q.flying){q.flying=false;q.vy=0;q.jumpLatch=true}
 }
 function snapshot(){
  const c=w.contest
  const round=c?.active?{mode:c.mode,seconds:Math.ceil(c.ends-w.time),totals:c.totals,
   rows:c.rows.filter(r=>w.players[r.id]).map(r=>[r.id,r.side,r.score,r.hits,r.kills])}:null
  const sanctions=site?[]:(w.sanctions||[]).filter(s=>w.players[s.account]&&s.until>Date.now()).slice(0,38)
   .map(s=>[s.account,s.type,Math.ceil((s.until-Date.now())/1000),s.issuer])
  post({roster:Object.values(w.players).filter(q=>q!==me&&[1,2].includes(q.staff)).map(q=>[q.id,q.staff]),
   entrants:[...entrants],round,sanctions})
  entrants.clear();lastRefresh=w.time;refresh=false
 }
 function restore(data){
  if(!Array.isArray(data.entrants)||data.entrants.length>19||!data.entrants.includes(me.id))return
  for(const row of (!site&&Array.isArray(data.sanctions)?data.sanctions:[]).slice(0,38)){
   if(!Array.isArray(row))continue
   const [id,type,seconds,issuer]=row
   if(!uid(id)||!w.players[id]||!['ban','mute'].includes(type)||!count(seconds)||seconds>86400||![1,2,3,4].includes(issuer))continue
   w.sanctions=(w.sanctions||[]).filter(s=>s.account!==id||s.type!==type)
   w.sanctions.push({account:id,name:w.players[id].name,type,until:Date.now()+seconds*1000,issuer})
   restoreQuiet(w,w.players[id])
  }
  if(banned(w,me.id))return disconnect('ban')
  const c=data.round
  if(!c||!Object.hasOwn(modes,c.mode)||!count(c.seconds)||c.seconds>300||!Array.isArray(c.rows)||c.rows.length>20)return
  w.contest={mode:c.mode,active:true,rows:[],bank:0,ends:w.time+c.seconds,totals:[count(c.totals?.[0]),count(c.totals?.[1])]}
  for(const row of c.rows){
   if(!Array.isArray(row))continue
   const [id,side,score,hits,kills]=row
   if(!uid(id)||!([0,1,null].includes(side))||w.contest.rows.some(r=>r.id===id))continue
   w.contest.rows.push({account:id,id,side,score:count(score),hits:count(hits),kills:count(kills)})
  }
  for(const q of Object.values(w.players))enrol(w,q)
 }
 function authorized(q,key){
  if(typeof key!=='string'||!rankOf(q))return false
  if(/^say:\s*\/(?:clearchat|cc|sohbetsil|sohbettemizle)\s*$/iu.test(key))return true
  if(!command.test(key))return false
  if(/^staff:[012]:/.test(key))return q.id===ownerId
  return true
 }
 on(channel,packet=>{
  const key=member(packet?.sender),peer=peers.get(key),data=packet?.data
  if(stopped||!peer||!peer.session||packet.session_id!==peer.session||data?.version!==release.version||
     !Number.isSafeInteger(data.number)||data.number<=(peer.office||0))return
  const actor=w.players[key]
  if(!actor||!rankOf(actor)||banned(w,key))return
  peer.office=data.number
  if(site&&Number.isSafeInteger(data.ledger)){site.read(true);return}
  if(data.roster){
   if(key!==ownerId||!Array.isArray(data.roster)||data.roster.length>19)return
   grants.clear()
   for(const pair of data.roster){
    if(Array.isArray(pair)&&uid(pair[0])&&[1,2].includes(pair[1]))
     grants.set(pair[0],pair[1])
   }
   for(const q of Object.values(w.players))applyGrant(q)
   restore(data)
   return
  }
  if(!authorized(actor,data.command)||site&&penaltyKey(data.command))return
  action(w,actor,data.command)
  if(key===ownerId&&/^staff:[012]:/.test(data.command)){
   const target=data.command.split(':')[2]
   if(w.players[target]?.staff)grants.set(target,w.players[target].staff)
   else grants.delete(target)
  }
  if(banned(w,me.id))disconnect('ban')
 })
 return {
  resend(){if(me.id===ownerId)refresh=true;site?.read(true)},
  join(q){
   if(me.id===ownerId){refresh=true;entrants.add(q.id)}
   else if(grants.has(q.id))applyGrant(q)
   restoreQuiet(w,q)
  },
  remove(key){
   if(me.roomOwner&&w.players[key]?.staff)site?.renew()
   grants.delete(key)
   entrants.delete(key)
   if(key===ownerId){
    grants.clear()
    for(const q of Object.values(w.players))applyGrant(q)
   }
  },
  before(input){
   if(stopped)return []
   if(Math.floor(w.time)!==checked){checked=Math.floor(w.time);expireSanctions(w)}
   if(site&&input.keys.length)input.keys=input.keys.filter(key=>!site.take(key))
   if(!rankOf(me))return []
   return input.keys.filter(k=>authorized(me,k))
  },
  after(keys){
   for(const key of keys)post({command:key})
   if(refresh&&me.id===ownerId&&w.time-lastRefresh>=.25)snapshot()
  },
  settled:()=>site?.settled(),
  close(){stopped=true;for(const [topic,fn] of listeners)api.off(topic,fn);return site?.close()}
 }
}
