import {miningSpeed,swordDamage} from './kin.js'
import {healAmount,restoreTime} from './recovery.js'
import {talons} from './gear.js'
import {inks,inkBonus,zones,pieceArt,ownsMark,countParts} from './ink.js'
import {art,modal,$} from './ui.js'
import {hotCount,balance} from './pack.js'
import {heroes,types,claws,near,stations,values,oreNames,maxHp,safe} from './world.js'

const clawLore=[
 'Tıfılın ilk avından kalan kemikler, sığınağın ocağında sertleştirildi.',
 'Kuzey geçidinin buzu, ateşin başında bile erimez.',
 'Damarlarında biriken kor, üçüncü darbede yarılır.',
 'İki uç birbirine değdiğinde havaya keskin bir ozon kokusu yayılır.',
 'Bu pençenin çeliği, sahibinin yaralarını rakibinin kanıyla kapatır.',
 'Işığı yedi renge böler. Son renk söndüğünde avın adımı kesilir.',
 'Közden dövülen uçlar savrulduktan sonra da yanar.',
 'Uçlarına oyulmuş ince kanallar, savuruşun rüzgârını tek darbede toplar.',
 'Zehirli madenin yeşil tortusu, açılan yarayı derinleştirir.'
]
const lore={
 sword:'Sığınak muhafızlarının kılıcı. Kabzasındaki çentikler, düello kapısında tutulan nöbetleri sayar.',
 pick:'İlk madenciler taşın içindeki damarı bu kazmanın yankısından tanırdı.',
 heal:'Avdan kalan son nabız. Bir rakip indirerek bir can puanı kazanırsın.',
 a0:'İlk kıvılcım göze gelmeden siperliğini indir.',
 a1:'Göğsündeki metal pullar bir pençenin bıraktığı iz gibi üst üste biner.',
 a2:'Dar geçitlerde çöken muhafızların dizlerinde hâlâ bu çeliğin izi var.',
 loot:'Düelloların ganimeti, sığınağa dönene kadar çantanda kalır.'
}
const heart='<svg class="healGem" viewBox="0 0 48 48" aria-hidden="true">'+
 '<path d="M24 43 4 23 3 13 10 6 18 5 24 10 30 5 38 6 45 13 44 23Z" fill="#660f1a" stroke="#e6b36e" stroke-width="2"/>'+
 '<path fill="#ee3743" d="M24 38 7 21 6 14 12 8 18 8 24 13 30 8 37 9 42 14 40 21Z"/>'+
 '<path fill="#b41027" d="M24 38V13L31 9 39 19Z"/><path fill="#ffb19a" d="M7 15 13 9 18 9 13 12 9 19Z"/>'+
 '<path stroke="#6c0c17" stroke-width="7" d="M24 14V31M15.5 22.5H32.5"/><path stroke="#fff3d7" stroke-width="5" d="M24 14V31M15.5 22.5H32.5"/></svg>'
const image=v=>v.heal?heart:art(v.image)
function item(p,id){
 if(!id)return {name:'Boş yuva'}
 const n=+id[1]
 if(id==='heal')return {name:'Can puanı',heal:true,tag:p.healPoints||0,active:!!(p.howl||p.recoverHealth),desc:'Önce +'+healAmount(p)+' can. Hasar almazsan '+restoreTime+' saniyede tamamen iyileşirsin.'}
 if(id==='sword')return {name:'Kılıç',image:6,active:!p.wolf&&!p.slot,desc:swordDamage(p,maxHp({...p,wolf:false}))+' hasar'}
 if(id==='pick')return {name:'Kazma',image:7,active:!p.wolf&&p.slot===1,desc:miningSpeed(p).toFixed(2)+' blok/sn'}
 if(id[0]==='a')return {name:['Başlık','Göğüslük','Dizlik'][n],image:27+n,active:p.plates[n],takeOff:p.plates[n],desc:'İnsan formunda %4 hasar azaltır'}
 if(id[0]==='c')return {name:claws[n]+' pençe',image:40+n,active:p.wolf&&p.claw===n,desc:talons[n].text}
 
 if(id[0]==='o')return {name:oreNames[n],image:13+n,tag:p.stacks[n],desc:p.stacks[n]*values[n]+' altın',ore:true}
 return {name:'Ganimet',image:18,tag:balance(p,values),desc:'Çantadaki altın değeri',ore:true}
}
export function hotbar(p){
 return p.grid.slice(0,hotCount).map((id,i)=>{
  const v=item(p,id)
  const ready=safe(p)&&id?.startsWith('c')&&Number(id.slice(1))===p.claw
  return '<div class="'+(v.active||!p.wolf&&!id&&p.slot===2+i?'on':ready?'prepared':'')+'" '+(ready?'title="Arenada kullanılacak pençe" ':'')+'data-item="'+(id||'')+'">'+(id?image(v):'')+'<b>'+(i+1)+'</b>'+
   (v.heal?'<span class="healCount">'+v.tag+'</span>':'')+'</div>'
 }).join('')
}
// Retain canvases and their backing textures across form and health changes.
export function syncHotbar(container,p){
 const layout=p.grid.slice(0,hotCount).join('|')
 if(layout!==container.slotLayout){
  container.slotLayout=layout
  container.innerHTML=hotbar(p)
  return
 }
 for(let i=0;i<hotCount;i++){
  const slot=container.children[i],id=p.grid[i],v=item(p,id)
  const ready=safe(p)&&id?.startsWith('c')&&Number(id.slice(1))===p.claw
  slot.className=v.active||!p.wolf&&!id&&p.slot===2+i?'on':ready?'prepared':''
  if(ready)slot.title='Arenada kullanılacak pençe'
  else slot.removeAttribute('title')
  if(v.heal)slot.querySelector('.healCount').textContent=v.tag
 }
}
export function inventory(queue,player,open){
 let zone=-1,selected=-1,last='',drag=-1,preview=false,selectedId=null
 const dialog=$('dialog'),tip=$('itemLore')
 let hovered=-1,tipWidth=0,tipHeight=0
 function hideLore(){
  hovered=-1;tip.hidden=true
 }
 function showLore(el,i,e){
  const p=player(),id=p.grid[i]
  if(drag>=0||!id)return hideLore()
  if(hovered!==i){
   hovered=i
   const v=item(p,id),claw=id[0]==='c'?talons[+id[1]]:null
   const type=claw?'Kurt pençesi':v.heal?'İyileştirme':v.ore?'Çanta':id[0]==='a'?'İnsan zırhı':'İnsan ekipmanı'
   const story=claw?clawLore[+id[1]]:lore[id]||'Sığınakta envanterden satılabilen bir cevher. Her parçanın değeri '+values[+id[1]]+' altın.'
   const action=v.ore?'':v.heal?'Sağ tıkla iyileş':v.takeOff?'Sağ tıkla çıkar':v.active?'Kuşanıldı':'Sağ tıkla kuşan'
   tip.style.setProperty('--accent',claw?.color||(v.heal?'#ff8176':'#ffc579'))
   tip.innerHTML='<div class="loreHead">'+image(v)+'<div><small>'+type+(v.tag!=null?'  ·  '+v.tag:'')+'</small><strong>'+v.name+'</strong></div></div>'+
    '<p>'+story+'</p><div class="effect">'+v.desc+'</div><div class="loreFoot"><b>1–6</b> Taşı / değiştir<span>'+action+'</span></div>'
   tip.hidden=false
   tipWidth=tip.offsetWidth;tipHeight=tip.offsetHeight
  }
  const rect=e?null:el.getBoundingClientRect()
  const x=e?e.clientX:rect.right,y=e?e.clientY:rect.top
  tip.style.left=Math.max(8,x+tipWidth+24>innerWidth?x-tipWidth-16:x+16)+'px'
  const above=y-tipHeight-14
  tip.style.top=Math.max(8,above>=8?above:Math.min(y+14,innerHeight-tipHeight-8))+'px'
 }
 dialog.addEventListener('scroll',hideLore)
 window.addEventListener('blur',hideLore)
 function collection(p){
  const cards=inks.map((v,id)=>{
   const owned=ownsMark(p,zone,id),current=p.marks[zone]===id
   return '<button class="piece" data-piece="'+id+'" aria-pressed="'+current+'" '+(owned?'':'disabled')+'>'+pieceArt(id,zone)+'<b>'+v.name+'</b><small>'+(current?'Takılı':owned?'Tak':'Kilitli')+' · '+countParts(p,id)+'/5</small></button>'
  }).join('')
  return '<section class="album"><div><b>'+zones[zone]+' dövmeleri</b><button id="backPack">‹　Çantaya dön</button></div><div class="pieces">'+cards+
   '<button class="piece" data-piece="-1" '+(p.marks[zone]===-1?'disabled':'')+'><span>×</span>Çıkar</button></div><p>Yeni parçalar Ay ve Güneş kasalarından çıkar.</p></section>'
 }
 function select(i){
  if(zone>=0){
   const p=player(),n=p.marks[zone]
   $('inspect').innerHTML='<div><strong>'+zones[zone]+'　·　'+(n<0?'Boş':inks[n].name)+'</strong><br><small>'+(zone===0?'Gövdeye dövme takınca +'+inkBonus(p)+' azami can kazanırsın.':'Kol ve bacak dövmeleri görünümü değiştirir.')+'</small></div>'
   return
  }
  selected=i
  const p=player(),id=p.grid[i],v=item(id==='heal'?p:{...p,wolf:preview},id)
  selectedId=id||null
  dialog.querySelectorAll('[data-cell]').forEach(el=>el.classList.toggle('chosen',+el.dataset.cell===i))
  $('inspect').innerHTML=id?image(v)+'<div><strong>'+v.name+'</strong><br><small>'+v.desc+'</small></div>'+
   (v.ore?(safe(p)?'<button class="opt" id="sellBag">Çantayı sat</button>':''):'<button class="opt" id="wear">'+(v.heal?'İyileş':v.takeOff?'Çıkar':v.active?'Kuşanıldı':'Kuşan')+'</button>'):(document.documentElement.classList.contains('touch')?'<small>İncelemek için eşyaya dokun.</small>':'<small>Bir eşya seç veya sürükle.</small>')
  if($('wear')){
   $('wear').disabled=v.active&&!v.takeOff
   $('wear').onclick=()=>{if(player().grid[i]===id)queue('use:'+i)}
  }
  if($('sellBag'))$('sellBag').onclick=()=>queue('sell')
 }
 function move(from,to){
  if(from===to||!player().grid[from])return
  selectedId=player().grid[from];queue('move:'+from+':'+to)
  last=''
 }
 function update(force=false){
  const p=player(),touch=document.documentElement.classList.contains('touch')
  if(force){zone=-1;selected=-1;selectedId=null;drag=-1;preview=!!p.wolf}
  const sig=[preview,zone,p.outfit,p.costume,p.hero,p.healPoints,!!p.howl,!!p.recoverHealth,p.maimed,...p.inkParts,...p.grid,...p.stacks,...p.plates,p.bag,p.kind,p.wolf,...p.marks,p.ink,p.claw,p.slot,near(p),safe(p)].join()
  if(!force&&(last===sig||drag>=0))return
  hideLore()
  if(selectedId)selected=p.grid.indexOf(selectedId)
  last=sig
  const display={...p,wolf:preview}
  const cells=p.grid.map((id,i)=>{
   const v=item(display,id)
   return '<button class="cell '+(v.active?'equipped':'')+'" data-cell="'+i+'" draggable="'+!!id+'" data-name="'+v.name+'" aria-describedby="itemLore" aria-label="'+(i+1)+' · '+v.name+'">'+(id?image(v):'')+(i<hotCount?'<b>'+(i+1)+'</b>':'')+(v.tag!=null?'<small>'+v.tag+'</small>':'')+'</button>'
  })
  const station=near(p)
  const previous=$('figure')
  const keep=zone>=0&&previous?.dataset.region===String(zone)&&previous.dataset.form[0]===(preview?'w':'h')
  modal('Envanter','<section id="pack">'+
   '<div class="kit"><div class="mirror"><nav class="wearTabs"><button id="wolfTab" aria-pressed="'+preview+'">Kurt</button><button id="humanTab" aria-pressed="'+!preview+'">İnsan</button></nav><canvas id="figure" width="360" height="360" data-form="'+(preview?'w'+p.kind:'h'+p.hero)+'"></canvas><small>'+(zone>=0?'Çift tıkla bölgeye yaklaş':'Basılı tutup döndür')+'</small>'+(safe(p)?preview?'<button class="quickPaint" data-tab="dye">Kurt tasarla</button>':'<button class="quickPaint" data-tab="tailor">İnsan tasarla</button>':'')+'<div class="plateSlots" '+(preview?'hidden':'')+'>'+p.plates.map((active,i)=>'<button class="'+(active?'worn':'')+'" title="'+['Başlık','Göğüslük','Dizlik'][i]+'" data-plate="'+i+'">'+art(27+i)+'</button>').join('')+'</div><small>'+(preview?types[p.kind].name+' · '+claws[p.claw]+' pençe':'İnsan zırhı　·　%'+(4*p.plates.filter(Boolean).length)+' koruma')+'</small></div><div class="locker">'+(preview?'<div class="bodyMarks">'+zones.map((v,i)=>'<button data-mark="'+i+'" aria-pressed="'+(i===zone)+'" title="'+v+' · '+(p.marks[i]>=0?inks[p.marks[i]].name:'Boş')+'">'+(p.marks[i]>=0?pieceArt(p.marks[i],i):'<i>+</i>')+v+'</button>').join('')+'</div>':'')+(zone>=0?collection(p):'<div class="cells">'+cells.slice(hotCount).join('')+'</div><h3>Hızlı erişim</h3><div class="cells">'+cells.slice(0,hotCount).join('')+'</div>')+
   '</div></div><div id="inspect" class="line"></div><small>'+(touch?'Eşyaya, ardından taşımak istediğin yuvaya dokun.':(preview?'Üstte bölge seçerek dövme tak. Sağ tıkla çıkar.':'Zırhı takmak veya çıkarmak için simgesine tıkla.')+' 1–6 ile taşı.')+'</small>'+
   (station>=0?'<button class="opt" id="interact">'+stations[station].name+'</button>':'')+'</section>')
  function switchPreview(wolf){
   if(!wolf)zone=-1
   preview=wolf;selectedId=null;selected=-1;last='';update()
  }
  $('wolfTab').onclick=()=>switchPreview(true)
  $('humanTab').onclick=()=>switchPreview(false)
  if(station>=0)$('interact').onclick=()=>open(stations[station].tab)
  for(const el of dialog.querySelectorAll('[data-plate]'))el.onclick=()=>queue('use:'+p.grid.indexOf('a'+el.dataset.plate))
  for(const el of dialog.querySelectorAll('[data-mark]')){
   const i=+el.dataset.mark
   el.onclick=()=>{zone=zone===i?-1:i;selectedId=null;selected=-1;update()}
   el.oncontextmenu=e=>{e.preventDefault();queue('tattoo:'+i+':-1')}
  }
  if(zone>=0){
   const figure=$('figure')
   figure.dataset.region=zone
   figure.width=figure.height=512
   figure.angle=keep?previous.angle:Math.PI-(preview?.38:.18)
   figure.zoom=keep?previous.zoom:0
   $('backPack').onclick=()=>{zone=-1;update()}
   for(const b of dialog.querySelectorAll('[data-piece]'))b.onclick=()=>queue('tattoo:'+zone+':'+b.dataset.piece)
  }
  for(const el of dialog.querySelectorAll('[data-cell]')){
   const i=+el.dataset.cell
   el.onpointerenter=el.onpointermove=e=>{if(!touch)showLore(el,i,e)}
   el.onpointerleave=el.onblur=hideLore
   el.onfocus=()=>{if(el.matches(':focus-visible'))showLore(el,i)}
   if(touch)el.draggable=false
   el.onclick=()=>{
    if(touch&&selectedId&&selected!==i){
     move(selected,i);select(-1);return
    }
    select(selected===i?-1:i)
    if(!touch&&i<hotCount&&!safe(p)&&p.grid[i]?.startsWith('c'))queue('use:'+i)
   }
   el.oncontextmenu=e=>{e.preventDefault();if(p.grid[i]){select(i);queue('use:'+i)}}
   el.ondragstart=e=>{hideLore();drag=i;e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move'}
   el.ondragover=e=>{if(drag>=0){e.preventDefault();el.classList.add('over')}}
   el.ondragleave=()=>el.classList.remove('over')
   el.ondrop=e=>{e.preventDefault();if(drag>=0)move(drag,i);drag=-1}
   el.ondragend=()=>{drag=-1}
  }
  select(selected)
 }
 return {update,number(i){
  if(zone>=0||drag>=0||i<0||i>=hotCount)return
  const from=selectedId?player().grid.indexOf(selectedId):hovered
  if(from<0){select(i);return}
  if(from!==i){
   move(from,i)
   selectedId=null;selected=-1;hideLore()
  }
 }}
}
