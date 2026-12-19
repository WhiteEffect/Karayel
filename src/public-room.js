// Public Server rooms are social practice sessions. Never promote browser
// preferences or peer packets into the authoritative ranked account store.
import {createWorld,join,tick,profile,types,action,safe,roomNotice} from './world.js'
import {mayFly} from './authority.js'
import {companion,restoreLooks,validLook,lookCode} from './kin.js'
import {library,validDesign} from './pelts.js'
import {levelOf} from './level.js'
import {points} from './season.js'
import {capacity} from './pack.js'
import {release} from './edition.js'
import {month,renew} from './season.js'
import {clawXP} from './gear.js'
import {memberWriter,readMemberState} from './room-records.js'

const safeName=v=>String(v||'').replace(/[^\p{L}\p{M}\d _-]/gu,'').trim().slice(0,16)
const member=p=>{
 const id=Number(p?.user_id)
 return p?.player_type!=='guest'&&Number.isSafeInteger(id)&&id>0?'u'+id:null
}
const bound=(x,lo,hi)=>Number.isFinite(x)?Math.max(lo,Math.min(hi,x)):0
const count=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9?x:0
const topic='karayel.state',leave='karayel.leave'
const lookTopic='karayel.look',cardTopic='karayel.card'
const guildName=s=>typeof s==='string'&&/^[\p{L}0-9]{2,12}$/u.test(s)?s:''
const guildRole=(name,rank)=>name&&[1,2,3].includes(rank)?rank:name?1:0
const armor=plates=>Array.from({length:3},(_,i)=>plates?.[i]===true)
const picture=s=>typeof s==='string'&&s.length<=5200&&/^data:image\/webp;base64,[a-zA-Z0-9+/]+={0,2}$/.test(s)
const actions=/^(?:wolfRun|swap|transform|g|roll|grip|q|x|haste|roar|alt|altQ|altX|altZ|release|heal|slot:[0-5]|use:[0-5]|home|dance:(?:stop|[0-9]{1,2})|say:[^/\s][^<>]{0,116})$/u
const validIndex=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
function cleanInput(a){
 return {forward:bound(a.forward,-1,1),right:bound(a.right,-1,1),
  yaw:bound(a.yaw,-1e5,1e5),pitch:bound(a.pitch,-1.05,1.42),
  fire:a.fire===true,clicks:a.clicks>0?1:0,jump:a.jump===true,sprint:a.sprint===true,
  crouch:a.crouch===true,autoRun:a.autoRun===true,
  keys:Array.isArray(a.keys)?a.keys.slice(0,6).filter(k=>typeof k==='string'&&k.length<=120&&actions.test(k)):[]}
}
function record(raw){
 const s=raw&&typeof raw==='object'?raw:{}
 const out={}
 for(const k of ['xp','keys','kills','coins','blocks','healPoints','crowns','hunts','dug'])out[k]=count(s[k])
 out.kind=validIndex(s.kind,types.length)?s.kind:3
 out.month=/^\d{4}-\d\d$/.test(s.month)?s.month:''
 out.owned=Array.isArray(s.owned)?s.owned.filter(n=>validIndex(n,types.length)).slice(0,types.length):[3]
 out.claw=validIndex(s.claw,clawXP.length)&&clawXP[s.claw]<=out.xp?s.claw:0
 out.inkParts=Array.from({length:5},(_,i)=>count(s.inkParts?.[i])&8191)
 out.marks=out.inkParts.map((bits,i)=>validIndex(s.marks?.[i],13)&&bits&(1<<s.marks[i])?s.marks[i]:-1)
 out.stacks=Array.from({length:4},(_,i)=>Math.min(1e6,count(s.stacks?.[i])))
 out.bag=out.stacks.reduce((n,v,i)=>n+v*[3,6,12,20][i],0)
 out.guild=guildName(s.guild)
 out.guildRank=guildRole(out.guild,s.guildRank)
 out.looks=restoreLooks(s)
 out.designs=library(s.designs,types.keys())
 out.costumes=library(s.costumes,types.keys())
 out.plates=armor(s.plates)
 out.lens=[1,2,3].includes(s.lens)?s.lens:1
 out.grid=Array.isArray(s.grid)?s.grid.slice(0,capacity).map(v=>typeof v==='string'&&/^(?:sword|pick|heal|loot|[aco]\d)$/.test(v)?v:null):[]
 return out
}
export async function publicAccount(api){
 if(!api?.identity?.get||!api.event||!api.on||!api.off)throw Error('bridge')
 const {player}=await api.identity.get(),id=member(player),name=safeName(player?.username)
 if(!id||!name)throw Error('member')
 // A failed read must not overwrite an existing account with an empty profile.
 const state=await readMemberState(api,id,record)
 return {id,name,...state,api}
}
const afkMs=60000,dropMs=120000
// Scoped to the Karayel room's verified member identities. Never read role claims from a save or input.
const ownerId='u1'
export function publicRoom(account,onError=()=>{},clock=Date.now){
 const {api,id,name,save}=account,w=createWorld(),peers=new Map(),inputs={}
 w.botCount=0
 const me=join(w,id,name,save.kind,companion[save.kind],save)
 me.roomOwner=id===ownerId
 let lastSend=-100,lastWrite=0,number=0,closed=false
 let lastActive=clock(),background=false,pulseTimer,lastYaw,lastPitch
 let portrait='',savedPortrait='',portraitQueue=Promise.resolve()
 let lastLook='',lastCard='',checkLook=0,refreshLook=true,lastBroadcast=-Infinity
 // Presentation only. A remote card never changes an account, guild
 // membership, inventory, match score or staff permissions.
 function shareLook(now){
  if(now<checkLook&&(!refreshLook||now-lastBroadcast<750))return
  checkLook=now+900
  const look={kind:me.kind,outfit:me.outfit,design:me.design,costume:me.costume,plates:me.plates,marks:me.marks}
  const card={level:levelOf(me.xp),guild:me.guild,guildRank:me.guildRank,score:points(me),month:me.month,avatar:portrait}
  const appearance=JSON.stringify(look),badge=JSON.stringify(card)
  if(refreshLook||appearance!==lastLook)api.event(lookTopic,{version:release.version,...look})
  if(refreshLook||badge!==lastCard)api.event(cardTopic,{version:release.version,...card})
  lastLook=appearance;lastCard=badge;refreshLook=false;lastBroadcast=now
 }
 function receiveLook({sender,data,session_id:session}={},card=false){
  const key=member(sender),peer=peers.get(key)
  if(closed||!peer||data?.version!==release.version||session&&peer.session&&peer.session!==session)return
  const q=w.players[key]
  if(card){
   q.roomLevel=Math.max(1,Math.min(10000,count(data.level)))
   q.roomGuild=guildName(data.guild);q.roomGuildRank=guildRole(q.roomGuild,data.guildRank)
   return
  }
  if(q.kind!==data.kind)return
  q.outfit=validLook(data.outfit)?data.outfit:lookCode(q.hero,q.hero)
  q.design=validDesign(data.design)?data.design:''
  q.costume=validDesign(data.costume)?data.costume:''
  q.plates=armor(data.plates)
  q.marks=Array.from({length:5},(_,i)=>validIndex(data.marks?.[i],13)?data.marks[i]:-1)
  q.ink=q.marks[0]
 }
 const receiveCard=packet=>receiveLook(packet,true)
 function savePortrait(){
  if(!portrait||portrait===savedPortrait)return portraitQueue
  const avatar=savedPortrait=portrait
  portraitQueue=portraitQueue.then(async()=>{
   const {player}=await api.identity.get()
   if(member(player)!==id)throw Error('session')
   await api.preference.set('karayel.portrait.v1',{owner:id,avatar})
  }).catch(()=>{if(savedPortrait===avatar)savedPortrait='';onError()})
  return portraitQueue
 }
 function park(p){
  if(p.dead||p.hit>0||p.court!=null||p.lock||p.frost)return
  if(!safe(p)||p.flying)action(w,p,'home')
  p.afk=safe(p)
 }
 const receive=({sender,data,session_id:session}={})=>{
  const key=member(sender),name=safeName(sender?.username)
  if(closed||!key||key===id||!name||data?.version!==release.version||!data.input||!Array.isArray(data.pos))return
  const pos=data.pos
  if(pos.length!==3||!pos.every(n=>Number.isFinite(n)&&Math.abs(n)<512)||!count(data.seq))return
  let peer=peers.get(key)
  const reconnect=peer&&session&&peer.session&&peer.session!==session
  if(reconnect){remove(key,false);peer=null}
  if(!peer){
   if(peers.size>=19)return
   peer={seq:0,seen:w.time,confirmed:0,session};peers.set(key,peer)
   const joined=join(w,key,name,3,0)
   refreshLook=true
   joined.roomOwner=key===ownerId
   // Do not announce an existing roster as new arrivals on initial sync.
   if(!reconnect&&(data.seq===1||w.time>1.5))roomNotice(w,joined,true)
  }
  const at=clock()
  if(peer.seq>=data.seq||peer.seq&&w.time-peer.seen<.018&&at-peer.at<18)return
  peer.seq=data.seq;peer.seen=w.time;peer.at=at
  peer.active=at-Math.min(afkMs,count(data.idleMs))
  const q=w.players[key]
  const kind=validIndex(data.kind,types.length)?data.kind:3
  if(q.kind!==kind){q.design=q.costume='';q.outfit=lookCode(companion[kind],companion[kind]);q.veil=0}
  q.kind=kind;q.hero=companion[kind];q.wolf=data.wolf===true
  q.claw=validIndex(data.claw,clawXP.length)?data.claw:0
  // Replicate the state, never a toggle command or a claimed rank. Lost
  // movement packets stop prediction but must not restart gravity.
  const flying=data.flying===true&&mayFly(q)
  if(flying!==!!q.flying&&mayFly(q))action(w,q,'fly')
  if(!q.dead&&(!data.flying||q.flying)){
   const blend=Math.hypot(q.x-pos[0],q.y-pos[1],q.z-pos[2])>3?1:.42
   q.x+=(pos[0]-q.x)*blend;q.y+=(pos[1]-q.y)*blend;q.z+=(pos[2]-q.z)*blend
   if(q.flying&&!data.input.jump&&!data.input.sprint)q.y=pos[1]
  }
  q.afk=false
  if(data.background||data.idleMs>=afkMs){delete inputs[key];q.gallop=0}
  else inputs[key]=cleanInput(data.input)
 }
 const remove=(key,announce=true)=>{
  if(!peers.delete(key))return
  if(announce)roomNotice(w,w.players[key],false)
  delete inputs[key];delete w.players[key]
 }
 const onLeave=packet=>{
  const key=member(packet?.sender),peer=peers.get(key)
  if(peer&&(!peer.session||!packet.session_id||packet.session_id===peer.session))remove(key)
 }
 const presence=packet=>{
  if(closed||packet?.sender?.player_type!=='server'||!Array.isArray(packet.data?.players))return
  const now=clock()
  for(const p of packet.data.players){
   const peer=peers.get(member(p))
   if(peer)peer.confirmed=now
  }
 }
 api.on(topic,receive);api.on(leave,onLeave);api.on('room:presence',presence)
 api.on(lookTopic,receiveLook);api.on(cardTopic,receiveCard)
 api.start({version:release.version,mode:'practice'})
 const writer=memberWriter(account,()=>record(profile(me)),onError)
 function send(a,at){
  api.event(topic,{version:release.version,seq:++number,input:cleanInput(a),flying:!!me.flying&&mayFly(me),
   background,idleMs:Math.max(0,Math.min(afkMs,at-lastActive)),
   pos:[me.x,me.y,me.z].map(n=>Math.round(n*100)/100),kind:me.kind,wolf:me.wolf,claw:me.claw})
 }
 function pulse(){
  if(closed)return
  const at=clock()
  if(at-lastActive>=afkMs&&!me.afk)park(me)
  send({yaw:me.yaw,pitch:me.pitch},at)
 }
 const flush=()=>Promise.all([writer.flush(),savePortrait()])
 return {world:w,flush,history:writer.rows,portrait(image){
  if(!closed&&picture(image)&&image!==portrait){portrait=image;checkLook=0}
 },activity(){
  if(!closed&&!background){lastActive=clock();me.afk=false}
 },background(hidden){
  if(closed||background===hidden)return
  background=hidden
  clearInterval(pulseTimer)
  if(hidden){
   me.gallop=0
   delete inputs[id]
   pulseTimer=setInterval(pulse,10000)
   flush()
  }
  pulse()
 },step(a,dt,now){
  if(closed||background)return
  const at=clock()
  if(at-lastActive>=afkMs&&!me.afk)park(me)
  if(a.forward||a.right||a.jump||a.fire||a.clicks||a.keys.some(k=>k!=='cancelAim')||
     lastYaw!=null&&(a.yaw!==lastYaw||a.pitch!==lastPitch)){
   lastActive=at;me.afk=false
  }
  lastYaw=a.yaw;lastPitch=a.pitch
  const serverTime=api.serverNow?.()??at
  w.skyTime=(serverTime%360000)/1000
  w.month=month(new Date(serverTime))
  renew(me,w.month)
  for(const [key,peer] of peers){
   if(at-Math.max(peer.at,peer.confirmed)>dropMs){remove(key);continue}
   const q=w.players[key]
   if(at-peer.at>380||w.time-peer.seen>.38){delete inputs[key];q.gallop=0}
   if(at-peer.active>=afkMs&&!q.afk)park(q)
  }
  const toggleFlight=a.keys.includes('fly')&&mayFly(me)
  const flightInput=toggleFlight&&cleanInput(a)
  if(!toggleFlight&&(now-lastSend>=95||a.clicks||a.keys.length)){
   lastSend=now
   send(a,at)
  }
  inputs[id]=a
  const n=Math.max(1,Math.ceil(dt*40))
  for(let i=0;i<n;i++)tick(w,inputs,dt/n)
  if(toggleFlight){lastSend=now;send(flightInput,at)}
  shareLook(now)
  if(now-lastWrite>5000){lastWrite=now;flush()}
 },close(){
  if(closed)return Promise.all([writer.close(),portraitQueue])
  closed=true;clearInterval(pulseTimer)
  api.off(topic,receive);api.off(leave,onLeave);api.off('room:presence',presence)
  api.off(lookTopic,receiveLook);api.off(cardTopic,receiveCard)
  api.event(leave,{version:release.version})
  return Promise.all([writer.close(),savePortrait()])
 }}
}
