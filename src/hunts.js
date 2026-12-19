import {portrait} from './chronicle.js'
import {play} from './sound.js'

const trophies={2:'İKİLİ AV',3:'ÜÇLÜ AV',4:'DÖRTLÜ AV',5:'SÜRÜ AVCISI'}
const ranks={3:'İZ SÜREN',5:'ALFA',10:'GECE PENÇESİ',15:'KARAYEL',20:'ARANIYOR'}
function badge(e){
 const weapon=e.headshot?'head':['claw','blade','power'].includes(e.weapon)?e.weapon:'power'
 return '<i class="weaponArt '+weapon+'" aria-hidden="true"></i>'
}
// Rasterise the portrait, clipped panel and SVG shadow under the loading
// screen. This preview never enters the live feed or triggers an award.
export function prepareMedal(game){
 const preview=document.createElement('div')
 preview.id='medalPreview'
 preview.setAttribute('aria-hidden','true')
 preview.innerHTML='<article class="hunt award personal">'+portrait(0)+'<div class="hunters">'+badge({weapon:'claw'})+'</div></article>'
 game.append(preview)
}
function show(feed,row){
 feed.prepend(row)
 if(feed.children.length>4)feed.lastElementChild.remove()
 setTimeout(()=>row.remove(),5000)
}
export function roomBanner(feed,e){
 const joined=e.type==='joined',row=document.createElement('article')
 row.className='hunt roomChange '+(joined?'entered':'departed')
 row.innerHTML='<div class="hunters"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M13 4h7v16h-7M3 12h12m-5-5 5 5-5 5"/></svg><b></b></div><strong></strong>'
 row.querySelector('b').textContent=e.msg
 row.querySelector('strong').textContent=joined?'Oyuna katıldı':'Oyundan ayrıldı'
 show(feed,row)
}
export function huntBanner(feed,e,killer,own){
 const multi=e.rapid>1?trophies[e.rapid]||'AV ZİNCİRİ ×'+e.rapid:''
 const rank=ranks[e.streak]||(e.streak>20&&e.streak%5===0?'DURDURULAMAZ':'')
 const title=multi||rank||(e.oneHit?'TEK VURUŞ':e.headshot?'KAFADAN':e.bounty?'KELLE AVCISI':'')
 const row=document.createElement('article')
 row.className='hunt'+(own?' personal':'')+(title?' award':'')
 row.innerHTML=portrait(e.kind||0)+'<div class="hunters"><b></b>'+badge(e)+'<span></span></div><strong></strong><small></small>'
 row.querySelector('b').textContent=killer?.name||'Avcı'
 row.querySelector('.hunters span').textContent=e.msg
 row.querySelector('strong').textContent=title
 const details=[multi&&rank,e.severed&&'Baş koparma',e.headshot&&title!=='KAFADAN'&&'Kafadan',e.oneHit&&title!=='TEK VURUŞ'&&'Tek vuruş',e.streak>1&&'Seri '+e.streak,e.bounty&&'+'+e.bounty+' altın',e.posted&&'Kelle '+e.posted]
 const meta=details.filter(Boolean)
 row.querySelector('small').textContent=e.bounty?'+'+e.bounty+' altın':e.streak>1?'×'+e.streak:!title&&meta[0]||''
 row.setAttribute('aria-label',[killer?.name||'Avcı',e.msg,title,...meta].filter(Boolean).join(' · '))
 show(feed,row)
 if(own){
  if(e.headshot)play('bullseye',.57)
  if(multi||rank||e.bounty)play('streak',.57,Math.min(1.3,.92+.055*(e.rapid||1)))
  else if(!e.headshot)play('hunt',.46)
 }
}
