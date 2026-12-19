import {dabCode,brushRadius,volumeSize,floodCode} from './bodypaint.js'
import {maxDabs,designParts,maskPixels,packMask,original,palettes,side} from './pelts.js'
const $=s=>document.getElementById(s)
const emblems={
 crest:['M3 4 9 8 15 8 21 4 19 16 12 22 5 16ZM7 11 10 12 9 14ZM17 11 14 12 15 14Z','M1 1Q2 10 11 11L9 18Q0 14 1 1M23 1Q22 10 13 11L15 18Q24 14 23 1','M4 4 10 7 12 1 14 7 20 4 18 11 23 16 17 15 12 23 7 15 1 16 6 11Z','M1 5 8 10 12 2 16 10 23 5 20 18 4 18ZM4 19H20V21H4Z'],
 ear:[5,3,0].map(y=>'M2 20L3 '+y+' 11 11 7 18ZM22 20L21 '+y+' 13 11 17 18Z')
}
const mark=(key,i)=>emblems[key]?'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+emblems[key][i]+'"/></svg>':''
const row=(key,labels)=>labels.map((x,i)=>'<button type="button" data-'+key+'="'+i+'">'+mark(key,i)+x+'</button>').join('')
const zones=['Kürk','Gövde','Giysi','Yele','Gözler','Desen']
const plates=['Çelik','Plaka','İskelet','Şerit','Sensör','Desen']
export const swatches=(labels,group='looks')=>`<div class="colorDeck">${labels.map((label,i)=>`<label><input id="tone${i}" type="color" aria-label="${label} rengi"><span>${label}<small></small></span></label>`).join('')}</div>
   <nav class="${group}">${palettes.map(([label,s],i)=>`<button data-look="${i}" style="--a:#${s.slice(0,6)};--b:#${s.slice(6,12)};--c:#${s.slice(24,30)}">${label}</button>`).join('')}</nav>`
export const symbolPad=location=>`<nav class="paintModes"><button id="decalMode" aria-pressed="true">Arma çiz</button><button id="modelMode">3B modelde boya</button></nav>
   <div class="modelPalette" hidden>
    <nav>${row('inktool',['Fırça','Silgi','Döndür'])}</nav>
    <label>Renk <input type="color" id="brushColor" value="#e34e2a"></label>
    <label>Boyut <input type="range" min="0" max="18" value="3" id="brushSize"></label>
    <nav>${row('frame',['Tümü','Yüz','Gövde','Bacak','Ayak'])}</nav>
    <small id="brushHint">Modelin üzerinde çiz. Sağ tuşla döndür, Shift ile sürükleyerek kaydır.</small>
    <nav><button id="fillBrush">Tümünü boya</button><button id="undoBrush">Geri al</button><button id="clearBrush">Sıfırla</button></nav>
   </div>
   <div class="designStamp">
    <canvas id="stamp" width="240" height="240" aria-label="Kendi simgeni çiz"></canvas>
    <div><strong>Simgeni çiz</strong>
     <small>${location} işlenir.</small>
     <nav>${row('brush',['Fırça','Silgi','Ayna'])}</nav>
     <nav>${row('stamp',['Pençe','Şimşek','Hilal'])}</nav>
     <nav><button id="undoDye">Geri al</button><button id="clearDye">Temizle</button></nav>
    </div>
   </div>`
export function designer(modal,p,k,type,back){
 const base=original(k,type)
 const saved=p.designs?.[k]||''
 const labels=k===4?plates:zones
 modal(type.name+'  /  Kurt tasarımı',`
 <section class="studio">
  <div class="mirror">
   <canvas id="figure" width="526" height="542" data-form="w${k}"></canvas>
   <nav class="turntable">${row('side',['Ön','Arka','Baş','Gövde'])}</nav>
   <small>Sürükle ve döndür · Tekerlekle yaklaş</small>
  </div>
  <div class="studioTools">
   ${swatches(labels)}
   <div class="attire"><strong>Baş</strong>${row('crest',['Yalın','Boynuz','Yele','Taç'])}</div>
   <div class="attire"><strong>${k===4?'Anten':'Kulak'}</strong>${row('ear',['Kısa','Orta','Uzun'])}</div>
   ${symbolPad(k===4?'Ön ve arka plakaya':'Göğüs ve sırta')}
   <nav class="studioFoot"><button id="returnDye">Geri</button><button id="resetDye">İlk görünüm</button><button id="applyDye">Kaydet ve kuşan</button></nav>
  </div>
 </section>`)
 const controls=document.querySelector('.studio'),view=$('figure')
 const brush=brushEditor(controls,view,base,saved,value=>{
  view.dataset.design=value
  $('applyDye').dataset.do='paint:'+k+':'+value
 })
 $('resetDye').onclick=brush.reset
 if(back)$('returnDye').onclick=back
 else $('returnDye').dataset.tab='inventory'
}

export function brushEditor(controls,view,base,saved,update){
 const pad=$('stamp'),ctx=pad.getContext('2d')
 const buttons=name=>[...controls.querySelectorAll('[data-'+name+']')]
 let colors,crest,ears,pixels,erase=false,mirror=false,paint=''
 const history=[]
 const code=()=>colors.join('').replaceAll('#','')+crest+ears+(paint?packMask(pixels).padEnd(96,'A')+paint:packMask(pixels))
 function select(group,id){
  for(const button of buttons(group))button.setAttribute('aria-pressed',String(+button.dataset[group]===id))
 }
 function refresh(brushOnly=false){
  const output=code()
  update(output===base?'':output)
  $('undoBrush').disabled=$('undoDye').disabled=!history.length
  $('clearBrush').disabled=!paint
  $('brushHint').textContent=paint.length>=maxDabs*8?'Çizim alanı doldu. Geri al veya boyayı sıfırla.':'Modelin üzerinde çiz. Sağ tuşla döndür, Shift ile sürükleyerek kaydır.'
  if(brushOnly)return
  select('crest',crest);select('ear',ears)
  select('look',palettes.findIndex(([,s])=>output.startsWith(s)))
  select('brush',+erase);buttons('brush')[2].setAttribute('aria-pressed',String(mirror))
  colors.forEach((color,i)=>{
   const control=$('tone'+i)
   if(control.value!==color)control.value=color
   control.parentElement.querySelector('small').textContent=color.toUpperCase()
  })
  ctx.fillStyle='#180e0b';ctx.fillRect(0,0,240,240)
  for(let i=0;i<pixels.length;i++){
   ctx.fillStyle=pixels[i]?colors[5]:i%side===11||i%side===12?'#594130':'#33241a'
   ctx.fillRect(i%side*10,Math.floor(i/side)*10,pixels[i]?10:9,pixels[i]?10:9)
  }
 }
 function load(value){
  const d=designParts(value||base)
  colors=d.colors;crest=d.crest;ears=d.ears;pixels=maskPixels(d.mask);paint=d.paint
  refresh()
 }
 function checkpoint(){
  const value=code()
  if(history.at(-1)!==value)history.push(value)
  if(history.length>36)history.shift()
 }
 function facing(i){
  view.paintCenter=null;view.paintX=0
  view.angle=[0,Math.PI,0,0][i]
  view.zoom=[0,0,.88,.76][i]
  view.focus=i===3?'body':''
  view.dataset.pose='fixed'
 }
 for(const b of buttons('side'))b.onclick=()=>facing(+b.dataset.side)
 for(let i=0;i<6;i++){
  const el=$('tone'+i)
  el.onpointerdown=el.onfocus=()=>checkpoint()
  el.oninput=()=>{colors[i]=el.value;refresh()}
 }
 buttons('crest').forEach((b,i)=>b.onclick=()=>{checkpoint();crest=i;refresh()})
 buttons('ear').forEach((b,i)=>b.onclick=()=>{checkpoint();ears=i;refresh()})
 buttons('look').forEach((b,i)=>b.onclick=()=>{checkpoint();colors=designParts(palettes[i][1]+'01').colors;refresh()})
 buttons('brush').forEach((b,i)=>b.onclick=()=>{if(i===2)mirror=!mirror;else erase=!!i;refresh()})
 let previous=null,held=null
 function dab(x,y,clear){
  if(x<0||y<0||x>=side||y>=side)return
  pixels[y*side+x]=clear?0:1
  if(mirror)pixels[y*side+side-x-1]=clear?0:1
 }
 function stroke(e){
  if(e.pointerId!==held)return
  const r=pad.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*side/r.width),y=Math.floor((e.clientY-r.top)*side/r.height)
  const [a,b]=previous||[x,y],steps=Math.max(1,Math.abs(x-a),Math.abs(y-b))
  for(let i=0;i<=steps;i++)dab(Math.round(a+(x-a)*i/steps),Math.round(b+(y-b)*i/steps),erase||!!(e.buttons&2))
  previous=[x,y];refresh()
 }
 pad.oncontextmenu=e=>e.preventDefault()
 pad.onpointerdown=e=>{
  checkpoint();held=e.pointerId;pad.setPointerCapture(held);previous=null
  stroke(e)
 }
 pad.onpointermove=stroke
 pad.onlostpointercapture=()=>{held=previous=null}
 buttons('stamp').forEach((b,n)=>b.onclick=()=>{
  checkpoint()
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
   const u=x-11.5,v=y-11.5
   const claw=[-6,0,6].some(a=>Math.abs(u-a+v*.38+.016*v*v)<1.7-.12*Math.abs(v)&&Math.abs(v)<10-Math.abs(a)*.42)
   const bolt=v>=-10&&v<=10&&((v<=1.5&&u>=-v*.67-5&&u<1.6-v*.42)||(v>=-1.5&&u>=-v*.43-1.6&&u<=5-v*.99))
   pixels[y*side+x]=Number([claw,bolt,u*u+v*v<104&&(u-4)**2+(v+2)**2>69][n])
  }
  refresh()
 })
 $('undoDye').onclick=()=>{if(history.length)load(history.pop())}
 $('clearDye').onclick=()=>{checkpoint();pixels.fill(0);refresh()}
 const tools=controls.querySelector('.modelPalette')
 let tool=0,painting=null,pan=false,lastPoint=null
 function setMode(active){
  tools.hidden=!active
  controls.querySelector('.designStamp').hidden=active
  $('modelMode').setAttribute('aria-pressed',String(active))
  $('decalMode').setAttribute('aria-pressed',String(!active))
  view.classList.toggle('directBrush',active&&tool!==2)
  if(active){view.angle=0;frame(0)}
  else facing(0)
 }
 function frame(n){
  const wolf=view.dataset.form[0]==='w'
  select('frame',n);view.zoom=n===0?0:n===2?.74:.91
  view.paintCenter=(wolf?[1.38,2.27,1.45,.7,.32]:[1.05,1.895,1.34,.65,.23])[n]
  view.paintX=0;view.paintTilt=0;view.dataset.pose='fixed'
 }
 $('modelMode').onclick=()=>setMode(true);$('decalMode').onclick=()=>setMode(false)
 buttons('frame').forEach((b,i)=>b.onclick=()=>frame(i))
 buttons('inktool').forEach((b,i)=>b.onclick=()=>{
  tool=i;select('inktool',i);view.classList.toggle('directBrush',tool!==2)
 })
 select('inktool',0)
 let lastCursor
 function dab3D(e){
  const r=view.getBoundingClientRect()
  const dist=lastCursor?Math.hypot(e.clientX-lastCursor.x,e.clientY-lastCursor.y):0
  const count=Math.min(20,Math.max(1,Math.ceil(dist/Math.max(8,r.height*.046))))
  for(let j=1;j<count;j++)sample3D(r,lastCursor.x+(e.clientX-lastCursor.x)*j/count,lastCursor.y+(e.clientY-lastCursor.y)*j/count)
  sample3D(r,e.clientX,e.clientY)
  lastCursor={x:e.clientX,y:e.clientY}
  refresh(true)
 }
 function sample3D(r,cx,cy){
  if(paint.length>=maxDabs*8)return
  const ratio=Math.min(r.width/view.width,r.height/view.height)
  const x=(cx-r.left-r.width/2)*2/(ratio*view.width)
  const y=(r.top+r.height/2-cy)*2/(ratio*view.height)
  const pos=view.hitInk?.(x,y)
  if(!pos){lastPoint=null;return}
  const size=+$('brushSize').value
  const [W,H,D]=volumeSize(view.dataset.form[0]==='w')
  const radius=brushRadius(size)
  const distance=lastPoint?Math.hypot((pos.x-lastPoint.x)*W,(pos.y-lastPoint.y)*H,(pos.z-lastPoint.z)*D):0
  if(lastPoint&&distance<radius*.53)return
  // Connect consecutive samples on the surface, never bridge a gap between limbs.
  const steps=distance>Math.max(10,radius*3)?1:Math.max(1,Math.ceil(distance/(radius*.82)))
  for(let j=1;j<=steps&&paint.length<maxDabs*8;j++){
   const q=lastPoint?lastPoint.clone().lerp(pos,j/steps):pos
   const sample=dabCode(q,size,$('brushColor').value,tool===1)
   if(!paint.endsWith(sample))paint+=sample
  }
  lastPoint=pos
 }
 view.inkDraw=true
 view.oncontextmenu=e=>e.preventDefault()
 view.addEventListener('pointerdown',e=>{
  if(!tools.offsetWidth||e.button!==0||tool===2&&!e.shiftKey)return
  e.preventDefault();painting=e.pointerId;pan=e.shiftKey;lastCursor=lastPoint=null
  view.setPointerCapture(painting)
  if(!pan){checkpoint();dab3D(e)}
 },true)
 view.addEventListener('pointermove',e=>{
  if(e.pointerId!==painting)return
  e.preventDefault()
  if(pan){
   const scale=(view.dataset.form[0]==='w'?3.5:2.2)*(1-.58*(view.zoom||0))/view.clientHeight
   view.paintX=Math.max(-1.3,Math.min(1.3,(view.paintX||0)-e.movementX*scale))
   view.paintCenter=Math.max(0,Math.min(3,(view.paintCenter??1.1)+e.movementY*scale))
  }else dab3D(e)
 },true)
 view.addEventListener('lostpointercapture',()=>{painting=null;lastPoint=null;pan=false})
 $('fillBrush').onclick=()=>{
  checkpoint();paint=floodCode($('brushColor').value);refresh(true)
 }
 $('undoBrush').onclick=()=>$('undoDye').click()
 $('clearBrush').onclick=()=>{checkpoint();paint='';refresh()}
 load(saved)
 return {reset(){checkpoint();load(base)}}
}
