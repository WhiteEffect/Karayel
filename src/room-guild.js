import {action} from './world.js'
import {guildList} from './social.js'
import {release} from './edition.js'

const topic='karayel.guild'
const keyPattern=/^(?:leave|(?:create|join):[\p{L}0-9]{2,12}|(?:invite|promote|demote|kick|transfer):u[1-9]\d{0,15}|(?:accept|reject|withdraw):u[1-9]\d{0,15}-\d{1,12})$/u
const validId=id=>typeof id==='string'&&/^u[1-9]\d{0,15}$/.test(id)
const validName=name=>typeof name==='string'&&/^[\p{L}0-9]{2,12}$/u.test(name)
export function guildSave(s){
 const guildOwner=validId(s.guildOwner)?s.guildOwner:''
 const guildBook={}
 if(s.guildRank===3&&s.guildBook&&typeof s.guildBook==='object'){
  for(const [k,rank] of Object.entries(s.guildBook).slice(0,128))
   if(validId(k)&&[1,2].includes(rank))guildBook[k]=rank
 }
 return {guildOwner,guildBook}
}

// The room replicates accepted guild actions. A public avatar tag alone
// is never evidence that a player may manage anybody else's membership.
export function roomGuild(w,me,api,save,member,peers){
 let seq=0,refresh=true,next=0
 const advertised=new Map(),founders=new Map()
 me.guildOwner=me.guildRank===3?me.id:me.guild?save.guildOwner:''
 me.guildBook=me.guildRank===3?{...save.guildBook}:{}
 const all=()=>Object.values(w.players)
 const send=data=>api.event(topic,{version:release.version,seq:++seq,...data})
 const board=()=>{w.guilds=guildList(w)}
 function publish(){
  const roles=[]
  if(me.guildOwner===me.id&&me.guildRank===3){
   for(const p of all())if(me.guildBook[p.id])roles.push([p.id,me.guildBook[p.id]])
  }
  send({guild:me.guild,owner:me.guildOwner||'',roles})
  refresh=false
 }
 function reconcile(){
  for(const [key,declared] of advertised){
   const p=w.players[key]
   if(!p)continue
   const {owner,guild}=declared
   const founder=owner===me.id?me:w.players[owner]
   const roles=owner===me.id?me.guildBook:founders.get(owner)
   if(owner===key){
    // Never let another member claiming the same spelling manage my guild.
    if(me.guild===guild&&me.guildOwner!==owner)continue
    if(all().some(q=>q!==p&&q.guild===guild&&q.guildOwner&&q.guildOwner!==owner))continue
    p.guild=guild;p.guildRank=3;p.guildOwner=owner
   }else if(founder?.guild===guild&&founder.guildRank===3&&roles?.[key]){
    p.guild=guild;p.guildOwner=owner;p.guildRank=roles[key]
   }
  }
  if(me.guild&&me.guildOwner&&me.guildOwner!==me.id){
   const founder=w.players[me.guildOwner],roles=founders.get(me.guildOwner)
   if(founder?.guild===me.guild&&roles?.[me.id])me.guildRank=roles[me.id]
  }
  board()
 }
 function perform(actor,key,serial){
  const [op,subject]=key.split(':')
  if(['transfer','kick','demote','promote'].includes(op)){
   const q=w.players[subject]
   if(!actor.guildOwner||!q||q.guildOwner!==actor.guildOwner)return
  }
  const before=all().map(q=>[q,q.guild,q.guildRank,q.guildOwner])
  // The request id is scoped to its issuer instead of the local count of
  // prior offers, which can differ for late joins.
  w.offerId=actor.id+'-'+serial
  try{action(w,actor,key)}finally{delete w.offerId}
  for(const [q,guild,rank,owner] of before){
   if(q.guild===guild&&q.guildRank===rank)continue
   if(owner===me.id&&guild!==q.guild)delete me.guildBook[q.id]
   if(!q.guild)q.guildOwner=''
   else if(q.guildRank===3)q.guildOwner=q.id
   if(q!==me){q.roomGuild=q.guild;q.roomGuildRank=q.guildRank}
  }
  for(const q of all())if(q.guild&&q.guildRank!==3){
   const founder=all().find(r=>r.guild===q.guild&&r.guildRank===3)
   if(founder)q.guildOwner=founder.id
  }
  for(const [q,guild,rank] of before){
   if(q.guild===guild&&q.guildRank===rank)continue
   if(q!==me)advertised.delete(q.id)
   if(q===me||me.guildOwner===me.id)refresh=true
  }
  if(me.guildRank===3){
   for(const q of all())if(q!==me&&q.guild===me.guild&&q.guildOwner===me.id)me.guildBook[q.id]=q.guildRank
  }else me.guildBook={}
  board()
 }
 function receive({sender,data,session_id:session}={}){
  const key=member(sender),peer=peers.get(key)
  if(!peer?.session||session!==peer.session||data?.version!==release.version||
    !Number.isSafeInteger(data.seq)||data.seq<=(peer.guildSeq||0)||data.seq>1e12)return
  peer.guildSeq=data.seq
  const p=w.players[key]
  if(typeof data.key==='string'){
   if(keyPattern.test(data.key))perform(p,data.key,data.seq)
   return
  }
  if(!validName(data.guild)||!validId(data.owner))return
  advertised.set(key,{guild:data.guild,owner:data.owner})
  if(data.owner===key){
   const roles={}
   if(Array.isArray(data.roles))for(const pair of data.roles.slice(0,19))
    if(Array.isArray(pair)&&validId(pair[0])&&[1,2].includes(pair[1]))roles[pair[0]]=pair[1]
   founders.set(key,roles)
  }
  reconcile()
 }
 api.on(topic,receive)
 return {
  join(){refresh=true},
  remove(key){advertised.delete(key);founders.delete(key);refresh=true},
  step(a){
   if(a.keys.length)a.keys=a.keys.filter(key=>{
    if(!keyPattern.test(key))return true
    perform(me,key,seq+1)
    send({key})
    return false
   })
   if(refresh&&w.time>=next){publish();board();next=w.time+.4}
  },
  close(){api.off(topic,receive)}
 }
}
