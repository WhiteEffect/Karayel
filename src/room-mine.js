import {refill,breakOre,target,safe} from './world.js'
import {columns} from './terrain.js'
import {release} from './edition.js'

// All rooms use the same two-minute ore layout. This generator only
// chooses the visible rocks. It never supplies crate or account rewards.
const period=120000,settleMs=350
function layout(round){
 let state=(round^0x518b2da3)>>>0
 return ()=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0
  return state/4294967296
 }
}
export function roomMine(w,owner,api,clock){
 let round=-1,host='',waiting=false,retryAt=0,attempts=0
 const digging=new Map(),contests=new Map()
 const valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<columns.length&&Number.isInteger(n)&&n>=0&&n<columns[i].h
 function advance(serverTime){
  const next=Math.floor(serverTime/period)
  if(next!==round){
   round=next;digging.clear();contests.clear()
   refill(w,layout(round))
   for(const p of Object.values(w.players)){p.progress=0;p.mine=-1}
  }
  w.reset=(period-serverTime%period)/1000
  if(waiting&&attempts<5&&clock()>=retryAt)request()
  if(!contests.size)return
  const at=clock()
  for(const [i,claim] of contests)if(at>=claim.end){
   contests.delete(i)
   if(w.cut[i]!==claim.depth)continue
   const winner=w.players[claim.winner]
   if(winner)breakOre(w,winner,i)
   for(const p of Object.values(w.players))if(p.mine===i)p.progress=0
  }
 }
 function enter(key,i,depth){
  const trial=contests.get(i)
  if(!trial)contests.set(i,{depth,winner:key,end:clock()+settleMs})
  else if(key<trial.winner)trial.winner=key
 }
 function claim(i){
  const depth=w.cut[i]
  if(!valid(i,depth))return
  enter(owner,i,depth)
  api.event('karayel.mine',{version:release.version,round,i,depth})
 }
 function observe(key,pose){
  const i=pose.fire&&!safe(pose)&&(pose.wolf||pose.slot===1)?target(w,pose):-1
  if(i<0){digging.delete(key);return}
  const previous=digging.get(key),now=clock()
  if(previous?.i===i&&now-previous.at<400)previous.at=now
  else digging.set(key,{i,since:now,at:now})
 }
 function receive(key,data){
  if(data.round!==round)return
  const {i,depth}=data,q=w.players[key],sample=digging.get(key),now=clock()
  if(!valid(i,depth)||w.cut[i]!==depth||!q||q.dead||q.flying||safe(q)||
   !sample||sample.i!==i||now-sample.at>400||now-sample.since<350)return
  sample.since=now
  enter(key,i,depth)
 }
 // A late join can import geometry from the gateway-selected host only.
 // Never pass this through breakOre: history cannot award XP or inventory.
 function request(){
  retryAt=clock()+1000*2**attempts++
  api.event('karayel.mine.request',{version:release.version,round})
 }
 function presence(hostId,session){
  if(!hostId||!session||host===hostId)return
  host=hostId;waiting=host!==session
  attempts=0
  if(waiting)request()
 }
 let replied=-Infinity
 function respond(session,data){
  if(!host||session!==host||round!==data.round||clock()-replied<500)return
  replied=clock()
  const cuts=[]
  for(let i=0;i<w.cut.length;i++)if(w.cut[i])cuts.push(i*8+w.cut[i])
  api.event('karayel.mine.map',{version:release.version,round,cuts,hill:w.hill})
 }
 function sync(session,data){
  if(!waiting||!host||session!==host||data.round!==round||!Array.isArray(data.cuts)||data.cuts.length>columns.length)return
  if(data.cuts.some(n=>!Number.isSafeInteger(n)||!valid(Math.floor(n/8),n%8-1)))return
  waiting=false
  // Import a cooldown only. A past capture never gives a late joiner gold.
  if(Number.isFinite(data.hill)&&data.hill>0&&data.hill<=60)w.hill=Math.max(w.hill,data.hill)
  for(const n of data.cuts){
   const i=Math.floor(n/8)
   w.cut[i]=Math.max(w.cut[i],n%8)
  }
  w.revision++
 }
 function remove(key){
  digging.delete(key)
  for(const [i,c] of contests)if(c.winner===key)contests.delete(i)
 }
 function reconnect(){host='';waiting=false;replied=-Infinity}
 return {owner,advance,observe,claim,receive,presence,respond,sync,remove,reconnect}
}
