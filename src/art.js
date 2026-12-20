import {angularRanges} from './sectors.js'
import {luminousInlay} from './drawpacks.js'
import {stationary,combineMarked,fixedRoom} from './fixedmesh.js'
import {perform} from './dances.js'
import {lightActor,receiveDetail} from './relief.js'
import {polishedClaw} from './talon-optics.js'
import {clawStroke} from './view-motion.js'
import {healTime,bountyFor} from './recovery.js'
import {roarPulse,skidSeconds} from './stance.js'
import {eyeHeight,lookFace,lookBody} from './kin.js'
import {insignia,headpiece} from './insignia.js'
import {bodyPaint} from './bodypaint.js'
import {hearths} from './hearth.js'
import {fabricPaint} from './fabric.js'
import {designParts} from './pelts.js'
import {tear,liveArms} from '../art/wounds.js'
import {paintCuts} from './cuts.js'
import {operatorRig,breadth} from '../art/operators.js'
import {enchanted} from './elements.js'
import {daylight} from './daylight.js'
import {groupDigits,linkArms,bodyMotion,handMotion,phalanx,mirrorHands} from './anatomy.js'
import {lynx,poles,mantle,greaves} from './forms.js'
import {treasury} from './treasury.js'
import {chassis} from './automaton.js'
import {aura} from './effects.js'
import {grassField,coat} from './wind.js'
import {bone,builds,skinRig,skeletons,transitions} from './rig.js'
import {talons} from './gear.js'
import {clawFan} from './claws.js'
import {gait} from './gait.js'
import {inks} from './ink.js'
import {citadel} from './citadel.js'
import {deposits} from './deposits.js'
import {valley} from './valley.js'
import {courts} from './duel.js'
import {polished,wetStone} from './light.js'
import {sigil} from './sigils.js'
import {gesture,castBody,castHand} from './gestures.js'
import {poseMoves,poseRunner,slash,strike} from './motion.js'
import * as M from '../art/models.js'
import * as Forge from '../art/forge.js'
import * as T from 'three'
import {memorial} from './museum.js'
import {lectern} from './lectern.js'
import {lecterns,insideVault,atDoor,mines,hallRadius,opening,podiums,terrace,gate,contains} from './terrain.js'
import {podiumEntries,seasonName,remaining} from './season.js'
import {ores,types,stations,maxHp} from './world.js'
const cube=new T.BoxGeometry(), spike=new T.ConeGeometry(.5,1,5),gem=new T.OctahedronGeometry(.5),rock=new T.DodecahedronGeometry(.5)
const distantRock=new T.IcosahedronGeometry(.5)
const solid=new T.MeshLambertMaterial({flatShading:true}),lit=new T.MeshBasicMaterial()
let artVersion=0
export const portraitRevision=()=>artVersion
function tex(url){
 if(typeof __KARAYEL_VIEWER__!=='undefined'&&__KARAYEL_VIEWER__){const m=new T.Texture();m.name=url;m.colorSpace=T.SRGBColorSpace;return m}
 const m=new T.TextureLoader().load(url,()=>{artVersion++});m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m
}
function materials(url){
 let ms=[]
 let base=typeof __KARAYEL_VIEWER__!=='undefined'&&__KARAYEL_VIEWER__?tex(url):new T.TextureLoader().load(url,()=>{artVersion++;ms.forEach(m=>m.needsUpdate=true)})
 base.colorSpace=T.SRGBColorSpace;base.anisotropy=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches?2:8
 return Array.from({length:4},(_,i)=>{
  const map=base.clone();map.repeat.set(.492,.492);map.offset.set(i%2*.5+.004,i>1?.004:.504)
  ms.push(map)
  return new T.MeshPhongMaterial({map,shininess:i===1?24:10,specular:0x30303d})
 })
}
const relicMap=tex('RELICPNG')
// Start decoding the last large hall texture alongside the other atlases.
// The first mirror pass during loading can then upload it with the room.
const museumMap=tex('ATATURKJPEG')
const forged=new T.MeshPhongMaterial({map:relicMap,side:T.DoubleSide,specular:0x656058,shininess:38})
const peltMaps=Array.from({length:4},(_,i)=>{
 const tile=relicMap.clone();tile.repeat.set(.242,.242);tile.offset.set(.004+i*.25,.504)
 return new T.MeshPhongMaterial({map:tile,side:T.DoubleSide,shininess:10,specular:0x16151a})
})
const wild=new T.MeshPhongMaterial({map:relicMap,side:T.DoubleSide,shininess:8,specular:0x151620})
const kinMaterial=new T.MeshPhongMaterial({map:tex('KINPNG'),vertexColors:true,shininess:22,specular:0x242222})
const legendMaterial=new T.MeshPhongMaterial({map:tex('LEGENDPNG'),vertexColors:true,shininess:21,specular:0x171512})
const operatorMaterial=new T.MeshPhongMaterial({map:tex('OPERATORPNG'),vertexColors:true,shininess:23,specular:0x181615})
export function portraitTile(canvas,k){
 const image=(k<3?operatorMaterial:k<6?legendMaterial:kinMaterial).map.image
 if(!image)return false
 const width=k<6?418:250.8,idx=k<6?k%3:k-6
 const x=(idx%(k<6?3:5)+.5)*width,y=idx>=5?width:0
 canvas.getContext('2d').drawImage(image,x-width*.364,y+width*.017,width*.728,width*.954,0,0,canvas.width,canvas.height)
 return true
}
const back=new T.MeshPhongMaterial({map:tex('BACKPNG'),shininess:15,specular:0x303946})
import {masks,marked,medal} from './marking.js'
const hides=inks.map((v,i)=>{
 const mask=masks[i]
 const mat=back.clone()
 mat.onBeforeCompile=function(s){
  s.uniforms.inkMask={value:mask};s.uniforms.inkColor={value:new T.Color(v.color)};s.uniforms.inkTime=clock;s.uniforms.power=this.userData.power||{value:1}
  s.vertexShader='varying float backFace;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   backFace=smoothstep(-.04,.145,position.z+.17*smoothstep(1.25,2.03,position.y));
  `)
  s.fragmentShader='varying float backFace; uniform sampler2D inkMask;uniform vec3 inkColor;uniform float power;uniform float inkTime;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec2 at=(vMapUv-vec2(.5,.51))*vec2(1.44,1.59)+.5;
   float pigment=texture2D(inkMask,at).a*backFace;
   float grain=clamp(dot(diffuseColor.rgb,vec3(.9,1.6,.7)),.14,.95);
   diffuseColor.rgb=mix(diffuseColor.rgb,inkColor*(.12+.53*grain),pigment*.75);
   totalEmissiveRadiance+=inkColor*power*pigment*(.19+.43*grain+.07*sin(inkTime*2.-at.y*5.));
  `)
 }
 return mat
})
const [grass]=materials('LANDPNG')
const [seal,masonry,flag,crown]=materials('SEASONPNG')
const [floorMat,stone,crest,wood]=materials('ATLASPNG')
const [hair,armor,leather,silver]=materials('GEARPNG')
const round=new T.CylinderGeometry(.5,.5,1,24),orb=new T.SphereGeometry(.5,18,12)
const clock={value:0}
const rune=luminousInlay(clock)
export function group(parent,x=0,y=0,z=0){
 let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
// Gülle's fluted steel cap, curved brass inlay and swept horsehair crest.
const helmet=new T.LatheGeometry([[.46,-.5],[.5,-.4],[.475,-.15],[.41,.04],[.29,.19],[.135,.31],[.056,.44],[.01,.5],[0,.51]].map(([x,y])=>new T.Vector2(x,y)),64)
{
 const pos=helmet.attributes.position
 for(let i=0;i<pos.count;i++){
  const a=Math.atan2(pos.getX(i),pos.getZ(i))
  const r=1+.044*Math.cos(16*a)
  pos.setX(i,pos.getX(i)*r);pos.setZ(i,pos.getZ(i)*r)
 }
 helmet.computeVertexNormals()
}
const moonShape=new T.Shape()
moonShape.absarc(0,0,.5,.86,2*Math.PI-.86,false)
moonShape.absarc(.234,0,.39,Math.atan2(-.38,.092),Math.atan2(.38,.092),true)
moonShape.closePath()
const crescent=new T.ExtrudeGeometry(moonShape,{depth:.07,bevelSegments:2,bevelThickness:.012,bevelSize:.013,curveSegments:20})
function regalia(face,b,belt){
 const brass='#ffcc79',steel='#475b6e',red='#ab2432'
 face(steel,0,2.47,-.436,.72,.51,.83,0,0,.075,helmet,armor)
 for(let j=0;j<5;j++){
  const edge=j===0||j===4
  face(edge?brass:j===2?'#e9d7b4':'#c7b28b',0,2.26+.033*j,-.445,.728+.022*(j%2),.058,.861,0,.105*(j-2),.08,round,edge?silver:leather)
 }
 face(brass,0,2.352,-.875,.145,.2,.046,0,0,0,gem,silver)
 face('#67dfcd',0,2.349,-.9,.086,.098,.03,0,0,0,gem,lit)
 face(brass,0,2.681,-.414,.102,.162,.113,0,0,0,round,silver)
 for(let j=-4;j<=4;j++){
  const f=j*.25
  face(j%2?red:'#df3934',.055*f,2.786-.054*f*f,-.213+.044*f,.07,.68-.142*f*f,.156,.21*f,-.28*f,1.14+.19*f,M.tuft,hair)
 }
 for(let s of [-1,1]){
  for(let j=0;j<4;j++)face(j===3?brass:steel,s*.306,2.218-.062*j,-.45+.036*j,.069,.112,.337,.1*s,-s*.2,.23,M.pad,j===3?silver:armor)
  b('#7c1d27',s*.302,1.804,.214,.227,.8,.128,.31*s,-.71*s,0,M.limb,leather)
 }
 // The back of the cuirass faces the chase camera.
 b(steel,0,1.74,.304,.632,.677,.16,0,0,-.18,M.pad,armor)
 b(brass,0,1.783,.393,.38,.38,.35,0,.48,-.13,crescent,silver)
 b(brass,.127,1.82,.414,.086,.086,.057,0,Math.PI/4,0,gem,silver)
 for(let j=0;j<4;j++)belt(j===1?'#d23f38':red,0,.963+j*.054,.04,.815,.088,.601,0,.163-.103*j,0,round,leather)
 for(let j=-5;j<=5;j++){
  const a=j*.278
  belt(j===0?brass:steel,Math.sin(a)*.387,.852,.039+Math.cos(a)*.303,.132,.258,.049,a,0,-.11,M.pad,j===0?silver:armor)
  belt(brass,Math.sin(a)*.397,.809,.039+Math.cos(a)*.331,.082,.022,.018,a,0,0,cube,silver)
 }
}
function batch(parent){
 let parts=new Map(),o=new T.Object3D()
 function add(c,x,y,z,w,h,d,ry=0,rz=0,rx=0,geo=cube,mat=solid){
  let id=geo.id+'_'+mat.id
  if(!parts.has(id))parts.set(id,{geo,mat,arr:[]})
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix()
  parts.get(id).arr.push([o.matrix.clone(),new T.Color(c)])
 }
 add.end=()=>{
  const coats=add.marks&&new Map()
  const register=fixedRoom(parent)
  for(let {geo,mat,arr} of parts.values()){
   // The inlay is an independent emissive strip with no skin projection.
   // Cloning it for every tattoo would also freeze its shared animation clock.
   if(add.marks&&mat!==rune){
    if(!coats.has(mat))coats.set(mat,marked(mat,add.marks))
    mat=coats.get(mat)
   }
   let m=new T.InstancedMesh(geo,mat,arr.length)
   // All local transforms live in instanceMatrix, movement is on the bones.
   m.matrixAutoUpdate=false
   m.userData.rigid=true
   if(add.marks&&mat!==rune)m.userData.dynamicMaterial=true
   arr.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,c)})
   m.receiveShadow=mat.isMeshPhongMaterial||mat.isMeshLambertMaterial
   m.castShadow=m.receiveShadow&&mat!==floorMat&&(parent.name!=='hall'||geo===round||geo===mobileColumn||geo===M.pad||geo===M.lid)
   parent.add(m)
   register?.(m)
  }
  if(coats&&!add.shareMark)combineMarked(parent,coats)
 }
 return add
}
const shadeGeo=new T.PlaneGeometry(2.6,1.68)
const shadeMat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){vec2 p=v-.5;float d=length(p);gl_FragColor=vec4(.004,.012,.033,.72*(1.-smoothstep(.08,.50,d)));}'})
export function clear(g){
 g.userData.insignia?.dispose()
 g.userData.fabric?.dispose()
 g.userData.bodyPaint?.dispose()
 g.userData.releaseVeil?.()
 g.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isSkinnedMesh)o.skeleton.dispose();if(o.userData.dynamicGeometry)o.geometry.dispose();if(o.userData.blade)o.userData.blade.dispose();if(o.userData.toes)o.userData.toes.dispose();if(o.userData.dynamicMaterial)o.material.dispose();if(o.isSprite){o.material.map?.dispose();o.material.dispose()}})
 g.removeFromParent()
}
import {stars} from './social.js'
import {rankOf,rankNames,rankColors} from './authority.js'
import {shownLevel,levelColor} from './level.js'
// The second pass draws only the name on pixels occluded by opaque geometry.
function nameplate(root,y,own=false){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=224
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
 sprite.userData.preload=true;sprite.userData.height=y;sprite.position.y=y;sprite.scale.set(3.1,.992,1);root.add(sprite)
 let wallName,wallText,wallKey
 if(!own){
  const strip=document.createElement('canvas')
  strip.width=512;strip.height=80
  const texture=new T.CanvasTexture(strip)
  texture.colorSpace=T.SRGBColorSpace
  wallText=strip.getContext('2d')
  wallName=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,
   depthFunc:T.GreaterDepth,toneMapped:false,opacity:.87,fog:false}))
  wallName.scale.set(1,80/224,1)
  wallName.userData.preload=true;wallName.renderOrder=7;wallName.visible=false;sprite.add(wallName)
 }
 let last=''
 function text(s,y,size,color,width=476){
  ctx.textAlign='center';ctx.font='bold '+size+'px Consolas, monospace'
  ctx.lineWidth=4;ctx.lineJoin='miter';ctx.strokeStyle='#100c0a'
  ctx.strokeText(s,256,y,width);ctx.fillStyle=color;ctx.fillText(s,256,y,width)
 }
 function update(p){
  const hp=Math.ceil(p.hp),max=maxHp(p),fraction=p.hp/max,weak=fraction<=.45,critical=fraction<=.25
  const reward=bountyFor(p)
  const side=p.side===0?'#ff8b78':p.side===1?'#ffda73':'',tag=p.side===0?'Kızıl · ':p.side===1?'Kehribar · ':''
  const rank=rankOf(p)
  const guild=p.roomGuild??p.guild,guildRank=p.roomGuildRank??p.guildRank
  const subtitle=[rank?rankNames[rank]:'',guild?stars(guildRank)+' '+guild:''].filter(Boolean).join('  |  ')
  const lvl=shownLevel(p),levelTag='Lv. '+lvl
  const key=[lvl,rank,p.name,guild,guildRank,hp,max,p.bot,weak,critical,reward,tag].join('|')
  if(last===key)return
  last=key
  ctx.clearRect(0,0,512,224)
  if(reward){
   const top=0
   ctx.beginPath()
   for(const [x,y] of [[39,0],[473,0],[496,26],[473,52],[39,52],[16,26]])ctx.lineTo(x,y+top)
   ctx.closePath();ctx.fillStyle='#561611ed';ctx.fill()
   ctx.strokeStyle='#e99f4e';ctx.lineWidth=3;ctx.stroke()
   text('KELLE  ·  '+reward+' ALTIN',top+39,37,'#ffdc85',423)
  }
  if(own){
   const offset=reward?100:84
   ctx.fillStyle='#0b0808b8';ctx.fillRect(8,offset-42,496,104)
   text(levelTag+(guild?'  ·  '+guild:''),offset,37,levelColor(lvl))
   text((rank?rankNames[rank]+'  ':'')+p.name,offset+46,42,rank?rankColors[rank]:'#f2f8ff')
   map.needsUpdate=true;return
  }
  wallName.position.y=(112-(reward?60:30)-84)/224
  if(wallKey!==tag+p.name){
   wallKey=tag+p.name;wallText.clearRect(0,0,512,80)
   wallText.font='bold 47px Consolas, monospace';wallText.textAlign='center'
   wallText.lineWidth=8;wallText.lineJoin='round';wallText.strokeStyle='#1e110c'
   wallText.strokeText(wallKey,256,58,476)
   wallText.fillStyle=side||'#ffe6bc';wallText.fillText(wallKey,256,58,476)
   wallName.material.map.needsUpdate=true
  }
  ctx.save();ctx.translate(0,reward?60:30)
  const label=(tag||(p.bot?'BOT · ':''))+p.name
  ctx.font='bold 48px Consolas, monospace'
  const width=Math.min(510,Math.max(180,ctx.measureText(label).width+32,subtitle.length*20+levelTag.length*19+48))
  ctx.fillStyle='#0b0808b8'
  ctx.fillRect(256-width*.5,6,width,158)
  ctx.save()
  ctx.font='bold 34px Consolas, monospace'
  const lw=ctx.measureText(levelTag).width,sw=subtitle?ctx.measureText(subtitle).width+23:0
  ctx.translate(256,0);ctx.scale(Math.min(1,(width-18)/(lw+sw)),1)
  ctx.translate(-256-sw/2,0)
  text(levelTag,42,34,levelColor(lvl))
  if(subtitle){ctx.translate((lw+sw+23)/2,0);text(subtitle,42,34,rank?rankColors[rank]:'#ffd282',sw)}
  ctx.restore()
  text(label,98,48,side||(rank?rankColors[rank]:critical?'#ff9184':weak?'#ffc082':p.bot?'#ffd7b2':'#f2f8ff'))
  const x=256-String(hp).length*15
  ctx.save()
  ctx.translate(x-26,132)
  ctx.beginPath()
  ctx.moveTo(0,24)
  ctx.bezierCurveTo(-43,-6,-15,-28,0,-12)
  ctx.bezierCurveTo(15,-28,43,-6,0,24)
  ctx.closePath()
  ctx.lineWidth=6;ctx.strokeStyle='#100b14';ctx.stroke()
  ctx.fillStyle=critical?'#ff293f':'#ef4050';ctx.fill()
  ctx.restore()
  ctx.save();ctx.translate(29,0)
  text(String(hp),154,54,critical?'#ff716e':weak?'#ffbf80':'#fff7eb')
  ctx.restore()
  ctx.restore()
  map.needsUpdate=true
 }
 return {sprite,wallName,update}
}
function label(parent,x,y,z,size,holo,season=false){
 let canvas=document.createElement('canvas');canvas.width=512;canvas.height=holo?448:96
 let ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 let mat=new T.SpriteMaterial({map,transparent:true,depthWrite:false})
 if(holo)mat.onBeforeCompile=s=>{
  s.uniforms.t=clock
  s.fragmentShader='uniform float t;\n'+s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a *= .96+.025*sin(gl_FragCoord.y*1.7+t*4.); outgoingLight += .055*pow(max(0.,cos(vMapUv.y*6.28-t*2.)),14.);\n#include <opaque_fragment>')
 }
 let sprite=new T.Sprite(mat);parent.add(sprite);sprite.position.set(x,y,z);sprite.scale.set(size,size*canvas.height/512,1)
 return (title,small,col,life=1)=>{
  ctx.clearRect(0,0,512,448);ctx.textAlign='center'
  function txt(s,font,y,color){
   ctx.font=font;ctx.lineJoin='round';ctx.lineWidth=holo?2:3;ctx.strokeStyle='#100b09'
   ctx.strokeText(s,256,y,480);ctx.fillStyle=color;ctx.fillText(s,256,y,480)
  }
  if(season){
   ctx.save()
   const plate=ctx.createLinearGradient(0,0,0,96),trim=ctx.createLinearGradient(0,0,0,96)
   ;['#55301d','#231814','#150f0df2','#3c231a'].forEach((v,i)=>plate.addColorStop(i/3,v))
   ;['#ffdf9f','#88522d','#e6b468','#794524'].forEach((v,i)=>trim.addColorStop(i/3,v))
   ctx.fillStyle=plate;ctx.strokeStyle=trim;ctx.lineWidth=3
   ctx.beginPath()
   for(const [x,y] of [[3,48],[39,10],[159,10],[170,3],[342,3],[353,10],[473,10],[509,48],[473,86],[353,86],[342,93],[170,93],[159,86],[39,86]])ctx.lineTo(x,y)
   ctx.closePath();ctx.fill();ctx.stroke()
   ctx.fillStyle=trim
   for(const x of [56,456]){
    ctx.save();ctx.translate(x,46)
    ctx.beginPath()
    for(const [a,b] of [[-20,-11],[-9,-3],[0,-18],[9,-3],[20,-11],[14,9],[-14,9]])ctx.lineTo(a,b)
    ctx.closePath();ctx.fill();ctx.fillRect(-14,12,28,3);ctx.restore()
   }
   ctx.lineWidth=1;ctx.fillRect(93,49,326,1)
   ctx.font='32px Karayel, Georgia';ctx.fillStyle='#ffda94';ctx.fillText(title,256,41,318)
   ctx.font='24px Karayel, Arial';ctx.fillStyle='#ffeed1';ctx.fillText(small,256,78,334)
   ctx.restore();map.needsUpdate=true;return
  }
  if(holo){
   let grad=ctx.createLinearGradient(0,0,512,0)
   ;['#04132700','#041327dc','#041327ed','#041327dc','#04132700'].forEach((v,i)=>grad.addColorStop(i/4,v))
   ctx.fillStyle=grad;ctx.fillRect(0,153,512,175)
   ctx.shadowColor=col;ctx.shadowBlur=6;ctx.strokeStyle=col;ctx.lineWidth=2.3
   ctx.beginPath();ctx.moveTo(55,159);ctx.lineTo(188,159);ctx.lineTo(256,91);ctx.lineTo(324,159);ctx.lineTo(457,159);ctx.stroke()
   ctx.save();ctx.translate(256,90);ctx.rotate(Math.PI/4);ctx.fillStyle='#071328';ctx.fillRect(-52,-52,104,104);ctx.strokeRect(-52,-52,104,104);ctx.restore()
   ctx.fillStyle=col;ctx.fillRect(80,322,352,2)
   txt(title.includes('1v1')?'⚔':title.includes('KASA')?'✦':title.includes('MADEN')?'⛏':'⚒','bold 70px Segoe UI Symbol',113,col)
   ctx.shadowBlur=0;txt(title,'61px Karayel, Arial',236,col);txt(small,'36px Karayel, Arial',294,'#ffffff')
   ctx.strokeStyle=col
   for(let j=0;j<3;j++){ctx.globalAlpha=1-j*.26;ctx.beginPath();ctx.moveTo(225,350+j*23);ctx.lineTo(256,368+j*23);ctx.lineTo(287,350+j*23);ctx.stroke()}
   ctx.globalAlpha=1
  }else{
   txt(title,'48px Karayel, Arial',54,col)
   if(life==null){txt(small,'35px Karayel, Arial',92,'#fff');map.needsUpdate=true;return}
   ctx.fillStyle='#0c1528';ctx.fillRect(117,67,278,18)
   ctx.fillStyle='#ff5243';ctx.fillRect(121,71,270*life,10)
  }
  map.needsUpdate=true
 }
}
function duelCourts(scene,round){
 const glass=new T.MeshPhongMaterial({color:0x84e6fb,opacity:.105,transparent:true,side:T.DoubleSide,depthWrite:false,shininess:50})
 const brass='#ffca70',white='#ffffff',dark='#71432e'
 const arenas=courts.map((a,index)=>{
  const g=group(scene,a.x,0,a.z),b=batch(g),r=a.r
  g.rotation.y=Math.atan2(a.s,a.c)
  g.userData.duelHall=true
  // Include both sliding gates and their labels.
  const span=r+7
  ;(scene.userData.lowerRooms??=[]).push({mesh:g,box:new T.Box3(
   new T.Vector3(a.x-span,-1,a.z-span),new T.Vector3(a.x+span,12,a.z+span))})
  b('#eee1bd',0,.015,0,r*2,.06,r*2,0,0,0,cube,stone)
  b(white,0,.06,0,r*1.16,r*1.16,1,0,0,-Math.PI/2,new T.CircleGeometry(.5,64),seal)
  for(const s of [-1,1]){
   for(const j of [-1,1]){
    b(dark,r*s,2.65,r*j,.83,5.4,.83,0,0,0,round,wood)
    for(const y of [.28,4.92,5.4])b(brass,r*s,y,r*j,1.04,.32,1.04,0,0,0,round,silver)
   }
   b(white,s*3.14,3,r,.58,6,.58,0,0,0,round,armor)
   b('#efab4f',s*3.14,3,r,.6,6,.6,0,0,0,round,lit)
  }
  // An open pointed arch frames the walk-in duel gate.
  for(const s of [-1,1]){
   b('#ada49a',s*3.57,3.4,r,.93,6.8,1.19,0,0,0,cube,masonry)
   for(const y of [.62,4.81,5.16,6.58])b(brass,s*3.57,y,r,1.05,.124,1.3,0,0,0,cube,silver)
   b('#9a4331',s*6.87,3.43,r,2.95,5.62,.19,0,0,0,cube,flag)
   b(brass,s*6.87,4.51,r+.14,1.61,1.61,.083,0,.785,0,cube,silver)
   b('#30333d',s*6.87,4.51,r+.19,1.46,1.46,.072,0,.785,0,cube,wood)
   b('#7cf8d9',s*6.87,4.51,r+.24,.58,.96,.09,0,0,0,gem,lit)
   b('#635648',s*1.87,7.31,r,4.58,.9,1.37,0,-s*.45,0,cube,wood)
   b(brass,s*1.87,7.66,r,4.67,.16,1.52,0,-s*.45,0,cube,silver)
  }
  b(brass,0,8.21,r,1.26,1.26,1.43,0,.785,0,cube,silver)
  b('#443839',0,8.21,r+.21,1.03,1.03,1.26,0,.785,0,cube,wood)
  b('#ffca7c',0,8.21,r+.84,.43,.68,.186,0,0,0,gem,lit)
  const pane=(x,z,w,d)=>{
   b(white,x,2.55,z,w,5,d,0,0,0,cube,glass)
   for(const y of [.23,5.03]){
    b(dark,x,y,z,w+.21,.38,d+.21,0,0,0,cube,wood)
    b(brass,x,y+.18,z,w+.22,.045,d+.22,0,0,0,cube,lit)
   }
  }
  pane(0,-r,2*r,.05)
  for(const s of [-1,1]){pane(s*r,0,.05,2*r);pane(s*(r+3)/2,r,r-3,.05)}
  b(white,0,5.6,r,7.5,.72,.81,0,0,0,cube,armor)
  b.end()
  const halves=[-1,1].map(s=>{
   const door=group(g,0,0,r-.18),add=batch(door)
   for(let i=-3;i<=3;i++)add(brass,i*.44,2.65,0,.115,5.25,.15,0,0,0,round,silver)
   for(const y of [.32,4.99])add(dark,0,y,0,3,.51,.38,0,0,0,cube,armor)
   add('#ff5d2d',-s*1.43,2.63,0,.12,5.21,.22,0,0,0,cube,lit)
   add.end()
   return {door,s}
  })
  const draw=label(g,0,3.35,r+2.4,5.25,true)
  const rear=label(g,0,3.35,-r-2.4,5.25,true),rearSprite=g.children.at(-1),frontSprite=g.children.at(-2)
  return {g,halves,draw,rear,frontSprite,rearSprite,index,alpha:0,last:''}
 })
 return (w,dt,player)=>{
  for(const v of arenas){
   const a=courts[v.index],d=w.duels[v.index]
   v.g.visible=!player||Math.hypot(player.x-a.x,player.z-a.z)<145
   const depth=player?(player.x-a.x)*a.s+(player.z-a.z)*a.c:60
   // Keep the doorway and the fighting floor clear when entering a court.
   const fade=T.MathUtils.smoothstep(Math.abs(depth)-a.r-2.4,1,5)
   v.frontSprite.visible=fade>0&&depth>0;v.rearSprite.visible=fade>0&&depth<0
   v.frontSprite.material.opacity=v.rearSprite.material.opacity=fade
   const target=d.phase==='open'?0:1
   v.alpha=T.MathUtils.clamp(v.alpha+(target?1:-1)*dt*1.2,0,1)
   const t=T.MathUtils.smoothstep(v.alpha,0,1)
   for(const {door,s} of v.halves)door.position.x=s*(4.52-3.02*t)
   let left=Math.ceil(d.left),timer=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
   const title=d.phase==='result'?(d.winner||'BERABERE'):'1v1  '+a.name.toLocaleUpperCase('tr')
   const sub=d.phase==='open'?(d.ids.length?'RAKİP BEKLİYOR   1/2':'GİRİŞ AÇIK   0/2'):d.phase==='seal'?'BAŞLIYOR   '+left:d.phase==='fight'?'DÜELLO   '+timer:(d.winner?'KAZANDI   ':'BİTTİ   ')+left
   if(v.last!==title+sub){
    const color=d.phase==='open'?'#6fffd5':d.phase==='fight'?'#ff8649':'#ffd680'
    v.draw(title,sub,color);v.rear(title,sub,color);v.last=title+sub
   }
  }
 }
}

const architecture={round,orb},mobileColumn=new T.CylinderGeometry(.5,.5,1,12)
export function arena(scene,verifyMeshes=typeof __VERIFY_MESHES__!=='undefined'&&__VERIFY_MESHES__){
 // Only static scenery. Keep the full meshes for hands, players and equipment.
 const {round,orb}=scene.userData.mobilePerformance
  ?{round:mobileColumn,orb:new T.SphereGeometry(.5,10,7)}
  :architecture
 const drawCourts=duelCourts(scene,round)
 const highlight=new T.InstancedMesh(M.fang,rune,1)
 highlight.setColorAt(0,new T.Color())
 scene.userData.clawHighlight=highlight
 let seed=138,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 let b=batch(scene),newRoof=new T.ConeGeometry(.5,1,18)
 const steel='#344760',edge='#607996',black='#202f47',snow='#deedff',fire='#ff8227',ice='#3adeff'
 scene.fog=new T.FogExp2(0x879dae,.00345)
 const hemi=new T.HemisphereLight(0xd7e6ff,0xb3a697,1.08);scene.add(hemi)
 let rim=new T.DirectionalLight(0xc8dcff,.54);rim.position.set(5,4,8);scene.add(rim)
 let sun=new T.DirectionalLight(0xffe2b2,3.68);sun.position.set(-81,48,-29);scene.add(sun,sun.target)
 const halo=new T.PointLight(0xffbc7c,184,38,2)
 halo.position.set(0,terrace+9,0);scene.add(halo)
 scene.userData.sun=sun
 const shadowSize=scene.userData.mobilePerformance?1024:2048
 sun.castShadow=true;sun.shadow.mapSize.set(shadowSize,shadowSize)
 Object.assign(sun.shadow.camera,{left:-54,right:54,bottom:-54,top:54,near:1,far:203})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.032;sun.shadow.bias=-.00015;sun.shadow.radius=2.1;sun.shadow.blurSamples=12
 scene.traverse(o=>{if(o.isLight)o.layers.enable(1)})
 const weather=daylight(scene,sun,hemi,rim)
 polished(silver,scene.userData.sky,.47)
 polished(armor,scene.userData.sky,.23)
 scene.userData.reflect=wetStone([floorMat])
 scene.background=new T.Color('#719ecd')
 const white='#ffffff',brass='#ffc579'
 const disk=new T.CircleGeometry(.5,80)
 valley(scene,grass)
 const wind=grassField(scene)
 citadel(b,{cube,round,gem,spike,lit,masonry,stone,silver,wood,flag,seal,armor})
 for(const m of mines)for(let s of [-1,1]){
  for(let k of [0,1]){
   let w=k?.12:m.w+.26,d=k?m.d+.3:.12,X=m.x+(k?s*(m.w/2+.08):0),Z=m.z+(k?0:s*(m.d/2+.08))
   b(white,X,.015,Z,w+.15,.07,d+.15,0,0,0,cube,armor)
   b(m.color,X,.054,Z,w,.012,d,0,0,0,cube,lit)
   b('#bfd5f4',m.x+s*m.w/2,.09,m.z+(k?1:-1)*m.d/2,.48,.23,.48,.785,0,0,M.pad,silver)
  }
 }
 b(white,0,.035,0,7.78,7.78,1,0,0,-Math.PI/2,disk,seal)
 const ring=new T.Mesh(new T.RingGeometry(3.88,3.99,96),new T.MeshBasicMaterial({color:brass}))
 ring.rotation.x=-Math.PI/2;ring.position.set(0,.045,0);scene.add(ring)
 for(let i=0;i<32;i++){
  const a=Math.PI*i/16
  b(brass,Math.sin(a)*4.28,.014,Math.cos(a)*4.28,.13,.048,i%4?.33:.65,a,0,0,cube,silver)
 }
 for(const m of mines){
  const {x,z,w,d,tier,color}=m, sx=Math.sign(x),sz=Math.sign(z)
  // Tiered excavation frames, light posts and a different crystal formation for each field.
  for(const a of [-1,1])for(const j of [-1,1]){
   let X=x+a*(w/2+.24),Z=z+j*(d/2+.24)
   const tall=(sz?j===sz:a===sx),h=tall?2.24+tier*.43:.52
   b('#dfd8cc',X,h*.5,Z,.67,h,.67,.785,0,0,round,armor)
   b(color,X,h-.13,Z,.72,.11,.72,0,0,0,round,lit)
   b(brass,X,h+.024,Z,.8,.15,.8,0,0,0,round,silver)
   if(tall)for(let n=-1;n<=1;n++)b(color,X+.21*n,h+.43,Z,.37,n?.93:1.52,.38,n,-n*.36,0,M.crystal,n?rune:silver)
  }

 }
 function beacon(x,z,c){
  b('#ddddff',x,.9,z,.98,1.8,.98,0,0,0,round,stone)
  b('#ffffff',x,1.9,z,1.32,.45,1.32,0,0,0,M.pad,armor)
  b(c,x,2.55,z,.57,1.28,.57,0,.13,0,M.crystal,rune)
  for(let j=0;j<6;j++)b('#ffbe68',x+.45*Math.cos(j*1.047),2.2,z+.45*Math.sin(j*1.047),.12,.89,.12,0,0,0,M.fang,silver)
  b(c,x,1.3,z,1,.065,1,0,0,0,round,lit)
 }
 b.end()
 for(const node of scene.children)if(!node.isLight)node.userData.skipMirror=true
 const upper=group(scene,0,terrace,0);upper.name="hall"
 upper.userData.stationaryRoom=true
 upper.updateMatrix();upper.matrixAutoUpdate=false
 b=batch(upper)
 const hearth=hearths(upper,b,{round,cube,wood,armor,silver,lit})
 // Concentric stone courses with a continuous circular inner edge.
 const sector=(r,R,angle)=>{
  const g=new T.BufferGeometry(),pts=[],uv=[],ids=[]
  for(let j=0;j<=6;j++){
   const a=angle*(j/6-.5),i=pts.length/3
   for(const d of [r,R]){
    pts.push(Math.sin(a)*d,0,Math.cos(a)*d)
    uv.push(j/6,d===r?0:1)
   }
   if(j)ids.push(i-2,i-1,i,i,i-1,i+1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ids);g.computeVertexNormals();return g
 }
 const tau=Math.PI*2
 const band=(r,y,w,h,color,mat)=>{
  const geo=new T.CylinderGeometry(r,r,h,160,1,true)
  geo.scale(-1,1,1)
  mat=mat.clone();mat.side=T.DoubleSide
  b(color,0,y,0,1,1,1,0,0,0,geo,mat)
  const g=new T.RingGeometry(r,r+w,160)
  b(color,0,y+h/2,0,1,1,1,0,0,-Math.PI/2,g,mat)
 }
 for(let j=0;j<7;j++){
  const r=opening+(hallRadius-opening)*j/7,R=opening+(hallRadius-opening)*(j+1)/7
  const n=24+j*6,geo=sector(r,R,tau/n)
  for(let i=0;i<n;i++){
   const a=(i+.5*(j%2))*tau/n
   b(j===0?'#a5afa9':'#c0c2cc',0,0,0,1,1,1,a,0,0,geo,floorMat)
   b('#665c5b',0,-1.27,0,1,1,1,a,0,Math.PI,geo,masonry)
  }
 }
 band(opening,-.64,.44,1.29,'#777e86',armor)
 band(opening-.02,-.11,.23,.26,'#d6a45d',silver)
 band(opening+.32,.025,.058,.04,'#6cdbcf',lit)
 for(const r of [12.2,12.4,21,29.4])band(r,.011,.07,.01,'#bc9867',silver)
 for(let i=0;i<48;i++){
  const a=i*tau/48
  const at=(r,y,w,h,d,col,shape=cube,mat=masonry,zrot=0,xrot=0)=>
    b(col,r*Math.sin(a),y,r*Math.cos(a),w,h,d,a,zrot,xrot,shape,mat)
  // Leave the north portal and its door pockets clear.
  if(i>=23&&i<=25)continue
  at(32.37,6,4.34,12,.92,'#bec6ce')
  // Exterior truss, braced soffit and service lights visible from the pit.
  for(const y of [-.68,2.25,9.75,12.52])at(32.8,y,4.38,.43,.66,'#7a8da0',cube,armor)
  at(33.05,6,.4,13.44,.43,'#acb6bb',cube,armor)
  at(32.9,6,.33,8.35,.27,'#a0adbd',cube,armor,(i%2?1:-1)*.51)
  at(32.98,1.2,3.72,.51,.19,'#d1944d',cube)
  at(32.98,10.88,2.72,.14,.23,'#ffde95',cube,lit)
  if(i%2===0){
   at(21.5,-1.54,.64,.59,22,'#687b87',cube,armor)
   at(31.6,-1.52,2.2,.25,1.31,'#83939d',cube,armor)
   at(31.6,-1.68,1.21,.13,.71,'#b4edff',cube,lit)
  }
  at(21.25,12.2,1.02,.82,22.6,'#864529',cube,wood)
  for(const y of [-.65,.44,10.9,12.14])at(32,y,4.44,.88,2,'#9d5136',cube,wood)
  for(const y of [-1,.98,11.32,12.54])at(32,y,4.46,.155,2.16,'#dbb779',cube,silver)
  if(i%2===0){
   at(31.27,5.85,1.19,11.7,1.19,'#938679',round,stone)
   for(const y of [1.32,9.94,10.55])at(31.27,y,1.54,.28,1.54,brass,round,silver)
   at(29.4,10,1,.83,5.4,'#a9633a',cube,wood,0,.68)
   at(12.3,.038,.39,.035,.39,'#e6b66c',gem,silver)
   if(i%6===0)at(30.55,6,4.8,5.25,.13,white,cube,i===0?crown:crest)
  }else{
   at(31.87,6.35,3.05,7.98,.13,'#e2c9b6',cube,flag)
   at(31.33,3.69,.19,.23,1.87,brass,cube,silver)
   at(30.97,3.99,.15,.87,.15,brass,cube,silver,0,-.8)
   hearth.place(30.64*Math.sin(a),4.47,30.64*Math.cos(a),1.1,.81)
  }
 }
 b('#785545',0,12.99,0,66.1,1.32,66.1,0,0,0,new T.CylinderGeometry(.5,.5,1,96),wood)
 b('#af9671',0,12.1,0,21.5,.8,21.5,0,0,0,new T.CylinderGeometry(.5,.5,1,96),armor)
 b(white,0,11.67,0,20.2,20.2,1,0,0,Math.PI/2,disk,seal)
 for(const s of [-1,1]){
  beacon(s*7,9.98,'#edb56b');beacon(s*7,-9.98,'#70c6ce')
  for(let i=0;i<3;i++)b('#b6e4dc',s*(2.4+i*.28),.018,11.14,.125,.035,.72,s*.23,0,0,cube,lit)
 }
 const updateVerses=lecterns.map(s=>lectern(scene,s,b,silver,lit)).find(Boolean)
 const podiumScale=1.4,extraHeight=2.3*(podiumScale-1)
 const banner=label(scene,-26.7,terrace+7.2+extraHeight,0,11,false,true)
 Object.assign(scene.children.at(-1).userData,{range:32,season:true})
 let seasonStamp=''
 const winners=podiums.map(({rank,x,z,h})=>{
  const col=[brass,'#fff4dc','#ef9753','#e6bc86','#e6bc86'][rank]
  b(white,x,h/2,z,2.84,h,2.84,0,0,0,round,masonry)
  for(const y of [.09,h-.11])b(col,x,y,z,2.96,.18,2.96,0,0,0,round,silver)
  b(col,x,h+.015,z,2.66,.033,2.66,0,0,0,round,lit)
  b(white,x,h+.043,z,2.57,.055,2.57,0,0,0,round,armor)
  const draw=label(scene,x,terrace+h+2.94+extraHeight,z,3.02,false)
  scene.children.at(-1).userData.range=22
  return {x,z,h,col,rank,draw}
 })
 memorial(upper,{batch,group,cube,round,stone,masonry,silver,wood,lit,museumMap})
 const openTreasury=treasury(upper,{hearth,batch,group,round,orb,stone,masonry,armor,silver,wood,lit,floorMat,seal})
 const stationPart=b,lockPlate=round.clone().rotateX(Math.PI/2)
 stations.forEach(({x,z,color,name,cost,tab},i)=>{
  const angle=i<2?-Math.sign(x)*.33:Math.atan2(-x,-z),c=Math.cos(angle),s=Math.sin(angle)
  const b=(col,X,Y,Z,w,h,d,yaw=0,...args)=>stationPart(col,x+c*(X-x)+s*(Z-z),Y,z-s*(X-x)+c*(Z-z),w,h,d,angle+yaw,...args)
  if(i>=2)for(const side of [-1,1]){
   b('#c9ae7c',x+side*.86,.012,z+6.6,.046,.018,8.55,0,0,0,cube,silver)
   for(const at of [3.5,6,8.5])b(color,x+side*.86,.027,z+at,.144,.023,.144,Math.PI/4,0,0,cube,lit)
  }
  b('#adb7c7',x,.16,z,4,.32,3.6,0,0,0,round,stone);b(color,x,.34,z,3.7,.07,3.25,0,0,0,round,lit);b('#ead1bd',x,.41,z,3.5,.13,3,0,0,0,round,crest)
  if(tab!=='chest'){
   for(let j=0;j<3;j++){
    b('#8b9fb7',x,.53+j*.16,z,2.21-j*.3,.13,2.21-j*.3,0,0,0,round,armor)
    b(color,x,.61+j*.16,z,2.08-j*.3,.043,2.08-j*.3,0,0,0,round,rune)
   }
   b('#543326',x,1.07,z,.77,.41,.77,0,0,0,round,armor)
   b('#d69850',x,1.112,z,.82,.07,.82,0,0,0,round,silver)
   hearth.place(x,1.54,z,1.19)
  }else{
   b(i?'#d6a9ff':'#ffcf87',x,1,z,2.25,1.04,1.47,0,0,0,cube,i?armor:wood)
   b(i?'#d7c3ff':'#ffcc83',x,1.68,z,2.48,.68,1.69,0,0,0,M.lid,i?armor:wood)
   for(let y of [.56,1.39])b(i?'#cddcff':'#ffbf66',x,y,z,2.4,.14,1.61,0,0,0,cube,silver)
   for(let s of [-1,1]){
    b(i?'#cddcff':'#ffc059',x+s*.85,1.01,z,.2,1,.63+1,0,0,0,cube,silver)
    b(i?'#cddcff':'#ffc059',x+s*.85,1.68,z,.27,.71,1.84,0,0,0,M.lid,silver)
    for(let y of [.77,1.19])b('#f8d698',x+s*.85,y,z+.86,.1,.1,.1,0,0,0,orb)
   }
   const metal=i?'#c3c7ff':'#ffba58'
   b(metal,x,1.34,z+.866,.79,.79,.138,0,0,0,lockPlate,silver)
   b('#1a2231',x,1.34,z+.94,.656,.656,.031,0,0,0,lockPlate,armor)
   if(i){
    b('#e3c5ff',x-.008,1.34,z+.962,.482,.482,.32,0,.37,0,crescent,lit)
    b(color,x+.14,1.404,z+.974,.11,.142,.06,0,0,0,gem,rune)
   }else{
    for(let j=0;j<12;j++){
     const a=j*Math.PI/6
     b(metal,x+.215*Math.sin(a),1.34+.215*Math.cos(a),z+.971,.071,.169,.056,0,-a,0,gem,lit)
    }
    b(color,x,1.34,z+.98,.286,.286,.081,0,0,0,lockPlate,rune)
   }
   for(const side of [-1,1]){
    b(metal,x+side*.509,.951,z+.753,.345,.053,.07,0,0,0,cube,silver)
    b(metal,x+side*.51,.957,z+.78,.15,.15,.064,0,0,0,gem,silver)
    for(const j of [-1,1])b(metal,x+side*1.132,.971,z+.677*j,.126,.861,.142,0,0,0,cube,silver)
   }
  }
  const stationWidth=tab==='chest'?3.35:4.16
  const draw=label(scene,x,terrace+3.39,z,stationWidth,true)
  Object.assign(scene.children.at(-1).userData,{range:i<2?22:44,treasury:i<2,stationWidth})
  const hint=cost?cost+' ALTIN':tab==='chars'?'FORM SEÇ':'LONCALAR'
  draw(name,(document.documentElement.classList.contains('touch')?'KULLAN':'SAĞ TIK')+'  •  '+hint,color)
 })
 for(const m of mines){
  let draw=label(scene,m.x,6.1+m.tier,m.z,6.9,true)
  const sign=scene.children.at(-1).userData
  sign.range=31
  sign.countdown=seconds=>{
   if(sign.seconds===seconds)return
   sign.seconds=seconds
   draw(m.name+' MADENİ',(m.tier?gate[m.tier]+' BLOK   /   ':'')+seconds+' sn',m.color)
  }
 }
 b.end()
 const drawFire=hearth.finish()
 scene.userData.fireLight=upper.userData.fireLight
 const snowGeo=new T.BufferGeometry(),coords=new Float32Array(420*3)
 for(let i=0;i<coords.length;i++)coords[i]=(rand()-.5)*100
 snowGeo.setAttribute('position',new T.BufferAttribute(coords,3))
 let flakes=new T.Points(snowGeo,new T.PointsMaterial({color:0xffed9a,size:.039,transparent:true,opacity:.47}))
 flakes.userData.preload=true;scene.add(flakes)
 let board,lastPlayer,nextBoard=0
 receiveDetail(scene)
 const swap=stationary(scene,floorMat,verifyMeshes)
 if(swap)scene.userData.swapStone=swap
 for(const o of scene.children)if(o.userData.landscape||o.name==='stonework'&&o.geometry.index.count>=15000)
  angularRanges(o,verifyMeshes)
 const drawDeposits=deposits(scene,{rock,distantRock,crystal:M.crystal,gem,stone,silver,rune,ores})
 return (w,t,dt,player,timeMode=0,zoom=0)=>{
  openTreasury(w);drawFire(t,player)
  updateVerses?.()
  // Shift the existing warm overhead light with the visitor, without a new light pass.
  const byPodium=player?.y>=terrace?1-T.MathUtils.smoothstep(Math.hypot(player.x+19,player.z),5,12):0
  halo.position.x=-19*byPodium
  halo.position.z=player?.y>=terrace?T.MathUtils.smoothstep(-player.z,12,42)*-39.2:0
  drawCourts(w,dt,player)
  if(player){
   const snap=v=>Math.round(v*16)/16
   sun.target.position.set(snap(player.x),snap(Math.min(9,player.y)),snap(player.z))
  }
  const underRoof=player&&(Math.hypot(player.x,player.z)<=hallRadius||insideVault(player.x,player.z))
  const cover=underRoof?T.MathUtils.smoothstep(player.y,terrace-10,terrace-.5):0
  scene.userData.cover=cover
  weather(w.skyTime??w.time,timeMode,cover>.5,w.time)
  scene.background.copy(scene.fog.color)
  halo.intensity=164
  flakes.material.opacity=.47*(1-cover)
  flakes.visible=cover<.999
  if(player&&flakes.visible)flakes.position.set(player.x,Math.min(1,Math.max(0,player.y-8)),player.z)
  clock.value=t;wind(t,player)
  for(let i=1;i<coords.length;i+=3){coords[i]-=dt*1.05;if(coords[i]<-4)coords[i]=32}
  snowGeo.attributes.position.needsUpdate=true;flakes.rotation.y=t*.012
  ring.material.color.set(w.hill?'#58718a':w.holder?'#71ffbc':brass)
  const stamp=w.month+' '+Math.floor(Date.now()/1000)
  if(w.month&&stamp!==seasonStamp){
   seasonStamp=stamp
   banner(seasonName(w.month).toLocaleUpperCase('tr'),'Kalan   '+remaining(w.month))
  }
  if(player&&player.y<terrace-1)board=null
  else if(!board||t>=nextBoard||lastPlayer!==player?.id){
   lastPlayer=player?.id;board=podiumEntries(w,player)
   nextBoard=t+.25
  }
  for(const pad of winners){
   if(pad.body)pad.body.root.visible=!!board
   if(!board)continue
   const v=board[pad.rank],old=pad.entry
   if(pad.ready&&(v===old||v&&old&&v.name===old.name&&v.points===old.points&&v.rank===old.rank&&v.preview===old.preview&&
      v.hero===old.hero&&v.outfit===old.outfit&&v.costume===old.costume))continue
   pad.ready=true;pad.entry=v
   pad.draw((pad.rank+1)+'   '+(v?.name||'—'),v?.preview?'Önizleme':v?(v.rank?rankNames[v.rank]+' · ':'')+v.points+' puan':'',v?.rank?rankColors[v.rank]:pad.col,null)
   const rig=v?[v.hero,v.outfit,v.costume].join():''
   if(pad.rig===rig)continue
   pad.rig=rig
   if(pad.body){clear(pad.body.root);pad.body=null}
   if(v){
    const model={...v,x:pad.x,z:pad.z,y:terrace+pad.h+.07,yaw:Math.atan2(-14.5-pad.x,pad.z),pitch:0,vy:0,wolf:false,slot:0,claw:0,hand:1,swing:0}
    pad.body=character(scene,model,true,{unarmed:true})
    pad.body.root.scale.setScalar(podiumScale)
    pad.body.update(model,t,.03,false)
    pad.body.root.updateMatrixWorld(true)
    pad.body.root.userData.fixedPose=true
   }
  }
  drawDeposits(w,player,zoom)
 }
}

function firstPick(parent){
 const model=group(parent),add=batch(model)
 add('#9e7653',0,.11,0,.048,.91,.048,0,0,0,round,wood)
 for(let j=0;j<11;j++)add('#664b43',0,-.16+j*.035,0,.055,.031,.055,0,0,.067,round,leather)
 for(const y of [-.19,.21,.455,.59])add('#d2a35e',0,y,0,.067,.036,.067,0,0,0,round,silver)
 for(let s of [-1,1]){
  add('#8cb7c7',s*.143,.54,0,.082,.29,.102,0,-s*1.571,1.571,Forge.pick,forged)
  add('#52d4ef',s*.143,.545,.009,.038,.278,.065,0,-s*1.571,1.571,M.hook,rune)
 }
 add('#7796a6',0,.539,0,.124,.129,.117,0,0,0,M.pad,armor)
 add('#ffce85',0,.54,.067,.042,.042,.018,0,.785,0,cube,silver)
 add('#8be6ea',0,.41,0,.057,.009,.057,0,0,0,round,rune)
 add.end();model.traverse(o=>{o.castShadow=false})
}
// Isolate each skin's colour, preserving its texture, tattoos and lighting.
// Rigid armour keeps its shared materials and changes only instance colours.
function hitTint(pivot){
 const skins=[],parts=[]
 function visit(o){
  if(o.name==='held-tool')return
  if(o.isMesh&&o.material.emissive&&!o.material.transparent){
   if(o.isSkinnedMesh){
    if(!o.userData.dynamicMaterial){
     const src=o.material,copy=src.clone()
     copy.onBeforeCompile=src.onBeforeCompile
     const key=src.customProgramCacheKey()
     copy.customProgramCacheKey=()=>key
     o.material=copy;o.userData.dynamicMaterial=true
    }
    skins.push({o,base:o.material.color.clone(),glow:o.material.emissive.clone()})
   }else if(o.isInstancedMesh&&o.instanceColor&&o.userData.rigid&&!o.userData.flex){
    parts.push({o,base:o.instanceColor.array.slice()})
   }
  }
  for(const child of o.children)visit(child)
 }
 visit(pivot)
 let previous=0
 return intensity=>{
  if(intensity===previous)return
  previous=intensity
  const fade=1-.68*intensity
  for(const {o,base,glow} of skins){
   o.material.color.setRGB(base.r+.17*intensity,base.g*fade,base.b*fade)
   o.material.emissive.setRGB(glow.r+.15*intensity,glow.g*fade,glow.b*fade)
  }
  for(const {o,base} of parts){
   const rgb=o.instanceColor.array
   for(let i=0;i<rgb.length;i+=3){
    rgb[i]=base[i]+.32*intensity
    rgb[i+1]=base[i+1]*fade;rgb[i+2]=base[i+2]*fade
   }
   o.instanceColor.needsUpdate=true
  }
 }
}
export function character(scene,p,self,{exportRig=false,gore=true,ownTag=false,unarmed=false,editable=false,viewModel=true}={}){
 const root=group(scene),roll=group(root,0,1,0),pivot=bone(roll,0,-1,0),wolf=p.wolf,k=wolf?p.kind:p.outfit==null?p.hero:lookBody(p.outfit)
 if(wolf&&!exportRig&&scene.userData.sky)root.userData.animatedBody=true
 const emptyHands=!wolf&&p.slot>=2
 const leftHand=!wolf&&p.maimed===1,missing=gore&&p.maimed&&!(wolf&&k===4)?p.maimed:0
 const extra=wolf&&types[k].coat,look=wolf?designParts(p.design):null
 let c=types[k].color,fur=['#767e9d','#ffffff','#776790','#bb926e'][k],dark=['#171d2e','#5886ad','#18122c','#49332b','#0c2127','#381916','#391725','#13212c'][k],pale=['#acbacd','#efffff','#997ec4','#ffe0ae','#c7e6dd','#e8bd83','#ffe1b2','#9fffee'][k],skin='#c6835b'
 const pelvis=wolf?bone(pivot,0,.933,.019):null,hips=wolf?group(pelvis,0,-.933,-.019):pivot
 const spine=bone(pivot,0,1,0),chest=wolf?bone(spine,0,.437,-.032):null
 const torso=wolf?group(chest,0,-1.437,.032):group(spine,0,-1,0)
 const b=batch(torso),legs=[],arms=[],elbows=[],knees=[]
 const neck=bone(torso,0,wolf?2.07:1.6,wolf?-.35:0),skull=wolf?bone(neck,0,.087,-.103):neck
 const head=wolf?group(skull,0,-2.157,.453):group(neck,0,-neck.position.y,-neck.position.z)
 const face=batch(head),sweep=wolf?slash(root,p.claw,eyeHeight(p)):null
 const ankles=[],wrists=[],fingers=[],shape=builds[k]
 const joints={pivot,arms,legs,elbows,knees,neck,root,spine,ankles,wrists,fingers,pelvis,hips,chest,head:skull,paws:[],collars:[],twists:[],thumbs:[],ears:[],digits:[],tail:[]}
 let bindBody,fan,guardPose,jaw,silhouette
 const plan=skeletons[k],paws=joints.paws
 const animate=gait(joints,p)
 let low=0,lowered=0,trailYaw=0,trailPitch=0,lastYaw=p.yaw,lastPitch=p.pitch
 const trim='#8699b1',gold='#ecad51'
 const power={value:1},howlGlow={value:0}
 function mark(B,x,s,slot=s<0?1:2){
  const id=p.marks?.[slot]??p.ink
  if(!inks[id])return
  const w=slot>2?.221:.31*shape.arm
  const cx=k===4?x:s*(slot>2?.043:.077)
  const cy=slot>2?-.157:-.074
  B.shareMark=root.userData.animatedBody
  ;(B.marks??=[]).push({id,howlGlow,zone:slot,x:cx,y:cy,w,h:w*(slot>2?1.22:1.03)})
 }
 if(wolf){
  fur=['#708396','#ddecff','#746297','#8194aa','#4c6b74','#a9552b','#dd9855','#345462'][k]
  let hide=['#8494ac','#fcfeff','#8773ad','#9cb1c6','#59707c','#985331','#b57746','#395565'][k]
  let pants=extra?.[4]??['#75656a','#896d66','#59536c','#77828e','#2c4148','#593a30','#312239','#314150'][k]
  if(extra)[fur,hide,dark,pale]=extra
  if(look){
   [fur,hide,dark,pale,c]=look.colors;pants=dark
   headpiece(k,look,face,hair,armor,silver)
  }
  if(k===2){
   for(const s of [-1,1])for(let i=0;i<6;i++)b(look?(i%2?fur:hide):i%2?'#573779':'#816499',s*(.311+.048*i),1.976-.068*i,.272,.131,.68-.042*i,.164,s*.1,s*(2.79-.17*i),1.23,M.tuft,hair)
  }
  const coatIndex=Forge.coats[k],hideMaterial=peltMaps[coatIndex]
  const blade=forged.clone()
  if(self&&viewModel&&scene.userData.sky)polishedClaw(blade)
  root.userData.blade=blade
  const toes=forged.clone()
  toes.onBeforeCompile=silver.onBeforeCompile
  root.userData.toes=toes
  if(k===4){
   guardPose=chassis(joints,p,{torso,b,face,mark,batch,armor,silver,lit,blade,head,look})
   if(look)insignia(root,torso,look,null)
   linkArms(joints)
  }else{
  const belt=batch(hips)
  belt(pants,0,.9,.033,.773,.415,.52,0,0,.04,M.limb,leather)
  belt('#a6866a',0,1.046,.044,.733,.135,.528,0,0,.03,round,leather)
  for(let n=0;n<18;n++){
   let a=n*Math.PI/9
   belt(n%4===0?'#ac9871':'#73644f',Math.sin(a)*.362,1.047,.043+Math.cos(a)*.26,.095,.127,.036,a,0,0,cube,n%4===0?silver:leather)
  }
  belt('#e2c48e',.204,1.043,.267,.205,.162,.066,.43,0,0,cube,armor)
  if(k===5)regalia(face,b,belt)
  if(k===6||k===7)silhouette=(k===6?lynx:poles)({face,b,belt,pivot:hips,torso,hair,armor,lit,leather,silver,batch,head,joints,look})
  if(extra)silhouette=mantle(k,{b,face,torso,batch,hair,silver,forged,leather,armor,lit,c,fur,hide,dark,pale})
  belt.end()
  if(k!==6){
  face(fur,0,2.137,-.34,.602,.547,.662,0,0,.13,M.skull,hideMaterial)
  const faceTint=look?new T.Color(fur).lerp(new T.Color(1,1,1),.32):new T.Color(hide).lerp(new T.Color(1,1,1),k>=12?.96:.53)
  face(faceTint,0,0,0,1,1,1,0,0,0,Forge.masks[coatIndex],wild)
  face(fur,0,2.066,-.728,.314,.229,.61,0,0,.061,M.skull,hideMaterial)
  jaw=joints.jaw=bone(head,0,1.973,-.676)
  const bite=batch(jaw)
  bite(dark,0,-.071,-.153,.286,.143,.405,0,0,-.12,M.skull,hair)
  bite('#471d2a',0,-.012,-.186,.237,.058,.334,0,0,-.12,M.skull)
  bite(pale,0,-.101,-.235,.194,.086,.23,0,0,-.14,M.skull,hair)
  for(let s of [-1,1])bite('#eddebc',s*.102,.004,-.29,.037,.113,.04,0,s*.14,-.13,M.fang)
  bite.end()
  face('#16141b',0,1.961,-.887,.278,.041,.333,0,0,0,M.skull)
  for(let s of [-1,1]){
   const ear=types[k].ear??([.381,.348,.439,.374,0,.343,.473,.256][k])
   const pin=bone(head,s*.151,2.259,-.469),outer=batch(group(pin,-s*.151,-2.259,.469))
   joints.ears.push(pin)
   outer(fur,s*.18,2.363,-.456,.185,ear,.133,0,-s*.52,.43,M.pinna,hideMaterial)
   outer(dark,s*.192,2.398,-.501,.112,ear*.69,.053,0,-s*.52,.43,M.pinna,hair);outer.end()
   const brow=look||extra?hide:k===2?'#ae87ca':k===5?'#cb8050':k===1?'#edf7ff':'#899aaa'
   const eyeX=[.16,.161,.177,.14][coatIndex]*s
   face(c,eyeX,2.177,-.748,.047,.026,.029,-s*.32,s*.45,0,orb,lit)
   face('#14111d',eyeX,2.177,-.762,.008,.023,.014,0,0,0,orb)
   face('#fff8e4',eyeX+.007*s,2.184,-.766,.009,.008,.009,0,0,0,orb,lit)
   for(let a=0;a<3;a++){
    const length=(types[k].tuft??[.301,.37,.451,.283,0,.294,.42,.21][k])-.036*a
    face(a%2?brow:fur,s*(.216+.026*a),2.118-.065*a,-.526-.032*a,
     .134,length,.154,s*.45,-s*(1.38+.17*a),1.59+.17*a,M.tuft,hair)
   }
   if(k===0||k===5)for(let n=0;n<3;n++)face(k===5?gold:'#cc6c36',s*(.181-.021*n),2.116-.025*n,-.724-.009*n,.017,.096,.017,-s*.47,-s*.55,.51,M.blade,k===5?silver:leather)
   if(k===1)face('#c9ebff',s*.215,2.289,-.414,.126,.374,.11,0,-s*.41,1.027,M.crystal,silver)
   for(let j=0;j<5;j++){
    const n=j/4
    face(j%2?fur:hide,s*(.192+.115*n),2.314-.146*n,-.24+.163*n,.142,.423-.09*n,.139,0,-s*(.47+.27*n),1.21+.54*n,M.tuft,hair)
   }
   for(let n=0;n<4;n++)face('#f7e6c9',s*(.109+n*.008),1.947,-.977+n*.045,.037,n===0?.113:.051,.037,0,Math.PI,0,M.fang)
   for(let n=0;n<7;n++){
    const f=n/6
    face(fur,s*(.173+.117*f),2.128+.056*Math.sin(f*3.14),-.512+.395*f,.143,.251+.045*Math.cos(n*2),.152,s*.17,s*2.43,.96,M.tuft,hair)
   }
   if(k!==3&&k!==5&&k<6)for(let n=0;n<3;n++)b(k===1?'#cdecff':c,s*(.41+n*.088),2.087,- .138,.107,(k===1?.49:.35)-.056*n,.126,0,-s*.32,.61,M.fang,silver)

  }
  }
  for(const s of [-1,1]){
   let leg=bone(hips,s*.217*shape.thigh,.927,.027),L=batch(leg);legs.push(leg)
   L(pants,s*.051,-plan.upper*.47,-.103,.354*shape.thigh,plan.upper+.14,.438*shape.thigh,0,s*.21,.398,M.jeans,leather)
   L('#514a46',s*.079,-plan.upper*.756,-.154,.323*shape.thigh,.066,.381*shape.thigh,0,s*.298,.354,round,leather)
   L('#baa886',s*.254,-.198,-.01,.095,.154,.073,s*.7,0,0,M.pad,armor)
   const shin=bone(leg,s*.097,-plan.upper,-plan.forward),D=batch(shin);knees.push(shin)
   D(fur,0,-.005,-.013,.297,.31,.308,0,0,0,M.skull,hair)
   D(hide,0,0,0,shape.calf,plan.lower/.37,shape.calf,0,0,0,M.shank,hideMaterial)
   D(fur,s*.086,-.163,.128,.136*shape.calf,.425,.173*shape.calf,0,-s*.13,-.59,M.muscle,hair)
   D(pale,s*.044,-.267,.254,.044,.234,.049,0,s*.014,-.31,M.limb,hair)
   for(let j=0;j<4;j++){
    D(j%2?fur:hide,s*(.041+j*.019),-.099-j*.044,.22+j*.014,.081,.216-j*.014,.08,0,s*2.84,-.78,M.tuft,hair)
   }
   if(k===0){
    for(let j=0;j<3;j++)D(j===1?'#fa6b24':'#95755c',s*.084,-.19-j*.064,.086,.342-j*.03,.045,.354-j*.026,0,s*.12,-.28,round,j===1?rune:armor)
    L('#9b653a',s*.225,-.22,.036,.146,.237,.18,s*.25,.24*s,0,M.pad,leather)
   }else if(k===1){
    D('#a6d6ef',s*.055,-.159,.077,.397,.438,.391,0,s*.24,-.33,M.gauntlet,armor)
    for(let j=0;j<3;j++)D(j===1?'#81ebff':'#c7efff',s*(.11+.05*j),-.12-j*.064,.244,.111,.41-j*.047,.126,0,-s*.32,.71,M.crystal,j===1?rune:silver)
    L('#b7ccd4',s*.177,-.28,-.178,.312,.311,.316,0,s*.11,.36,M.pad,armor)
   }else if(k===2){
    for(let j=0;j<3;j++)D(j?'#796592':c,s*.115,-.29-j*.038,.11,.235,.025,.234,0,s*.18,.2,round,j?leather:rune)
    D('#8663a5',s*.16,-.19,.222,.126,.39,.146,0,-s*.3,.56,M.tuft,hair)
   }
   if(k>=12)greaves(k,{L,D,s,plan,shape,forged,lit,c})
   const ankle=bone(shin,s*.019,-plan.lower,plan.back),heel=batch(ankle)
   ankles.push(ankle)
   heel(fur,0,0,0,shape.calf,plan.heel/.276,1,0,0,0,M.pastern,hair)
   heel(dark,0,-.171,-.077,.186*shape.calf,.075,.205,0,0,.42,round,leather)
   heel(k===5?gold:'#b7a082',0,-.139,-.064,.177*shape.calf,.02,.204,0,0,.42,round,silver)
   heel.end()
   const paw=bone(ankle,s*.014,-plan.heel,-.148),foot=batch(paw)
   paws.push(paw)
   foot(fur,s*.023,-.056,-.048,.308*shape.calf,.227,.445,-s*.215,0,0,M.skull,hair)
   foot(dark,s*.036,-.131,-.076,.284*shape.calf,.081,.346,-s*.215,0,0,M.skull,leather)
   for(let j=-1;j<=1;j++){
    const x=s*.048+j*.101*shape.calf,z=-.223+.043*j*j
    const toe=bone(paw,x,-.079,z+.076),pad=batch(toe)
    joints.digits.push({toe,s,j})
    pad(fur,0,-.009,-.076,.137*shape.calf,.153,.222,-s*.16-j*.13,0,.19,M.skull,hair)
    pad('#c6b6a2',s*.012+j*.016,-.028,-.193,.071,.188,.078,-s*.16-j*.13,0,-1.86,Forge.fang,toes);pad.end()
   }
   if(k===5)for(let j=0;j<3;j++)D(j===1?'#394e63':gold,s*(.051+.022*j),-.108-j*.093,.047,.38-j*.026,j===1?.175:.052,.386-j*.019,0,s*.22,-.35,round,j===1?armor:silver)
   mark(D,s*.027,s,s<0?3:4)
   L.end();D.end();foot.end()
   let arm=bone(torso,s*.548*shape.rib,1.884,-.162*shape.depth),A=batch(arm);arms.push(arm)
   A(hide,0,-.012,0,.534*shape.arm,.492*shape.arm,.588*shape.arm,0,s*.462,0,M.muscle,hideMaterial)
   A(hide,s*.132,-.23,.062,.35*shape.arm,.64,.395*shape.arm,0,s*.5,-.16,M.muscle,hideMaterial)
   A(fur,s*.099,-.216,.181,.267,.521,.233,0,s*.49,-.25,M.muscle,hideMaterial)
   A(hide,s*.156,-.316,-.042,.298,.443,.244,0,s*.46,-.12,M.muscle,hideMaterial)
   A(k===3?'#6c635f':c,s*.186,-.34,.047,.345,.051,.374,0,s*.41,-.08,round,k===3?leather:rune)
   if(k===5){
    for(let j=0;j<4;j++){
     const x=s*(.012+.085*j),y=.082-.11*j,d=.806-.084*j
     A(j%2?'#36495d':'#566b7d',x,y,0,d,.42-.049*j,d,0,.31*s,0,M.pad,armor)
     A('#f4bb61',x,y-.044,0,d+.013,.37-.043*j,d+.012,0,.31*s,0,M.pad,silver)
     for(let side of [-1,1])A(gold,x+s*.082,y-.061,side*d*.47,.053,.053,.052,0,0,0,orb,silver)
    }
   }
   mark(A,s*.033,s)
   let fore=bone(arm,s*(k===6?.186:.251),-.491,.094),F=batch(fore);elbows.push(fore)
   F(fur,0,0,0,.29,.289,.322,0,0,0,M.skull,hair)
   F(hide,s*.065,-.217,-.033,.336*shape.arm,.526,.361*shape.arm,0,s*.24,.133,M.gauntlet,hideMaterial)
   F(dark,s*.109,-.314,-.049,.315,.289,.333,0,s*.24,.12,M.gauntlet,armor)
   F(fur,s*.161,-.109,.042,.21,k===6?.213:.623,.2,0,-s*.31,.29,M.fang,hideMaterial)
   F('#c1a885',s*.109,-.422,-.069,.24,.046,.256,0,s*.21,.11,round,silver)
   if(k===5){
    F('#902632',s*.079,-.206,-.026,.424,.378,.464,0,s*.23,.12,M.gauntlet,leather)
    for(let j=0;j<3;j++)F(gold,s*(.048+j*.031),-.091-j*.135,-.022-j*.018,.439-j*.049,.049,.47-j*.048,0,s*.23,.12,round,silver)
   }
   const edge=talons[p.claw].color
   const wrist=bone(fore,s*.099,-.46,-.08),palm=batch(wrist)
   wrists.push(wrist)
   palm(fur,0,-.085,-.024,.276,.321,.27,0,-s*.141,.259,M.skull,hair)
   for(let j=-1;j<=1;j++){
    const chain=phalanx(wrist,s*j*.089,-.147,-.046-j*.04),{joint,knuckle,middle}=chain
    const digit=batch(group(joint,0,.116,.032)),len=talons[p.claw].length+(j===0?.079:0)
    const pad=batch(knuckle),tip=batch(middle)
    pad(fur,0,-.022,-.007,.119,.134,.139,0,-s*.11,.28,M.limb,hair);pad.end()
    tip(fur,0,-.038,-.009,.106,.116,.123,0,-s*.09,.23,M.limb,hair);tip.end()
    const angle=Math.PI-s*(.08+j*.12),dx=s*(-.008+j*.021)
    const centerY=-.135-len*.4
    digit(Forge.talonTint[p.claw],dx,centerY,-.065,.108,len,.118,s*.19,angle,.38,Forge.claws[p.claw],blade)
    if(p.claw)digit(edge,dx,centerY,-.04,.027,len*.976,.066,s*.19,angle,.38,M.fang,rune)
    if(p.claw===3){
     digit('#c7edff',dx,centerY+.051,.017,.046,.268,.065,0,s*2.65,.38,Forge.blade,blade)
     digit(edge,dx+s*.036,centerY-.068,-.031,.041,.214,.059,0,s*3.48,.36,M.blade,rune)
    }else if(p.claw===4){
     digit('#7f1932',dx,centerY+.049,.013,.092,.35,.104,0,angle,.74,Forge.fang,blade)
     digit(edge,dx,-.102,.025,.078,.122,.115,0,.06,.13,M.crystal,rune)
    }else if(p.claw===5){
     digit(['#54faff','#be8fff','#ff3b83'][j+1],dx,-.119,.064,.089,.228,.12,0,s*j*.22,.44,Forge.gem,blade)
    }
    if(p.claw===6)for(let n=0;n<3;n++)digit(n===1?'#ffcf61':'#ae3014',dx+s*(.026+n*.015),centerY+.116*n,-.019,.039,.218-.024*n,.062,s*.39,angle+s*.37,.46,M.fang,n===1?rune:blade)
    if(p.claw===7)for(let n=0;n<2;n++)digit(n?'#bbfff3':edge,dx-s*(.06+.03*n),centerY+.07*n,-.038,.058,.34-n*.06,.067,s*.23,angle-s*.42,.55,M.blade,n?blade:rune)
    if(p.claw===8)for(let n=0;n<3;n++)digit(n===1?'#344121':edge,dx,centerY+.116*n,.006,.073,.111,.081,0,n*.31,.44,M.crystal,n===1?armor:rune)
    const end=new T.Vector3(0,.61*len,.118*1.2).applyEuler(new T.Euler(.38,s*.19,angle)).add(new T.Vector3(dx,centerY,-.065))
    end.y+=.116;end.z+=.032
    fingers.push({...chain,end,base:new T.Vector3(0,-.004,.032),s,j})
    digit.end()
   }
   const thumb=bone(wrist,-s*.068,-.051,.04),grip=batch(thumb)
   joints.thumbs.push(thumb)
   grip(fur,-s*.046,-.056,.001,.13,.201,.149,0,-s*.85,0,M.limb,hair)
   grip(fur,-s*.083,-.062,.012,.108,.105,.119,0,-s*.63,0,M.skull,hair)
   grip(Forge.talonTint[p.claw],-s*.099,-.119,-.026,.061,.178,.073,s*.48,Math.PI+s*.56,.24,Forge.claws[p.claw],blade);grip.end()
   arm.rotation.order='YXZ';A.end();F.end();palm.end()
  }
  linkArms(joints)
  bindBody=skinRig(joints,k)
  const source=hides[p.ink]||back,body=source.clone()
  body.userData.power=power
  body.map=relicMap
  body.onBeforeCompile=function(shader,renderer){
   source.onBeforeCompile.call(this,shader,renderer)
   shader.uniforms.peltStart={value:new T.Vector2(.004+coatIndex*.25,.504)}
   shader.fragmentShader='uniform vec2 peltStart;\n'+shader.fragmentShader.replace('#include <map_fragment>',
    'diffuseColor*=texture2D(map,peltStart+.242*vMapUv);')
  }
  body.customProgramCacheKey=()=>p.ink>=0?'tattooed-wolf':'wild-wolf'
  body.color.set(hide)
  if(!look)body.color.lerp(new T.Color(1,1,1),k>=12?.91:.31)
  if(k===1)body.emissive.setRGB(.012,.018,.028)
  if(look)insignia(root,torso,look,body)
  const mesh=bindBody(M.beast,body)
  mesh.castShadow=true;mesh.userData.dynamicMaterial=true
  }
  if(look)for(const pin of joints.ears)pin.scale.y=[.69,1,1.36][look.ears]
  jaw=joints.jaw
  fan=clawFan(root,joints,blade,p.claw,toes)
 }else{
  const headId=p.outfit==null?k:lookFace(p.outfit)
  const dye=p.costume?fabricPaint(root,p.costume,k):null
  const fabric=i=>{
   const base=i>=6?kinMaterial:i>=3?legendMaterial:operatorMaterial
   return dye?dye.paint(base):base
  }
  operatorRig(joints,k,fabric(k),headId,fabric(headId),unarmed)
  const plates=unarmed?[]:p.plates
  head.position.y=-neck.position.y
  const size=breadth(k),accent=['#dca34e','#e24138','#69d8e4','#5ccccc','#ffb841','#cf163b'][k]??types[[5,7,8,9,10,11,12,13,14,15][k-6]].color
  if(plates?.[0]){
   face('#fff8e6',0,1.94,-.004,1.04,1.02,1.05,0,0,0,Forge.armorParts[0],forged)
   face(accent,0,2.104,-.108,.038,.057,.034,0,0,.12,gem,rune)
  }
  if(plates?.[1]){
   b('#fffaf1',0,1.398,0,size,1.015,1+(size-1)*.58,0,0,0,Forge.armorParts[1],dye?dye.paint(forged,true):forged)
   for(const s of [-1,1])b('#f1d7af',s*.194*size,1.569,-.092,.131,.052,.166,0,s*.37,.12,M.pad,silver)
  }
  for(let i=0;i<2;i++){
   const s=i?1:-1,A=batch(arms[i]),L=batch(knees[i])
   if(plates?.[2]){
    L('#f0f4ff',0,-.065,-.01,size,.99,1.03,0,0,-.07,Forge.armorParts[2],forged)
   }
   if(plates?.[1]){
    A('#ffe6c7',0,-.015,0,1.2*size,.58,1.25*size,0,0,0,Forge.armorParts[2],forged)
    const cuff=batch(elbows[i])
    cuff('#f3d8ad',0,-.163,-.048,size,.91,size,0,0,.281,Forge.armorParts[3],forged);cuff.end()
   }
   A.end();L.end()
  }
  if(!unarmed&&!emptyHands){
   joints.toolSide=leftHand?0:1
   const wrist=wrists[joints.toolSide]
   const tool=group(wrist);tool.name="held-tool"
   tool.scale.set(.8,.85,.79)
   tool.position.set(-.008,.29,.075)
   if(p.slot===1){
    const turn=(leftHand?-1:1)*1.37
    tool.position.set(-.008-.77*.8*Math.sin(turn),.29-.77*.8*(1-Math.cos(turn)),.075)
    tool.rotation.z=turn
   }
   tool.position.sub(wrist.position)
   const A=batch(tool)
   let pick=p.slot===1,color=pick?'#60efff':'#ff952b'
   A('#efe4da',0,-.77,-.51,.096,pick?1.37:.674,.096,0,0,-Math.PI/2,round,leather)
   if(pick){
    // Two curved ends mounted perpendicular to the shaft.
    for(let d of [-1,1]){
     A('#bfe7ff',d*.328,-.77,-1.11,.18,.586,.24,0,-d*1.571,0,Forge.pick,forged)
     A(color,d*.335,-.765,-1.1,.193,.6,.092,0,-d*1.571,0,M.hook,rune)
    }
    A('#8c6340',0,-.77,-1.11,.226,.25,.24,0,0,0,M.pad,armor)
    A(color,0,-.68,-1.12,.134,.154,.123,0,.74,0,gem,rune)
   }else{
    A(gold,0,-.77,-.51,.125,.599,.116,0,0,0,M.hilt,silver)
    A('#fff1cc',0,-.77,-1.16,.138,1.392,.325,0,0,-Math.PI/2,Forge.blade,forged)
    A(color,0,-.77,-1.15,.142,1.297,.047,0,0,-Math.PI/2,M.blade,rune)
   }
   A(gold,0,-.77,-.21,.129,.033,.128,0,0,-Math.PI/2,round)
   A.end()
  }
 }
 b.end();face.end()
 const flexDigits=wolf&&!exportRig?groupDigits(joints):null
 const anatomy=wolf?bodyMotion(joints,k):null
 const blendPose=wolf?transitions(joints):null
  const groom=wolf&&!exportRig&&k!==4&&k!==6?coat(root,torso,arms,head,p,bindBody,look):null
 let shadow=new T.Mesh(shadeGeo,shadeMat)
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.088;root.add(shadow)
  const tag=self&&!ownTag?null:nameplate(root,wolf?(k===4?3.31:3.61):2.94,self),marker=tag?.sprite
 root.position.set(p.x,p.y,p.z)
 // The first-person copies use the same bind-space pigments as the full arms.
 const paint=(wolf?p.design:p.costume)?.slice(134)
 if(!exportRig&&(editable||paint))bodyPaint(root,pivot,wolf,paint||'')
 let hands=viewModel&&self&&!unarmed&&!emptyHands?group(root):null
 if(hands){
  hands.userData.skipMirror=true
  for(let [i,a] of arms.entries()){
   if(!wolf&&!i)continue
   if(!wolf){if(p.slot===1)firstPick(hands);else itemModel(hands,6);continue}
   let h=elbows[i].clone()
   hands.add(h);h.position.set(i?.427:-.427,.43,wolf?.033:-.14)
  }
 }
 const mirror=wolf&&hands?mirrorHands(elbows,hands):null
 const fpWrists=mirror?wrists.map(w=>hands.getObjectByName(w.name)):[]
 const fpTips=mirror?fingers.map(f=>hands.getObjectByName(f.joint.name)):[]
 if(hands)hands.traverse(o=>{o.layers.set(1);o.castShadow=false})
 const injury=wolf&&k!==4&&gore&&!exportRig&&viewModel&&scene.userData.sky?liveArms(joints,hands):null
 if(injury)injury(missing)
 else if(missing){
  const i=missing>0?1:0
  tear(joints,p,i)
  elbows[i].visible=false
  if(!wolf)elbows[i].scale.setScalar(.0001)
  else if(hands)hands.children[i].visible=false
 }
 let trail,updateCuts
 const spell=wolf?enchanted(root,hands,joints,p.claw):null
 const effects=wolf?aura(root,k,c,wrists[1]):null
 const held=pivot.getObjectByName("held-tool")
 const casters=!exportRig&&scene.userData.sky?lightActor(root,pivot,hands):null
 let tint,hitAt=-Infinity
 return {root,marker,casters,wallName:tag?.wallName,roll,joints,flexDigits,
  impact(t){hitAt=t},
  paw(i,first){
   if(wolf){
    const n=i*3+1,digit=fingers[n]
    return (first&&fpTips[n]||digit.joint).localToWorld(digit.end.clone())
   }
   const side=i?1:-1,arm=first&&hands?hands.children[i]:elbows[i]
   return arm.localToWorld(new T.Vector3(side*.092,-1.09,-.274))
  },update(p,t,dt,first,tracked,hideFur=false,floorAt=null){
  injury?.(p.maimed)
  const heat=p.dead||p.veil?0:1-T.MathUtils.smoothstep(t-hitAt,.045,.215)
  if(heat&&!tint)tint=hitTint(pivot)
  if(tint)tint(heat)
  if(wolf&&k!==4&&gore&&!exportRig){
   if((p.cuts||casters)&&!updateCuts&&!root.userData.releaseVeil)updateCuts=paintCuts({head,jaw,pivot,torso})
   updateCuts?.(p.cuts,!root.userData.releaseVeil)
  }
  const move=wolf&&gesture(p)
  howlGlow.value=roarPulse(p.roar)
  power.value=.14+.46*(p.charge??100)/100+3.35*howlGlow.value

  effects?.(p,t,first)
  if(marker){if(tracked&&tag.wallName)tag.wallName.visible=false;marker.material.depthTest=!tracked;marker.renderOrder=tracked?8:0}
  root.visible=!p.dead;root.rotation.y=p.roll?-p.rollYaw:p.climb?-p.wallYaw:-p.yaw
  const pos=root.userData.sample??=new T.Vector3()
  root.position.lerp(pos.set(p.x,p.y,p.z),self||root.position.distanceToSquared(pos)>25?1:1-Math.exp(-18*dt))
  const u=p.swing&&wolf?Math.max(0,1-p.swing/.36):0,sideHit=p.hand||1
  const hit=strike(u)
  low=T.MathUtils.damp(low,p.gallop?1:0,p.gallop?16:24,dt)
  if(p.shot||p.slam||p.swing||p.launch||p.dive||p.climb||p.roar||p.landing)low=0
  let walk=p.run?Math.sin(t*12):0,sw=Math.sin(Math.PI*Math.min(1,p.swing/(wolf||p.slot?.36:.315)))
  roll.rotation.set(0,0,0);roll.position.y=1
  pivot.position.set(0,-1,0)
  pivot.rotation.set(0,wolf?sideHit*hit.twist:sw*.41,0)
  if(wolf){
   pivot.position.y+=.009*Math.sin(3*t)+.012*Math.abs(walk)
   pivot.rotation.x=-.025-.055*Math.abs(walk)
   arms.forEach((a,i)=>{
    const side=i?1:-1,striking=side===sideHit
    a.rotation.set(.04-side*walk*.02+(striking?hit.lift:sw*.24),striking?side*hit.sweep:0,side*(.137+(striking?sw*.19:0)))
    elbows[i].rotation.set(-.059+.045*Math.cos(t*3)+(striking?sw*.32:0),striking?side*sw*.31:0,0)
    legs[i].rotation.x=side*walk*.64
    knees[i].rotation.x=-Math.max(0,side*walk)*.69
   })
   animate(p,t,dt,first,low)
  }else{
   spine.rotation.set(0,0,0)
   for(let i=0;i<2;i++){
    const side=i?1:-1
    arms[i].rotation.set(-.16,-side*.055,side*.108,'YXZ')
    elbows[i].rotation.set(.225,0,0)
   }
  }
  if(!wolf&&!unarmed&&p.slot===1){
   const main=leftHand?0:1,side=leftHand?-1:1
   const {wind,impact}=pickBeat(p)
   arms[main].rotation.set(.64+1.02*wind-.54*impact-.43*p.pitch,side*(-.2+.42*impact),side*(.2+.24*wind),'YXZ')
   elbows[main].rotation.x=.3+.47*wind-.22*impact
   spine.rotation.x-=.18*impact
  }else if(!wolf&&!unarmed&&!p.slot){
   const {lift,sweep,drop,flow}=swordBeat(p)
   const main=leftHand?0:1,dir=leftHand?-1:1,arm=arms[main]
   spine.rotation.y+=dir*(.58*sweep-.21*lift)
   spine.rotation.x-=.29*drop
   pivot.position.z-=.092*drop
   pivot.position.y-=.037*drop
   arm.rotation.set(.29+1.27*lift-.42*drop-.54*p.pitch,dir*(-.29+1.54*sweep-.31*lift),dir*(.168+.44*lift),'YXZ')
   elbows[main].rotation.x=.45+.36*lift-.25*flow
   arms[1-main].rotation.x+=.5*drop-.36*lift
  }
  if(!wolf){
   animate(p,t,dt,first,0,hideFur?null:floorAt)
   walk=root.userData.stride*Math.cos(root.userData.phase-.52)
  }
  if(groom)groom(p,dt,first||hideFur)
  if(wolf){
   const nod=neck.rotation.x
   poseRunner(joints,t,low,k)
   if(low>=.0001)neck.rotation.x+=nod*(1-low)
   poseMoves(joints,roll,p,t)
   if(move)castBody(joints,move)
   silhouette?.(p,t)
   if(!p.dead&&!p.shot&&!p.dive&&!p.roll&&!p.climb&&!p.roar&&!p.launch&&!p.aimIce&&!p.castIce&&!p.gallop&&!p.slam){
    const hurt=p.hp==null?0:1-T.MathUtils.smoothstep(p.hp/maxHp(p),.1,.43)
    spine.rotation.x-=hurt*(.197+.064*Math.sin(t*5.49))
    neck.rotation.x+=hurt*.093;arms[0].rotation.z-=hurt*.16;elbows[0].rotation.x+=hurt*.64
   }
   if(k!==4){
    const stand=p.shot||p.climb?0:p.dive?.25:p.launch?.38:1-low
    pivot.position.y+=plan.lift*stand
    const bark=p.roar?howlGlow.value:p.howl?Math.sin(Math.PI*p.howl/healTime):0
    if(jaw)jaw.rotation.x=-.051-.49*bark-.14*low-.122*sw-.026*Math.sin(t*(p.run?13:3))
   }
   anatomy(p,t,dt,low,hideFur)
   blendPose(p,dt)
   if(!first&&!hideFur)anatomy.contact(p,dt,floorAt)
   handMotion(joints,p,t)
   fan(p,dt,first,t)
   if(p.swing){
    const a=clawStroke(p,u)
    for(const {joint,s,j} of fingers)if(s===sideHit){
     joint.rotation.z+=j*.145*a.open
     joint.rotation.x+=.081*a.open-.12*a.reach
    }
   }
   flexDigits?.()
   if(first)mirror?.()
   guardPose?.(p)
   sweep(u,sideHit,first,p.pitch,p.combo===3,t)
  }
  if(!p.vy&&!p.shot&&!p.roll&&!p.launch&&!p.slam&&!p.dive&&!p.climb&&!p.gallop&&!p.landing&&!p.roar&&!p.howl&&!p.shield){
   if(p.legHit){
    const s=p.legHit,i=s>0?1:0
    const load=(.5+.5*s*Math.sin(root.userData.phase))*root.userData.stride
    pivot.rotation.z+=s*(.067+.118*load)
    pivot.position.x-=s*(.042+.068*load)
    pivot.position.y-=.089*load
    spine.rotation.z+=s*(.052+.055*load)
    legs[i].rotation.x=legs[i].rotation.x*.71+.15
    legs[i].rotation.z+=s*.18
    legs[i].rotation.y-=s*.29
    knees[i].rotation.x-=.26+.19*load
    if(ankles[i])ankles[i].rotation.z=-s*.13
   }
   if(p.armHit&&!p.swing&&!p.aimIce&&!p.castIce){
    const i=p.armHit>0?1:0
    arms[i].rotation.x*=.43
    arms[i].rotation.z+=.14*p.armHit
    elbows[i].rotation.x+=.49
   }
  }
  // React in local space so side hits lean the torso without rotating the aim.
  let flinch=0
  if(p.skid>0&&!p.dead&&!p.shot&&!p.dive&&!p.slam&&!p.climb&&!p.anchor){
   const force=Math.hypot(p.kx,p.kz)
   if(force>.01){
    const u=1-Math.min(1,p.skid/skidSeconds),s=Math.sin(p.yaw),c=Math.cos(p.yaw)
    const back=(c*p.kz-s*p.kx)/force,side=(c*p.kx+s*p.kz)/force
    flinch=Math.sin(Math.PI*Math.sqrt(u))
    spine.rotation.x+=(wolf?.18:.27)*back*flinch
    if(!wolf)neck.rotation.x+=.12*back*flinch
    spine.rotation.z-=.17*side*flinch
    for(let i=0;i<2;i++){
     legs[i].rotation.x+=(i?.21:-.07)*back*flinch
     knees[i].rotation.x-=(i?.34:.18)*flinch
     elbows[i].rotation.x+=.19*flinch
    }
   }
  }
  if(held&&!p.dead)held.visible=!p.dance
  if(p.dance&&!p.dead)perform(joints,p.dance.id,Math.max(0,t-(this.danceStart??0)),wolf)
  if(hands){
   const draw=p.swap>.57?T.MathUtils.smoothstep(p.swap,.57,1):0
   const sway=wolf?(p.run?.025*Math.sin(t*(p.sprint?14:10.7)):0):.024*walk
   const browsing=p.y>=terrace&&(insideVault(p.x,p.z)||atDoor(p.x,p.z))&&!p.swing
   lowered=T.MathUtils.damp(lowered,browsing?1:0,browsing?10:20,dt)
   const yawStep=(p.yaw-lastYaw)||0,pitchStep=(p.pitch-lastPitch)||0
   lastYaw=p.yaw;lastPitch=p.pitch
   trailYaw=first?T.MathUtils.clamp(trailYaw*Math.exp(-12*dt)+Math.sin(yawStep)*.29,-.084,.084):0
   trailPitch=first?T.MathUtils.clamp(trailPitch*Math.exp(-13*dt)+pitchStep*.32,-.067,.067):0
   hands.visible=first;hands.position.set(.74*sway-.27*trailYaw,eyeHeight(p)-.22*draw+.55*sway+.21*trailPitch,0)
   hands.rotation.set(-p.pitch-.46*draw+trailPitch,.36*draw+trailYaw,.52*draw+sway-.41*trailYaw)
   const cut=wolf&&p.swing?clawStroke(p,u):null
   if(!wolf)hands.position.y-=.023*root.userData.stride*Math.cos(2*root.userData.phase-1.4)
   hands.children.forEach((h,j)=>{
    h.rotation.x=.51+sw*.64+.03*walk-.28*(p.howl?1:0)
    h.rotation.y=.044+sw*.27;h.rotation.z=.53
    h.position.x=.098;h.position.y=-.016+.016*walk;h.position.z=-.23
    if(!wolf&&p.slot===0){
     const {lift,sweep,drop,flow}=swordBeat(p)
     h.rotation.set(-.37-1.02*drop+.29*lift,2.57+.46*sweep,-.035-.55*lift+.87*sweep+.04*walk,'ZXY')
     h.position.set(.46+.08*lift-.49*sweep,-.46+.17*lift+.104*drop+.014*walk,-.83-.27*flow-.105*drop)
    }
    if(!wolf&&p.slot===1){
     const {wind,impact}=pickBeat(p)
     h.rotation.set(-.22+.4*wind-.91*impact,.17-.13*impact,-.115-.23*wind+.37*impact+.025*walk,'ZXY')
     h.rotateY(Math.PI*.5)
     h.position.set(.495+.027*wind-.33*impact,-.415+.177*wind+.22*impact,-.87+.046*wind-.167*impact)
    }
    if(wolf){
     const side=j?1:-1,active=side===sideHit
     const breath=Math.sin(2.43*t+.37*side),a=active?cut:null
     const brace=active?0:sw
     h.scale.setScalar(.83)
     h.rotation.set(1.63+.048*side*walk+.013*breath+(a?.lift||0)+.19*(a?.up||0),side*(.52+(a?.yaw||0)+.27*(a?.across||0)-.095*brace),side*(.11+(a?.bank||0)+.035*walk),'YXZ')
     h.position.set(side*(.625-.74*(a?.across||0)+.011*breath+.035*brace),-.47+.019*side*walk+.009*breath+.61*(a?.up||0)-.038*brace,-.468+.039*brace+.22*(a?.open||0)-.28*(a?.reach||0))
     if(move)castHand(h,j,move)
     if(first&&fpWrists[j]){
      fpWrists[j].rotation.x-=.22+.105*(a?.open||0)
      fpWrists[j].rotation.z+=side*(.23+.23*(a?.bank||0))
     }
    }
    if(leftHand){h.position.x*=-1;h.rotation.y*=-1;h.rotation.z*=-1}
    h.position.y-=lowered*(wolf?.12:.195)+.042*flinch
    h.rotation.x+=.095*flinch
    if(!wolf){h.rotation.x-=lowered*.62;h.rotation.z-=lowered*.24}
   })
  }
  spell?.(p,t,first,hideFur)
  const visibleMove=move&&!hideFur&&move
  if(visibleMove&&!trail)trail=sigil(root,k,types[k].color)
  trail?.(visibleMove,this,first)
  pivot.visible=!first;shadow.visible=!p.climb&&p.vy===0
  tag?.update(p)
 }}
}

function pickBeat(p){
 const u=1-Math.min(1,(p.swing||0)/.36)
 const fall=T.MathUtils.smoothstep(u,.21,.54)
 return {wind:T.MathUtils.smoothstep(u,0,.22)*(1-fall),impact:fall*(1-T.MathUtils.smoothstep(u,.56,1))}
}
function swordBeat(p){
 const u=1-(p.swing||0)/.315
 const a=T.MathUtils.smoothstep(u,0,.18),b=T.MathUtils.smoothstep(u,.14,.51),out=1-T.MathUtils.smoothstep(u,.53,1)
 return {lift:(a-b)*out,sweep:(b-.16*a)*out,drop:b*out,flow:Math.sin(Math.PI*u)}
}
// Inventory, rewards and view model share their forged surfaces.
export function itemModel(parent,index,inkId=null,zone=0){
 if(index===7){firstPick(parent);return parent.children.at(-1)}
 const g=group(parent),add=batch(g),gold='#ffbf6e'
 if(index===6){
  add('#784935',0,-.06,0,.056,.38,.056,0,0,0,round,leather)
  for(let i=0;i<10;i++)add('#c28d63',0,-.2+i*.03,0,.06,.014,.06,0,0,.11,round,wood)
  add(gold,0,-.26,0,.1,.1,.1,0,0,0,gem,silver)
  for(let s of [-1,1]){
   add(gold,s*.09,.102,0,.218,.04,.062,0,s*.29,0,cube,silver)
   add('#d1ebff',s*.028,.47,0,.068,.76,.061,0,s*.064,0,Forge.blade,forged)
  }
  add('#789db4',0,.455,0,.052,.79,.069,0,0,0,M.blade,armor)
  add('#fff7de',0,.45,.036,.011,.725,.012,0,0,0,M.blade,lit)
  add(gold,0,.113,0,.118,.162,.105,0,0,0,M.pad,silver)
  add('#ff7634',0,.12,.061,.034,.048,.025,0,0,0,gem,lit)
 }else if(index>=27&&index<=29){
  const slot=index-27,scale=[2.19,1.47,1.99][slot]
  for(const s of slot===2?[-1,1]:[0])add('#ffffff',s*.225,0,0,scale,scale,scale,Math.PI-s*.18,s*.109,0,Forge.armorParts[slot],forged)
 }else if(index===22){
  add(gold,0,0,0,.66,.138,.66,0,0,Math.PI/2,round,silver)
  if(inkId!=null)g.add(medal(inkId,zone))
  else for(let s of [-1,1])for(let j=0;j<3;j++)add('#ffb13d',s*(.08+j*.038),-.07+j*.094,.091,.06,.26,.049,0,-s*.89,0,M.blade,lit)
 }else if(index>=40||index>=10&&index<=12){
  const n=index>=40?index-40:index-10,claw=talons[n]
  add('#46536c',0,-.19,0,.54,.35,.29,0,0,0,M.gauntlet,armor)
  for(let j=-1;j<=1;j++){
   add(gold,j*.16,-.09,.1,.098,.12,.09,0,0,0,M.pad,silver)
   if(n===3)for(let i=0;i<2;i++)add('#87c4ff',j*.156+.017,.138+i*.086,.158,.029,.143,.034,0,i?.59:-.53,0,M.blade,lit)
   if(n===4)add('#9b2c4c',j*.159-.032,.105,.149,.086,.32,.117,0,-j*.22+.23,-.2,M.fang,silver)
   if(n===5)add(['#00eeff','#ab73ff','#ff498d'][j+1],j*.159,-.105,.178,.083,.159,.079,0,-j*.22,0,M.crystal,lit)
   if(n===6)for(let i=0;i<3;i++)add(i===1?'#ffdc72':'#ff4219',j*.159-.056,.064+i*.079,.162,.067,.207,.08,0,.33,-.09,M.fang,lit)
   if(n===7)add('#befff4',j*.159+.064,.099,.138,.079,.337,.091,0,-.3,.08,Forge.blade,forged)
   if(n===8)for(let i=0;i<3;i++)add('#b7f84b',j*.16,.01+i*.073,.167,.07,.108,.071,0,i*.18,0,M.crystal,lit)
   add(n===5?['#00eeff','#ab73ff','#ff498d'][j+1]:claw.color,j*.159,.156,.07,.143,claw.length-.06*Math.abs(j),.148,0,-j*.17,-.09,Forge.claws[n],forged)
  }
 }else if(index===19){
  for(const s of [-1,1]){
   add('#ee3146',s*.11,.04,0,.31,.5,.29,0,-s*.66,0,orb,silver)
   add('#ff5961',s*.11,.095,.02,.286,.25,.28,0,0,0,orb,rune)
  }
  for(const a of [0,Math.PI/2])add('#ffe2a6',0,.065,.173,.047,.205,.04,0,a,0,cube,lit)
 }else if(index<17){
  for(let j=-1;j<=1;j++)add(ores[index-13],j*.154,.014,.02,.26,j?.49:.74,.29,0,-j*.39,0,M.crystal,silver)
 }else{
  for(let j=0;j<5;j++)add(gold,.15*Math.sin(j*4),-.19+j*.08,0,.46,.074,.46,0,0,0,round,silver)
  add(gold,0,.14,.22,.46,.066,.46,0,0,1.31,round,silver)
  add('#ffc847',0,.14,.267,.18,.25,.096,0,0,0,gem,lit)
 }
 add.end();g.traverse(o=>o.castShadow=false)
 return g
}
export function crate(parent,index){
 const body=group(parent),lid=group(body,0,.02,-.31),a=batch(body),l=batch(lid)
 const trim=index?'#bab6ed':'#ffbe5a',color=index?'#75448a':'#bb7343'
 a(color,0,-.19,0,1,.46,.65,0,0,0,cube,index?armor:wood)
 l(color,0,.13,.31,1.03,.28,.71,0,0,0,M.lid,index?armor:wood)
 for(let i of [-1,1]){
  a(trim,i*.34,-.196,0,.09,.5,.681,0,0,0,cube,silver)
  l(trim,i*.34,.13,.31,.11,.31,.746,0,0,0,M.lid,silver)
 }
 a(trim,0,-.014,0,1.04,.07,.694,0,0,0,cube,silver)
 l(trim,0,-.027,.69,.185,.22,.052,0,0,0,M.pad,silver)
 a(index?'#a371ff':'#ffcb56',0,.023,0,.88,.018,.56,0,0,0,cube,lit)
 a.end();l.end()
 return {body,lid}
}
