import {maxHp,replicaDefeat,revive} from './world.js'

// A remote pose is a prediction. Only the damaged player's own room stream
// can end that life. No peer may set another member's HP or send a reward.
export function roomLife(w,me,clock,serverNow,clear){
 let life=0,by='',until=0,changed=false
 const contacts=new WeakMap()
 function predict(attacker,victim,hit){
  let strikes=contacts.get(victim)
  if(!strikes)contacts.set(victim,strikes=new Map())
  strikes.set(attacker.id,{...hit,attacker,at:clock()})
 }
 function fell(attacker){
  life++;by=attacker.id;until=clock()+4000
  w.reportFall?.(by,life)
  changed=true
  clear(me.id)
 }
 function update(){
  if(!by)return
  // A throttled tab should not stretch a four-second death over minutes.
  if(me.dead){
   const left=(until-clock())/1000
   if(left<=0)revive(w,me)
   else me.dead=Math.min(me.dead,left)
  }
  if(!me.dead){
   by='';changed=true
   clear(me.id)
  }
 }
 function snapshot(){
  changed=false
  const regen=!me.dead&&!me.hit&&!me.recoverHealth&&me.hp<maxHp(me)?serverNow():null
  return [life,me.hp,me.dead?Math.ceil(me.dead*1000):0,by,regen]
 }
 function accepts(peer,frame){
  if(frame===undefined)return peer.life===undefined
  if(!Array.isArray(frame)||frame.length!==5)return false
  const [index,hp,left,killer,regen]=frame
  if(regen!==null&&!Number.isFinite(regen))return false
  if(!Number.isSafeInteger(index)||index<0||index<(peer.life??0)||
     !Number.isSafeInteger(left)||left<0||left>4000||!Number.isFinite(hp)||hp<0||hp>1000)return false
  if(!left)return hp>0&&killer===''
  if(!index||hp!==0||typeof killer!=='string'||!/^u[1-9]\d{0,15}$/.test(killer))return false
  // Repeated death frames must not undo a respawn or restart the timer.
  return index!==peer.life||peer.fallen===true
 }
 function apply(q,peer,frame,pos,input){
  if(!frame)return
  const [index,hp,left,killer,regen]=frame,previous=peer.life
  let earned=false
  const newDeath=left>0&&index!==previous
  const reset=!left&&(peer.fallen||previous!=null&&index!==previous)
  peer.life=index;peer.fallen=left>0
  if(newDeath||reset){
   clear(q.id)
   const spot={x:pos[0],y:pos[1],z:pos[2],yaw:input.yaw,pitch:input.pitch}
   if(newDeath){
    const contact=contacts.get(q)?.get(killer)
    const confirmed=index===previous+1&&killer!==q.id&&contact&&
     w.players[killer]===contact.attacker&&clock()-contact.at<=2000
    Object.assign(q,spot)
    replicaDefeat(w,q,confirmed?contact:null)
    earned=!!confirmed&&contact.attacker===me
   }else revive(w,q,spot)
   contacts.delete(q)
  }
  // Compensate only for passive regeneration during packet transit.
  const gap=left||regen===null?0:Math.min(500,Math.max(0,serverNow()-regen))
  q.hp=Math.min(maxHp(q),hp+gap*.002)
  if(left)q.dead=Math.min(q.dead||4,left/1000)
  return earned
 }
 return {predict,fell,snapshot,accepts,apply,update,get changed(){return changed}}
}
