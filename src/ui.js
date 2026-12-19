import {pairXP,missingPairs} from './progression.js'
import {caseNames,prizeModels,rollPrize,caseOdds,healPrize,goldRange} from './cases.js'
import {zones,ownsMark} from './ink.js'
import {mailbox} from './requests.js'
import {bountyFor,bountyThreshold} from './recovery.js'
import {tailor} from './tailor.js'
import {fieldGuide,anthem} from './fieldguide.js'
import {preset} from './display.js'
import {skillCard} from './techniques.js'
import {chronicle,portrait} from './chronicle.js'
import {companion,miningSpeed,swordDamage} from './kin.js'
import {maxHp} from './world.js'
import {portraitTile} from './art.js'
import {designer} from './designer.js'
import {allowed,roles,roster,stars} from './social.js'
import {modelArt} from './showcase.js'
import {newcomers,wolfOrder} from './roster.js'
import {inks,inkBonus,sealArt,pieceArt,collectionSize,totalParts} from './ink.js'
import {powers,traits,types,heroes,stations,near,safe,unlockSkills} from './world.js'
export const $=id=>document.getElementById(id)
import {icon} from './crests.js'
export {icon}
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i))
for(let i=0;i<64;i++)document.querySelector('.embers').insertAdjacentHTML('beforeend','<em style="top:'+Math.random()*125+'%;left:'+Math.random()*100+'%;animation-delay:-'+Math.random()*10+'s"></em>')
export const art=(i,cls='')=>i>=60?sealArt(i-60,cls):i>=40?modelArt(i,cls):[6,7,10,11,12,13,14,15,16,18,19,27,28,29].includes(i)&&!$('game').hidden?modelArt(i,cls):i===25||i===26?'<div class="art badge" style="color:'+types[i-21].color+'">'+icon('claw')+'</div>':i>=22?sealArt(i-22,cls):i>=13?`<div class="art loot ${cls}" style="--x:${(i-13)%3*50}%;--y:${Math.floor((i-13)/3)*50}%"></div>`:i>=9?`<div class="art alt ${cls}" style="--x:${(i-9)%2*100}%;--y:${i>10?100:0}%"></div>`:`<div class="art ${cls}" style="--x:${i%3*50}%;--y:${Math.floor(i/3)*50}%"></div>`
import {play,soundEnabled} from './sound.js'
let timer
export function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2300)}
export let config={kind:3,hero:0,sound:true,sens:1,flow:false,quality:matchMedia('(pointer: coarse)').matches ? .68 : 1,profile:{coins:0,bag:0,owned:[3],claw:0,unlocked:[0],blocks:0}}
export const inPublicRoom=document.querySelector('meta[name=karayel-public-room]')!==null
export const hosted=inPublicRoom||document.querySelector('meta[name=karayel-hosted]')!==null
export const localMachine=!hosted&&(location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname))
let enabled=true
try{enabled=localStorage.wolfpvpDebugEnabled!=='0'}catch{}
export const debug=localMachine&&enabled
const saveKey=debug?'wolfpvpDebug2':'wolfpvp2'
try{
 const normal=hosted?{}:JSON.parse(localStorage.wolfpvp2||'{}')
 if(debug){
  const {token,remote,...preferences}=normal
  Object.assign(config,preferences,JSON.parse(localStorage[saveKey]||'{}'))
 }else Object.assign(config,normal)
}catch{}
if(config.sharpness==null||config.sharpness===.52)config.sharpness=1
if(debug){
 config.profile=unlockSkills(config.profile)
 config.remote=unlockSkills(config.remote||{coins:0})
}
export function save(){if(!hosted)try{localStorage[saveKey]=JSON.stringify(config)}catch{}}
export function toggleDebug(){
 if(!localMachine)return
 try{localStorage.wolfpvpDebugEnabled=debug?'0':'1'}catch{toast('Tarayıcı kaydı kapalı.');return}
 location.reload()
}
soundEnabled(config.sound)
const current=()=>config.online?config.remote||{coins:0,owned:[3]}:config.profile
export function lobby(){
 $('sound').innerHTML='<i>'+icon(config.sound?'sound':'mute')+'</i>'
 $('coins').textContent=current().coins

 save()
}
$('name').value=config.name||''
if(hosted){
 $('name').readOnly=true;$('name').placeholder='Üye hesabıyla giriş'
 $('mode').hidden=true
}
$('sound').onclick=()=>{config.sound=!config.sound;soundEnabled(config.sound);lobby();play('click',.32)}
const line=(a,b)=>'<div class="line"><b>'+a+'</b><span>'+b+'</span></div>'
const crests={autorun:'arrow',settings:'cog',help:'book',home:'home',quit:'arrow',online:'users',local:'user',bots:'users',quality:'crystal',daylight:'sun',effects:'torch',rays:'sun',gore:'blood',full:'screen'}
const btn=(id,s,cls='opt')=>{
 const crest=crests[id]
 return '<button class="'+cls+(crest?' etched':'')+'" data-do="'+id+'">'+(crest?'<i>'+icon(crest)+'</i>':'')+s+'</button>'
}
export function modal(title,body){
 $('shade').hidden=false
 $('dialog').innerHTML=btn('close','×','close')+'<h2>'+title+'</h2>'+body
}
import {rankOf} from './authority.js'
import {notes,release,studio,creator,rights} from './edition.js'
function news(index){
 const item=notes[index]||release
 modal('Güncelleme notları','<section id="gazette"><div class="issueCover"><small></small><strong></strong></div>'+
  '<div class="issueLines"></div><div class="imprint"><div><small>YAPIMCI</small><b></b></div><div><small>STÜDYO</small><b></b></div>'+
  '<details><summary>Lisans ve kaynaklar</summary><p></p><pre></pre></details><div class="notice"></div></div></section>')
 const box=$('gazette')
 box.querySelector('.issueCover small').textContent='KARAYEL　 /　 v'+item.version+'　 ·　 '+item.date.split('-').reverse().join('.')
 box.querySelector('.issueCover strong').textContent=item.title
 if(notes.length>1){
  const select=document.createElement('select')
  select.ariaLabel='Sürüm'
  notes.forEach((n,i)=>select.add(new Option('v'+n.version,i,false,item===n)))
  select.onchange=()=>news(Number(select.value))
  box.querySelector('.issueCover').append(select)
 }
 for(const [title,detail] of item.changes){
  const dt=document.createElement('b'),dd=document.createElement('span')
  dt.textContent=title;dd.textContent=detail
  box.querySelector('.issueLines').append(dt,dd)
 }
 const credits=box.querySelectorAll('.imprint b')
 credits[0].textContent=creator;credits[1].textContent=studio
 box.querySelector('.notice').textContent='Lisans　·　'+rights+'　·　Tüm hakları saklıdır.'
  box.querySelector('.imprint p').textContent=rights+' · Oyuncu lisansı 1.0 · Resmî yayından oynayabilir, kendi oynanış görüntülerini ve videolarını paylaşabilirsin. Özgün kod ve varlıkların izinsiz dağıtımı ve satışı yasaktır. Yasal istisnalar ve üçüncü taraf lisansları saklıdır.'
 box.querySelector('pre').textContent=$('third-party-notices')?.textContent.trim()||''
}
export function panel(type,p=config.profile,index=0){
 let k=config.kind,v=types[k]
 switch(type){
 case 'news':news(index);break
 case 'help':fieldGuide(modal,index);break
 case 'anthem':anthem(modal);break
 case 'lore':chronicle(modal,tales);break
 case 'chars':wardrobe(p);break
 case 'tailor':tailor(modal,p,p.hero,()=>$('dialog').querySelector('.close').click());break
 case 'dye':designer(modal,p,p.kind,types[p.kind]);break
 case 'gear':
 modal('Ekipman',line('Altın',p.coins)+['Kılıç','Kazma','Gövde dövmesi'].map((name,i)=>`<div class="line forge">${i===2?pieceArt(Math.max(0,p.ink??0),0):art([6,7][i])}<b>${name}</b><span>${[swordDamage(p,maxHp({...p,wolf:false}))+' hasar',Math.round(miningSpeed(p)*100)/100+' blok/sn',p.ink>=0?'+'+inkBonus(p)+' can':'Takılı değil'][i]}</span></div>`).join('')+'<p>Gövde dövmesi ek can verir. Dövme parçalarını kasalardan toplayabilirsin.</p>');break
 case 'chest':{
 let i=near(p),s=stations[i]
 if(!s||i>1)return
 casePanel(p,i,s);break}
 case 'debugBusy':modal('Debug profili kullanımda','<p>Sunucunun debug profili ilk yerel tarayıcıya ayrıldı. İkinci oyuncu olarak normal kaydınla girebilirsin.</p>'+btn('debug','Normal kayda geç')+btn('close','Kapat'));break
 case 'mode':modal('Oyun modu',btn('local','Tek başına oyna')+btn('online','Çok oyunculu')+(localMachine?btn('debug',debug?'Normal kayda geç':'Debug kaydına geç')+'<p>Debug kaydında tüm yetenekler, kurtlar ve pençeler açık. Dövme parçalarını ücretsiz kasa açarak toplayabilirsin. Yeteneklerde bekleme süresi yok. Modu değiştirdiğinde lobi yeniden yüklenir.</p>':'')+'<p>Tek başına oynamak için HTML yeterli. Ağ oyunu için sunucu bilgisayarında WOLF-BASLAT.cmd dosyasını çalıştır. Aynı ağdaki oyuncular sunucu adresini tarayıcıda açabilir.</p>');break
 case 'settings':modal('Ayarlar',btn('touchMode','Dokunmatik kontroller  ·  '+['Otomatik','Açık','Kapalı'][config.touchMode||0])+(config.online?'':btn('bots','Arena botları  ·  '+((config.bots??3)||'Kapalı')+'   ›'))+btn('autorun','Otomatik koşu  ·  '+(config.autoRun===false?'Kapalı':'Açık'))+line('Bakış hassasiyeti','<input id="sens" type="range" min=".3" max="2.4" step=".1" value="'+config.sens+'">')+(config.online?line('Gökyüzü','Ortak gece ve gündüz'):btn('daylight','Gökyüzü  ·  '+['Otomatik','Gündüz','Akşam'][config.timeMode||0]+'    ›'))+btn('quality','Grafik  ·  '+preset(config.quality)+(config.quality===1&&config.flow===false?'  /  Sabit çözünürlük':'  /  Otomatik'))+(config.quality>=1?btn('flow','Akıcı görüntü  ·  '+(config.flow===false?'Kapalı':config.effects===false?'Işığı aç':'Otomatik')):'')+btn('effects','Temas gölgesi ve ışık • '+(config.quality<.9?'Dengeli veya yüksek grafikte':config.effects===false?'Kapalı':'Açık'))+btn('rays','Işın takibi • '+(config.quality<.9?'Dengeli veya yüksek grafikte':config.effects===false?'Işığı aç':(config.rays??config.quality>=1)?'Açık':'Kapalı'))+(config.quality>=.9&&config.effects!==false?line('Keskinlik','<input aria-label="Keskinlik" id="clarity" type="range" min="0" max="1" step=".01" value="'+(config.sharpness??1)+'">'):'')+btn('gore','Kan ve parçalanma • '+(config.gore===false?'Kapalı':'Açık'))+(document.fullscreenEnabled?btn('full','Tam ekranı değiştir'):'')+btn('close','Tamam','cta'));if($('clarity'))$('clarity').oninput=e=>{config.sharpness=+e.target.value;save()};$('sens').oninput=e=>{config.sens=+e.target.value;save()};break
 case 'pause':modal('Oyun menüsü',btn('close','Devam et','cta')+(document.documentElement.classList.contains('touch')?'<div class="touchMore">'+[['tab','Oyuncular'],['dance','Danslar'],['guild','Lonca'],['trophies','Kelleler']].map(([id,name])=>'<button class="opt" data-tab="'+id+'">'+name+'</button>').join('')+'</div>'+(p.wolf?btn('lens','Kurt bakışını değiştir'):safe(p)?btn('podium','Sezon sıralaması'):''):'')+'<button class="opt etched" data-tab="contest"><i>'+icon('users')+'</i>Etkinlikler'+(document.documentElement.classList.contains('touch')?'':'　·　I')+'</button>'+(rankOf(p)?'<button class="opt etched" data-tab="staff"><i>'+icon('cog')+'</i>Sunucu yönetimi</button>':'')+btn('help','Nasıl oynanır?')+'<button class="opt etched" data-tab="news"><i>'+icon('book')+'</i>Güncelleme notları　·　v'+release.version+'</button><button class="opt etched" data-tab="lore"><i>'+icon('book')+'</i>Ocak kayıtları</button>'+btn('settings','Ayarlar')+btn('home','Üsse dön')+btn('quit','Lobiye dön'));break
 }
}

﻿const tales=[
 'Köz, çöken galerinin kapısını pençeleriyle eriterek açtı.',
 'Ayaz’ın soluğu, kuzey kuyusundaki gölü tek gecede dondurdu.',
 'Nöbetçiler Gölge’yi mor izlerinden tanır. Adımlarını duyan olmadı.',
 'Tıfıl, ilk mührü toprak altından çıkaran genç kurttu.',
 'Çelik’in döküm yumrukları ilk kez maden kapısını kırmak için kullanıldı.',
 'Gülle, hilalli miğferiyle batı surunun kapısını tek hücumda yardı.',
 'Vaşak, orman geçidindeki son gözcü. Altın maskesi ve uzun kuyruğuyla tanınır.',
 'Mıknatıs, ocağın demirini sırtındaki çift kutupta taşır.',
 ...newcomers.map(v=>v.tale)
]
export function wardrobe(p,form='h'+p.hero){
 const wolf=form[0]==='w',i=+form.slice(1),v=types[i]
 const kind=wolf?i:companion.indexOf(i),hero=companion[kind],owned=p.owned.includes(kind)
 const pairs=wolfOrder.map(k=>{
  const h=companion[k],color=types[k].color
  return '<div class="pair '+(kind===k?'chosenPair ':'')+(p.owned.includes(k)?'':'lockedPair')+'" style="--accent:'+color+'">'+
   '<button class="kinFace" data-preview="h'+h+'" aria-pressed="'+(form==='h'+h)+'"><canvas width="84" height="110" data-head="'+h+'"></canvas>'+heroes[h]+'</button>'+
   '<button class="kinWolf" data-preview="w'+k+'" aria-pressed="'+(form==='w'+k)+'">'+portrait(k)+types[k].name+(!p.owned.includes(k)?' 🔒':'')+'</button></div>'
 }).join('')
 const label=heroes[hero]+' · '+types[kind].name+' seç'
 const unlock=owned?'':'<div class="pairGoal"><b>'+p.xp+' / '+pairXP(kind)+' XP</b><progress value="'+p.xp+'" max="'+pairXP(kind)+'"></progress><small>Güneş veya Ay kasasından da açılabilir.</small></div>'
 const text=wolf?skillCard(i,true):traits[i]
 modal('Karakter atölyesi','<div class="workshop"><div class="mirror"><canvas id="figure" width="400" height="440" data-form="'+form+'"></canvas>'+
  '<small>Sürükle ve döndür · Tekerlekle yaklaş</small></div><div class="kinPanel"><div class="pairs">'+pairs+'</div>'+
  '<div class="kinHeading"><h3>'+(wolf?v.name:heroes[hero])+' · '+(wolf?v.hp:maxHp({hero,wolf:false,ink:-1}))+' can</h3>'+
  '<button id="pairedView">Tab　'+(wolf?heroes[hero]:types[kind].name)+' ↔</button></div>'+
  '<div class="kinText">'+text+'</div><small class="tale">'+(wolf?tales[i]:heroes[hero]+' yalnızca '+types[kind].name+' formuna dönüşür.')+'</small>'+
  '<div class="pairActions"><button id="storyOf" class="opt">'+icon('book')+' Hikâye</button>'+(owned?(wolf?'<button id="customize" class="opt">Kurt tasarla</button>':'<button id="fitHuman" class="opt">İnsan tasarla</button>')+btn('hero'+hero,label,'cta'):unlock)+'</div></div></div>')
 function faces(){
  let pending=false
  for(const canvas of document.querySelectorAll('[data-head]'))if(!portraitTile(canvas,+canvas.dataset.head))pending=true
  if(pending)requestAnimationFrame(faces)
 }
 faces()
 const list=$('dialog').querySelector('.pairs'),tile=list.querySelector('.chosenPair')
 if(tile)list.scrollTop=tile.offsetTop-list.offsetTop
 if(wolf){
  const canvas=$('figure')
  const rehearse=slot=>{
   canvas.rehearsal={slot}
   canvas.zoom=0
  }
  canvas.oncontextmenu=e=>{e.preventDefault();rehearse([0,1,4].includes(i)?'alt':'altQ')}
  for(const b of $('dialog').querySelectorAll('[data-rehearse]'))b.onclick=()=>rehearse(b.dataset.rehearse)
 }
 $('storyOf').onclick=()=>chronicle(modal,tales,kind+3,()=>wardrobe(p,form))
 $('pairedView').onclick=()=>wardrobe(p,wolf?'h'+hero:'w'+kind)
 if($('fitHuman'))$('fitHuman').onclick=()=>tailor(modal,p,i,()=>wardrobe(p,form))
 if($('customize'))$('customize').onclick=()=>designer(modal,p,i,types[i],()=>wardrobe(p,form))
 for(const b of $('dialog').querySelectorAll('[data-preview]'))b.onclick=()=>wardrobe(p,b.dataset.preview)
}
const literal=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function trophyPanel(w,p){
 const wanted=Object.values(w.players).filter(bountyFor).sort((a,b)=>bountyFor(b)-bountyFor(a))
 const self=bountyFor(p)
 const card=(q,reward,caption)=>'<article><canvas width="72" height="72" data-head="'+q.hero+'"></canvas><div><strong>'+literal(q.name)+'</strong><small>'+caption+'</small></div><b>'+reward+'</b></article>'
 const history=p.trophies||[]
 modal('Kelle defteri','<div class="huntLedger"><nav><button class="opt" data-tab="guild">‹ Loncalar</button><span>'+p.streak+' seri　·　'+(self?'Başındaki ödül '+self+' altın':(bountyThreshold-(p.streak||0))+' av sonra aranırsın')+'</span></nav>'+
 '<h3>Arananlar　'+wanted.length+'</h3><p>20 avlık seri 200 altın eder. Her yeni av ödülü 10 altın artırır. Botlara ödül konmaz.</p>'+
 (wanted.map(q=>card(q,bountyFor(q)+' altın',q.streak+' av'+(q.id===p.id?' · Sen':'')+(q.guild?' · '+literal(q.guild):''))).join('')||'<p>Şu an aranan oyuncu yok.</p>')+
 '<h3>Son avların</h3>'+(history.map(q=>card(q,q.bounty?'+'+q.bounty+' altın':'✦',q.severed?'Kafadan bitiriş':'Kelle ödülü')).join('')||'<p>Topladığın ödüller ve kafadan bitirişler burada görünür.</p>')+'</div>')
 for(const c of document.querySelectorAll('.huntLedger canvas'))portraitTile(c,+c.dataset.head)
}
export function guildPanel(w,p){
 const offers=w.mailbox||mailbox(w,p)
 const contacts=Object.values(w.players).filter(q=>!q.bot&&q.id!==p.id&&q.guild!==p.guild)
 const inbox=offers.map(o=>{
  const subject=o.mine?o.team+(o.inviter?' · '+o.inviter:''):o.name
  return line(literal(subject)+'<br><small>'+(o.inviter?'Davet':'Başvuru')+'</small>',o.incoming?
   btn('accept:'+o.id,o.mine&&p.guild?'Ayrıl ve katıl':'Kabul et')+btn('reject:'+o.id,'Reddet'):btn('withdraw:'+o.id,'İptal et'))
 }).join('')
 const members=w.guildMembers||roster(w,p)
 const names={promote:'Mod yap',demote:'Üye yap',transfer:'Kuruculuğu devret',kick:'Çıkar'}
 const squad=w.players.me&&p.guild?Object.values(w.players).filter(q=>q.bot&&!q.guild):[]
 const leave=p.guildRank===3&&members.some(q=>q.id!==(p.memberId||p.id)&&!q.bot)
 const label=p.guild?'<div class="insignia"><b id="myGuild"></b><span>'+stars(p.guildRank)+'　'+roles[p.guildRank]+'</span></div>':
  '<form id="newGuild"><input id="guildName" minlength="2" maxlength="12" placeholder="Lonca adı" required autocomplete="off"><button class="opt">Lonca kur</button></form>'
 modal('Loncalar','<button class="opt ledgerLink" data-tab="trophies">Kelle defteri　 O</button>'+label+
  (offers.length?'<h3>İstekler　·　2 dakika</h3>'+inbox:'')+
  (p.guild?'<p>Başka bir loncaya kabul edilirsen mevcut loncandan ayrılırsın.'+(p.guildRank===3?' Kuruculuk en yüksek rütbeli üyeye geçer.':'')+'</p>':'')+
  (p.guildRank>=2&&contacts.length?'<h3>Oyuncu davet et</h3>'+contacts.map(q=>line(literal(q.name)+(q.guild?'　·　'+literal(q.guild):''),offers.some(o=>o.member===(q.memberId||q.id)&&!o.mine)?'Bekliyor':btn('invite:'+(q.memberId||q.id),'Davet et'))).join(''):'')+
  (p.guild?'<h3>Üyeler　'+members.length+'</h3><section id="members"></section>':'')+
  (squad.length?'<h3>Antrenman kadrosu</h3><p>Kadrona aldığın botlar seninle savaşmaz. Bu üyeler yalnızca tek oyuncuda görünür.</p><div id="recruits">'+squad.map(q=>btn('recruit:'+q.id,'+ '+q.name,'contract')).join('')+'</div>':'')+
  '<h3>Lonca sıralaması</h3>'+w.guilds.map(g=>line(g.name,g.kills+' av · '+g.online+'/'+g.members+' çevrimiçi '+(p.guild===g.name?'':offers.some(o=>o.mine&&o.team===g.name)?'Bekliyor':btn('join:'+g.name,'Başvur')))).join('')+
  (!w.guilds.length?'<p>İlk loncayı sen kur.</p>':'')+
  '<p>★★★ Kurucu　 ★★ Moderatör　 ★ Üye</p>'+
  (p.guild?'<p>Lonca üyeleri arenada birbirine vurabilir. Moderatörler normal üyeleri çıkarabilir.</p>'+(leave?'<p>Ayrılmak için önce kuruculuğu devret.</p>':btn('leave','Loncadan ayrıl')):''))
 if(!p.guild)return
 $('myGuild').textContent=p.guild
 for(const member of members){
  const row=document.createElement('div'),self=member.id===(p.memberId||p.id)
  row.className='guildRow'
  const actions=self?[]:allowed(p.guildRank,member.rank,member.bot)
  row.innerHTML='<div><strong></strong><small>'+stars(member.rank)+'　'+roles[member.rank]+'</small></div>'+
   '<span class="'+(member.online?'online':'')+'">'+(member.bot?'BOT':member.online?'Çevrimiçi':'Çevrimdışı')+'</span>'+
   '<section>'+actions.map(k=>btn(k+':'+member.id,names[k],'contract')).join('')+'</section>'
  row.querySelector('strong').textContent=member.name+(self?' (sen)':'')
  $('members').appendChild(row)
 }
}




function caseContents(p,k,s){
 const odds=caseOdds(p,k)
 const remaining=totalParts-collectionSize(p)
 const labels=[remaining+' eksik parça',goldRange(s.cost).join('–')+' altın','+'+healPrize(k)+' puan',missingPairs(p).length+' kilitli ikili']
 const prizes=odds.map((n,i)=>'<div data-r="'+i+'" class="'+(n?'':'maxed')+'">'+(i===3?portrait(missingPairs(p)[0]??3):art(prizeModels[i]))+'<b>'+caseNames[i]+'</b><small>'+labels[i]+'</small><strong>%'+n+'</strong></div>').join('')
 const pieces=inks.map(({name},id)=>[name,zones.filter((z,j)=>!ownsMark(p,j,id))]).filter(([,parts])=>parts.length)
 const details=remaining?'<details><summary>Çıkabilecek dövmeler　·　'+remaining+' parça</summary>'+pieces.map(([name,parts])=>line(name,parts.join(' · '))).join('')+'</details>':'<small>Dövme koleksiyonun tamamlandı.</small>'
 return `<div class="prizes">${prizes}</div>
  <p id="pieceOdds">${remaining?'%'+odds[0]+' dövme şansı. Eksik parçalar eşit olasılıkla çıkar.':'Tüm dövmeler sende.'}　${collectionSize(p)} / ${totalParts}</p>
  ${details}
  ${odds[3]?'<details><summary>Açılabilecek ikililer</summary>'+missingPairs(p).map(id=>line(heroes[companion[id]],types[id].name)).join('')+'</details>':''}`
}
function casePanel(p,k,s){
 const odds=caseOdds(p,k)
 modal(s.name,`<div id="caseRoom" style="--case:${s.color}">
  <section><canvas id="caseView" width="580" height="320" data-kind="${k}"></canvas>
   <div><small>BAKİYE　 <b id="caseCoins">${p.coins}</b> altın　<b id="caseKeys">${p.keys}</b> anahtar</small>
    <div id="reward" role="status">Bir ödül kazan</div>
    ${btn('open',p.keys?'Anahtarla aç':p.debug?'Ücretsiz aç　·　Debug':'Kasayı aç　·　'+s.cost+' altın','cta')}
   </div>
  </section>
  <div id="reel" aria-hidden="true"><div></div></div>
  <h3>Kasa içeriği</h3><div id="caseContents">${caseContents(p,k,s)}</div>
 </div>`)
 const box=$('caseView')
 box.odds=odds;box.locked=missingPairs(p)
 box.pieces=inks.flatMap((ink,id)=>zones.flatMap((name,zone)=>ownsMark(p,zone,id)?[]:[{inkId:id,zone}]))
 $('reel').firstElementChild.innerHTML=Array.from({length:11},(_,i)=>ticket(box,rollPrize(odds,(i*.618+.39)%1))).join('')
}
function ticket(box,i,winner){
 let img=art(prizeModels[i]),name=caseNames[i]
 if(i===3){
  const k=winner?.pair??box.locked[Math.floor(Math.random()*box.locked.length)]
  img=portrait(k);name=types[k].name+'<small>'+heroes[companion[k]]+'</small>'
 }else if(i===0){
  const pick=winner||box.pieces[Math.floor(Math.random()*box.pieces.length)]
  if(pick){img=pieceArt(pick.inkId,pick.zone);name=inks[pick.inkId].name+'<small>'+zones[pick.zone]+'</small>'}
 }
 return '<div data-r="'+i+'">'+img+'<span>'+name+'</span></div>'
}
export function spinCase(e,player,sfx){
 const box=$('caseView'),button=$('caseRoom').querySelector('[data-do=open]')
 if(!button||box.spinning||+box.dataset.kind!==e.chest)return
 box.spinning=true
 const strip=$('reel').firstElementChild,stop=32
 const cells=Array.from({length:stop+7},(_,i)=>i===stop?ticket(box,e.reward,e):ticket(box,rollPrize(box.odds)))
 strip.innerHTML=cells.join('')
 const winner=strip.children[stop]
 const center=el=>-el.offsetLeft-el.offsetWidth/2
 $('reward').textContent='Kasa açılıyor…'
 sfx('latch')
 const spin=strip.animate([{transform:'translateX('+center(strip.children[4])+'px)'},{transform:'translateX('+center(winner)+'px)'}],
   {easing:'cubic-bezier(.12,.6,.18,1)',duration:matchMedia('(prefers-reduced-motion: reduce)').matches?100:3450,fill:'forwards'})
 button.disabled=false;button.removeAttribute('data-do');button.textContent='Geç'
 button.onclick=()=>spin.finish()
 spin.onfinish=()=>{
  if(!box.isConnected)return
  box.dataset.start=performance.now()
  box.dataset.reward=e.reward
  if(e.inkId!=null){box.dataset.ink=e.inkId;box.dataset.zone=e.zone}
  winner.classList.add('selected')
  $('reward').textContent=e.msg
  $('caseCoins').textContent=player().coins
  $('caseKeys').textContent=player().keys
  if(e.pair!=null)box.dataset.pair=e.pair
  const details=$('caseContents').querySelector('details')?.open
  $('caseContents').innerHTML=caseContents(player(),e.chest,stations[e.chest])
  const list=$('caseContents').querySelector('details')
  if(list&&details)list.open=true
  const card=$('caseRoom').querySelector('.prizes').children[e.reward]
  card.classList.add('won')
  if(e.pair!=null)card.querySelector('.beastPic').outerHTML=portrait(e.pair)
  if(e.inkId!=null)card.querySelector('.art').outerHTML=pieceArt(e.inkId,e.zone)
  button.onclick=null;button.dataset.do='again';button.textContent='Kasaya dön'
  sfx('reward')
 }
}
