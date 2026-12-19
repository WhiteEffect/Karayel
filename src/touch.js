// Pointer capture keeps each thumb bound to its own control, including when
// the aiming finger crosses a button or the stick travels outside its ring.
const icons={
 menu:'M4 6H20M4 12H16M4 18H20',
 bag:'M9 6V4Q9 2 12 2T15 4V6M5 21V10Q5 6 9 6H15Q19 6 19 10V21ZM5 14H19M9 14V16M2 13V19M22 13V19',
 chat:'M3 4H21V17H11L5 21V17H3ZM7 9H17M7 12.5H13',
 camera:'M2 7H7L9 4H15L17 7H22V20H2ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
 jump:'M5 12L12 5L19 12M12 5V18M6 21H18',
 zoom:'M17 10A7 7 0 1 1 3 10A7 7 0 0 1 17 10ZM15 15L22 22M7 10H13M10 7V13',
 map:'M2 5L9 3L15 6L22 3V19L15 22L9 19L2 21ZM9 3V19M15 6V22',
 form:'M3 8A10 10 0 0 1 20 6L21 8M21 3V8H16M21 16A10 10 0 0 1 4 18L3 16M3 21V16H8M9 11L12 8L15 11L12 16Z',
 gallop:'M2 6H11M1 11H8M4 16H8M12 20L19 12L14 9L17 5M11 13L15 9L19 10L22 9M9 19L14 16M22 4A1.6 1.6 0 1 1 18.8 4A1.6 1.6 0 1 1 22 4',
 roll:'M4 11A8 8 0 1 1 8 19M4 11L2 6M4 11L9 8M15 11A3 3 0 1 1 9 11A3 3 0 1 1 15 11',
 crouch:'M18 5A2 2 0 1 1 14 5A2 2 0 1 1 18 5M13 9L7 14L14 16L9 21H4M12 10L16 14H21M5 5V10M2 7L5 10L8 7',
 shift:'M4 8L12 13L20 8M4 13L12 18L20 13M4 21H20',
 roar:'M4 5L10 10V14L4 19ZM13 8Q17 12 13 16M17 4Q25 12 17 20',
 power:'M13 2L5 13H11L10 22L20 9H13Z',
 use:'M6 13V6A2 2 0 0 1 10 6V11V4A2 2 0 0 1 14 4V11V6A2 2 0 0 1 18 6V12V9A2 2 0 0 1 22 9V14L18 21H9L2 14Q1 11 4 12L6 14',
 sword:'M8 14L17 4L22 2L20 7L10 16M5 11L13 19M8 16L3 21',
 pick:'M3 21L16 8M7 3Q18 4 21 17L14 10ZM15 6L18 3'
}
function draw(name){
 if(name==='claw')return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M1 22 10 3 14 1 7 18ZM8 23 17 4 20 2 14 19ZM15 24 22 7 24 6 20 19Z"/></svg>'
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[name]+'"/></svg>'
}
export function stickVector(x,y,r){
 const distance=Math.hypot(x,y),speed=Math.max(0,Math.min(1,(distance/r-.13)/.87))
 const scale=speed/(distance||1)
 return {right:x*scale,forward:-y*scale}
}
export function touchControls({cfg,ready,look,press,release,menu}){
 const $=id=>document.getElementById(id)
 const root=$('touchPad'),active=new Map()
 const make=(name,title,label='')=>'<button type="button" data-pad="'+name+'" aria-label="'+title+'">'+draw(name)+'<span>'+label+'</span></button>'
 root.innerHTML='<div id="touchTools">'+make('menu','Oyun menüsü')+make('chat','Sohbet')+make('bag','Envanter')+make('camera','Kamerayı değiştir')+'</div>'+
  '<div id="touchMove"><div id="moveExtras">'+make('map','Harita')+make('zoom','Yakınlaştır')+make('crouch','Eğil')+make('shift','Yavaşla')+make('gallop','Dört ayak koşusu')+'</div>'+
  '<div id="stick" data-pad="stick" aria-label="Hareket"><i></i></div></div>'+
  '<div id="touchActions">'+make('jump','Zıpla')+make('sword','Saldır veya kaz')+make('power','Yetenek','Güç')+make('form','Dönüş','Kurt')+make('roar','Kükre')+make('roll','Takla','Takla')+
  '<button id="nextPower" data-pad="next" aria-label="Yetenek değiştir"><span></span><b>›</b></button></div>'
 const controls=Object.fromEntries([...root.querySelectorAll('[data-pad]')].map(el=>[el.dataset.pad,el]))
 const stick=controls.stick,thumb=stick.firstElementChild
 const pad={enabled:false,right:0,forward:0,held:key=>pad.enabled&&controls[key].classList.contains('held')}
 const touch=matchMedia('(pointer: coarse)')
 const updateMode=()=>{
  reset()
  pad.enabled=cfg.touchMode===1||!cfg.touchMode&&touch.matches
  $('touchReturn').hidden=pad.enabled||!touch.matches
  document.documentElement.classList.toggle('touch',pad.enabled)
  root.hidden=!pad.enabled
 }
 const tools=['menu','bag','chat','camera','next']

 function moveStick(e,contact){
  const x=e.clientX-contact.x,y=e.clientY-contact.y,r=contact.radius
  const scale=Math.min(1,r/(Math.hypot(x,y)||1))
  thumb.style.transform='translate('+x*scale+'px,'+y*scale+'px)'
  Object.assign(pad,stickVector(x,y,r))
 }
 function finish(e){
  const contact=active.get(e.pointerId)
  if(!contact)return
  const {key,el}=contact
  active.delete(e.pointerId)
  el.classList.remove('held')
  if(key==='stick'){thumb.style.transform='';pad.right=pad.forward=0}
  if(key==='power'||key==='sword')release(key,e.type!=='pointerup')
 }
 function reset(){
  for(const id of [...active.keys()])finish({pointerId:id,type:'reset'})
  pad.right=pad.forward=0
 }
 function down(e){
  if(!pad.enabled||!ready()||e.button!==0)return
  const el=e.target.closest('[data-pad]')||e.target.closest('#slots>[data-item]')||e.target
  const key=el.dataset.pad||(el.hasAttribute('data-item')?'slot':'look')
  if(tools.includes(key))return
  if(key==='look'&&el!==$('world'))return
  e.preventDefault()
  if(key==='slot'){press('use:'+Array.from($('slots').children).indexOf(el));return}
  if(el.classList.contains('held')||active.has(e.pointerId))return
  el.setPointerCapture(e.pointerId)
  const contact={key,el,x:e.clientX,y:e.clientY}
  active.set(e.pointerId,contact);el.classList.add('held')
  if(key==='stick'){
   const box=stick.getBoundingClientRect()
   Object.assign(contact,{x:box.left+box.width/2,y:box.top+box.height/2,radius:box.width*.35})
   moveStick(e,contact)
  }else if(!['look','map','shift','zoom','crouch'].includes(key))press(key)
 }
 function drag(e){
  const contact=active.get(e.pointerId)
  if(!contact)return
  if(contact.key==='stick')return moveStick(e,contact)
  if(!['look','power','sword'].includes(contact.key))return
  const scale=2.65/Math.min(innerHeight,innerWidth)
  look((e.clientX-contact.x)*scale,(e.clientY-contact.y)*scale)
  contact.x=e.clientX;contact.y=e.clientY
 }
 const game=$('game')
 game.addEventListener('pointerdown',down)
 game.addEventListener('pointermove',drag)
 for(const end of ['pointerup','pointercancel','lostpointercapture'])game.addEventListener(end,finish)
 game.addEventListener('contextmenu',e=>{if(pad.enabled)e.preventDefault()})
 root.addEventListener('click',e=>{
  e.stopPropagation()
  const k=e.target.closest('[data-pad]')?.dataset.pad
  if(ready()&&tools.includes(k))menu(k)
 })
 const labels=(el,image,title)=>{
  if(el.dataset.image!==image){el.firstElementChild.outerHTML=draw(image);el.dataset.image=image}
  if(el.lastElementChild.textContent!==title)el.lastElementChild.textContent=title
 }
 function update(p,base,near,power){
  if(!pad.enabled)return
  const wolf=p.wolf&&!base
  if(root.dataset.form!==(wolf?'wolf':base?'hall':'human'))root.dataset.form=wolf?'wolf':base?'hall':'human'
  if(controls.power.hidden!==(!wolf&&!near))controls.power.hidden=!wolf&&!near
  if(controls.form.hidden!==base)controls.form.hidden=base
  controls.gallop.classList.toggle('engaged',!!p.gallop)
  const instinct=p.kind===3&&p.charge>=100
  labels(controls.roar,'roar',instinct?'İçgüdü':'')
  controls.roar.setAttribute('aria-label',instinct?'Kükre ve İçgüdü kullan':'Kükre')
  controls.roll.classList.toggle('engaged',!!p.launch)
  labels(controls.power,near?'use':'power',near?'Kullan':p.aimIce?'Bırak':'Güç')
  labels(controls.form,'form',wolf?'İnsan':'Kurt')
  controls.sword.hidden=!wolf&&p.slot>=2
  labels(controls.sword,wolf?'claw':p.slot===1?'pick':'sword','')
  if(controls.next.hidden!==(!wolf&&near!=='anthem'))controls.next.hidden=!wolf&&near!=='anthem'
  const next=near==='anthem'?'Sonraki kıta':power
  if(controls.next.firstChild.textContent!==next)controls.next.firstChild.textContent=next

 }
 $('touchReturn').onclick=()=>{if(ready())menu('menu')}
 touch.addEventListener('change',updateMode)
 window.addEventListener('orientationchange',reset)
 updateMode()
 return Object.assign(pad,{reset,updateMode,update})
}
