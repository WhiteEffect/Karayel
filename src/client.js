import * as T from 'three'
import {opaqueOrder} from './draw-order.js'
import {operatorGeometry} from '../art/operators.js'
import {maskLayers,prepareInk} from './marking.js'
prepareInk()
import {instancePass,primeSkin} from './drawpacks.js'
import {battleReadout} from './status.js'
import {touchControls} from './touch.js'
import {lensDrops} from './droplets.js'
import {danceMenu} from './wheel.js'
import {rankOf,mayFly} from './authority.js'
import {staffPanel,staffState,roundHud,contestPanel} from './staff.js'
import {huntBanner,roomBanner,prepareMedal} from './hunts.js'
import {lookFilter,lensMotion} from './view-motion.js'
import {bountyFor,healTime} from './recovery.js'
import {cameraHit} from './collision.js'
import {chaseCamera} from './camera.js'
import {showcase} from './showcase.js'
import {battle} from './battle.js'
import {fieldEffects} from './effects.js'
import {setBots,botInputs} from './bots.js'
import {stars,roster} from './social.js'
import {mailbox} from './requests.js'
import {release} from './edition.js'
import {hosted,inPublicRoom,guildPanel,trophyPanel,spinCase} from './ui.js'
import {publicAccount,publicRoom} from './public-room.js'
import {writeChat,boardPanel,drawBroadcast} from './community.js'
import {sceneBudget,adaptiveScale,renderRatio,nextPreset,frameMeter,skillWheel,wheelPixels,latencyReading} from './display.js'
import {poseLighting,updateViewRig} from './relief.js'
import {lightingPass} from './grade.js'
import {courts} from './duel.js'
import {inventory,syncHotbar} from './inventory.js'
import {stopAnthem,hallPlaying,toggleHallAnthem,turnVerses} from './fieldguide.js'
import {exhibits,galleryView} from './museum.js'
import {nearbyLectern,atMuseum,insideVault,vault,atDoor,center,hallRadius,terrace,extent,mines,gate,platforms,ramps,approaches,roadWidth,sector} from './terrain.js'
import {choices,technique} from './techniques.js'

import {month,renew} from './season.js'
import {particles} from './particles.js'
import {talons} from './gear.js'
import {eyeHeight} from './kin.js'
import {divePlan,wolfCamera,visible,hiddenFrom,spawn,ground,distance,powers,ores,createWorld,join,tick,types,heroes,stations,columns,near,target,clamp,profile,safe,maxHp} from './world.js'
import {sunPass} from './sunpass.js'
import {crouchDrop} from './stance.js'
import {behindDeck} from './deck.js'
import {arena,character,clear,group} from './art.js'
import {config as cfg,debug,toggleDebug,$,icon,panel,lobby,modal,toast,save,saveOptions,memberOptions,flushOptions} from './ui.js'
import {cameraAngle} from './options.js'
const visor=lensDrops($('lensDrops')),readout=battleReadout()
let combatFx,finishFrame,show,field,lastGuild='',lastChat=''
let canvas=$('world'),renderer,scene,cam,drawMap,outline,w,id,socket,online=location.protocol.startsWith('http'),models={},buttons={},first=false,seq=0,playing=false,dialog='',last=0,fire=false,saveKey='',sent=0
const clickTimes=[]
import {play as sfx,eventSound,movementSound,soundMix} from './sound.js'
// Keep the face in the frame without turning the player or concealing a close opponent.
function portraitSide(w,p,angle,last){
 const nearby=Object.values(w.players).filter(q=>q!==p&&!q.dead&&Math.abs(p.y-q.y)<2.65&&distance(p,q)<5.8&&!hiddenFrom(p,q))
 let best=Infinity,side=0
 for(const offset of [0,.47,-.47,.83,-.83,1.14,-1.14]){
  const dx=Math.sin(angle+offset),dz=-Math.cos(angle+offset)
  let cost=Math.abs(offset)*.57+Math.abs(offset-last)*.24
  for(const q of nearby){
   const x=q.x-p.x,z=q.z-p.z
   const along=x*dx+z*dz,across=Math.abs(x*dz-z*dx)
   if(along>.1&&along<5.7)cost+=Math.max(0,(q.wolf?1.52:.86)-across)*3
  }
  for(let i=1;i<=5;i++){
   const x=p.x+i*dx,z=p.z+i*dz,y=p.y+1.58
   if(Math.abs(x)>extent-.2||Math.abs(z)>extent-.2||cameraHit(w,x,y,z,stations)||ground(w,x,z,p.y)>y-.2){cost+=6-i;break}
  }
  if(cost<best){best=cost;side=offset}
  if(!cost)break
 }
 return side
}
const portraitTilt=angle=>clamp(.14-angle*.5,-.39,.72)
let orbit=false,orbitYaw=0,orbitPitch=0
let portraitYaw=0,frontView=false,clicks=0,wasWolf=true,wasBase=true
const followCam=chaseCamera()
let prepareMap=true,settling=0,gameFrame,zoom=0,cameraFocus=0,acrobat=0,boom=5.3,shoulder=0,footY,lean=0,runBlend=0,lastVertical=0,impact=0
let cameraOccluded=false
const turns=lookFilter(),lens=lensMotion()
function turnFrame(dt){
 const [x,y]=turns.take(dt,fire||clicks>0||zoom>.1)
 yaw+=x;pitch=clamp(pitch+y,-1.05,1.42)
}
let lastW=-Infinity,jumpTap=false,shiftTap=false
let facingCourt=null,yaw=0,pitch=.23,keys=[],mouse=false,drag=false,fx
// Only an explicit offline pause stops the simulation. Tab remains a held overlay.
const capturesInput=()=>dialog==='chat'||!$('shade').hidden&&(dialog!=='tab'||pad.enabled)
const frozenMenu=()=>!online&&dialog==='pause'
const data=()=>online?cfg.remote||{coins:0,owned:[3]}:cfg.profile
const player=()=>w?.players?.[id]
const pack=inventory(k=>keys.push(k),player,open)
function reset(){pad.reset();stepSkill();orbit=false;lastW=-Infinity;jumpTap=shiftTap=false;buttons={};clickTimes.length=clicks=0;fire=drag=false;keys=playing?['cancelAim']:[]}
let lastTrophies
const trophyState=p=>JSON.stringify([p.streak,p.trophies,Object.values(w.players).filter(bountyFor).map(q=>[q.id,q.streak])])
const guildState=p=>JSON.stringify([w.mailbox||mailbox(w,p),Object.values(w.players).filter(q=>!q.bot).map(q=>[q.id,q.guild]),p.guild,p.guildRank,w.guildMembers||roster(w,p),w.guilds.map(g=>[g.name,g.online,g.members]),w.botCount])
let wheelKey,lastStaff,exhibit=0
function tour(index){
 exhibit=(index+exhibits.length)%exhibits.length
 const {year,title,body}=exhibits[exhibit]
 modal('Atatürk Müzesi','<div id="exhibit"><button aria-label="Önceki eser" data-do="previousArt">‹</button>'+
  '<article><small>'+year+'　·　'+(exhibit+1)+' / '+exhibits.length+'</small><h3>'+title+'</h3><p>'+body+'</p><button class="visitAnthem" data-tab="anthem">İstiklâl Marşı　♪</button></article>'+
  '<button aria-label="Sonraki eser" data-do="nextArt">›</button></div>')
}
function open(tab,index=0){
 if(hosted&&tab==='mode')return
 if(tab==='contest'&&!player())return
 if(tab==='staff'&&!rankOf(player()))return
 const anthemFrom=tab==='anthem'&&['help','museum'].includes(dialog)?dialog:''
 const previous=anthemFrom==='help'?Number(document.querySelector('.lessonTabs [aria-pressed=true]')?.dataset.lesson||0):exhibit
 if(dialog==='anthem')stopAnthem()
 reset();dialog=tab;$('skillCue').hidden=true
 if(document.pointerLockElement)document.exitPointerLock()
 if(tab==='tab')boardPanel(w,player(),modal)
 else if(tab==='dance')wheelKey=danceMenu(modal,player(),n=>{
  if(dialog!=='dance')return
  close();keys.push(n<0?'dance:stop':'dance:'+n)
 })
 else if(tab==='contest')contestPanel(w,player(),modal)
 else if(tab==='staff'){staffPanel(w,player(),modal);lastStaff=staffState(w)}
 else if(tab==='museum')tour(index)
 else if(tab==='inventory')pack.update(true)
 else if(tab==='trophies'){trophyPanel(w,player());lastTrophies=trophyState(player())}
 else if(tab==='guild'){guildPanel(w,player());lastGuild=guildState(player())}
 else if(tab==='room-history'&&room){
  room.flush()
  modal('Hesap hareketleri','<p>Public Server · Son 18 işlem · Sezon dışı</p>'+
   room.history().map(({date,label})=>'<div class="line"><span>'+date+'</span><b>'+label+'</b></div>').join('')+
   '<button class="opt" data-tab="pause">Oyun menüsüne dön</button>')
 }
 else panel(tab,player()||data(),index)
 if(tab==='pause'&&room){
  const history=document.createElement('button')
  history.className='opt';history.dataset.tab='room-history';history.textContent='Hesap hareketleri'
  const resume=$('dialog').querySelector('.cta')
  if(resume)resume.after(history)
  else $('dialog').append(history)
 }
 if(tab==='anthem'&&anthemFrom){
  const back=document.createElement('button')
  back.className='anthemReturn'
  back.textContent=anthemFrom==='museum'?'‹　Sergiye dön':'‹　Rehbere dön'
  back.onclick=()=>open(anthemFrom,previous)
  $('anthem').append(back)
 }
}
document.addEventListener('submit',e=>{
 e.preventDefault()
 if(e.target.id==='newGuild')keys.push('create:'+$('guildName').value)
})
// Chat shares the HUD. Keep the pointer locked and focus only the text field.
function startChat(){
 const pending=keys
 reset();keys.push(...pending)
 $('shade').hidden=true;dialog='chat';lastChat=null
 const input=$('message')
 input.placeholder=w?.discordOnline?'Genel · Discord’a da gider. Özel lonca sohbeti için /lonca':'Mesaj yaz…'
 $('endChat').hidden=!pad.enabled
 input.value='';input.hidden=false;input.focus({preventScroll:true})
}
$('endChat').onclick=()=>finishChat(false)
function finishChat(send){
 $('endChat').hidden=true
 const text=$('message').value.trim()
 if(send&&/^\/(admin|yetki)$/i.test(text)&&rankOf(player())){
  $('message').blur();$('message').hidden=true;$('message').value=''
  open('staff');return
 }
 close()
 if(send&&/^\/(admin|yetki)$/i.test(text)){toast('Sunucu yetkin yok.');return}
 if(!send||!text)return
 if(/^\/spawn$/i.test(text)){keys.push('home');return}
 const team=/^\/lonca(?:\s+|$)/i.test(text)
 const message=team?text.slice(6).trim():text
 if(message)keys.push((team?'team:':'say:')+message)
}
function lock(){
 if(pad.enabled||!playing||capturesInput()||document.pointerLockElement===canvas)return
 try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
}
function close(){
 if(dialog==='settings')flushOptions()
 if(dialog==='chat'){
  $('endChat').hidden=true
  $('message').blur();$('message').hidden=true;$('message').value='';lastChat=null
 }
 if(dialog==='anthem')stopAnthem()
 if(dialog==='guild')$('toast').hidden=true
 $('shade').hidden=true;dialog=''
 if(playing&&!document.pointerLockElement)lock()
}
function mode(){ cfg.online=online;if(!data().owned.includes(cfg.kind))cfg.kind=3;lobby(); $('modeText').textContent=(online?'Çok oyunculu':'Tek başına oyna')+(debug?' · DEBUG':'') }
document.fonts.load('32px Karayel')
let publicLogin,room,portraitKey
function sharePortrait(face){
 if(!room||!face?.faceKey||face.requestedFace!==face.faceKey||portraitKey===face.faceKey)return
 const owner=room,key=portraitKey=face.faceKey
 // Reuse the finished HUD tile. Encode only when the form or skin changes.
 const thumb=document.createElement('canvas')
 thumb.width=thumb.height=96
 const pen=thumb.getContext('2d')
 pen.fillStyle='#2a1b18';pen.fillRect(0,0,96,96)
 pen.drawImage(face,0,0,96,96)
 thumb.toBlob(blob=>{
  if(!blob||blob.type!=='image/webp'||blob.size>3850||room!==owner||key!==portraitKey)return
  const reader=new FileReader()
  reader.onload=()=>{if(room===owner&&key===portraitKey)owner.portrait(reader.result)}
  reader.readAsDataURL(blob)
 },'image/webp',.68)
}
if(inPublicRoom)cfg.online=online=true
if(!inPublicRoom)mode()
if(inPublicRoom){
 window.karayelFinish=()=>{
  const pending=Promise.all([room?.close(),flushOptions()])
  if(playing)quit()
  return pending
 }
 publicAccount(window.ZonelyMinigame).then(account=>{
  publicLogin=account
  if(!account.official)memberOptions(account)
  account.onExit=reason=>{
   if(publicLogin!==account||!playing)return
   const done=window.karayelFinish()
   modal(reason==='ban'?'Giriş engellendi':'Oturum kapatıldı',
    '<p>'+(reason==='network'?'Oda bağlantısı yenilenemedi. Tekrar giriş yap.':reason==='ban'?'Bu oda için giriş yasağın var.':'Yönetim oda bağlantını sonlandırdı.')+'</p><button data-do="reloadRoom">Yeniden bağlan</button>')
   Promise.resolve(done).finally(()=>window.ZonelyMinigame.disconnect(reason))
  }
  $('name').value=cfg.name=account.name
  cfg.remote=account.save
  startGame()
 }).catch(error=>{
  $('preparing').hidden=true
  if(error.message==='outdated-host'){
   modal('Oyun sayfası güncellendi','<p>Ceza kayıtlarına bağlanmak için oyun sayfasını yenile.</p><button data-do="reloadRoom">Yenile</button>')
   return
  }
  if(['banned','discipline'].includes(error.message)){
   window.ZonelyMinigame.disconnect?.(error.message==='banned'?'ban':'discipline')
   const blocked=error.message==='banned'
   modal(blocked?'Giriş engellendi':'Oturum doğrulanamadı','<p>'+(blocked?'Arena giriş yasağın devam ediyor.':'Ceza bilgileri alınamadı. Tekrar dene.')+'</p><button data-do="reloadRoom">Yeniden dene</button>')
   return
  }
  modal('Üye oturumu gerekli','<p>Oyuncu kaydın okunamadı. Hesabını kontrol edip yeniden dene.</p><button data-do="reloadRoom">Yeniden dene</button>')
 })
}else if(hosted){
 const button=$('play')
 button.disabled=true
 fetch('/account.json',{cache:'no-store'}).then(r=>{
  if(!r.ok)throw Error()
  return r.json()
 }).then(summary=>{
  $('name').value=cfg.name=summary.name
  cfg.remote={coins:summary.coins,owned:[3]}
  lobby()
  button.disabled=false
  if(!playing)button.click()
 }).catch(()=>modal('Oturum doğrulanamadı','<p>Üye sayfandan Karayel’i yeniden aç.</p>'))
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b){if(e.target===$('shade'))close();return}
 let key=b.dataset.do,tab=b.dataset.tab
 if(b.id==='mode'||b.id==='settings')tab=b.id
 if(b.id!=='sound')sfx('click',.23)
 if(tab&&tab!=='home')open(tab)
 if(!key)return
 if(key==='debug'&&!playing){toggleDebug();return}
 if(dialog==='museum'&&(key==='nextArt'||key==='previousArt'))tour(exhibit+(key==='nextArt'?1:-1))
 if(key==='close')close()
 if(key==='reloadRoom'&&inPublicRoom){location.reload();return}
 if(key==='quit'){
  if(inPublicRoom)Promise.resolve(window.karayelFinish()).finally(()=>window.ZonelyMinigame.disconnect())
  else quit()
 }
 if(['settings','help'].includes(key))open(key)
 if(key==='touchMode'){cfg.touchMode=((cfg.touchMode||0)+1)%3;pad.updateMode();elapsed=samples=headroom=0;renderScale=1;resize();open('settings');save()}
 if(key==='audioEnabled'){cfg.sound=!cfg.sound;soundMix(cfg);lobby();open('settings');saveOptions()}
 if(key==='invertY'){cfg.invertY=!cfg.invertY;open('settings');saveOptions()}
 if(key==='autorun'){cfg.autoRun=cfg.autoRun===false;open('settings');saveOptions()}
 if(key==='daylight'&&!online){cfg.timeMode=((cfg.timeMode||0)+1)%3;open('settings');save()}
 if(key==='gore'){cfg.gore=cfg.gore===false;open('settings');saveOptions()}
 if(key==='rays'){
  if(cfg.quality<.9){cfg.quality=.9;renderScale=1;nextShadow=0;if(renderer)renderer.shadowMap.enabled=true;resize();cfg.rays=true}
  else cfg.rays=cfg.effects===false||!(cfg.rays??cfg.quality>=1)
  cfg.effects=true;open('settings');save()
 }
 if(key==='flow'){
  cfg.flow=cfg.effects===false||cfg.flow===false;cfg.effects=true
  sceneScale=sceneLoad(0,false);open('settings');save()
 }
 if(key==='effects'){cfg.effects=cfg.effects===false;open('settings');save()}
 if(key==='quality'){elapsed=samples=headroom=0;renderScale=1;cfg.quality=nextPreset(cfg.quality);nextShadow=0;if(renderer)renderer.shadowMap.enabled=cfg.quality>=.9;resize();open('settings');save()}
 if(key==='full'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()?.catch(()=>{})}
 if(['fly','lens','podium'].includes(key)){close();keys.push(key);return}
 if(key.startsWith('staff:')||key==='say:/sohbetsil'){
  if(b.hasAttribute('data-check')&&!b.dataset.confirm){
   const old=b.textContent
   b.dataset.confirm='yes';b.textContent=old+' · Onayla'
   setTimeout(()=>{if(b.isConnected){delete b.dataset.confirm;b.textContent=old}},4500)
   return
  }
  keys.push(key);return
 }
 if(key==='home'){close();keys.push('home')}
 if(key==='heal'&&playing){close();keys.push('heal');return}
 if(key==='bots'){
  cfg.bots=((cfg.bots??3)+1)%7
  if(playing&&!online)setBots(w,cfg.bots)
  save();open('settings');return
 }
 if(key==='leave'||/^(join|invite|accept|reject|withdraw|promote|demote|transfer|kick|recruit):/.test(key)){
  const switchTeam=player().guild&&(key.startsWith('join:')||key.startsWith('accept:')&&(w.mailbox||mailbox(w,player())).some(o=>o.mine&&o.id===key.split(':')[1]))
  if((switchTeam||/^(kick|transfer):/.test(key))&&!b.dataset.confirm){
   b.dataset.confirm='yes';b.textContent=switchTeam?'Değişimi onayla':'Onayla';return
  }
  keys.push(key);return
 }
 if(playing&&(key?.startsWith('paint:')||key?.startsWith('look:'))){keys.push(key);close();return}
 if(playing&&/^(kind|hero)\d{1,2}$/.test(key)){keys.push(key);close();return}
 if(['kind','claw','sell'].includes(key.slice(0,4))&&playing){keys.push(key);return}
 if(key==='online'&&location.protocol==='file:'){
  modal('Ağ oyunu','<p>WOLF-BASLAT.cmd ile sunucuyu başlat. Arkadaşların aynı ağdan bağlanmak için sunucu penceresindeki adresi kullanabilir.</p><a class="opt" style="display:block;text-align:center" href="http://localhost:3030/">Yerel sunucuya git</a>');return
 }
 if(!hosted&&(key==='local'||key==='online')){online=key==='online';mode();close()}
 if(key==='open'){
  if(b.disabled)return
  b.disabled=true;keys.push(key)
 }
 if(key==='again')open('chest')
})
// Adjust the drawing buffer only after sustained frame pressure. HTML text stays at native resolution.
const sceneLoad=sceneBudget()
let sceneScale=1,renderScale=1,elapsed=0,samples=0,headroom=0
function performanceBudget(dt){
 if(cfg.quality<1||cfg.flow===false||cfg.effects===false||prepareMap||settling)sceneScale=sceneLoad(0,false)
 else if(!dialog&&!document.hidden)sceneScale=sceneLoad(dt)
 if(cfg.quality>=1||frozenMenu()||document.hidden||dt<=0||prepareMap||settling){elapsed=samples=headroom=0;return}
 elapsed+=Math.min(pad.enabled?.1:.05,dt);samples++
 if(pad.enabled?elapsed<.65||samples<6:elapsed<1.55)return
 const ms=1000*elapsed/samples
 elapsed=samples=0
 headroom=ms<17.3?headroom+1:0
 const next=adaptiveScale(cfg.quality,renderScale,ms,headroom,pad.enabled)
 if(Math.abs(next-renderScale)<.001)return
 headroom=0;renderScale=next;resize()
}
let resizePending=false
function resize(){
 if(!renderer)return
 resizePending=false
 scene.userData.mobilePerformance=pad.enabled&&cfg.quality<.9
 scene.userData.mobileScale=pad.enabled?renderScale:1
 const ratio=renderRatio(innerWidth,innerHeight,devicePixelRatio,cfg.quality,renderScale,pad.enabled)
 renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
// Resizing clears WebGL. Apply the latest browser size just before drawing.
window.addEventListener('resize',()=>{resizePending=true})
function init(){
 if(renderer)return
 // A fullscreen post pass already resolves edges. Multisampling its output
 // would duplicate every pixel and require a second full-window resolve.
 renderer=new T.WebGLRenderer({canvas,antialias:!pad.enabled&&(cfg.quality<.9||cfg.effects===false),alpha:false,powerPreference:'high-performance'})
 cam=new T.PerspectiveCamera(67,1,.045,970)
 renderer.shadowMap.enabled=cfg.quality>=.9
 // Fill the depth buffer with nearby fighters before shading the scenery
 // behind them. Keep Three's group, explicit order and variant priorities.
 renderer.setOpaqueSort(opaqueOrder(renderer))
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 finishFrame=lightingPass(renderer)
 scene=new T.Scene();scene.matrixWorldAutoUpdate=false;scene.matrixAutoUpdate=false
 scene.userData.mobilePerformance=pad.enabled&&cfg.quality<.9
 drawMap=arena(scene);fx=particles(scene);field=fieldEffects(scene);combatFx=battle(scene,()=>cfg.gore!==false);show=showcase(()=>cfg.quality)
 detailLight=poseLighting(renderer,scene.userData.sky,scene.userData.fireLight)
 outline=new T.LineSegments(new T.EdgesGeometry(new T.RingGeometry(.47,.49,40).rotateX(-Math.PI/2)),new T.LineBasicMaterial({color:'#fffbc0'}))
 scene.add(outline)
 resize()
}
// If the player spends time choosing a name, link the level in the background.
// Never gate a click on an idle callback. Mobile keeps the on-demand path.
if(window.requestIdleCallback)setTimeout(()=>{
 if(playing||renderer||pad.enabled||document.hidden)return
 requestIdleCallback(()=>{
  if(playing||renderer||pad.enabled||document.hidden)return
  try{init()}catch{renderer?.dispose();renderer=null;return}
  requestIdleCallback(()=>{
   if(!playing&&prepareMap&&!document.hidden)finishFrame.prime(scene,cam,cfg.quality>=.9&&cfg.effects!==false)
  })
 })
},850)
let upgrading=false
function noticeUpgrade(version,seconds){
 if(upgrading||!/^\d+\.\d+\.\d+$/.test(version))return
 upgrading=true
 const deadline=Date.now()+Math.min(30,Math.max(1,Number(seconds)||15))*1000
 const notice=document.createElement('div')
 notice.id='kyUpgrade';notice.setAttribute('role','alert')
 document.body.append(notice)
 const show=()=>{
  const n=Math.max(0,Math.ceil((deadline-Date.now())/1000))
  notice.textContent='Güncelleme var · v'+version+' · '+(n?'Oturumun '+n+' saniye içinde kapanacak.':'Yeniden bağlanılıyor…')
  if(n)setTimeout(show,500)
 }
 show()
 setTimeout(async()=>{
  if(playing)quit()
  for(let n=0;n<15;n++){
   await new Promise(r=>setTimeout(r,1300))
   try{
    const res=await fetch('/releases.json',{cache:'no-store',signal:AbortSignal.timeout(3000)})
    if(res.ok&&(await res.json()).version===version){location.reload();return}
   }catch{}
  }
  notice.textContent='Güncelleme sürüyor. Biraz sonra sayfayı yenile.'
 },Math.max(0,deadline-Date.now()))
}
$('play').onclick=startGame
function startGame(){
 if(upgrading)return
 if(playing)return
 try{init()}catch(e){console.error(e);$('preparing').hidden=true;toast('3D görüntü başlatılamadı. Tarayıcıda WebGL 2 ve donanım hızlandırmayı kontrol et.');return}
 cfg.name=$('name').value.trim().slice(0,16)||'Avcı';save()
 playing=true;seq=0;facingCourt=null;footY=undefined;followCam.reset();cameraFocus=0;zoom=0;acrobat=0;boom=5.3;shoulder=0;yaw=0;pitch=spawn().pitch;first=frontView=false;wasWolf=wasBase=true;last=performance.now();saveKey='';nextProfile=nextShadow=0;lastProfileEvent=-1;hotKey=null
 if(prepareMap){
  $('preparing').hidden=false
  prepareMedal($('game'))
 }
 sceneScale=sceneLoad(0,false);turns.reset();lens(0,0,0,0)
 parked=false;readout.reset();resetFps();html('goldIcon',icon('gold'))
 $('lobby').hidden=true;$('game').hidden=false;$('dead').hidden=true;$('toast').hidden=true;$('feed').textContent=''
 lock()
 if(inPublicRoom){
  portraitKey=null
  room=publicRoom(publicLogin,()=>toast('Antrenman kaydı güncellenemedi. Tekrar denenecek.'))
  room.background(document.hidden)
  w=room.world;id=publicLogin.id
  yaw=player().yaw;pitch=player().pitch
  toast('Antrenman odası · Sezon dışı')
 }else if(online){
  toast('Arenaya bağlanılıyor…')
  let s=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host)
  let packet=0
  s.encode=a=>JSON.stringify({...a,seq:++packet})
  s.onopen=()=>s.send(JSON.stringify({token:hosted?undefined:cfg.token,debug,name:cfg.name,kind:cfg.kind,hero:cfg.hero,version:release.version}))
  s.onmessage=e=>{
   if(s!==socket)return
   let data=JSON.parse(e.data)
   if(data.upgrade){noticeUpgrade(data.upgrade,data.seconds);return}
   if(data.joined||data.token){id=data.id;if(!hosted){cfg.token=data.token;save()}$('toast').hidden=true;return}
   if(!w&&data.players?.[id]){if(hosted)$('name').value=cfg.name=data.players[id].name;yaw=data.players[id].yaw;pitch=data.players[id].pitch}
   w=Object.assign(w||{},data);events()
   const now=performance.now()
   if(now>=nextProfile){nextProfile=now+500;storeProfile()}
  }
  s.onclose=e=>{if(socket===s){
   quit()
   if(upgrading)return
   if(e.code===4004)modal('Giriş engellendi','<p>Bu profil için geçici giriş yasağı var. Ceza süresi bitince tekrar bağlanabilirsin.</p>')
   else if(e.code===4003)open('debugBusy')
   else if(e.code===4001)modal('Oturum sona erdi','<p>Karayel’i üye sayfandan tekrar aç.</p>')
   else if(e.code===4005)modal('Hesap oyunda','<p>Bu hesapla açık olan diğer oyun oturumunu kapat.</p>')
   else if(e.code===4007)modal('Yeni sürüm hazır','<p>Sayfayı yenileyerek güncel sürüme geç.</p>')
   else if(e.code===4008)modal('Bağlantı durduruldu','<p>Bağlantı zaman aşımına uğradı veya çok sık komut gönderildi.</p>')
   else toast('Sunucu bağlantısı kapandı.')
  }}
 }else{
  w=createWorld();id='me';join(w,id,cfg.name,cfg.kind,cfg.hero,structuredClone(cfg.profile),debug)
  setBots(w,cfg.bots)
 }
 gameFrame=requestAnimationFrame(loop)
}
let lastProfileEvent=-1
function storeProfile(){
 if(!player())return
 const p=player(),record=profile(p),key=JSON.stringify(record)
 lastProfileEvent=w.serial
 if(saveKey===key)return
 if(online)cfg.remote=record
 else cfg.profile=record
 cfg.hero=p.hero;cfg.kind=p.kind;save();saveKey=key
}
window.addEventListener('pagehide',()=>{if(playing){storeProfile();flushOptions();room?.close()}})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)flushOptions()
 room?.background(document.hidden)
})
if(inPublicRoom)for(const event of ['keydown','pointerdown','wheel'])document.addEventListener(event,()=>room?.activity(),{passive:true})
function quit(){
 if(playing)storeProfile()
 stopAnthem()
 playing=false;settling=0;$('preparing').hidden=true
 $('medalPreview')?.remove()
 cancelAnimationFrame(gameFrame)
 $('roundClock').hidden=true
 if(socket){socket.close();socket=null}
 room?.close();room=null
 if(player()){if(online)cfg.remote=profile(player());else cfg.profile=profile(player());cfg.hero=player().hero;cfg.kind=player().kind}
 w=null;reset();close();document.exitPointerLock?.()
 $('game').hidden=true;$('lobby').hidden=inPublicRoom
 clearRetired()
 if(spareForm){clear(spareForm.root);spareForm=null}
 for(const item of quickRigs.values())clear(item.root)
 quickRigs.clear()
 for(let b of Object.values(models))clear(b.root)
 models={};fx.reset();field.reset();combatFx.reset();visor.reset();lastChat='';$('chatLog').textContent=''
 $('damage').style.opacity=0
 lobby()
}
document.addEventListener('pointerlockchange',()=>{
 mouse=document.pointerLockElement===canvas
 if(pad.enabled)return
 if(!mouse&&playing&&dialog==='chat'){finishChat(false);return}
 if(!mouse&&playing&&!capturesInput())open('pause')
})
document.addEventListener('mousemove',e=>{
 if(!playing||pad.enabled||capturesInput())return
 const gain=1-(1-cfg.zoomSens/100)*zoom
 let dx=e.movementX*gain,dy=e.movementY*gain*(cfg.invertY?-1:1)
 if(!mouse&&!drag)return
 if(orbit){
  orbitYaw+=dx*.005*cfg.sens;orbitPitch=clamp(orbitPitch+dy*.004*cfg.sens,-.58,1.26)
  return
 }
 turns.push(dx*.003*cfg.sens,dy*.003*cfg.sens)
})
// Bind a separate right-click power per wolf. Wall grabs and airborne moves retain priority.
const mouseSkills=new Map()
function equippedPower(p){
 return choices(p.kind)[mouseSkills.get(p.kind)||0]
}
const stepSkill=skillWheel()
let cueTimer,cueMotion
function cue(p,slot,selecting=false){
 if(!p?.wolf||p.dead||capturesInput())return
 const box=$('skillCue'),[name,effect]=technique(p.kind,slot)
 clearTimeout(cueTimer)
 const entering=box.hidden
 box.hidden=false
 if(!box.firstChild)box.innerHTML='<canvas class="beastPic" width="112" height="112"></canvas><div><b></b><span></span></div>'
 box.querySelector('b').textContent=(selecting?(pad.enabled?'Güç  /  ':'Sağ tık  /  '):types[p.kind].name+'  /  ')+name
 box.querySelector('span').textContent=effect
 cueMotion?.cancel()
 if(entering)cueMotion=box.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'translateY(0)'}],{duration:125})
 cueTimer=setTimeout(()=>box.hidden=true,selecting?3000:2350)
}
canvas.onwheel=e=>{
 const p=player()
 if(dialog==='tab'){
  e.preventDefault()
  const list=$('onlineList')
  if(list)list.scrollTop+=wheelPixels(e,list.clientHeight)
  return
 }
 if(!dialog&&p&&e.deltaY&&!e.ctrlKey&&readingAnthem(p)){
  e.preventDefault()
  if(!canvas.lastPage||e.timeStamp-canvas.lastPage>200){turnVerses(Math.sign(e.deltaY));canvas.lastPage=e.timeStamp}
  return
 }
 if(!playing||capturesInput()||!p?.wolf||!e.deltaY||e.ctrlKey)return
 e.preventDefault()
 if(p.aimIce||p.castIce||p.shot||p.slam||p.dive||p.launch||p.approach)return
 const k=p.kind,step=stepSkill(e,k)
 if(!step)return
 const n=choices(k).length
 mouseSkills.set(k,((mouseSkills.get(k)||0)+n+step)%n)
 cue(p,equippedPower(p),true)
}
function interactNearby(p){
 if(!p||p.dead||!safe(p))return false
 const tab=nearbyLectern(p)?.tab||(atMuseum(p)?'museum':stations[near(p)]?.tab)
 if(!tab)return false
 if(tab==='anthem')toggleHallAnthem(toast)
 else open(tab)
 return true
}
// A right click can unlock the pointer before the browser dispatches contextmenu.
let interactionClick=false
document.addEventListener('mousedown',e=>{
 interactionClick=false
 if(dialog==='chat'&&!pad.enabled)e.preventDefault()
},true)
document.addEventListener('contextmenu',e=>{
 if(interactionClick){e.preventDefault();e.stopPropagation()}
},true)
$('slots').addEventListener('mousedown',e=>{
 const slot=e.target.closest('[data-item]')
 if(pad.enabled||!playing||capturesInput()||e.button!==0||!slot)return
 e.preventDefault()
 keys.push('use:'+Array.from($('slots').children).indexOf(slot))
})
canvas.onmousedown=e=>{
 if(pad.enabled||capturesInput()||!playing)return
 const p=player()
 if(e.button===2&&p&&!p.gallop&&!p.launch&&!p.climb&&!p.dive&&!p.shot&&!p.slam&&interactNearby(p)){
  interactionClick=true;e.preventDefault();return
 }
 if(!mouse)lock()
 drag=true
 if(e.button===1){
  e.preventDefault()
  const front=frontView
  orbit=true;orbitYaw=yaw+(front?Math.PI+portraitYaw:0);orbitPitch=front?portraitTilt(pitch):clamp(pitch,-.58,1.26)
  return
 }
 if(e.button===0){fire=true;clicks++;clickTimes.push(performance.now())}
 if(e.button===2)keys.push(player()?.wolf?equippedPower(player()):'alt')
}
canvas.onauxclick=e=>{if(e.button===1)e.preventDefault()}
canvas.oncontextmenu=e=>e.preventDefault()
window.onmouseup=e=>{
 if(pad.enabled)return
 if(e.button===1)orbit=false
 if(e.button===0)fire=false
 if(e.button===2&&!interactionClick&&playing&&!capturesInput())keys.push('release')
 drag=!!e.buttons
}
window.onblur=()=>{
 reset()
 if(playing&&!capturesInput())open('pause')
 if(room){flushOptions();room.background(true)}
}
window.addEventListener('focus',()=>{if(!document.hidden)room?.background(false)})
window.onkeyup=e=>{buttons[e.code]=false;if(e.code==='Tab'&&dialog==='tab')close()}
window.onkeydown=e=>{
 if(!playing){if(e.code==='Escape')close();if(e.code==='Enter'&&!capturesInput())$('play').click();return}
 let p=player()
 if(!p){if(e.code==='Escape')quit();return}
 if(e.code==='F1'||e.code==='F3'){
  e.preventDefault()
  if(e.repeat)return
  if(e.code==='F1'&&dialog==='chat')finishChat(false)
  readout.toggle(e.code)
  return
 }
 if(dialog==='staff'&&e.target.closest?.('#staffSearch')&&e.code!=='Escape')return
 if(dialog==='settings'&&e.code!=='Escape')return
 if(dialog==='chat'){
  if(e.isComposing)return
  if(e.code==='Tab'||e.code==='KeyT'&&e.repeat&&!$('message').value)e.preventDefault()
  if(e.key==='Enter'||e.key==='Escape'){
   e.preventDefault()
   if(!e.repeat)finishChat(e.key==='Enter')
  }
  return
 }
 if(dialog==='trophies'&&e.code==='KeyO'){if(!e.repeat)close();return}
 if(dialog==='guild'){
  if(e.code==='Escape')close()
  if(e.code==='Enter'&&e.repeat)e.preventDefault()
  return
 }
 if(e.code==='Tab'||e.code==='Space'||e.code==='AltLeft')e.preventDefault()
 if(e.repeat)return
 if(e.code==='Escape'){
  if(dialog)close();else open('pause')
  return
 }
 if(dialog==='dance'){
  if(e.code==='Enter')e.preventDefault()
  wheelKey(e.code);return
 }
 if(e.code==='KeyI'&&(!dialog||dialog==='contest')){if(dialog)close();else open('contest');return}
 if(e.code==='KeyB'&&!dialog&&p&&!p.dead){e.preventDefault();open('dance');return}
 if(e.code==='KeyN'&&(!dialog||dialog==='help')){
  if(dialog)close();else open('help')
  return
 }
 if(e.code==='KeyK'&&(dialog==='help'||dialog==='anthem'||dialog==='news')){close();return}
 if(dialog==='museum'){
  if(e.code==='KeyK')close()
  if(e.code==='ArrowRight'||e.code==='ArrowLeft')tour(exhibit+(e.code==='ArrowRight'?1:-1))
  return
 }
 if($('tailor')&&dialog&&e.code==='Tab'){
  const parts=['pickFace','pickBody','pickPaint']
  const current=parts.findIndex(id=>$(id).getAttribute('aria-pressed')==='true')
  $(parts[(current+(e.shiftKey?2:1))%3]).click();return
 }
 if(dialog==='chars'&&e.code==='Tab'){$('pairedView')?.click();return}
 if(dialog==='inventory'){
  if(e.code==='KeyH'){close();keys.push('heal');return}
  if(e.code==='KeyE')close()
  if(e.code==='Tab')$( $('wolfTab')?.getAttribute('aria-pressed')==='true'?'humanTab':'wolfTab')?.click()
  if(/^(?:Digit|Numpad)[1-6]$/.test(e.code))pack.number(+e.code.at(-1)-1)
  return
 }
 if(capturesInput()||!p)return
 if((e.code==='ArrowLeft'||e.code==='ArrowRight')&&nearbyLectern(p)?.tab==='anthem'){
  e.preventDefault();turnVerses(e.code==='ArrowLeft'?-1:1);return
 }
 if(e.code==='KeyT'||e.key==='Enter'){
  e.preventDefault()
  if(readout.hidden)readout.toggle('F1')
  startChat();return
 }
 if(e.code==='KeyO'){open('trophies');return}
 if(e.code==='KeyL'){open('guild');return}
 buttons[e.code]=true
 if(e.code==='KeyW'){
  if(e.timeStamp-lastW<330&&p.wolf&&!p.gallop&&!p.climb&&!p.roll&&!p.vy){
   keys.push('wolfRun');lastW=-Infinity
  }else lastW=e.timeStamp
 }
 if(e.code==='Space')jumpTap=true
 if(e.code==='ShiftLeft'||e.code==='ShiftRight')shiftTap=true
 let key=/^(?:Digit|Numpad)[1-6]$/.test(e.code)?'use:'+(+e.code.at(-1)-1):{KeyJ:'museum',KeyP:'podium',KeyH:'heal',KeyX:'x',KeyF:'f',KeyQ:'q',AltLeft:'roll',KeyY:'lens',KeyG:'g',KeyR:'roar',KeyZ:'haste',Home:'home'}[e.code]
 if(e.code==='KeyU'&&mayFly(p)){keys.push('fly');return}
 if(key)keys.push(key)
 if(e.code==='KeyV')changeView(p)
 if(e.code==='KeyE')open('inventory')
 if(e.code==='KeyK'&&!interactNearby(p)){
  toast(safe(p)&&insideVault(p.x,p.z)?'Güneş veya Ay kasasına yaklaş.':'Kasalar kuzeydeki altın kapının ardında.')
 }
 if(e.code==='Tab'){
  dialog='tab'
  boardPanel(w,p,modal)
 }
}
function changeView(p){
  // In the shelter start from the eyes, then the back, then the front.
  if(safe(p)){
   frontView=!first&&!frontView
   first=!first&&!frontView
   if(frontView)boom=0
  }else if(p.wolf){
   const face=first
   if(face)boom=0
   first=!first&&!frontView
   frontView=face
  }else first=!first
}
const pad=touchControls({
 cfg,ready:()=>playing&&!dialog&&!!player()&&!player().dead,
 look(dx,dy){
  const gain=(1-(1-cfg.zoomSens/100)*zoom)*cfg.sens
  // Touch input is already filtered by the browser. Keep drag feedback direct.
  yaw+=dx*gain;pitch=clamp(pitch+dy*gain*(cfg.invertY?-1:1),-1.05,1.42)
 },
 press(k){
  const p=player()
  if(k==='jump')jumpTap=true
  else if(k==='sword'){clicks++;clickTimes.push(performance.now())}
  else if(k==='power'){
   if(!interactNearby(p)&&p.wolf)keys.push(equippedPower(p))
  }else keys.push(({gallop:'g',form:'f'})[k]||k)
 },
 release(k,cancel){
  if(k==='power'&&player()?.wolf)keys.push(cancel?'cancelAim':'release')
 },
 menu(k){
  const p=player()
  if(k==='chat')startChat()
  else if(k==='menu'||k==='bag')open(k==='menu'?'pause':'inventory')
  else if(k==='camera')changeView(p)
  else if(k==='next'&&nearbyLectern(p)?.tab==='anthem')turnVerses(1)
  else if(k==='next'&&p.wolf&&!p.aimIce&&!p.castIce){
   mouseSkills.set(p.kind,((mouseSkills.get(p.kind)||0)+1)%choices(p.kind).length)
   cue(p,equippedPower(p),true)
  }
 }
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)reset()})
function input(){
 let held=k=>buttons[k]?1:0
 const count=clicks,jump=jumpTap||!!buttons.Space||pad.held('jump');clicks=0;jumpTap=false
 const sprint=shiftTap||!!(buttons.ShiftLeft||buttons.ShiftRight)||pad.held('shift')
 shiftTap=false
 const crouch=!!(buttons.ControlLeft||buttons.ControlRight)||pad.held('crouch')
 const reverse=buttons.KeyS&&(player()?.vy||player()?.launch||player()?.dive||player()?.gallop||keys.includes('wolfRun')||keys.includes('g'))
 return {yaw,pitch,first,autoRun:cfg.autoRun!==false,forward:reverse?-1:clamp(held('KeyW')-held('KeyS')+pad.forward,-1,1),right:clamp(held('KeyD')-held('KeyA')+pad.right,-1,1),sprint,crouch,jump,fire:fire||pad.held('sword'),clicks:count,keys:keys.splice(0)}
}
function events(){
 for(let e of w.events){
  if(e.id<=seq)continue
  seq=e.id
  let own=e.to===id,p=w.players[e.to]
  if(e.type==='joined'||e.type==='left'){
   if(!own)roomBanner($('feed'),e)
   continue
  }
  const gain=e.xp?'   ·   +'+e.xp+' XP':''
  if(!own&&p&&hiddenFrom(player(),p))continue
  combatFx.event(w,e,own,models[e.to])
  eventSound(e,p,player(),own)
  if(e.type==='scar'||e.type==='arc'){
   const hit=e.from&&combatFx.contact(w,e)
   if(hit||!e.air)field.imprint(hit||e)
   if(e.type==='scar'&&e.victim===id&&(e.n>0||e.charged))elementHit(e.charged?3:e.n)
   continue
  }
  if(e.type==='change')fx.mist(e)
  if(e.type==='heal'||e.type==='howl')fx.spray(e,'#38ffb9')
  if(e.type==='ore'){field.drop(e);fx.spray(e,ores[e.ore])}
  if(e.type==='ice'||e.type==='block')fx.spray(e,'#66efff')

  if(e.type==='climb')fx.spray(e,'#aabccc')
  if(e.type==='hurt'&&e.robot)fx.spray(e,'#f6ad3b')
  if(e.type==='kill'){
   if(own)$('skillCue').hidden=true
   huntBanner($('feed'),e,p,own)
   if(own)toast(e.msg+' düştü'+gain+(e.drop?'   ♥ +1 can puanı':'')+(e.n?' • +'+e.n+' cevher değeri':'')+(e.bounty?'  ·  Kelle ödülü +'+e.bounty+' altın':'')+(e.posted?'  ·  Başındaki ödül '+e.posted+' altın':''))
  }
  if(e.type==='hurt'){
   const local=player()
   if(e.n>0)models[e.to]?.impact(performance.now()/1000)
   if(cfg.gore!==false&&!e.robot&&local&&first&&!orbit&&
      (own||e.msg===id&&e.hitY!=null&&Math.hypot(e.x-local.x,e.z-local.z)<3.35)){
    const side=own?Math.sin((e.yaw||0)+yaw):local.hand
    visor.splash(e,own,Math.abs(side)>.1?side:e.id%2?1:-1)
   }
   if(own){const d=$('damage');clearTimeout(d.flash);d.style.boxShadow='';d.replaceChildren();d.style.opacity=.86;d.flash=setTimeout(()=>d.style.opacity=0,200)}
   if(e.msg===id){$('cross').style.transform='translateX(-50%) rotate(45deg) scale(1.6)';setTimeout(()=>$('cross').style.transform='',120)}
  }
  if(!own)continue
  if(e.slot)cue(p,e.slot)
  if(e.type==='change'&&p?.wolf)cue(p,equippedPower(p),true)
  if(e.type==='info'||e.type==='home'||e.type==='podium'||e.type==='unblock')$('skillCue').hidden=true
  if(e.type==='home'||e.type==='podium'){yaw=e.yaw;pitch=e.pitch;reset()}

  if(e.type==='ore'){toast('+'+e.msg+'  ·  '+e.n+' altın'+gain)}

  if(e.chest!=null){
   if(dialog==='chest'&&$('caseView')&&+$('caseView').dataset.kind===e.chest)spinCase(e,player,sfx)
   else toast(e.msg)
   continue
  }
  if((e.type==='heal'&&!e.passive)||e.type==='crown'){sfx('reward',.42,.89);if(e.msg)toast(e.msg+gain)}
  if(e.unlockedPairs?.length||e.gear?.length){
   const names=[...(e.unlockedPairs||[]).map(k=>types[k].name),...(e.gear||[])]
   sfx('reward',.58,1.08);toast('Açıldı · '+names.join(' · '))
  }
  else if(e.levelUp){sfx('reward',.52,1.19);toast('Seviye atladın   ·   LVL '+e.levelUp+gain)}
  if(e.type==='gallop'||e.type==='change'||e.type==='skill')$('toast').hidden=true
  if(e.type==='info'||e.type==='prize'){
   if(e.type==='prize'){sfx('reward',.36);fx.spray(e,'#ffd356')}
   toast(e.msg)
    if(dialog==='chest'&&!$('caseView')?.spinning)panel(dialog,player())
  }
 }
}
function html(el,str){if($(el)._text!==str){$(el).innerHTML=str;$(el)._text=str}}
function mapOverlay(p){
 const map=$('atlas')
 setHidden(map,!buttons.KeyM&&!pad.held('map'))
 if(map.hidden)return
 const c=map.getContext('2d'),a=400,unit=342/extent
 c.fillStyle='#06111ef5';c.clearRect(0,0,800,892);c.fillRect(0,0,800,892)
 c.textAlign='center';c.fillStyle='#fff2ce';c.font='25px Karayel, Arial'
 c.fillText('KARAYEL   /   TAŞ OCAĞI',400,44)
 c.save();c.translate(a,428)
 c.fillStyle='#16283b';c.fillRect(-342,-342,684,684)
 c.strokeStyle='#647d96';c.lineWidth=3;c.strokeRect(-342,-342,684,684)
 for(const i of [-1,1])for(const j of [-1,1]){
  c.beginPath();c.moveTo(0,0);c.lineTo(i*99*unit,j*99*unit)
  c.strokeStyle='#324756';c.lineWidth=roadWidth*unit;c.stroke()
  c.setLineDash([6,8]);c.lineWidth=1.6;c.strokeStyle='#8fb7c5';c.stroke();c.setLineDash([])
 }
 for(const r of [...ramps,...approaches]){
  c.fillStyle='#c08d4b';c.fillRect((r.x-r.w/2)*unit,(r.z-r.d/2)*unit,r.w*unit,r.d*unit)
  c.fillStyle='#11202a';c.font='bold 14px Arial';c.fillText(r.sx>0?'»»':'««',r.x*unit,r.z*unit+4)
 }
 for(const r of platforms){
  c.fillStyle=r.color|| (r.style==='wall'?'#40576d':'#64788c')
  c.fillRect((r.x-r.w/2)*unit,(r.z-r.d/2)*unit,r.w*unit,r.d*unit)
 }
 for(const a of courts){
  const r=a.r*unit
  c.strokeStyle='#ffbb5e';c.strokeRect(a.x*unit-r,a.z*unit-r,r*2,r*2)
  c.font='bold 16px Arial';c.fillStyle='#ffbc71';c.fillText('1v1',a.x*unit,a.z*unit+(safe(p)&&a.x?30:5))
 }
 c.fillStyle='#f6cb72';c.strokeStyle='#ffcf86'
 c.beginPath();c.arc(0,0,24,0,Math.PI*2);c.stroke();c.font='bold 12px Arial';c.fillText('MERKEZ',0,4)
 for(const m of mines){
  const need=gate[m.tier],locked=!p.debug&&p.blocks<need
  const x=m.x*unit,z=m.z*unit
  c.fillStyle=m.color+'2e';c.strokeStyle=m.color;c.lineWidth=2
  const width=56,height=locked?37:25
  c.fillRect(x-width/2,z-height/2,width,height);c.strokeRect(x-width/2,z-height/2,width,height)
  c.fillStyle=m.color;c.font='bold 14px Arial'
  c.fillText(m.name,x,z+(locked?-3:5),width-4)
  if(locked){c.fillStyle='#dfe6ed';c.font='13px Arial';c.fillText(need+' blok',x,z+13,width-3)}
 }
 if(safe(p)){
  const z=vault.front*unit
  c.lineWidth=2;c.strokeStyle='#ffd47e';c.fillStyle='#362632'
  c.fillRect(-vault.half*unit,vault.back*unit,2*vault.half*unit,(vault.front-vault.back)*unit)
  c.strokeRect(-vault.half*unit,vault.back*unit,2*vault.half*unit,(vault.front-vault.back)*unit)
  c.beginPath();c.arc(0,0,hallRadius*unit,0,Math.PI*2);c.stroke()
  c.fillStyle='#ffda8c';c.fillRect(-10,z-3,20,6)
  c.font='15px Karayel, Arial';c.fillText('KASA SALONU',0,vault.back*unit-9)
  c.fillStyle='#ffba88';c.fillText('ATATÜRK MÜZESİ',hallRadius*unit+72,5)
  c.fillRect(28*unit,-13,5,26)
  c.fillStyle='#ffcf7d';c.fillText('P  ·  PODYUM',-hallRadius*unit-59,5)
  for(let i=-2;i<=2;i++)c.fillRect(-26*unit-2,i*6-2,5,5)
  for(const s of stations.slice(0,2)){
   c.fillStyle=s.color;c.beginPath();c.arc(s.x*unit,s.z*unit,5.2,0,Math.PI*2);c.fill()
  }
 }
 c.save();c.translate(p.x*unit,p.z*unit);c.rotate(yaw)
 c.beginPath();c.moveTo(0,-18);c.lineTo(12,12);c.lineTo(0,7);c.lineTo(-12,12);c.closePath()
 c.strokeStyle='#051323';c.lineWidth=6;c.stroke();c.fillStyle='#fff';c.fill();c.restore();c.restore()
 c.fillStyle='#98f8db';c.font='20px Karayel, Arial'
 c.fillText((safe(p)?'Üst ada':'PvP')+'    /    '+p.blocks+' blok    /    Yenilenme '+Math.ceil(w.reset)+' sn',400,819)
 c.fillStyle='#b0c1ce';c.font='18px Arial'
 c.fillText(safe(p)?'Kuzeyde kasa salonu  ·  Doğuda Atatürk Müzesi':'Beyaz ok sensin. Sarı rampalar çatıya çıkar. Sayılar gereken kazım miktarıdır.',400,855)
}
let hudClock=''
function watchingPodium(p){
 return !orbit&&!frontView&&!p.run&&Math.abs(p.x+14.5)<.09&&Math.abs(p.z)<.09&&Math.abs(p.y-terrace)<.02&&Math.sin(yaw)<-.9&&Math.abs(pitch+.138)<.44
}
function readingAnthem(p){
 const s=nearbyLectern(p)
 return s?.tab==='anthem'&&(s.x-p.x)*Math.sin(yaw)-(s.z-p.z)*Math.cos(yaw)>.67*Math.hypot(s.x-p.x,s.z-p.z)
}
let hotKey
function setHidden(el,hidden){
 if(el.hidden!==hidden)el.hidden=hidden
}
function labelText(id,value){
 const el=$(id)
 if(el.textContent!==value)el.textContent=value
}
function hud(p){
 roundHud(w,p,modal,dialog==='contest')
 if(dialog==='chest'&&$('caseKeys')&&$('caseKeys').textContent!==String(p.keys)){
  $('caseKeys').textContent=p.keys
  const button=$('caseRoom').querySelector('[data-do="open"]')
  if(p.keys&&button&&!button.disabled)button.textContent='Anahtarla aç'
 }
 const stamp=w.month+' '+Math.floor(Date.now()/1000)
 if(stamp!==hudClock){
  hudClock=stamp
  if(dialog==='tab')boardPanel(w,p,modal,true)
 }
 if((dialog&&!['tab','chat'].includes(dialog))||p.dead||!p.wolf)setHidden($('skillCue'),true)
 mapOverlay(p)
 setHidden($('fury'),!p.wolf)
 $('fury').querySelector('i').style.width=p.charge+'%'
 $('fury').classList.toggle('ready',p.charge===100||p.debug&&p.kind!==3)
 $('fury').classList.toggle('instinct',p.kind===3&&p.charge===100&&equippedPower(p)==='alt')
 const reading=readingAnthem(p)||watchingPodium(p)
 setHidden($('chatLog'),reading&&dialog!=='chat')

 if(dialog==='trophies'&&lastTrophies!==trophyState(p)){trophyPanel(w,p);lastTrophies=trophyState(p)}
 if(dialog==='guild'&&lastGuild!==guildState(p)){
  const typed=$('guildName')?.value,focused=document.activeElement===$('guildName')
  guildPanel(w,p);lastGuild=guildState(p)
  if($('guildName')&&typed!=null){$('guildName').value=typed;if(focused)$('guildName').focus()}
 }
 const crest=$('crest')
 setHidden(crest,!p.guild)
 if(p.guild)labelText('crest',stars(p.guildRank)+'   '+p.guild)
 drawBroadcast(w,p)
 const log=(w.chat.at(-1)?.serial||0)+'/'+p.guild+'/'+w.chat.length+'/'+(dialog==='chat'?'history':'live')
 if(log!==lastChat){
  const messages=w.chat.filter(m=>!m.team||m.guild===p.guild)
  writeChat($('chatLog'),dialog==='chat'?messages:messages.slice(-3),w.time,dialog==='chat')
  lastChat=log
 }
 let v=types[p.kind],hp=maxHp(p),n=near(p)
 const identity=p.name+'  ·  '+(p.wolf?v.name+(p.lens>1?'  '+p.lens+'×':''):heroes[p.hero])
 const ratio=p.hp/hp,urgent=!p.dead&&ratio<=.25
 $('wounded').style.opacity=p.dead?0:Math.min(.96,1.09*(1-T.MathUtils.smoothstep(ratio,.05,.57)))
 $('wounded').classList.toggle('urgent',urgent);$('hud').classList.toggle('critical',urgent)
 html('hpNumber',String(Math.ceil(p.hp)))
 const injury=[p.armHit?(p.maimed?'Tek el −%40':'Kol −%20'):'',p.legHit?'Hız −%28':''].filter(Boolean)
 $('who').classList.toggle('impaired',!!injury.length)
 labelText('who',injury.length?injury.join(' · '):identity)
 const base=safe(p),treasury=base&&insideVault(p.x,p.z),hill=distance(p,center)<4&&p.y<2
 const duel=w.duels[p.court]
 const state=duel?(duel.phase==='open'?'Rakip bekleniyor':duel.phase==='seal'?'Başlıyor':duel.phase==='result'?duel.winner?'Kazanan · '+duel.winner:'Berabere':'1v1'):''
 labelText('zone',treasury?'KASA SALONU':base?'SIĞINAK':'ARENA')
 const control=w.contest?.active&&w.contest.mode==='hold'
 const objective=duel?state+(duel.left?' · '+Math.ceil(duel.left)+' sn':''):hill?(control?(w.contest.owner==null?'Çekişmeli':w.contest.owner===p.side?'Merkez takımında':'Merkez rakipte'):w.hill?'Merkez  ·  '+Math.ceil(w.hill)+' sn':w.holder===p.id?'Merkez  ·  '+Math.floor(w.held)+' / 10':'Çekişmeli'):''
 const cutoff=performance.now()-1000
 while(clickTimes.length&&clickTimes[0]<=cutoff)clickTimes.shift()
 const bounty=bountyFor(p)
 setHidden($('streakCount'),!p.streak)
 if(p.streak)labelText('streakCount','SERİ '+p.streak)
 setHidden($('bountyCount'),!bounty)
 if(bounty)labelText('bountyCount','KELLE　'+bounty+' ALTIN')
 labelText('cps',clickTimes.length+' CPS')
 setHidden($('debugTag'),!p.debug)
 labelText('coinCount',String(p.coins))
 labelText('bagCount',p.bag?'♦ '+p.bag:'')
 const timer=$('combatTimer')
 setHidden(timer,!p.hit||p.dead>0||base)
 if(!timer.hidden){
  const remaining=Math.ceil(p.hit)+' sn'
  if(timer.lastElementChild.textContent!==remaining)timer.lastElementChild.textContent=remaining
 }
 const signature=[base,p.wolf,p.claw,p.slot,p.healPoints,!!p.howl,!!p.recoverHealth,...p.plates,...p.grid.slice(0,6)].join('|')
 if(hotKey!==signature){hotKey=signature;syncHotbar($('slots'),p)}
 if(dialog==='chest'&&n!==Number($('caseView')?.dataset.kind))close()
 if(dialog==='inventory')pack.update()
 if(dialog==='staff'){
  if(!rankOf(p))close()
  else if(lastStaff!==staffState(w)){lastStaff=staffState(w);staffPanel(w,p,modal)}
 }
 let prompt=p.aimIce?(p.kind===0?'Köz':'Ayaz')+'   ·   Bırak ve fırlat':p.castIce?(p.kind===0?'Alev atışı':'Buz atışı'):p.shot?'Gülle':p.burnCount?'Yanıyorsun':p.acid?'Asit   ·   +%20 hasar':p.veil?'Görünmez'+'   '+Math.ceil(p.veil)+' sn':p.slam?'Sismik iniş':p.approach?types[p.kind].skill:p.shield?'Kalkan açık':p.howl?'Şifa  '+Math.ceil(100*(1-p.howl/healTime))+'%':p.lock?'Donmuş':treasury?n>=0?'Sağ tık   ·   '+stations[n].name+'   ·   İçeriği gör':Math.cos(yaw)<-.45?'Çıkış   ·   Sığınak':'Kasaya yaklaş   ·   Sağ tıkla incele':base&&atDoor(p.x,p.z)&&Math.cos(yaw)>.5?(w.vaultOpen<1?'Kasa salonu   ·   Kapı açılıyor':'Kasa salonu   ·   İçeri gir'):n>=0?'Sağ tık   ·   '+stations[n].name:p.charged?'Yüklü pençe':p.scent?'İz sür':p.guard?powers[p.kind].name:p.leech?'Pusu':''
 if(objective&&!p.aimIce&&!p.gallop&&!p.launch&&!p.climb)prompt=objective
 const stand=nearbyLectern(p)
 if(stand?.tab!=='anthem'){turnVerses(0);if(hallPlaying())stopAnthem()}
 if(reading)$('toast').hidden=true
 if(stand)prompt='Sağ tık   ·   '+stand.title+(stand.tab==='anthem'?(hallPlaying()?'   /   Durdur':'   /   Dinle')+'　　← →   Kıtalar':'')
 else if(atMuseum(p))prompt='Sağ tık   ·   Atatürk Müzesi’ni incele'
 if(p.flying)prompt='Uçuş'
 if(pad.enabled){
  pad.update(p,base,base&&(stand?.tab||n>=0||atMuseum(p)),p.wolf?technique(p.kind,equippedPower(p))[0]:'')
  prompt=prompt.replace('Sağ tıkla incele','Kullan’a dokun').replace('Sağ tık','Kullan').replace('　　← →   Kıtalar','')
 }
 labelText('prompt',prompt)
 $('prompt').classList.toggle('combat-view',first&&!base||n>=0||!!stand||atMuseum(p))
 $('minebar').firstElementChild.style.width=(p.progress*100)+'%'
 setHidden($('dead'),!p.dead);if(p.dead)labelText('dead','Yeniden doğuş • '+Math.ceil(p.dead))
}
// Damage from a claw is also readable from inside the struck player's body.
function elementHit(n){
 const d=$('damage')
 d.style.boxShadow='inset 0 0 11vw '+talons[n].color+'b3'
 if(n!==3||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=1440;canvas.height=900
 canvas.style.cssText='display:block;width:100%;height:100%'
 d.replaceChildren(canvas)
 ctx.shadowColor='#4084ff';ctx.shadowBlur=12;ctx.lineJoin='round'
 for(let i=0;i<4;i++){
  ctx.save()
  ctx.translate(i%2?1440:0,i<2?187:681)
  ctx.scale(i%2?-1:1,i<2?1:-1)
  ctx.beginPath();ctx.moveTo(0,0)
  for(let j=1;j<=14;j++){
   const x=j*16,y=76*Math.sin(j*.39+i*2.36)+51*Math.random()
   ctx.lineTo(x,y)
   if(j===5||j===9){
    ctx.lineTo(x+19,y-29);ctx.lineTo(x+26,y-22);ctx.lineTo(x+54,y-48);ctx.moveTo(x,y)
   }
  }
  ctx.strokeStyle='#387cd5';ctx.lineWidth=5;ctx.stroke()
  ctx.strokeStyle='#def9ff';ctx.lineWidth=1.6;ctx.stroke()
  ctx.restore()
 }
}
// Keep the bounty legible when practice bots pass behind the marked player.
const labelPoint=new T.Vector3()
// Cap the screen footprint using real eye-space depth, including third-person
// shoulder offsets. Keep only the front tag where two name strips coincide.
const projectedTags=[]
function arrangeTags(){
 if(readout.hidden)return
 cam.updateMatrixWorld()
 projectedTags.length=0
 const limit=2*Math.tan(cam.fov*Math.PI/360)*Math.min(.225,167/innerHeight)
 for(const key in models){
  const m=models[key],tag=m.marker
  if(!tag?.visible||!m.root.visible)continue
  labelPoint.copy(m.root.position).add(tag.position).applyMatrix4(cam.matrixWorldInverse)
  const depth=-labelPoint.z
  if(depth<=.1){tag.visible=false;continue}
  if(tag.scale.x>depth*limit)tag.scale.set(depth*limit,depth*limit*224/512,1)
  const item=m.tagProjection??={tag}
  item.depth=depth;item.x=labelPoint.x/depth;item.y=labelPoint.y/depth
  item.r=tag.scale.x/depth
  projectedTags.push(item)
 }
 projectedTags.sort((a,b)=>a.depth-b.depth)
 for(let i=1;i<projectedTags.length;i++){
  const b=projectedTags[i]
  for(let j=0;j<i;j++){
   const a=projectedTags[j]
   if(a.tag.visible&&Math.abs(a.x-b.x)<.395*(a.r+b.r)&&Math.abs(a.y-b.y)<.155*(a.r+b.r)){
    b.tag.visible=false;break
   }
  }
 }
}
function sampleFloor(x,z,y){return ground(w,x,z,y)}
// A single sphere around a long wall or a circular gallery can cover both
// floors. Cull against tight boxes after reflections, never during a shadow pass.
const viewVolume=new T.Frustum(),viewProjection=new T.Matrix4(),bodyBounds=new T.Sphere()
const culled=[]
const bodies=instancePass(null,0,maskLayers),atlas=sunPass()
function cullOutsideView(){
 cam.updateMatrixWorld()
 viewVolume.setFromProjectionMatrix(viewProjection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 const above=cam.position.y>terrace
 for(const {mesh,box} of scene.userData.lowerRooms){
  if(mesh.visible&&(!viewVolume.intersectsBox(box)||above&&behindDeck(cam.position,box))){
   mesh.visible=false;culled.push(mesh)
  }
 }
 for(const {mesh,box} of scene.userData.staticBatches){
  if(mesh.visible&&(!viewVolume.intersectsBox(box)||above&&behindDeck(cam.position,box))){
   mesh.visible=false;culled.push(mesh)
  }
 }
 for(const key in models){
  const {root,roll}=models[key]
  if(key===id||!root.visible||!roll.visible)continue
  // Leave labels and ranged effects independent of the body.
  bodyBounds.center.copy(root.position);bodyBounds.center.y+=1.45
  bodyBounds.radius=4.5
  if(!viewVolume.intersectsSphere(bodyBounds)){
   roll.visible=false;culled.push(roll)
  }
 }
}
const galleryCam=new T.PerspectiveCamera(44,1,.08,120)
// Retain the other form and at most two unequipped human rigs (sword, pick,
 // empty hands). The keys include clothing, paint, injuries and armour.
let spareForm
const quickRigs=new Map()
function storeHuman(actor){
 if(!actor)return
 if(actor.wolf||pad.enabled){retire(actor.root);return}
 actor.root.removeFromParent()
 quickRigs.set(actor.sig,actor)
 if(quickRigs.size>2){
  const oldest=quickRigs.keys().next().value
  retire(quickRigs.get(oldest).root)
  quickRigs.delete(oldest)
 }
}
function equipHuman(q,sig){
 const item=quickRigs.get(sig)
 if(!item)return buildActor(q,sig)
 quickRigs.delete(sig)
 scene.add(item.root)
 item.lastPose=0
 return item
}
// Releasing the last material using a program deletes that WebGL program.
// Keep outgoing rigs alive until the replacement has acquired its shaders.
const retired=[]
function retire(root){
 root.removeFromParent()
 retired.push(root)
}
function clearRetired(){
 for(const root of retired)clear(root)
 retired.length=0
}
const rigKey=q=>q.wolf?[1,cfg.gore,q.kind,q.design,q.claw,q.ink,q.marks].join():
 [0,q.maimed,cfg.gore,q.hero,q.outfit,q.costume,Math.min(2,q.slot),...q.plates].join()
function buildActor(q,sig){
 return {...character(scene,q,q.id===id,{gore:cfg.gore!==false,ownTag:q.id===id}),sig,wolf:q.wolf}
}
function changeActor(q,sig){
 const prev=models[q.id]
 if(q.id===id&&prev&&prev.wolf!==q.wolf){
  prev.root.userData.releaseVeil?.()
  prev.root.removeFromParent()
  if(spareForm?.sig===sig){
   models[id]=spareForm
   scene.add(spareForm.root)
  }else{
   const old=spareForm
   models[id]=q.wolf?buildActor(q,sig):equipHuman(q,sig)
   storeHuman(old)
  }
  spareForm=prev
 }else if(q.id===id&&prev&&!q.wolf){
  models[id]=equipHuman(q,sig)
  storeHuman(prev)
 }else{
  if(prev)retire(prev.root)
  models[q.id]=buildActor(q,sig)
 }
}
function render(p,t,dt){
 if(dialog==='museum'){
  if(!atMuseum(p)){close();return}
  galleryCam.aspect=cam.aspect
  galleryView(galleryCam,exhibit)
  const hidden=scene.children.filter(o=>o.visible&&!o.isLight&&o.name!=='hall')
  for(const node of hidden)node.visible=false
  scene.updateMatrixWorld()
  try{finishFrame(scene,galleryCam,false,false)}
  finally{for(const node of hidden)node.visible=true}
  return
 }
 const room=w.duels[p.court]
 if(room?.phase!=='seal')facingCourt=null
 else if(facingCourt!==p.court){
  const rival=w.players[room.ids.find(k=>k!==p.id)]
  if(rival){
   yaw=Math.atan2(rival.x-p.x,p.z-rival.z);pitch=.14;facingCourt=p.court
  }
 }
 const timeMode=online?0:cfg.timeMode
 drawMap(w,t,dt,p,timeMode,zoom)
 if(!p.launch&&!p.dive&&!p.braking&&p.vy<-5&&p.y>2&&p.y<terrace&&pitch>.215)pitch=T.MathUtils.damp(pitch,.205,3.3,dt)
 // Keep the player's aim when grabbing a wall. The rig orients to the wall.
 const aiming=p.aimIce||p.castIce
 const actionView=aiming||p.gesture||p.shield||p.shot||p.slam||p.roll||p.gallop||p.climb||p.dive||p.launch||p.landing||p.roar
 const front=(frontView||p.dance)&&!orbit&&!actionView
 const centred=front||orbit
 if(front){
  const next=portraitSide(w,p,yaw,portraitYaw)
  portraitYaw=boom===0?next:T.MathUtils.damp(portraitYaw,next,11,dt)
 }else if(!orbit)portraitYaw=0
 const azimuth=orbit?orbitYaw:front?yaw+Math.PI+portraitYaw:yaw
 const podium=watchingPodium(p)
 const observing=atMuseum(p)||readingAnthem(p)||podium
 setHidden($('cross'),!!centred||!!p.aimIce||observing||nearbyLectern(p)?.tab==='news'||!!(p.launch&&p.kind!==4&&pitch>.25&&divePlan(w,p,yaw,pitch).aimed))
 const view=first&&!p.dance&&!orbit&&!actionView
 for(let key in models)if(!w.players[key]){clear(models[key].root);delete models[key]}
 for(let q of Object.values(w.players)){
  const d=distance(p,q)
  const behind=(q.x-p.x)*Math.sin(azimuth)-(q.z-p.z)*Math.cos(azimuth)<-13
  // Death has its own simulated rig. Keep the hidden live model intact until
  // respawn, including the local one needed by the camera and menu preview.
  if((q.dead&&(q.id!==id||models[id]))||d>99||behind&&d>19&&(!prepareMap||d>60)){
   if(models[q.id])models[q.id].root.visible=false
   continue
  }
  const sig=rigKey(q)
  if(models[q.id]?.sig!==sig)changeActor(q,sig)
  if(hiddenFrom(p,q)){models[q.id].root.visible=false;continue}
  const actor=models[q.id]
  actor.root.userData.skipMirror=q.y<terrace-5
  // A fighter directly below the shelter can still be 36 m away. Reuse
  // the entire bone transform tree between distant animation samples.
  const rangeSq=d*d+(q.y-p.y)**2
  // A remote rig outside the preceding view still updates for shadows.
  // Resample immediately when it enters the view or the local light radius.
  let offscreen=false
  if(q.id!==id&&!prepareMap&&rangeSq>8*8&&rangeSq<=34*34&&!safe(p)){
   bodyBounds.center.set(q.x,q.y+1.45,q.z);bodyBounds.radius=4.5
   offscreen=!viewVolume.intersectsSphere(bodyBounds)
  }
  const reuse=(offscreen||rangeSq>34*34)&&actor.root.visible&&t<(actor.sampleAt||0)
  actor.root.userData.poseHeld=reuse
  if(reuse){
   if(readout.hidden&&actor.marker)actor.marker.visible=false
   continue
  }
  if(actor.marker){
   const range=d
   actor.marker.visible=!readout.hidden&&range<44&&!q.dead&&(q.id!==id||!view&&(rankOf(q)>0||bountyFor(q)>0))
   if(actor.wallName)actor.wallName.visible=safe(p)===safe(q)&&range>2&&!p.dead
   // Limit each tag's projected width even when the camera passes a face.
   const depth=Math.max(.15,range+(view?0:boom*.58))
   const scale=Math.min(6.8,(range+4)*.217,depth*Math.tan(cam.fov*Math.PI/360)*.58)
   actor.marker.position.y=actor.marker.userData.height-(q.id===id?.36:0)
   const urgent=q.hp/maxHp(q)<=.25
   const size=q.id===id?1.96:scale*(urgent?1.04:1)
   actor.marker.scale.set(size,size*224/512,1)
  }
  const elapsedPose=Math.min(.14,actor.lastPose?t-actor.lastPose:dt)
  actor.lastPose=t;actor.sampleAt=t+((rangeSq>62*62||offscreen) ? .084 : .046)
  if(q.dance&&actor.danceAt!==q.dance.at){
   actor.danceAt=q.dance.at;actor.danceStart=t-Math.max(0,w.time-q.dance.at)
  }
  actor.update(q.id===id?{...q,yaw,pitch}:q,t,elapsedPose,q.id===id&&view,!!p.scent&&d<22&&!safe(q),q.id!==id&&d>(cfg.quality===1?24:11),sampleFloor)
  // At melee range the top of a tall opponent can be above the view.
  // Keep the health strip within the camera, without revealing hidden opponents.
  if(view&&actor.marker?.visible&&d<6&&Math.abs(q.y-p.y)<1.7){
   const depth=(q.x-p.x)*Math.sin(yaw)-(q.z-p.z)*Math.cos(yaw)
   const edge=Math.atan((bountyFor(q)?q.guild?.71:.81:q.guild?.818:.927)*Math.tan(cam.fov*Math.PI/360))
   const height=p.y+eyeHeight(p)-q.y+depth*Math.tan(clamp(edge-pitch,-1.2,1.2))
   if(depth>1&&height<actor.marker.position.y&&visible(w,p,q)){
    actor.marker.position.y=Math.max(1.51,height)
    actor.marker.material.depthTest=false;actor.marker.renderOrder=8
   }
  }
  if(q.wolf&&q.vy< -18&&d<16&&!frozenMenu()){
   const r=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)
   movementSound(q,actor,t,q===p?.78:.6*Math.max(0,1-r/16),q===p?0:((q.x-p.x)*Math.cos(yaw)+(q.z-p.z)*Math.sin(yaw))/(r||1))
  }
  if(!(view&&q.id===id)&&q.wolf&&!q.dead&&!q.veil&&!q.shield&&!q.landing&&!q.roar&&!q.slam&&!q.launch&&!q.roll&&!q.dive&&!q.shot&&d<42){
   const body=models[q.id],cut=q.swing>.085&&q.swing<.315
   if(cut||(q.haste||q.climb)&&t>(body.next||0)){
    for(let side of [-1,1]){
     if(cut&&q.hand!==side)continue
     const tip=body.paw(side>0?1:0,q.id===id&&view)
     for(let n=0;n<(cut?4:1);n++)fx.spark(tip,q.claw,side)
    }
    body.next=t+(q.dive?.045:.125)
   }
  }
 }
 const strikeCam=p.kind===4&&p.wolf&&(p.slam||p.launch||p.landing)
 const tilt=orbit?orbitPitch:p.dance?.08:front?portraitTilt(pitch):strikeCam?pitch+Math.max(0,.35-pitch)*.62:pitch
 let dir=new T.Vector3(Math.sin(azimuth)*Math.cos(tilt),-Math.sin(tilt),-Math.cos(azimuth)*Math.cos(tilt))
 const damp=T.MathUtils.damp
 const moving=p.run&&!p.vy&&!p.roll&&!p.climb
 runBlend=damp(runBlend,moving?1:0,10,dt)
 if(lastVertical< -6&&!p.vy)impact=Math.min(.16,-lastVertical*.008)
 lastVertical=p.vy
 impact=damp(impact,0,11,dt)
 footY=footY==null||Math.abs(p.y-footY)>1.5||p.vy||p.climb?p.y:damp(footY,p.y,17,dt)
 const transition=p.swap>.55?Math.sin(Math.PI*(1-p.swap)/.45):0
 const tumble=p.shot||p.slam||p.roll||p.dive||p.launch||p.landing
 acrobat=damp(acrobat,tumble?1:0,tumble?17:10,dt)
 const chase=wolfCamera(p.wolf&&!view&&!safe(p)&&!aiming&&!tumble&&!p.gallop&&!p.climb?pitch:0)
 const aimH=centred?(p.wolf?1.52:1.13):p.launch?1.39:aiming?1.9:view?eyeHeight(p):p.climb?1.95:p.gallop?1.87:T.MathUtils.lerp((safe(p)?(p.kind===4?2.46:2.7):chase.aim)+(safe(p)?Math.max(0,pitch-.42)*1.12:0),1.39,acrobat)
 const sway=runBlend*(p.wolf?Math.sin(t*(p.sprint?14.1:10.75)):-Math.cos(2*(models[id]?.root.userData.phase||0)-1.4))
 const motion=cfg.cameraMotion/100
 let aim=new T.Vector3(p.x,footY+aimH-(view||centred?0:crouchDrop(p))+motion*(-impact-.10*transition+.016*sway),p.z)
 const wide=p.wolf&&!aiming?[0,0,11,20][p.lens]:0
 zoom=damp(zoom,(buttons.KeyC||pad.held('zoom'))&&!p.dead&&!capturesInput()&&!podium?1:0,16,dt)
 cam.fov=lens(cam.fov,cameraAngle(cfg,view,aiming,p,runBlend,transition,wide,zoom),dt,zoom>.01?32:13)
 if(podium)cam.fov=Math.max(53,Math.min(92,Math.atan(.95/cam.aspect)*360/Math.PI))
 cam.updateProjectionMatrix()
 const over=safe(p)&&pitch>.48
 const reach=centred?(p.wolf?4.87:3.53):view?0:aiming?4.03:p.climb?4.69:p.gallop?4.45:over?6.2:(safe(p)?5.8:chase.reach)+.66*acrobat
 const strafe=p.run?(p.strafe||0):0
 lean=damp(lean,view?-.013*strafe:p.roll?.035*(p.rollSide||1):-.009*strafe,11,dt)
 shoulder=damp(shoulder,view?0:strikeCam?2.85:aiming?1.98:over?.38:p.climb?1.38:p.gallop?1.28:(safe(p)?1.09:chase.shoulder)-.82*acrobat,9,dt)
 const landing=!centred&&p.launch&&pitch>.25&&p.kind!==4?divePlan(w,p,yaw,pitch):null
 const shift=centred||view?0:landing?1.85:shoulder
 boom=followCam.follow(w,aim,dir,azimuth,reach,shift,boom,dt)
 // Collapse the shoulder and eye offset along the same unobstructed
 // segment. Crossing the old hide threshold no longer teleports the view.
 const clearance=p.shot||p.roll||p.gallop?2.24:1.8
 const space=view?0:T.MathUtils.smoothstep(boom,.18,clearance+.46)
 const extension=boom*(.62+.38*space)
 const offset=view?0:shift*extension/reach
 const eyeY=p.y+eyeHeight(p)
 if(!view&&space<1)aim.y=T.MathUtils.lerp(eyeY,aim.y,space)
 cam.position.copy(aim).addScaledVector(dir,-extension)
 cam.position.x+=Math.cos(azimuth)*offset
 cam.position.z+=Math.sin(azimuth)*offset
 let i=target(w,{...p,yaw,pitch,first:view})
 const focus=aiming?12.9:strikeCam?1.48:i<0?(p.wolf&&!safe(p)&&!tumble?chase.focus:4):Math.max(.5,Math.hypot(columns[i].x+.5-p.x,columns[i].z+.5-p.z)/Math.cos(pitch))
 cameraFocus=view||!cameraFocus?focus:damp(cameraFocus,focus,11,dt)
 if(centred)cam.lookAt(aim.addScaledVector(dir,(1-space)*.75))
 else if(landing?.aimed)cam.lookAt(landing.x,landing.y+.06,landing.z)
 else cam.lookAt(aim.addScaledVector(dir,cameraFocus))
 cam.rotateZ(lean*motion)
 if(podium){
  const retreat=Math.max(0,8.4/(cam.aspect*Math.tan(cam.fov*Math.PI/360))-8.85)
  cam.position.set(-16.1+retreat,terrace+2.68-.138*retreat,0)
  cam.lookAt(cam.position.clone().add(dir))
  models[id].root.visible=false
 }
 if(!view){
  cameraOccluded=extension<clearance*(cameraOccluded?.96:.72)
  if(cameraOccluded)models[id].root.visible=false
 }else cameraOccluded=false
 // Never hide a live opponent at contact. A delayed position update can
 // briefly put the camera inside a torso. Keep the mesh outside the eye
 // without moving the combat capsule or exposing a concealed opponent.
 if(view)for(const key in w.players){
  const q=w.players[key],root=models[key]?.root
  if(q===p||!root?.visible||Math.abs(cam.position.y-q.y-1.3)>1.63)continue
  const near=q.wolf?1.04:.66
  const dx=root.position.x-cam.position.x,dz=root.position.z-cam.position.z
  if(dx*dx+dz*dz>=near*near)continue
  const d=Math.hypot(dx,dz)
  root.position.x=cam.position.x+near*(d>.01?dx/d:Math.sin(yaw))
  root.position.z=cam.position.z+near*(d>.01?dz/d:-Math.cos(yaw))
 }
 arrangeTags()
 outline.visible=!centred&&!aiming&&!p.roll&&!p.shot&&!p.dive&&!p.gallop&&i>=0&&(p.wolf||p.slot===1)
 if(outline.visible){let c=columns[i];outline.position.set(c.x+.5,c.h-w.cut[i]+.11,c.z+.5)}
 field.update(w,p,dt)
 visor.draw(dt,cfg.gore!==false&&view&&!p.dead&&!safe(p)&&!observing)
 combatFx.update(w,p,models,cam,dt,yaw,pitch)
 fx.update(dt,view?cam.position:null)
 for(let o of scene.children)if(o.isSprite){
    if(o.userData.lectern){
     const d=o.position.distanceTo(cam.position)
     const depth=(o.position.x-cam.position.x)*dir.x+(o.position.y-cam.position.y)*dir.y+(o.position.z-cam.position.z)*dir.z
     o.visible=safe(p)&&depth>.7&&d<o.userData.range
     if(o.visible){
      const notice=o.userData.news
      const scale=notice?Math.min(2.7,.7*depth):Math.min(1.88,.41*depth)
      o.scale.set(scale,notice?scale*2/3:scale/2,1)
      o.material.opacity=1-T.MathUtils.smoothstep(d,9,13)
     }
     continue
    }
    if(o.userData.treasury&&(!safe(p)||p.z>vault.front+2&&(!atDoor(p.x,p.z)||w.vaultOpen<.7))){o.visible=false;continue}
    let to=o.position.clone().sub(cam.position)
    const depth=to.dot(dir),horizontal=Math.abs(to.x*Math.cos(azimuth)+to.z*Math.sin(azimuth))
    if(o.userData.season&&safe(p)&&p.x<-10&&Math.abs(p.z)>10){
     o.visible=false;continue
    }
    if(o.userData.stationWidth){
     // Keep the prompt in frame when standing just in front of the brazier.
     const halfHeight=Math.max(.1,depth)*Math.tan(cam.fov*Math.PI/360)
     const width=Math.min(o.userData.stationWidth,halfHeight*Math.min(1.22,cam.aspect*1.5))
     o.scale.set(width,width*448/512,1)
    }
    o.visible=horizontal+o.scale.x*.36<depth*Math.tan(cam.fov*Math.PI/360)*cam.aspect&&depth>extension+.42&&to.length()<(o.userData.range||18)+extension&&to.length()>extension+1.25
    if(o.visible&&o.userData.countdown)o.userData.countdown(Math.ceil(w.reset))
  }
  // The mirror, world and hands share one set of transforms in this frame.
  // Only a fresh close shadow needs the hidden first-person skeleton.
  const owner=models[id]
  for(const node of scene.children)if(node.visible&&!node.userData.fixedPose&&!node.userData.poseHeld){
   if(node===owner.root)updateViewRig(owner,view&&!prepareMap)
   else node.updateMatrixWorld()
  }
  const base=safe(p)
  scene.userData.viewActor=models[id].root
  // Draw off-screen materials once on entry so shader setup and texture
  // uploads don't block the first pan. Use the real light and mirror passes.
  const prepared=prepareMap?[]:null
  let alternate,releaseSamples,releaseSkin
  // At spawn the first-person body is normally hidden. Warm its full tool
  // in both the normal and clipped reflection passes while loading, before
  // a remote player enters the hall carrying one.
  const human=prepared&&!p.wolf&&models[id].joints.pivot
  const reveal=human&&!human.visible
  if(reveal)human.visible=true
  const samples=prepared&&scene.userData.strikeSamples
  if(samples)scene.add(samples)
  if(prepared){
   const effects=new T.Group()
   scene.traverse(o=>{
    if(o.userData.preload)effects.children.push(o)
    if(o.frustumCulled&&(o.isMesh||o.isPoints)){
     o.frustumCulled=false;prepared.push(o)
    }
   })
   alternate={...p,wolf:!p.wolf}
   spareForm=buildActor(alternate,rigKey(alternate))
   spareForm.update(alternate,t,0,false)
   spareForm.root.removeFromParent()
   effects.children.push(spareForm.root,scene.userData.elementSamples)
   const hands=new T.Group()
   for(const actor of [models[id],spareForm])actor.root.traverse(o=>{if(o.isMesh&&o.layers.isEnabled(1))hands.children.push(o)})
   hands.children.push(scene.userData.elementSamples,scene.userData.clawHighlight)
   scene.userData.preloadHands=hands
   scene.userData.preload=effects
   const actors=[...Object.values(models),spareForm]
   releaseSamples=bodies.prepare(actors,scene,hands,pad.enabled?0:renderer.capabilities.maxVertexUniforms)
   releaseSkin=primeSkin(scene,spareForm.root)
   detailLight.prime(actors)
  }
  detailLight.sample(t,p,models,id,cfg.quality,scene.userData.cover,timeMode)
  // The first reflection samples the sun's comparison texture, which is
  // only allocated by the first world shadow pass.
  const deferMirror=prepared||renderer.shadowMap.enabled&&!scene.userData.sun.shadow.map
  if(!deferMirror)scene.userData.reflect(renderer,scene,cam,t,cfg.quality,terrace)
  const refresh=renderer.shadowMap.enabled&&(!nextShadow||t>=nextShadow||shadowTimeMode!==timeMode||
   shadowRevision!==w.revision||shadowOrigin.distanceToSquared(p)>6.25)
  if(refresh){
   shadowTimeMode=timeMode;shadowRevision=w.revision
   shadowOrigin.copy(p)
   nextShadow=t+(pad.enabled&&cfg.quality<1?(base?.35:.16):base?.22:.083)
   renderer.shadowMap.needsUpdate=true
   detailLight.hold()
  }
  try{
   if(!prepared){
    if(refresh)atlas.capture(renderer,scene)
    cullOutsideView()
    bodies.group(scene,viewVolume)
   }
   finishFrame(scene,cam,cfg.quality>=.9&&cfg.effects!==false,view&&!observing&&zoom<.29,cfg.sharpness??1,(cfg.rays??cfg.quality>=1)?(cfg.quality>=1?10:6):0,sceneScale)
   if(deferMirror)scene.userData.reflect(renderer,scene,cam,t,cfg.quality,terrace)
   if(prepared){
    // Build the shared human vertex buffers while the driver links programs.
    // Otherwise a new human in the shelter can block a live frame on respawn.
    if(!pad.enabled&&cfg.quality>=1){
     for(let i=0;i<heroes.length;i++)operatorGeometry(i)
     combatFx.prepareBodies(w.players,p.wolf?p:alternate)
    }
    // Three defers link validation and attribute lookup until the first draw.
    // Finish it behind the loading screen, including unused weapon programs.
    for(const program of renderer.info.programs){
     program.getUniforms()
     program.getAttributes()
    }
   }
  }finally{
   releaseSkin?.()
   releaseSamples?.()
   if(reveal)human.visible=false
   if(samples){
    samples.removeFromParent()
    for(const o of samples.children)if(o.isInstancedMesh)o.dispose()
    delete scene.userData.strikeSamples
   }
   if(prepared){
    for(const mesh of prepared)mesh.frustumCulled=true
    if(cfg.gore!==false)visor.prime()
    prepareMap=false
    settling=3
   }
   bodies.restore()
   if(retired.length)clearRetired()
   if(refresh){atlas.restore();detailLight.restore()}
   for(const node of culled)node.visible=true
   culled.length=0
  }
 readout.update(w,p,cam,renderer,t*1000,!observing&&!p.dead&&!centred&&(!dialog||dialog==='chat'),online)
 hud(p)
 show(p,w,t,dt,dialog,alternate)
 if(inPublicRoom)sharePortrait($('face'))
}
// Filter only the local visual position between server snapshots. Keep mouse rotation immediate.
let detailLight,nextShadow=0,smoothPosition,nextProfile=0,shadowTimeMode,shadowRevision
const shadowOrigin=new T.Vector3()
function drawSnapshot(p,t,dt){
 if(!online||p.dead||p.wall||p.shot||p.dive||p.slam){
  smoothPosition=null
  return render(p,t,dt)
 }
 if(!smoothPosition||Math.hypot(p.x-smoothPosition.x,p.y-smoothPosition.y,p.z-smoothPosition.z)>3.6)
  smoothPosition=new T.Vector3(p.x,p.y,p.z)
 else smoothPosition.lerp(p,1-Math.exp(-35*dt))
 const visual={...p,x:smoothPosition.x,y:smoothPosition.y,z:smoothPosition.z}
 w.players[id]=visual
 try{render(visual,t,dt)}finally{w.players[id]=p}
}
const measureFps=frameMeter()
function updateLatency(){
 const meter=$('latency')
 const active=inPublicRoom&&typeof publicLogin?.api?.latency==='function'
 if(meter.hidden===active)meter.hidden=!active
 if(!active)return
 const {text,tone}=latencyReading(publicLogin.api.latency())
 labelText('latency',text)
 if(meter.dataset.tone!==tone)meter.dataset.tone=tone
}
let parked=false
function resetFps(){
 readout.resetFrames()
 measureFps()
 labelText('fps','— FPS')
}
document.addEventListener('visibilitychange',resetFps)
function loop(now){
 if(!playing)return
 gameFrame=requestAnimationFrame(loop)
 let dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now
 if(!player())return
 // The local Escape menu already freezes simulation. Keep the last frame
 // instead of drawing the entire arena behind it while another tab plays.
 // Inventory, scoreboard, chat and online matches remain live.
 const paused=frozenMenu()&&!prepareMap&&!settling
 if(paused&&parked&&!resizePending)return
 if(parked&&!paused)resetFps()
 if(paused)labelText('fps','— FPS')
 parked=paused
 if(!capturesInput()&&!player().dead)turnFrame(dt);else turns.reset()
 if(room){
  room.step(input(),dt,now);events()
  if(now>=nextProfile){nextProfile=now+750;storeProfile()}
 }else if(online){
  if(socket.readyState===1&&(now-sent>=30||clicks||keys.length)){socket.send(socket.encode(input()));sent=now}
 }else if(!frozenMenu()){
  w.month=month();renew(player(),w.month)
  let a=input(),n=Math.ceil(dt*40),didAct=a.keys.length>0
  for(let i=0;i<n;i++)tick(w,botInputs(w,{me:a},dt/n),dt/n)
  events()
  if(didAct||now>=nextProfile||w.events.at(-1)?.to===id&&w.events.at(-1).id>lastProfileEvent){
   nextProfile=now+500
   storeProfile()
  }
 }
 const p=player(),base=safe(p)
 if(wasWolf!==p.wolf||wasBase!==base){
  wasWolf=p.wolf;wasBase=base
  frontView=false
  first=p.first=!p.wolf||!base
 }

 // A hidden multiplayer window still sends input and handles snapshots.
 // The server keeps ownership of combat even while no frame is presented.
 if(document.hidden&&!prepareMap&&!settling)return
 performanceBudget(dt)
 if(resizePending)resize()
 drawSnapshot(player(),now/1000,dt)
 if(settling&&!--settling){
  $('medalPreview')?.remove()
  $('preparing').hidden=true
  // Start the sample at the first playable frame, after shader compilation.
  resetFps()
 }
 if(!document.hidden&&!settling&&!parked){
  const fps=measureFps(now)
  if(fps!=null){labelText('fps',fps+' FPS');updateLatency()}
 }
}
