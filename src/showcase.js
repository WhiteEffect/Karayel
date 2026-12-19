import {wheelPixels} from './display.js'
import {prizeModels} from './cases.js'
import * as T from 'three'
import {appearance} from './kin.js'
import {character,clear,group,itemModel,crate,portraitRevision} from './art.js'
import {skeletons} from './rig.js'
import {flight} from './gear.js'
// The preview never sends a cast to the simulation or spends charge.
function rehearsal(canvas,k,t){
 const demo=canvas.rehearsal
 if(!demo)return
 demo.start??=t
 const age=t-demo.start
 if(demo.slot==='alt'){
  if(k===4)return {shield:Math.max(0,1.75-age)}
  if(age<.72)return {aimIce:age+.001}
  return {castIce:Math.max(0,1.12-age),icePitch:0}
 }
 if(k===4){
  if(age<.44)return {launch:1.38-age}
  if(age<.67)return {slam:age-.439,fromRun:true}
  return {landing:Math.max(0,.98-age)}
 }
 if(k===5&&demo.slot==='altQ')return {shot:Math.max(0,flight.seconds-age)}
 if(age<.84)return {gesture:{left:.84-age,slot:demo.slot}}
}
const icons=new Map()
export function modelArt(n,cls=''){
 return '<canvas class="art relic '+cls+'" width="128" height="128" data-model="'+n+'"></canvas>'
}
export function showcase(quality=()=>1){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:matchMedia('(pointer: coarse)').matches?'default':'high-performance'})
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.03,30)
 const key=new T.DirectionalLight('#fff1d6',3.1),rim=new T.DirectionalLight('#abddff',4)
 key.position.set(-3.6,5.7,3.8);rim.position.set(3,2,-4)
 key.target.position.y=1.32;stage.add(key.target)
 key.castShadow=true;key.shadow.mapSize.set(1024,1024)
 Object.assign(key.shadow.camera,{left:-2.22,right:2.22,bottom:-2.22,top:2.22,near:.4,far:13})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.normalBias=.005;key.shadow.bias=-.00014;key.shadow.radius=1.45
 key.shadow.intensity=.83
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 const fill=new T.DirectionalLight(0xffe8d0,0)
 fill.position.set(1.1,2,4);fill.target=key.target
 stage.add(fill,key,rim,new T.HemisphereLight(0xecf7ff,0x818aa4,1.65))
 const slots=new Map(),suits=new Map()
 let lastFigure
 function dressThumbnails(p){
  let quota=2
  for(const canvas of document.querySelectorAll('#tailor [data-suit]:not([data-ready])')){
   const body=+canvas.dataset.suit
   if(!suits.has(body)){
    if(!quota)continue
    quota--
    const model={...p,hero:body,outfit:undefined,costume:'',wolf:false,slot:0,plates:[],marks:[],ink:-1,maimed:0,armHit:0,legHit:0}
    const actor=character(stage,model,true)
    actor.update({...model,x:0,y:0,z:0,yaw:Math.PI-.19,pitch:0,vy:0,dead:0,run:false,swing:0,swap:0},0,.04,false)
    actor.root.getObjectByName('held-tool').visible=false
    const tile=document.createElement('canvas')
    tile.width=tile.height=120
    draw(tile,actor.root,1.97,1.151,.055)
    clear(actor.root)
    suits.set(body,tile)
   }
   canvas.getContext('2d').drawImage(suits.get(body),0,0)
   canvas.dataset.ready='1'
  }
 }
 function draw(canvas,g,dist,y,h=0,x=0){
  if(!canvas)return
  const {width,height}=canvas
  if(renderer.domElement.width!==width||renderer.domElement.height!==height)renderer.setSize(width,height,false)
  camera.aspect=width/height;camera.updateProjectionMatrix()
  const tilt=canvas.paintCenter==null?0:canvas.paintTilt||0
  camera.position.set(x,y+h+dist*Math.sin(tilt),dist*Math.cos(tilt));camera.lookAt(x,y,0)
  // Do not run the studio shadow pass for HUD portraits, thumbnails or loot.
  const full=canvas.id==='figure'&&quality()>=.9
  renderer.shadowMap.enabled=full
  renderer.shadowMap.needsUpdate=full&&canvas.refreshDepth!==false
  g.visible=true;renderer.render(stage,camera);g.visible=false
  if(canvas.inkDraw&&g.userData.bodyPaint){
   const eye=canvas.paintCamera??=camera.clone()
   eye.copy(camera)
   canvas.hitInk=(x,y)=>g.userData.bodyPaint.hit(eye,x,y)
  }
  const ctx=canvas.getContext('2d')
  ctx.clearRect(0,0,width,height);ctx.drawImage(renderer.domElement,0,0)
 }
 function stamp(canvas){
  const i=+canvas.dataset.model
  if(!icons.has(i)){
   const tile=document.createElement('canvas');tile.width=tile.height=128
   const holder=group(stage),model=itemModel(holder,i)
   model.rotation.set(.13,i===7?-.37:.39,i>=27&&i<40?-.13:-.66)
   if(i<=7){model.position.set(-.155,-.183,0)}
   draw(tile,holder,i===6?2:i===7?1.92:1.58,0,.18)
   clear(holder);icons.set(i,tile)
  }
  canvas.getContext('2d').drawImage(icons.get(i),0,0);canvas.dataset.ready='1'
 }
 function figure(canvas,p,t,dt,name,onPortrait){
  const close=name==='portrait'
  if(!close&&canvas.lastPreview&&t-canvas.lastPreview<.032&&!canvas.dragging)return
  canvas.lastPreview=t
  const facing=Math.PI-(p.wolf?(p.kind===4?.26:.34):.22)
  if(close)p={...p,yaw:facing,strafe:0,forward:0,first:false}
  const editable=!!canvas.inkDraw,brushData=(p.wolf?p.design:p.costume)?.slice(134)||''
  const sig=[editable,close?brushData:'',p.wolf,p.design?.slice(0,38),p.hero,p.outfit,p.wolf?'':p.costume?.slice(0,38),p.maimed,p.slot,p.kind,p.claw,p.wolf?p.ink:null,p.wolf?p.marks:null,...p.plates].join()
  if(close&&canvas.signature===sig)return
  const fixed=editable&&canvas.paintCenter!=null&&canvas.dataset.pose==='fixed'
  // Paint and zoom move the camera or pigment, not the actor's light-space silhouette.
  const depthKey=fixed?[sig,canvas.angle,quality()].join('/'):null
  canvas.refreshDepth=!fixed||canvas.depthKey!==depthKey||canvas!==lastFigure
  canvas.depthKey=depthKey
  if(!close)lastFigure=canvas
  canvas.signature=sig
  let actor=slots.get(name)
  if(actor?.sig!==sig){
   if(actor)clear(actor.root)
   actor={...character(stage,p,true,{editable,unarmed:close||editable&&!p.wolf}),sig};slots.set(name,actor)
  }
  actor.root.userData.bodyPaint?.set(brushData)
  actor.root.userData.insignia?.set(p.design?.slice(38,134)||'')
  actor.root.userData.fabric?.set(p.costume?.slice(38,134)||'')
  if(close)canvas.angle=0
  if(!close&&!canvas.bound){
   canvas.bound=true;canvas.angle??=0
   canvas.onwheel=e=>{
    e.preventDefault()
    canvas.shownZoom??=canvas.zoom||0
    canvas.zoom=T.MathUtils.clamp((canvas.zoom||0)-wheelPixels(e)/400,0,1)
   }
   canvas.ondblclick=()=>{if(!canvas.classList.contains('directBrush'))canvas.zoom=canvas.zoom?0:1}
   canvas.onpointerdown=e=>{if(e.defaultPrevented)return;canvas.dragging=true;canvas.setPointerCapture(e.pointerId)}
   canvas.onlostpointercapture=()=>canvas.dragging=false
   canvas.onpointermove=e=>{
    if(e.defaultPrevented||!canvas.dragging||!canvas.hasPointerCapture(e.pointerId))return
    canvas.angle+=e.movementX*.018
    if(canvas.paintCenter!=null)canvas.paintTilt=T.MathUtils.clamp((canvas.paintTilt||0)+e.movementY*.011,-1.4,1.4)
   }
  }
  const wolf=p.wolf
  const dancing=canvas.dataset.pose==='dance'
  if(dancing)actor.danceStart=canvas.since??=t
  actor.update({...p,dance:dancing?{id:+canvas.dataset.dance}:null,x:0,y:0,z:0,yaw:close?facing:Math.PI-canvas.angle-(canvas.dataset.pose?0:(wolf?.38:.18)+.15*Math.sin(t*.82)),pitch:.04,vy:0,dead:0,run:false,aimIce:0,castIce:0,veil:0,roll:0,dive:0,landing:0,gallop:0,launch:0,howl:0,roar:0,haste:0,rush:0,shield:0,approach:0,shot:0,slam:0,climb:0,swap:0,swing:0,charge:100,gesture:null,magnet:0,lock:0,...rehearsal(canvas,p.kind,t)},fixed?0:t,canvas.dataset.pose?0:dt,false)
  const rise=wolf?skeletons[p.kind].lift:0
  if(dancing){
   // Wide poses need room for extended claws inside the round mask.
   const span=Math.max(...actor.joints.arms.map(a=>Math.abs(Math.sin(a.rotation.z))))
   canvas.fit=T.MathUtils.damp(canvas.fit??span,span,8,dt)
   draw(canvas,actor.root,wolf?7.6+1.52*canvas.fit+rise:5.48,wolf?1.53+rise*.4:1.1,.06)
   return
  }
  if(close){
   actor.root.position.x=wolf?(p.kind===4?-.08:-.184):-.032
   slots.delete(name)
   const finish=()=>{
    key.intensity=6.1;rim.intensity=6.8;fill.intensity=1.9
    try{draw(canvas,actor.root,wolf?(p.kind===4?2.11:2.65):1.135,wolf?(p.kind===4?2.25:2.111+rise):1.862,.136)}
    finally{key.intensity=3.1;rim.intensity=4;fill.intensity=0;clear(actor.root)}
    onPortrait?.()
   }
   if(onPortrait){
    // The portrait renderer has its own WebGL context. A new portrait must
    // not synchronously compile shaders on a combat frame.
    actor.root.visible=false
    renderer.shadowMap.enabled=false
    renderer.compileAsync(actor.root,camera,stage).then(finish)
   }else finish()
  }else{
   let zoom=canvas.zoom||0
   if(canvas.shownZoom!=null){
    if(Math.abs(canvas.shownZoom-zoom)<.002)canvas.shownZoom=null
    else zoom=canvas.shownZoom=T.MathUtils.damp(canvas.shownZoom,zoom,21,Math.min(.1,canvas.lastDraw==null?dt:t-canvas.lastDraw))
   }
   canvas.lastDraw=t
   const lerp=T.MathUtils.lerp
   if(canvas.dataset.region&&zoom>0){
    const n=+canvas.dataset.region,j=actor.joints
    const node=n===0?j.spine:n<3?j.arms[n-1]:j.knees[n-3]
    const target=node.localToWorld(new T.Vector3(0,n===0?(wolf?.48:.41):n>2?-.155:-.1,.04))
    const near=n===0?(wolf?2.17:1.06):wolf?1.53:.79
    draw(canvas,actor.root,lerp(wolf?6.35+rise*1.41:4.22,near+target.z,zoom),lerp(wolf?1.24+rise*.54:1.047,target.y,zoom),.31-.27*zoom,zoom*target.x)
    return
   }
   if(canvas.paintCenter!=null){
    draw(canvas,actor.root,lerp(wolf?6.35+rise*1.41:4.22,wolf?2.73:1.42,zoom),lerp(wolf?1.38+rise*.54:1.055,canvas.paintCenter,zoom),.16-.145*zoom,canvas.paintX||0)
    return
   }
   const demo=canvas.rehearsal
   const active=demo&&t-demo.start<(p.kind===5&&demo.slot==='altQ'?flight.seconds:.88)
   canvas.easeOut=T.MathUtils.damp(canvas.easeOut||0,active?.16:0,10,dt)
   draw(canvas,actor.root,lerp(wolf?(6.35+rise*1.41)*(1+canvas.easeOut):4.22,wolf?(canvas.focus==='body'?2.58:2.99):canvas.focus==='body'?1.36:.982,zoom),lerp(wolf?(p.design?1.36:1.24)+rise*.54:1.047,wolf?(canvas.focus==='body'?1.59:2.06)+rise:canvas.focus==='body'?1.411:1.853,zoom),.31-.27*zoom)
  }
 }
 // Same lit model for HUD and roster. Key the entire paint stream including
 // stamped insignias, independent of the selected weapon or animation phase.
 const portraits=new Map(),pending=new Map()
 function paintFace(canvas,q,canDraw,defer=false){
  const outfit=q.outfit??appearance(q)
  const key=portraitRevision()+'|'+(q.wolf?['w',q.kind,q.design,q.ink,q.marks].join('|'):['h',outfit,q.costume,q.plates].join('|'))
  if(canvas){
   canvas.requestedFace=key
   if(canvas.faceKey===key){
    if(canvas.id==='enemyPic')canvas.style.visibility=''
    return false
   }
  }
  const form=q.wolf?'w'+q.kind:'h'+outfit
  const renderTile=(dest,tile)=>{
   if(dest.requestedFace!==key)return
   // The aiming panel can change target on consecutive frames. Present
   // the original cached canvas, avoiding a synchronous GPU copy every
   // time the crosshair moves. TAB and the local HUD keep their own node.
   if(dest.id==='enemyPic'){
    if(!dest.isConnected)return
    tile.className=dest.className
    tile.setAttribute('aria-hidden','true')
    tile.dataset.member=dest.dataset.member
    tile.dataset.form=form
    tile.requestedFace=tile.faceKey=key
    tile.style.visibility=''
    dest.requestedFace=null
    dest.removeAttribute('id')
    tile.id='enemyPic'
    dest.replaceWith(tile)
    return
   }
   const ctx=dest.getContext('2d')
   ctx.clearRect(0,0,dest.width,dest.height)
   ctx.drawImage(tile,0,0,dest.width,dest.height)
   dest.faceKey=key;dest.dataset.form=form
  }
  let tile=portraits.get(key)
  const built=!tile
  if(!tile){
   if(canvas?.id==='enemyPic')canvas.style.visibility='hidden'
   if(pending.has(key)){
    if(canvas)pending.get(key).add(canvas)
    return false
   }
   if(!canDraw)return false
   tile=document.createElement('canvas');tile.width=tile.height=192
   const commit=()=>{
    const waiting=pending.get(key)
    pending.delete(key)
    if(waiting)for(const dest of waiting)renderTile(dest,tile)
    if(portraits.size>=64)portraits.delete(portraits.keys().next().value)
    portraits.set(key,tile)
   }
   if(defer)pending.set(key,new Set([canvas]))
   figure(tile,{...q,outfit,slot:0,maimed:0,armHit:0,legHit:0,dance:null},0,.04,'portrait',defer?commit:null)
   if(defer)return true
   commit()
  }
  if(canvas)renderTile(canvas,tile)
  return built
 }
 let chest
 return (p,w,t,dt,dialog,alternate)=>{
  if(alternate){
   paintFace(null,alternate,true)
   // Use the actual coat and ink of the first opponents. Limit the batch
   // even on a busy server. The same cached tiles serve aim and TAB.
   const rivals=Object.values(w.players).filter(q=>q.id!==p.id&&!q.dead)
   const distance=q=>(p.x-q.x)**2+(p.z-q.z)**2
   rivals.sort((a,b)=>distance(a)-distance(b))
   for(const q of rivals.slice(0,6))paintFace(null,q,true)
  }
  const portrait=document.getElementById('face')
  if(portrait)paintFace(portrait,p,true,!alternate)
  const focus=document.getElementById('enemyPic')
  if(focus&&!focus.parentElement.hidden&&w.players[focus.dataset.member])paintFace(focus,w.players[focus.dataset.member],true,true)
  const cue=document.querySelector('#skillCue:not([hidden]) canvas')
  if(cue)paintFace(cue,p,true,true)
  if(dialog==='tab'){
   // Bound work for large rooms, even as the list refreshes.
   let quota=2
   for(const tile of document.querySelectorAll('#onlineList canvas[data-member]')){
    const q=w.players[tile.dataset.member]||tile.member
    if(q&&paintFace(tile,q,quota>0))quota--
   }
  }
  const view=document.getElementById('figure')
  const box=document.getElementById('caseView')
  if(dialog&&view){
   if(view.dataset.outfit!=null)dressThumbnails(p)
   const form=view.dataset.form
   const pick=form?{wolf:form[0]==='w',[form[0]==='w'?'kind':'hero']:+form.slice(1)}:{}
   if(form&&!pick.wolf){
    pick.outfit=view.dataset.outfit!=null?Number(view.dataset.outfit):appearance(p,pick.hero)
    pick.costume=view.dataset.costume??p.costumes?.[pick.hero]??''
    if(view.dataset.outfit!=null){pick.plates=[false,false,false];pick.slot=0}
   }
   if(pick.wolf)pick.design=view.dataset.design??p.designs?.[pick.kind]??''
   figure(view,{...p,...pick},t,dt,'figure')
  }
  if(dialog==='chest'&&box){
   if(chest?.box!==box){
    if(chest)clear(chest.root)
    const root=group(stage),{body,lid}=crate(root,+box.dataset.kind)
    chest={box,root,body,lid}
   }
   const age=box.dataset.start?(performance.now()-Number(box.dataset.start))*.001:0
   const {root,body,lid}=chest
   const open=T.MathUtils.smoothstep(age,.38,.85)
   root.rotation.y=-.36+.18*Math.sin(t*1.4)
   body.rotation.z=age<.4?.032*Math.sin(age*70):0
   lid.rotation.x=-1.86*open
   if(box.dataset.reward&&!chest.reward){
    let item
    if(box.dataset.pair!=null){
     item=group(root)
     const q={...p,kind:+box.dataset.pair,wolf:true,design:'',x:0,y:0,z:0,vy:0,yaw:Math.PI,pitch:0,run:false,swing:0,claw:0}
     const model=character(item,q,true,{unarmed:true})
     model.update(q,t,.05,false)
     model.root.scale.setScalar(.39);model.root.position.y=-.52
     if(model.marker)model.marker.visible=false
    }else item=itemModel(root,prizeModels[+box.dataset.reward],box.dataset.ink==null?null:+box.dataset.ink,+box.dataset.zone||0)
    chest.reward=item
   }
   if(chest.reward){
    const v=T.MathUtils.smoothstep(age,.56,1.21)
    chest.reward.scale.setScalar(v*.87)
    chest.reward.position.set(0,.06+.57*v,.21)
    if(box.dataset.pair!=null)chest.reward.rotation.set(0,.38+.42*Math.sin(t*2),0)
    else if(box.dataset.ink!=null)chest.reward.rotation.set(-.28,.34+.42*Math.sin(t*2),-.13)
    else chest.reward.rotation.set(.04,t*2,-.48)
   }
   draw(box,root,3.53,.31,1.29)
  }
  for(const el of document.querySelectorAll('canvas[data-model]:not([data-ready])'))if(el.offsetWidth)stamp(el)
 }
}
