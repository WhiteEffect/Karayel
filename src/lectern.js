import * as T from 'three'
import {stanzas,versePage} from './fieldguide.js'
import {creator,studio,release,rights} from './edition.js'
import {terrace} from './terrain.js'

// A small, emissive plaque above a flat projector. Draw the typography once.
const useLabel=()=>document.documentElement.classList.contains('touch')?'KULLAN':'SAĞ TIK'
export function lectern(scene,s,b,metal,light){
 const {x,z,tab,title,tint}=s
 const disc=new T.CylinderGeometry(.5,.5,1,32)
 b('#61432b',x,.025,z,.86,.044,.86,0,0,0,disc,metal)
 b(tint,x,.054,z,.69,.019,.69,0,0,0,disc,light)
 b('#21130c',x,.068,z,.595,.014,.595,0,0,0,disc,metal)
 b(tint,x,.08,z,.21,.023,.21,0,0,0,disc,light)
 if(tab==='anthem')return anthemPlaque(scene,x,z)
 const canvas=document.createElement('canvas')
 canvas.width=768;canvas.height=384
 const c=canvas.getContext('2d')
 const wash=c.createLinearGradient(0,0,0,310)
 wash.addColorStop(0,'#542d14ef');wash.addColorStop(1,'#120e0df0')
 c.fillStyle=wash;c.lineWidth=5;c.strokeStyle=tint
 c.beginPath()
 for(const [a,b] of [[38,112],[315,112],[384,43],[453,112],[730,112],[730,223],[691,262],[77,262],[38,223]])c.lineTo(a,b)
 c.closePath();c.fill();c.stroke()
 c.save();c.translate(384,78);c.rotate(Math.PI/4);c.fillStyle='#452717'
 c.fillRect(-48,-48,96,96);c.strokeRect(-48,-48,96,96);c.restore()
 c.textAlign='center';c.fillStyle='#fff1d3';c.font='53px Karayel, Georgia';c.fillText(title.toLocaleUpperCase('tr'),384,197,622)
 c.fillStyle=tint;c.font='33px Karayel, Arial';c.fillText(useLabel()+'   /   REHBER',384,243)
 {
  c.strokeStyle='#ffe7b8';c.lineWidth=4.5
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(384,65);c.quadraticCurveTo(384+13*side,55,384+26*side,60)
   c.lineTo(384+26*side,94);c.quadraticCurveTo(384+13*side,89,384,99);c.closePath();c.stroke()
  }
 }
 c.shadowBlur=16;c.shadowColor=tint;c.strokeStyle=tint
 for(let i=0;i<2;i++){
  c.globalAlpha=.88-i*.35;c.beginPath()
  c.moveTo(347,288+i*22);c.lineTo(384,303+i*22);c.lineTo(421,288+i*22);c.stroke()
 }
 if(tab==='news')issueCover(canvas)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const label=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,transparent:true,toneMapped:false}))
 if(tab==='news')label.renderOrder=50
 label.name='lectern-'+tab;label.position.set(x,terrace+(tab==='news'?1.66:1.32),z)
 label.scale.set(1.88,.94,1)
 label.userData={range:13,lectern:true,news:tab==='news',skipMirror:true}
 scene.add(label)
 const cone=new T.Mesh(new T.CylinderGeometry(.395,.055,.93,24,1,true),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{glow:{value:new T.Color(tint)}},
  vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v; uniform vec3 glow;void main(){float a=(1.-v.y)*(.15+.12*pow(abs(cos(25.1327*v.x)),8.));gl_FragColor=vec4(glow,a);}'
 }))
 cone.position.set(x,terrace+.54,z);cone.userData.skipMirror=true;scene.add(cone)
}

// Repaint only when the visitor turns a page.
function anthemPlaque(scene,x,z){
 const canvas=document.createElement('canvas')
 canvas.width=1280;canvas.height=1120
 const c=canvas.getContext('2d')
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 let page=-1
 function paint(){
 if(page===versePage)return
 page=versePage
 c.clearRect(0,0,1280,1120)
 const wash=c.createRadialGradient(640,30,40,640,480,820)
 wash.addColorStop(0,'#811521f5');wash.addColorStop(.55,'#350d15f5');wash.addColorStop(1,'#1b0c11eb')
 c.beginPath()
 for(const [a,b] of [[54,127],[462,127],[525,64],[755,64],[818,127],[1226,127],[1226,946],[1140,1032],[140,1032],[54,946]])c.lineTo(a,b)
 c.closePath()
 c.fillStyle=wash;c.fill()
 c.strokeStyle='#ffc68a';c.lineWidth=4;c.shadowBlur=16;c.shadowColor='#ff4661';c.stroke()
 c.shadowBlur=0
 for(let y=139;y<945;y+=6){c.fillStyle='#fdb9a407';c.fillRect(60,y,1160,1)}
 c.fillStyle='#ca142c';c.beginPath();c.arc(640,119,99,0,Math.PI*2);c.fill();c.stroke()
 function disc(x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
 }
 disc(622,119,59,'white');disc(637,119,47,'#ca142c')
 c.fillStyle='white';c.beginPath()
 for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?11:29;c.lineTo(686-r*Math.cos(a),119+r*Math.sin(a))}
 c.fill()
 c.textAlign='center'
 c.font='68px Karayel, Georgia';c.fillStyle='#ffdb9c';c.fillText('İSTİKLÂL MARŞI',640,303)
 c.fillStyle='#db975f';c.fillRect(240,333,800,3)
 c.fillStyle='#fff6de';c.font='bold 45px Georgia'
 const lines=stanzas.slice(page*2,page*2+2).flat()
 lines.forEach((line,i)=>c.fillText(line,640,396+i*(lines.length>8?53:59)+(i>=4?28:0),1090))
 c.fillStyle='#ffda96';c.font='italic 37px Georgia';c.fillText('Mehmet Âkif Ersoy',640,913)
 c.fillStyle='#fff6dd';c.font='bold 34px Arial';c.fillText('‹     '+(page*2+1)+' – '+(page*2+2)+'. KITA     ›         '+useLabel()+'   /   DİNLE',640,991)
 map.needsUpdate=true
 }
 paint()
 const plaque=new T.Mesh(new T.PlaneGeometry(4.76,4.165),new T.MeshBasicMaterial({
  map,transparent:true,depthWrite:false,toneMapped:false
 }))
 plaque.name='İstiklâl Marşı';plaque.position.set(x,terrace+2.56,z)
 plaque.rotation.y=Math.atan2(-x,-z);plaque.userData.skipMirror=true
 scene.add(plaque)
 const rays=new T.Mesh(new T.CylinderGeometry(.51,.053,.83,32,1,true),new T.MeshBasicMaterial({
  color:'#ff6262',transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false
 }))
 rays.position.set(x,terrace+.49,z);rays.userData.skipMirror=true;scene.add(rays)
 return paint
}

// The public notice is part of the shelter. It shares the same data as the in-game journal.
function issueCover(canvas){
 canvas.width=960;canvas.height=640
 const c=canvas.getContext('2d')
 c.textAlign='center'
 const path=(points,fill,edge,width=3)=>{
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.fillStyle=fill;c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
 }
 const wash=c.createLinearGradient(0,100,0,600)
 wash.addColorStop(0,'#522113fa');wash.addColorStop(.43,'#220f09fb');wash.addColorStop(1,'#120b09fb')
 const metal=c.createLinearGradient(0,0,960,0)
 for(const [stop,color] of [[0,'#b76739'],[.22,'#fff0ac'],[.5,'#e38d50'],[.78,'#fff0ac'],[1,'#b76739']])metal.addColorStop(stop,color)
 c.shadowColor='#ff7628';c.shadowBlur=20
 path([[40,160],[172,160],[227,105],[733,105],[788,160],[920,160],[920,485],[862,543],[580,543],[532,590],[428,590],[380,543],[98,543],[40,485]],wash,metal,7)
 c.shadowBlur=0
 path([[220,69],[740,69],[700,149],[260,149]],'#692811',metal,5)
 for(const side of [-1,1]){
  c.save();c.translate(480,0);c.scale(side,1)
  for(let i=0;i<3;i++)path([[302+i*35,89],[319+i*35,89],[278+i*35,140],[261+i*35,140]],metal)
  c.restore()
 }
 const line=(text,y,size,color)=>{c.fillStyle=color;c.font=size+'px Karayel, Georgia';c.fillText(text,480,y,828)}
 line('KARAYEL   /   v'+release.version,123,41,'#ffdf9c')
 line('GÜNCELLEME NOTLARI',239,72,'#fff3d2')
 c.fillStyle=metal;c.fillRect(126,269,708,3)
 line(release.title,342,51,'#ffc684')
 line('Yapımcı   '+creator+'     /     '+studio,406,40,'#ffe5ca')
 line('LİSANS    ·    '+rights,458,33,'#edbc93')
 path([[191,491],[769,491],[717,568],[243,568]],'#542012',metal,4)
 line(useLabel()+'    /    İNCELE',545,44,'#ffefbf')
}
