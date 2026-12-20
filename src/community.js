import {rankOf,rankNames,rankColors} from './authority.js'
import {bountyFor} from './recovery.js'
import {heroes,lookFace,appearance} from './kin.js'
import {types} from './world.js'
import {progress,shownLevel,levelColor,levelCap} from './level.js'
import {stars} from './social.js'

const playerNames=new Intl.Collator('tr',{numeric:true})
const palette={f:'#fff5e2',a:'#78f394',b:'#62ecfa',c:'#ff7975',d:'#fa8fe7',e:'#fcea77',9:'#90a5ff',7:'#c8bdb6',6:'#ffb335',5:'#b08bfa',3:'#3ed3ac'}
const $=id=>document.getElementById(id)
Object.assign(palette,{0:'#171412',1:'#6377ce',2:'#42aa55',4:'#cb4444',8:'#959596'})
let alertKey=''
export function drawBroadcast(w,p){
 const alert=$('arenaAlert'),a=w.alert,key=a&&w.time-a.at<5?a.serial+'/'+a.at+'/'+a.text:''
 if(key!==alertKey){
  alertKey=key;alert.hidden=!key
  if(key)spans(alert,a.text)
 }
 const bar=$('wallMeter')
 const percent=Math.round(100*(1-(p.wallFatigue||0)))
 const show=!!p.climb||!p.dead&&percent<99
 if(bar.hidden===show)bar.hidden=!show
 if(show&&bar.getAttribute('aria-valuenow')!==String(percent)){
  bar.setAttribute('aria-valuenow',percent)
  bar.firstElementChild.style.transform='scaleX('+(percent/100)+')'
  bar.classList.toggle('tired',percent<25)
 }
}
function spans(node,value){
 node.replaceChildren()
 let tone='f'
 for(const token of value.split(/([&§][0-9a-fr])/gi)){
  if(!token)continue
  if(/^[&§][0-9a-fr]$/i.test(token)){
   const code=token[1].toLowerCase()
   tone=code==='r'?'f':code
   continue
  }
  const span=document.createElement('span')
  span.style.color=palette[tone];span.textContent=token
  node.append(span)
 }
}
export function writeChat(node,messages,now=0,history=false){
 node.replaceChildren()
 for(const m of messages){
  const age=Math.max(0,now-(m.at??now))
  if(!history&&age>=9)continue
  const row=document.createElement('div')
  if(!history){
   row.style.animationDelay=-age+'s'
   row.addEventListener('animationend',()=>row.remove(),{once:true})
  }
  row.className=(history?'history ':'')+'talkLine'+(m.system?' systemLine':'')
  if(m.discord){
   const source=document.createElement('b')
   source.textContent='[Discord] ';source.style.color='#bdc8ff'
   row.append(source)
  }
  if(!m.system&&m.level){
   const level=document.createElement('b')
   level.textContent='[Lv. '+m.level+'] ';level.style.color=levelColor(m.level)
   row.append(level)
   if(m.rank&&rankNames[m.rank]){
    const rank=document.createElement('b')
    rank.style.color=rankColors[m.rank];rank.textContent='['+rankNames[m.rank]+'] '
    row.append(rank)
   }
  }
  if(m.team){const tag=document.createElement('i');tag.textContent='Lonca ';row.append(tag)}
  const name=document.createElement('b')
  name.textContent=(m.guild?'['+m.guild+'] ':'')+m.name
  row.append(name,' › ')
  const body=document.createElement('span')
  if(m.discord)body.textContent=m.text
  else spans(body,m.text)
  row.append(body);node.append(row)
 }
 node.scrollTop=node.scrollHeight
}
function playerRow(q,self){
 const row=document.createElement('div')
 row.className='memberRow'+(self?' localMember':'')
 row.setAttribute('role','listitem')
 const rank=rankOf(q)
 row.dataset.rank=rank
 row.style.setProperty('--role',rank?rankColors[rank]:q.bot?'#c5b398':q.side===0?'#ff867a':q.side===1?'#ffcc5a':'#f5e2c0')
 const wolf=types[q.kind]?q.kind:3
 const {earned,needed}=progress(q.xp),level=shownLevel(q)
 const guild=q.roomGuild??q.guild,guildRank=q.roomGuildRank??q.guildRank
 const wanted=bountyFor(q)
 row.innerHTML='<canvas class="beastPic" width="112" height="112"></canvas><div class="memberName"><b></b><small></small></div>'+
  '<strong></strong><div class="memberLevel"><span style="color:'+levelColor(level)+'">LVL '+level+'</span>'+
  (self?'<small>'+(level===levelCap?'MAKSİMUM':earned+' / '+needed+' XP')+'</small><i><em style="width:'+100*earned/needed+'%"></em></i>':'')+'</div>'
 const tile=row.querySelector('canvas')
 tile.dataset.member=q.id
 tile.member=q
 tile.setAttribute('aria-label',q.name+' portresi')
 const name=row.querySelector('b')
 name.textContent=q.name;name.title=q.name
 if(rankOf(q)){
  const badge=document.createElement('i')
  badge.className='staffBadge';badge.textContent=rankNames[rankOf(q)]
  row.querySelector('.memberName').append(badge)
 }
 row.querySelector('.memberName small').textContent=(q.side===0?'Kızıl · ':q.side===1?'Kehribar · ':'')+(q.wolf?types[wolf].name:heroes[lookFace(q.outfit??appearance(q))])+(guild?'　'+stars(guildRank)+' '+guild:'')
 row.querySelector('strong').textContent=q.bot?'BOT':wanted?'KELLE · '+wanted:q.streak?q.streak+' seri':self?'SEN':''
 if(wanted)row.classList.add('markedTarget')
 return row
}
export function boardPanel(w,p,modal,refresh=false){
 const list=Object.values(w.players).sort((a,b)=>rankOf(b)-rankOf(a)||Number(b.id===p.id)-Number(a.id===p.id)||Number(!!a.bot)-Number(!!b.bot)||playerNames.compare(a.name,b.name))
 // Retain the scroll container and rendered portraits while Tab is held.
 let rows=refresh&&$('onlineList')
 if(!rows){
  modal('Oyuncular','<section id="partyBoard"><div id="onlineList" role="list"></div></section>')
  rows=$('onlineList')
 }
 const board=rows.parentElement
 const heading=$('dialog').querySelector('h2')
 const count='Oyuncular  ·  '+list.length
 if(heading.textContent!==count)heading.textContent=count
 board.classList.toggle('dense',list.length>6)
 board.dataset.cols=list.length>24?3:list.length>10?2:1
 for(let i=0;i<list.length;i++){
  const q=list[i],self=q.id===p.id
  const key=JSON.stringify([q.id,self,q.name,q.kind,q.bot,q.roomLevel??q.xp,q.wolf,q.outfit??appearance(q),q.roomGuild??q.guild,q.roomGuildRank??q.guildRank,q.side,q.streak,rankOf(q)])
  const old=rows.children[i]
  if(old?.rowKey===key)continue
  const row=playerRow(q,self)
  row.rowKey=key
  if(old)old.replaceWith(row)
  else rows.append(row)
 }
 while(rows.childElementCount>list.length)rows.lastChild.remove()
}
