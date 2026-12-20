import {muted,banned} from './authority.js'
import {shownLevel} from './level.js'
import {announce} from './contests.js'

function plain(input){
 if(typeof input!=='string')return ''
 const line=input.replace(/[&§][0-9a-fr]/gi,'').replace(/[\p{C}<>]/gu,'').replace(/\s+/g,' ').trim()
 return !line||/^[!/.?\\]|^@(?:here|everyone)\b/i.test(line)?'':Array.from(line).slice(0,120).join('')
}

// Only the host can deliver an external line. Never feed text into the
// simulation, public-room packets, the staff parser or the chat sender.
export function roomDiscord(w,me,host){
 if(!host?.connect||!host.send||!host.close)return
 const seen=new Set()
 let closed=false,first=true
 function receive(data){
  if(closed)return
  if(data?.online===true||data?.online===false){
   w.discordOnline=data.online
   if(first&&data.online){
    first=false
    announce(w,'Genel sohbet Discord’da da görünür. Lonca sohbeti için /lonca yaz.')
   }
  }
  if(!w.discordOnline||!Array.isArray(data?.events))return
  for(const item of data.events.slice(-24)){
   if(typeof item?.id!=='string'||!/^\d{15,21}$/.test(item.id)||seen.has(item.id))continue
   const name=typeof item.name==='string'?item.name.replace(/[^\p{L}\p{M}\d _.-]/gu,'').trim().slice(0,32):''
   const text=plain(item.text)
   if(!name||!text)continue
   seen.add(item.id)
   if(seen.size>256)seen.delete(seen.values().next().value)
   w.chat.push({discord:true,at:w.time,name,text,serial:++w.chatId})
   if(w.chat.length>24)w.chat.shift()
  }
 }
 function forward(data){
  if(closed||!w.discordOnline||muted(me,w)||banned(w,me.id))return
  try{host.send(data)}catch{w.discordOnline=false}
 }
 w.publicSay=(p,text)=>{
  if(p!==me)return
  const line=plain(text)
  if(line)forward({type:'chat',text:line,level:shownLevel(me)})
 }
 w.reportFall=(killer,life)=>{
  if(killer!==me.id&&w.players[killer])forward({type:'death',killer,life})
 }
 try{host.connect(me.id,receive)}catch{w.discordOnline=false}
 return {close(){
  closed=true;w.discordOnline=false
  delete w.publicSay;delete w.reportFall
  try{host.close()}catch{}
 }}
}
