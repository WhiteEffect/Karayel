import {sampledStrike} from './world.js'

// The sampled points are taken from the same movement frames on every
// machine, including the sender. Never use unverified coordinates supplied
// in the click itself, accept a reward, or rewind a player's current state.
// A frame can spend up to 500 ms travelling in each direction.
const historyMs=1100,maxFrames=64
export function roomCombat(w,id,clock){
 const tracks=new Map()
 let pending=[]
 function observe(key,seq,pos,yaw,pitch=0){
  let frames=tracks.get(key)
  if(!frames){frames=new Map();tracks.set(key,frames)}
  const at=clock()
  frames.set(seq,{at,x:pos[0],y:pos[1],z:pos[2],yaw,pitch})
  while(frames.size>maxFrames||at-frames.values().next().value.at>historyMs)
   frames.delete(frames.keys().next().value)
 }
 function visibleFrames(){
  const at=clock(),result=[]
  for(const [key,frames] of tracks){
   if(key===id)continue
   const last=Array.from(frames.keys()).at(-1)
   if(last&&at-frames.get(last).at<=historyMs)result.push([key,last])
  }
  return result
 }
 function resolve({p,refs,until},now){
  if(w.players[p.id]!==p||p.dead)return true
  const poses=Object.create(null)
  for(const [key,n] of refs){
   const q=w.players[key],frames=tracks.get(key),point=frames?.get(n)
   if(!point){
    // At a third observer the click may arrive ahead of another peer's
    // frame. Allow that frame to arrive, never substitute a newer pose.
    if(q&&key!==id&&now<until)return false
    continue
   }
   if(!q||now-point.at>historyMs)continue
   poses[key]={...point,id:key,wolf:q.wolf,slot:q.slot,dead:q.dead,flying:q.flying,crouch:q.crouch,gallop:q.gallop,
    court:q.court,side:q.side,climb:q.climb,shot:q.shot,dive:q.dive,slam:q.slam}
  }
  if(!sampledStrike(w,p,poses)&&!p.windup)p.windup=p.wolf?.11:.085
  return true
 }
 w.sampleStrike=(p,{seq,view})=>{
  const refs=new Map([[p.id,seq]])
  if(Array.isArray(view))for(const pair of view.slice(0,19)){
   if(!Array.isArray(pair)||pair.length!==2)continue
   const [key,n]=pair
   if(typeof key==='string'&&tracks.has(key)&&!refs.has(key)&&Number.isSafeInteger(n)&&n>0)refs.set(key,n)
  }
  const now=clock(),hit={p,refs,until:now+300}
  if(!resolve(hit,now)&&pending.length<48)pending.push(hit)
 }
 return {observe,visibleFrames,
  update(){if(pending.length){const now=clock();pending=pending.filter(hit=>!resolve(hit,now))}},
  remove(key){
   tracks.delete(key)
   pending=pending.filter(hit=>hit.p.id!==key&&!hit.refs.has(key))
  }
 }
}
