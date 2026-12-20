// Public Server rooms are social practice sessions. Never promote browser
// preferences or peer packets into the authoritative ranked account store.
import {createWorld,join,tick,profile,types,action,safe,roomNotice,maxHp,idleShelter} from './world.js'
import {mayFly,banned} from './authority.js'
import {checkDiscipline} from './room-discipline.js'
import {companion,restoreLooks,validLook,lookCode} from './kin.js'
import {library,validDesign} from './pelts.js'
import {levelOf,levelCap} from './level.js'
import {points} from './season.js'
import {capacity} from './pack.js'
import {release} from './edition.js'
import {month,renew} from './season.js'
import {clawXP} from './gear.js'
import {memberWriter,readMemberState} from './room-records.js'
import {roomCombat} from './room-combat.js'
import {roomLife} from './room-life.js'
import {roomMine} from './room-mine.js'
import {roomControls} from './room-controls.js'
import {roomGuild,guildSave} from './room-guild.js'
import {roomDiscord} from './room-discord.js'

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
const actions=/^(?:wolfRun|f|1|2|g|roll|grip|q|x|haste|roar|alt|altQ|altX|altZ|release|cancelAim|heal|home|dance:(?:stop|[0-9]{1,2})|say:[^/\s][^<>]{0,116})$/u
// Slots are personal. Broadcast the resolved action without disclosing the
// player's inventory or looking up their slot against another layout.
function wireKey(p,key){
 if(p&&key==='heal'&&!p.healPoints)return ''
 if(!p||typeof key!=='string'||!/^use:\d{1,2}$/.test(key))return key
 const at=Number(key.slice(4)),item=p.grid[at]
 if(item==='heal')return p.healPoints>0?'heal':''
 if(item==='pick')return '2'
 if(item==='sword')return '1'
 if(!item&&at<6&&p.wolf)return 'f'
 if(item?.[0]==='c'&&!p.wolf&&!p.swing&&!p.windup&&p.unlocked.includes(+item[1]))return 'f'
 return ''
}
const validIndex=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
function cleanInput(a,actor){
 return {forward:bound(a.forward,-1,1),right:bound(a.right,-1,1),
  yaw:bound(a.yaw,-1e5,1e5),pitch:bound(a.pitch,-1.05,1.42),
  fire:a.fire===true,clicks:a.clicks>0?1:0,jump:a.jump===true,sprint:a.sprint===true,
  crouch:a.crouch===true,autoRun:a.autoRun===true,first:a.first===true,
  keys:Array.isArray(a.keys)?a.keys.slice(0,6).map(k=>wireKey(actor,k)).filter(k=>typeof k==='string'&&k.length<=120&&actions.test(k)):[]}
}
function record(raw){
 const s=raw&&typeof raw==='object'?raw:{}
 const out={}
 for(const k of ['xp','keys','kills','coins','blocks','healPoints','crowns','hunts','dug','streak'])out[k]=count(s[k])
 out.trophies=Array.isArray(s.trophies)?s.trophies.slice(0,12)
  .filter(t=>t&&safeName(t.name)&&validIndex(t.kind,types.length))
  .map(t=>({name:safeName(t.name),bounty:count(t.bounty),severed:t.severed===true,
   kind:t.kind,hero:companion[t.kind],wolf:t.wolf===true})):[]
 out.kind=validIndex(s.kind,types.length)?s.kind:3
 out.month=/^\d{4}-\d\d$/.test(s.month)?s.month:''
 out.owned=Array.isArray(s.owned)?s.owned.filter(n=>validIndex(n,types.length)).slice(0,types.length):[3]
 out.claw=validIndex(s.claw,clawXP.length)&&clawXP[s.claw]<=out.xp?s.claw:0
 out.inkParts=Array.from({length:5},(_,i)=>count(s.inkParts?.[i])&8191)
 out.marks=out.inkParts.map((bits,i)=>validIndex(s.marks?.[i],13)&&bits&(1<<s.marks[i])?s.marks[i]:-1)
 out.stacks=Array.from({length:4},(_,i)=>Math.min(1e6,count(s.stacks?.[i])))
 out.bag=Math.max(count(s.bag),out.stacks.reduce((n,v,i)=>n+v*[3,6,12,20][i],0))
 out.guild=guildName(s.guild)
 out.guildRank=guildRole(out.guild,s.guildRank)
 Object.assign(out,guildSave(s))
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
 const {player,context}=await api.identity.get(),id=member(player),name=safeName(player?.username)
 if(!id||!name)throw Error('member')
 if(context?.official===true){
  if(!context.session?.session_id||!api.start)throw Error('session')
  return {id,name,api,official:true}
 }
 // A failed read must not overwrite an existing account with an empty profile.
 const [state,ledger]=await Promise.all([readMemberState(api,id,record),checkDiscipline(api,id)])
 return {id,name,...state,api,ledger}
}
const afkMs=60000,dropMs=120000
// Scoped to the Karayel room's verified member identities. Never read role claims from a save or input.
const ownerId='u1'
export function publicRoom(account,onError=()=>{},clock=Date.now){
 const {api,id,name,save}=account,w=createWorld(),peers=new Map(),inputs={}
 w.botCount=0
 w.practiceMember=id
 const me=join(w,id,name,save.kind,companion[save.kind],save)
 const combat=roomCombat(w,id,clock)
 const serverNow=()=>api.serverNow?.()??clock()
 const life=w.roomLife=roomLife(w,me,clock,serverNow,key=>{
  combat.remove(key)
  delete inputs[key]
  const peer=peers.get(key)
  if(peer){peer.queue.length=0;peer.latest=null}
 })
 const mines=w.roomMine=roomMine(w,id,api,clock)
 const sessionId=()=>api.getContext?.()?.session?.session_id
 let boundSession=sessionId()
 const retired=new Map()
 mines.advance(serverNow())
 me.roomOwner=id===ownerId
 const controls=roomControls(w,me,api,member,peers,ownerId,account.onExit,account.ledger)
 const guild=roomGuild(w,me,api,save,member,peers)
 let lastSend=-100,lastWrite=0,number=0,closed=false
 let lastMotion
 let lastActive=clock(),background=false,pulseTimer,lastYaw,lastPitch
 let lastSim=0,lastPulse=0,pumping=false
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
   q.roomLevel=Math.max(1,Math.min(levelCap,count(data.level)))
   q.roomGuild=guildName(data.guild);q.roomGuildRank=guildRole(q.roomGuild,data.guildRank)
   return
  }
  if(q.kind!==data.kind)return
  const previous=maxHp(q)
  q.outfit=validLook(data.outfit)?data.outfit:lookCode(q.hero,q.hero)
  q.design=validDesign(data.design)?data.design:''
  q.costume=validDesign(data.costume)?data.costume:''
  q.plates=armor(data.plates)
  q.marks=Array.from({length:5},(_,i)=>validIndex(data.marks?.[i],13)?data.marks[i]:-1)
  q.ink=q.marks[0]
  if(maxHp(q)!==previous)q.hp=q.hp/previous*maxHp(q)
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
  if(p.dead||p.afk)return
  idleShelter(w,p)
  delete inputs[p.id]
  combat.remove(p.id)
 }
 const receive=({sender,data,session_id:session}={})=>{
  const key=member(sender),name=safeName(sender?.username)
  if(closed||!key||key===id||!name||data?.version!==release.version||!data.input||!Array.isArray(data.pos)||banned(w,key))return
  const pos=data.pos
  if(pos.length!==3||!pos.every(n=>Number.isFinite(n)&&Math.abs(n)<512)||!count(data.seq))return
  const at=clock()
  if(session&&retired.get(key+'|'+session)>at)return
  let peer=peers.get(key)
  if(peer?.session&&!session)return
  const reconnect=peer&&session&&peer.session&&peer.session!==session
  if(reconnect){remove(key,false);peer=null}
  if(!peer){
   if(peers.size>=19)return
   peer={seq:0,seen:w.time,at,credit:12,queue:[],confirmed:0,session};peers.set(key,peer)
   const joined=join(w,key,name,3,0)
   refreshLook=true
   joined.roomOwner=key===ownerId
   controls.join(joined)
   guild.join()
   // Do not announce an existing roster as new arrivals on initial sync.
   if(!reconnect&&(data.seq===1||w.time>1.5))roomNotice(w,joined,true)
  }
  if(peer.seq>=data.seq||!life.accepts(peer,data.life))return
  // A burst after a network stall can contain multiple distinct actions.
  // Limit sustained input rate without discarding adjacent valid frames.
  const credit=Math.min(12,peer.credit+Math.max(0,at-peer.at,(w.time-peer.seen)*1000)/18)
  if(credit<1)return
  peer.credit=credit-1
  if(session)peer.session=session
  peer.seq=data.seq;peer.seen=w.time;peer.at=at
  peer.active=at-Math.min(afkMs,count(data.idleMs))
  peer.duel=Array.isArray(data.duel)&&data.duel.length===3?data.duel:null
  const q=w.players[key]
  const kind=validIndex(data.kind,types.length)?data.kind:3
  const before=maxHp(q)
  if(q.kind!==kind){q.design=q.costume='';q.outfit=lookCode(companion[kind],companion[kind]);q.veil=0}
  q.kind=kind;q.hero=companion[kind];q.wolf=data.wolf===true
  if(maxHp(q)!==before)q.hp=q.hp/before*maxHp(q)
  q.slot=validIndex(data.slot,8)?data.slot:0
  q.claw=validIndex(data.claw,clawXP.length)?data.claw:0
  const control=cleanInput(data.input)
  if(life.apply(q,peer,data.life,pos,control))flush()
  if(q.dead)return
  // Replicate the state, never a toggle command or a claimed rank. Lost
  // movement packets stop prediction but must not restart gravity.
  const flying=data.flying===true&&mayFly(q)
  if(flying!==!!q.flying&&mayFly(q))action(w,q,'fly')
  if(!q.dead&&(!data.flying||q.flying)){
   const snap=Math.hypot(q.x-pos[0],q.y-pos[1],q.z-pos[2])>3
   // Don't rewind the recoil with samples already in transit when a hit landed.
   const blend=snap?1:q.skid?.16:.63
   q.x+=(pos[0]-q.x)*blend;q.y+=(pos[1]-q.y)*blend;q.z+=(pos[2]-q.z)*blend
   if(!q.flying&&!q.skid&&Number.isFinite(data.vy)&&Math.abs(data.vy)<=45)q.vy=data.vy
   if(q.flying&&!data.input.jump&&!data.input.sprint)q.y=pos[1]
  }
  if(!data.flying||q.flying)combat.observe(key,data.seq,pos,control.yaw,control.pitch)
  mines.observe(key,{...control,x:pos[0],y:pos[1],z:pos[2],wolf:q.wolf,slot:q.slot,kind})
  if(control.clicks)control.sample={seq:data.seq,view:data.view}
  q.afk=data.idleMs>=afkMs&&safe(q)
  if(data.background||data.idleMs>=afkMs){
   peer.queue.length=0;peer.latest=null;delete inputs[key];q.gallop=0
  }else{
   if((control.clicks||control.keys.length)&&peer.queue.length<8)peer.queue.push(control)
   peer.latest={...control,keys:[],clicks:0,sample:undefined}
  }
  // Incoming poses also wake the simulation when hidden timers are throttled.
  if(background)idleStep(at,!!(control.clicks||control.keys.length))
 }
 const remove=(key,announce=true,retire=true)=>{
  const session=peers.get(key)?.session
  if(retire&&session){
   retired.set(key+'|'+session,clock()+dropMs)
   if(retired.size>128)retired.delete(retired.keys().next().value)
  }
  if(!peers.delete(key))return
  combat.remove(key)
  mines.remove(key)
  controls.remove(key)
  guild.remove(key)
  if(announce)roomNotice(w,w.players[key],false)
  delete inputs[key];delete w.players[key]
 }
 const onLeave=packet=>{
  const key=member(packet?.sender),peer=peers.get(key)
  if(peer&&(!peer.session||packet.session_id===peer.session))remove(key)
 }
 const presence=packet=>{
  if(closed||packet?.sender?.player_type!=='server'||!Array.isArray(packet.data?.players))return
  mines.presence(packet.data.host_session_id,sessionId()||packet.session_id)
  const now=clock()
  for(const p of packet.data.players){
   const peer=peers.get(member(p))
   if(peer)peer.confirmed=now
  }
 }
 const mineEvent=op=>({sender,data,session_id:session}={})=>{
  const key=member(sender),peer=peers.get(key)
  if(closed||!key||key===id||data?.version!==release.version||peer?.session&&session!==peer.session)return
  if(op==='request')mines.respond(sessionId(),data)
  else if(op==='map')mines.sync(session,data)
  else if(peer)mines.receive(key,data)
 }
 const mineHandlers=[['karayel.mine',mineEvent('cut')],['karayel.mine.request',mineEvent('request')],['karayel.mine.map',mineEvent('map')]]
 function lost(packet){
  if(closed||packet?.sender||api.isConnected?.()!==false)return
  account.onExit?.('network')
 }
 function ready(packet){
  if(closed||packet?.sender||!packet?.session?.session_id||packet.session.session_id!==sessionId())return
  if(member(packet.player)!==id){account.onExit?.('network');return}
  if(boundSession===packet.session.session_id)return
  boundSession=packet.session.session_id
  lastSend=-Infinity;lastBroadcast=-Infinity;refreshLook=true;checkLook=0
  guild.join()
  controls.resend()
  mines.reconnect()
  pulse()
 }
 api.on('bridge:ready',ready);api.on('bridge:error',lost)
 for(const [event,handler] of mineHandlers)api.on(event,handler)
 api.on(topic,receive);api.on(leave,onLeave);api.on('room:presence',presence)
 api.on(lookTopic,receiveLook);api.on(cardTopic,receiveCard)
 api.start({version:release.version,mode:'practice'})
 const discord=roomDiscord(w,me,api.discord)
 const writer=memberWriter(account,()=>record({...profile(me),guildOwner:me.guildOwner,guildBook:me.guildBook}),onError)
 function send(a,at){
  const seq=++number,input=cleanInput(a,me),pos=[me.x,me.y,me.z].map(n=>Math.round(n*100)/100)
  lastMotion=input
  if(!me.dead)combat.observe(id,seq,pos,input.yaw,input.pitch)
  const view=input.clicks?combat.visibleFrames():undefined
  if(input.clicks)a.sample={seq,view}
  const d=w.duels[me.court]
  const duel=d?.phase==='fight'?[me.court,d.ids.find(k=>k!==id),Math.round(serverNow()+1000*d.left)]:undefined
  api.event(topic,{version:release.version,seq,input,view,duel,life:life.snapshot(),flying:!!me.flying&&mayFly(me),
   background,idleMs:Math.max(0,Math.min(afkMs,at-lastActive)),
   pos,vy:Math.round(me.vy*100)/100,kind:me.kind,wolf:me.wolf,claw:me.claw,slot:me.slot})
 }
 // Spectators may arrive in the middle of a duel. Only follow a timer
 // that both opponents independently report for the same observed pair.
 // Neither participant accepts a timer, outcome or reward from a peer.
 function watchDuels(time){
  for(let i=0;i<w.duels.length;i++){
   const d=w.duels[i]
   if(d.ids.length!==2||d.ids.includes(id)||!['fight','seal'].includes(d.phase))continue
   const [a,b]=d.ids,first=peers.get(a),second=peers.get(b)
   const x=first?.duel,y=second?.duel
   if(x?.[0]!==i||y?.[0]!==i||x[1]!==b||y[1]!==a||
    w.time-first.seen>1||w.time-second.seen>1||!Number.isSafeInteger(x[2])||
    !Number.isSafeInteger(y[2])||Math.abs(x[2]-y[2])>1500)continue
   const left=((x[2]+y[2])/2-time)/1000
   if(left>0&&left<=90&&(d.phase==='seal'||Math.abs(d.left-left)>.15)){
    d.phase='fight';d.left=left
   }
  }
 }
 function pulse(){
  if(closed)return
  life.update()
  const at=clock()
  if(at-lastActive>=afkMs&&!me.afk)park(me)
  send({yaw:me.yaw,pitch:me.pitch},at)
  lastPulse=at
 }
 // No rendering and no local actions. Keep the same combat rules and send
 // fresh poses while the character can still be hit. Bound catch-up work.
 function idleStep(at,urgent=false){
  if(closed||!background||pumping)return
  const elapsed=at-lastSim
  const due=at-lastActive>=afkMs&&!me.afk&&!me.dead
  if(!due&&elapsed<(urgent?1:95))return
  pumping=true
  try{
   lastSim=at
   if(due)park(me)
   if(!safe(me)||me.dead||me.flying){
    const hp=me.hp
    simulate({yaw:me.yaw,pitch:me.pitch,first:me.first,keys:[]},Math.min(1,Math.max(.001,elapsed/1000)),at,at)
    if(hp!==me.hp||life.changed||at-lastPulse>=175)pulse()
   }else if(due||at-lastPulse>=5000)pulse()
  }finally{pumping=false}
 }
 function simulate(a,dt,now,at){
  const serverTime=serverNow()
  mines.advance(serverTime)
  w.skyTime=(serverTime%360000)/1000
  w.month=month(new Date(serverTime))
  renew(me,w.month)
  for(const [key,peer] of peers){
   if(w.sanctions?.length&&banned(w,key)){remove(key,true,false);continue}
   if(at-Math.max(peer.at,peer.confirmed)>dropMs){remove(key,true,false);continue}
   const q=w.players[key]
   if(at-peer.at>380||w.time-peer.seen>.38){
    peer.queue.length=0;peer.latest=null;delete inputs[key];q.gallop=0
   }else if(peer.latest)inputs[key]=peer.queue.shift()||peer.latest
   if(at-peer.active>=afkMs&&!q.afk)park(q)
  }
  const toggleFlight=a.keys.includes('fly')&&mayFly(me)
  const flightInput=toggleFlight&&cleanInput(a)
  // Forward discrete transitions on the next frame. Quantize analogue axes
  // so a thumbstick cannot send a packet on every animation frame.
  const changed=!lastMotion||Math.sign(a.forward||0)!==Math.sign(lastMotion.forward)||
   Math.sign(a.right||0)!==Math.sign(lastMotion.right)||!!a.jump!==lastMotion.jump||
   !!a.sprint!==lastMotion.sprint||!!a.crouch!==lastMotion.crouch||!!a.fire!==lastMotion.fire
  const moving=a.forward||a.right||me.vy||me.skid||me.roll||me.gallop||me.launch||me.climb
  if(!background&&!toggleFlight&&(now-lastSend>=(moving?48:95)||changed&&now-lastSend>=16||a.clicks||a.keys.length)){
   lastSend=now
   send(a,at)
  }
  inputs[id]=a
  combat.update()
  const commands=controls.before(a)
  guild.step(a)
  const n=Math.max(1,Math.ceil(dt*40))
  for(let i=0;i<n;i++)tick(w,inputs,dt/n)
  life.update()
  if(life.changed){
   if(!background){
    lastSend=now
    send({yaw:me.yaw,pitch:me.pitch},at)
   }
   flush()
  }
  watchDuels(serverTime)
  controls.after(commands)
  if(background)return
  if(toggleFlight){lastSend=now;send(flightInput,at)}
  shareLook(now)
  if(now-lastWrite>5000){lastWrite=now;flush()}
 }
 const flush=()=>Promise.all([writer.flush(),savePortrait(),controls.settled()])
 return {world:w,flush,history:writer.rows,portrait(image,original){
  if(closed||!picture(image))return
  if(image!==portrait){portrait=image;checkLook=0}
  // This API posts to the embedding Karayel page only, never to other players.
  if(typeof original==='string'&&original.startsWith('data:image/png;base64,')&&original.length<262200)
   api.portrait?.(id,image,original)
 },activity(){
  if(!closed&&!background){
   const now=clock()
   if(now-lastActive>=afkMs)park(me)
   lastActive=now;me.afk=false
  }
 },background(hidden){
  if(closed||background===hidden)return
  if(!hidden)idleStep(clock(),true)
  background=hidden
  clearInterval(pulseTimer)
  if(hidden){
   lastSim=clock()
   me.gallop=me.aimIce=0
   delete inputs[id]
   pulseTimer=setInterval(()=>idleStep(clock()),200)
   pulseTimer.unref?.()
   flush()
  }else lastSend=-Infinity
  pulse()
 },step(a,dt,now){
  if(closed)return
  const at=clock()
  if(background)return idleStep(at)
  if(at-lastActive>=afkMs&&!me.afk)park(me)
  if(a.forward||a.right||a.jump||a.fire||a.clicks||a.keys.some(k=>k!=='cancelAim')||
     lastYaw!=null&&(a.yaw!==lastYaw||a.pitch!==lastPitch)){
   lastActive=at;me.afk=false
  }
  lastYaw=a.yaw;lastPitch=a.pitch
  simulate(a,dt,now,at)
 },close(){
  if(closed)return Promise.all([writer.close(),portraitQueue])
  closed=true;clearInterval(pulseTimer)
  discord?.close()
  const closing=controls.close()
  guild.close()
  api.off('bridge:ready',ready);api.off('bridge:error',lost)
  api.off(topic,receive);api.off(leave,onLeave);api.off('room:presence',presence)
  api.off(lookTopic,receiveLook);api.off(cardTopic,receiveCard)
  for(const [event,handler] of mineHandlers)api.off(event,handler)
  api.event(leave,{version:release.version})
  return Promise.all([writer.close(),savePortrait(),closing])
 }}
}
