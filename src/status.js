import {Vector3} from 'three'
import {frameWindow} from './display.js'
import {maxHp,hiddenFrom,safe,stations,ground,types} from './world.js'
import {cameraHit} from './collision.js'
import {crouchDrop} from './stance.js'
import {rankOf,rankNames} from './authority.js'
import {shownLevel} from './level.js'
import {release} from './edition.js'
import {heroes} from './kin.js'

const dir=new Vector3()
// A narrow vertical capsule around the visible torso. Order by distance along
// the view ray so overlapping players never expose the one behind them.
export function opponentInView(w,p,cam){
 if(!p||p.dead||safe(p))return null
 const origin=cam.position
 cam.getWorldDirection(dir)
 const horizontal=dir.x*dir.x+dir.z*dir.z
 if(horizontal<.01)return null
 let nearest=40,enemy=null
 for(const id in w.players){
  const q=w.players[id]
  if(q.id===p.id||q.dead||q.hp<=0||safe(q)||hiddenFrom(p,q)||q.court!==p.court||w.contest?.active&&p.side!=null&&p.side===q.side&&w.contest.mode!=='raid')continue
  const x=q.x-origin.x,z=q.z-origin.z
  const depth=(x*dir.x+z*dir.z)/horizontal
  if(depth<.2||depth>=nearest)continue
  const side=x*dir.z-z*dir.x,r=(q.wolf?.64:.42)+depth*.009
  if(side*side>r*r*horizontal)continue
  const height=origin.y+depth*dir.y-q.y
  if(height<-.06||height>(q.gallop?1.42:(q.wolf?2.72:2.1)-crouchDrop(q))+.05)continue
  nearest=depth;enemy=q
 }
 if(!enemy)return null
 for(let i=.25;i<nearest-.31;i+=.31){
  const x=origin.x+dir.x*i,y=origin.y+dir.y*i,z=origin.z+dir.z*i
  if(cameraHit(w,x,y,z,stations)||ground(w,x,z,y)>y)return null
 }
 return enemy
}

export function battleReadout(){
 const $=id=>document.getElementById(id)
 const frames=frameWindow()
 const panel=$('opponent'),debug=$('telemetry'),game=$('game')
 const title=$('enemyName'),hp=$('enemyHP'),bar=$('enemyFill'),role=$('enemyRole')
 let off=false,diagnose=false,next=0,nextInfo=0,device='',previous='',health='',who=''
 function toggle(k){
  if(k==='F1')off=!off
  if(k==='F3')diagnose=!diagnose
  game.classList.toggle('noHud',off)
  debug.hidden=!diagnose
  next=nextInfo=0
 }
 function reset(){
  frames.reset()
  off=diagnose=false;toggle('')
  panel.hidden=true;who=previous=health=''
 }
 function update(w,p,cam,renderer,now,visible,online){
  if(!document.hidden)frames.record(now)
  if(off)return
  if(diagnose&&now>=nextInfo){
   nextInfo=now+250
   if(!device){
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
    const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
    const cpu=navigator.hardwareConcurrency
    device=(cpu?cpu+' mantıksal işlemci  ·  ':'')+'WebGL 2\n'+gpu.replace(/^ANGLE \([^,]+, /,'').replace(/ \(0x.*| Direct3D.*|, D3D.*$/,'')
   }
   const c=renderer.domElement,stats=renderer.info,scale=renderer.userDataSceneScale||1
   const xyz=[p.x,p.y,p.z].map(v=>v.toFixed(2)).join('  /  ')
   const angle=v=>Math.round(v*180/Math.PI)+'°'
   const history=frames.read()
   const text=['KARAYEL  '+release.version+'    '+$('fps').textContent+'    '+$('cps').textContent,
    history?'Son 5 sn  ·  Ort. '+history.fps+' FPS  ·  P95 '+history.p95.toFixed(1)+' ms  ·  En uzun '+history.worst.toFixed(0)+' ms':'Kare ölçümü bekleniyor',
    (online?'Sunucu':'Yerel')+'  ·  '+Object.keys(w.players).length+' oyuncu  ·  '+(safe(p)?'Sığınak':'Arena'),
    'XYZ  '+xyz,'Yön  '+angle(p.yaw)+'  /  '+angle(p.pitch)+'    FOV '+Math.round(cam.fov)+'°',
    'Çizim  '+Math.round(c.width*scale)+' × '+Math.round(c.height*scale)+(scale<1?'  ('+Math.round(100*scale)+'%)':'')+'    Doku '+stats.memory.textures+'    Geometri '+stats.memory.geometries,device].join('\n')
   if(debug.textContent!==text)debug.textContent=text
  }
  if(!visible){panel.hidden=true;return}
  if(now<next&&(!who||w.players[who]?.hp>0&&!hiddenFrom(p,w.players[who])))return
  next=now+50
  const q=opponentInView(w,p,cam)
  panel.hidden=!q
  who=q?.id||''
  if(!q)return
  const max=maxHp(q),value=Math.ceil(q.hp)
  const key=[q.id,q.name,q.kind,q.hero,q.wolf,rankOf(q),shownLevel(q)].join('|')
  if(previous!==key){
   previous=key
   title.textContent=q.name
   role.textContent=[rankOf(q)?rankNames[rankOf(q)]:q.bot?'Bot':'',q.wolf?types[q.kind].name:heroes[q.hero],'Sv. '+shownLevel(q)].filter(Boolean).join('  ·  ')
   $('enemyPic').dataset.member=q.id
  }
  const fresh=value+' / '+max
  if(health!==fresh){
   health=fresh;hp.textContent=fresh
   bar.style.transform='scaleX('+Math.min(1,value/max)+')'
   panel.classList.toggle('danger',value<=max*.28)
  }
 }
 return {reset,resetFrames:frames.reset,toggle,update,get hidden(){return off}}
}
