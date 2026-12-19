import {dances,pages,dancePose} from './dances.js'

// Each engraving uses the actual choreography, projected into a small silhouette.
function engraving(id){
 const {limbs,lean,bend,drop,look}=dancePose(id,.54+id%4*.23)
 const x=lean*15+2*look,y=-6+drop*12
 let path='M0 '+(y+11)+'L'+x+' '+y
 for(const [i,l] of limbs.entries()){
  const d=i?1:-1,ax=x+5*d,ay=y+1
  const ex=ax+d*9*Math.sin(l.open),ey=ay+9*Math.cos(l.open)*Math.cos(l.lift)
  const hx=ex+d*10*Math.sin(l.open-l.inside),hy=ey+10*Math.cos(l.open)*Math.cos(l.lift+l.flex)
  const kx=d*(6+6*l.spread)+7*l.step,ky=y+19
  path+=' M'+x+' '+y+'L'+ax+' '+ay+'L'+ex+' '+ey+'L'+hx+' '+hy
  path+=' M0 '+(y+10)+'L'+kx+' '+ky+'L'+(kx+d*3-6*l.knee)+' '+(ky+8-6*l.step)
 }
 return '<g class="etchedMove"><path d="'+path+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="4.4"/><circle cx="'+(x+lean*6+2*bend)+'" cy="'+(y-7.6)+'" r="4.35" fill="currentColor"/></g>'
}
const polar=(angle,r)=>[300+Math.sin(angle)*r,300-Math.cos(angle)*r]
const at=(a,r)=>polar(a,r).join(' ')
function sector(i,id){
 const a=i*Math.PI/5,h=Math.PI*.096
 const path='M'+at(a-h,290)+' A290 290 0 0 1 '+at(a+h,290)+' L'+at(a+h,151)+' A151 151 0 0 0 '+at(a-h,151)+' Z'
 const [x,y]=polar(a,219)
 return '<g class="gestureSlot" tabindex="0" role="button" aria-label="'+dances[id]+'" data-move="'+id+'">'+
  '<path class="wedge" d="'+path+'"/><g transform="translate('+x+' '+y+')">'+
  '<text class="hotNum" y="-38">'+((i+1)%10)+'</text><g transform="translate(0,-8) scale(1.12)">'+engraving(id)+'</g>'+
  '<text class="danceText" y="36">'+dances[id]+'</text></g></g>'
}
export function danceMenu(modal,p,choose){
 let page=Math.floor((p.dance?.id||0)/10),current=p.dance?.id??0,until=0
 modal('Hareketler','<section id="danceMenu" aria-label="Dans ve ifadeler">'+
  '<header><button aria-label="Önceki sayfa">‹</button><div><small></small><strong></strong></div><button aria-label="Sonraki sayfa">›</button></header>'+
  '<div class="orbitDisc"><svg viewBox="0 0 600 600"><defs>'+
  '<radialGradient id="antique"><stop offset=".48" stop-color="#1e1511"/><stop offset=".8" stop-color="#39261b"/><stop offset="1" stop-color="#150f0d"/></radialGradient>'+
  '<radialGradient id="focusGold"><stop offset=".46" stop-color="#743319"/><stop offset=".82" stop-color="#a75826"/><stop offset="1" stop-color="#572317"/></radialGradient>'+
  '</defs><circle cx="300" cy="300" r="297" fill="#130e0c" stroke="#c49858" stroke-width="2"/>'+
  '<circle cx="300" cy="300" r="293" fill="none" stroke="#ac7941" stroke-width="2" stroke-dasharray="1 5.137"/><g id="motionRing"></g></svg>'+
  '<div class="motionPreview"><canvas width="328" height="328" id="figure" data-pose="dance"></canvas><b></b></div></div>'+
  '<footer><span>← →　Sayfa</span><button>'+(p.dance?'Dansı durdur':'Kapat')+'　B</button><span>1 – 0　Seç</span></footer></section>')
 const el=document.getElementById('danceMenu'),ring=el.querySelector('#motionRing'),preview=el.querySelector('canvas')
 function highlight(id){
  current=id
  for(const item of ring.children)item.setAttribute('aria-pressed',Number(item.dataset.move)===id)
  el.querySelector('.motionPreview b').textContent=dances[id]
  if(preview.dataset.dance!==String(id)){preview.dataset.dance=id;preview.since=null}
 }
 function paint(step){
  page=(page+step+pages.length)%pages.length
  el.querySelector('small').textContent='HAREKETLER　·　0'+(page+1)+' / 05'
  el.querySelector('strong').textContent=pages[page]
  ring.innerHTML=Array.from({length:10},(_,i)=>sector(i,page*10+i)).join('')
  highlight(step?page*10:current)
 }
 paint(0)
 const move=e=>e.target.closest('[data-move]')
 const hover=e=>{const target=move(e);if(target)highlight(+target.dataset.move)}
 ring.addEventListener('pointerover',hover)
 ring.addEventListener('focusin',hover)
 ring.onclick=e=>{const target=move(e);if(target)choose(+target.dataset.move)}
 const [prev,next,stop]=el.querySelectorAll('button')
 prev.onclick=()=>paint(-1);next.onclick=()=>paint(1);stop.onclick=()=>choose(-1)
 el.onwheel=e=>{
  e.preventDefault()
  if(!e.deltaY||e.timeStamp<until)return
  until=e.timeStamp+205;paint(Math.sign(e.deltaY))
 }
 return code=>{
  if(code==='KeyB')choose(-1)
  if(code==='ArrowLeft'||code==='ArrowRight')paint(code==='ArrowLeft'?-1:1)
  if(code==='Enter'||code==='Space')choose(current)
  if(/^(Digit|Numpad)[0-9]$/.test(code))choose(page*10+(Number(code.at(-1))+9)%10)
 }
}
