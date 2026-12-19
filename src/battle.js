import * as T from 'three'
import {sigil} from './sigils.js'
import {impactMarks} from './stains.js'
import {droplets} from './droplets.js'
import {extent,terrace} from './terrain.js'
import {lightActor} from './relief.js'
import {flames,previewElements} from './elements.js'
import {splatter,severedArm,scatter} from '../art/wounds.js'
import {hitFallen} from './fallen.js'
import {collapse} from './ragdoll.js'
import {impacts} from './impact.js'
import {impactsOnStone,lifeDrops} from './fracture.js'
import {character,clear} from './art.js'
import {divePlan,previewOrb,ground,maxHp,distance} from './world.js'
import {crystal,blade} from '../art/models.js'

const {PI,cos,sin}=Math
const up=new T.Vector3(0,0,1),spin=new T.Quaternion(),r=new T.Object3D()
const smooth=T.MathUtils.smoothstep
const frost=new T.MeshPhongMaterial({color:0x7ddafa,emissive:0x174e70,transparent:true,opacity:.35,depthWrite:false,shininess:120,specular:0xffffff,flatShading:true})
const edge=new T.LineBasicMaterial({color:0xc7faff,transparent:true,opacity:.38,depthWrite:false})
const shell=new T.IcosahedronGeometry(1,1)
const fracture=new T.EdgesGeometry(shell,5)
const cut=new T.MeshPhongMaterial({color:0xa41416,emissive:0x460505,shininess:68})
const splinter=new T.OctahedronGeometry(1)
function stain(){
 const tile=document.createElement('canvas');tile.width=tile.height=192
 const ctx=tile.getContext('2d')
 let s=971
 const rng=()=>((s=s*16807%2147483647)/2147483647)
 for(let i=0;i<102;i++){
  const a=rng()*PI*2,d=i<30?rng()*27:19+65*rng()
  ctx.fillStyle=i%5?'#701313':'#54100c'
  ctx.beginPath();ctx.ellipse(96+d*cos(a),96+d*sin(a),i<30?13+12*rng():1+rng()*6,i<30?9:1+rng()*3,a,0,PI*2);ctx.fill()
 }
 const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace
 return new T.MeshLambertMaterial({map,alphaTest:.41,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3})
}
// The server removes concealed players from rival snapshots. Only the player
// casting the skill needs to see this faint outline of their own body.
const ghost=new T.MeshPhongMaterial({transparent:true,depthWrite:true,color:0x594491,shininess:120,specular:0x93cecf})
ghost.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  float veilEdge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4);
  outgoingLight=vec3(.047,.058,.126)+veilEdge*vec3(.43,.23,.87);
  diffuseColor.a=.084+.49*veilEdge;
  #include <opaque_fragment>`)
}
function cloak(actor,active){
 const {root}=actor
 if(!active){root.userData.releaseVeil?.();return}
 if(root.userData.releaseVeil)return
 const visible=[]
 root.traverse(o=>{
  if(!o.isMesh)return
  visible.push([o,o.material,o.castShadow])
  o.castShadow=false;o.material=ghost
 })
 root.userData.releaseVeil=()=>{
  for(const [o,m,casts] of visible){o.material=m;o.castShadow=casts}
  delete root.userData.releaseVeil
 }
}
function actorDetails(actor,p,t,violent){
 const {root,joints}=actor
 if(!joints)return
 if(p.frost&&!actor.ice){
  const group=new T.Group();root.add(group)
  const crust=new T.Mesh(shell,frost)
  crust.scale.set(1.41,1.82,1.45);crust.position.set(0,1.33,-.18)
  crust.add(new T.LineSegments(fracture,edge));group.add(crust)
  const shards=new T.InstancedMesh(crystal,frost,12)
  for(let i=0;i<12;i++){
   const a=i*PI/6
   r.position.set(sin(a)*1.14,.47,cos(a)*1.14)
   r.rotation.set(.33*cos(a),a,-.36*sin(a));r.scale.set(.29,1.47+.51*sin(i*3.58),.28)
   r.updateMatrix();shards.setMatrixAt(i,r.matrix)
  }
  group.add(shards);actor.ice=group
 }
 if(actor.ice){
  actor.ice.visible=!!p.frost&&!p.dead
  if(p.frost){
   const v=smooth(2-p.frost,0,.17)*smooth(p.frost,0,.159)
   actor.ice.scale.set(.81+.19*v,v,.84+.16*v)
   actor.ice.rotation.y=.022*sin(t*11)
  }
 }
 for(const mode of ['burnCount','acid']){
  const active=p[mode]&&!p.dead
  if(!active){if(actor[mode])actor[mode].mesh.visible=false;continue}
  const fire=actor[mode]??=flames(joints.spine,9,mode==='acid')
  for(let i=0;i<9;i++){
   const angle=i*2.4+t*.54
   fire.point(i,.457*sin(angle),.31+.26*sin(i*2.39)+.11*sin(t*5+i),.32*cos(angle),.51+.163*sin(i*3.6+t*7))
  }
  fire.draw(t)
 }
 const injury=violent?p.hp/maxHp(p):1
 if(injury<.82&&!(p.kind===4&&p.wolf)&&!actor.wounds){
  actor.wounds=[]
  for(let i=0;i<5;i++){
   const arm=i<2?joints.arms[i]:i===2?joints.spine:joints.legs[i-3]
   const streaks=new T.InstancedMesh(blade,cut,6)
   for(let s=0;s<3;s++)for(const side of [-1,1]){
    r.position.set((i===2?.19:.078)*(i===0?-1:1)+s*.043,i===2?.625:-.095,
     i===2?(side>0?.29:-.45):side*(p.wolf?.264:.186))
    if(i>=3)r.position.set((i===3?-1:1)*.048+s*.029,-.21,side*(p.wolf?.178:.105))
    r.rotation.set(i===2?.28:0,.03,.64)
    r.scale.set(.042,(p.wolf?.33:.215)-s*.033,.046)
    r.updateMatrix();streaks.setMatrixAt(s*2+(side>0?1:0),r.matrix)
   }
   arm.add(streaks);actor.wounds.push(streaks)
  }
 }
 actor.wounds?.forEach((mesh,i)=>{
  mesh.visible=violent&&!(p.wolf&&p.cuts&&i<3)&&(i>=3?p.legHit===(i===3?-1:1):i<2&&p.armHit?p.armHit===(i===0?-1:1):injury<.82-i*.24)
 })
}

export function battle(scene,enabled=()=>true){
 let violent=enabled()
 const fluid=droplets(scene,ground)
 const flash=impacts(scene),stone=impactsOnStone(scene),life=lifeDrops(scene)
 const severed=[],bursts=[],corpses=new Map(),links=[]
 const blood=splatter(),scorch=stain()
 const stains=impactMarks(scene,[blood,scorch]),stamp=new T.Object3D()
 scorch.color.setHex(0x523e39)
 const trail=new T.BufferGeometry(),positions=new T.Float32BufferAttribute(new Float32Array(54*3),3)
 const lengths=new T.Float32BufferAttribute(new Float32Array(54),1)
 trail.setAttribute('position',positions);trail.setAttribute('lineDistance',lengths)
 const line=new T.Line(trail,new T.LineDashedMaterial({dashSize:.35,gapSize:.29,transparent:true,opacity:.85,depthWrite:false}))
 line.frustumCulled=false
 const reticle=new T.Group()
 const ring=new T.Mesh(new T.RingGeometry(.385,.43,40),new T.MeshBasicMaterial({side:T.DoubleSide,depthTest:false,transparent:true,opacity:.97,depthWrite:false}))
 ring.renderOrder=10;reticle.add(ring)
 const dot=new T.Mesh(new T.CircleGeometry(.077,12),ring.material);dot.renderOrder=11;reticle.add(dot)
 const palm=new T.Vector3()
 const drops=new T.InstancedMesh(splinter,new T.MeshBasicMaterial(),410)
 drops.frustumCulled=false;drops.count=0
 drops.setColorAt(0,new T.Color())
 const points=[]
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,x=Math.cos(a),z=Math.sin(a)
  for(const [r,s] of [[0,0],[.13,0],[0,.13],[.24,-.19],[.47,0],[.28,0],[.28,0],[.47,0],[.24,.19]])
   points.push(x*r-z*s,0,z*r+x*s)
 }
 const landingGeo=new T.BufferGeometry()
 landingGeo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const mark=new T.Mesh(landingGeo,new T.MeshBasicMaterial({color:0xffd169,side:T.DoubleSide,transparent:true,depthWrite:false,depthTest:false}))
 mark.visible=false;mark.renderOrder=9
 scene.add(line,reticle,drops,mark)
 const hitSamples=new T.Group()
 hitSamples.visible=false;hitSamples.userData.preload=true
 hitSamples.add(new T.InstancedMesh(blade,cut,1),new T.Mesh(shell,frost),new T.InstancedMesh(crystal,frost,1),new T.LineSegments(fracture,edge))
 scatter(hitSamples,4)
 lightActor(hitSamples,scatter(hitSamples,2))
 // Driver validation for the lit arm pieces happens at first submission,
 // even if the program was linked earlier. Submit both layouts on load.
 const samples=scene.userData.strikeSamples
 if(samples){
  for(const shape of [3,4]){
   scatter(samples,shape)
   lightActor(samples,scatter(samples,shape))
  }
 }
 scene.add(hitSamples)
 scene.userData.elementSamples=previewElements()
 // The same additive cast is used in first and third person.
 sigil(scene.userData.elementSamples,0,0xffffff)
 for(const effect of [drops,line,reticle,mark])effect.userData.preload=true
 line.visible=reticle.visible=false
 const arcs=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x6fffe7,transparent:true,opacity:.91}))
 const arcPos=new T.Float32BufferAttribute(new Float32Array(2048*3),3)
 arcs.geometry.setAttribute('position',arcPos);arcs.frustumCulled=false;arcs.visible=false;scene.add(arcs)
 function paint(x,y,z,n,size,mat=blood){
  const o=stamp
  o.position.set(x,y,z).addScaledVector(n,n.y?.028:.139)
  o.quaternion.setFromUnitVectors(up,n).multiply(spin.setFromAxisAngle(up,Math.random()*6))
  o.scale.set(size,size*(.65+Math.random()*.42),1)
  o.updateMatrix()
  stains.add(o.matrix,mat===scorch?1:0)
 }
 function burst(e,kind){
  if(kind==='hurt')return fluid.splash(e)
  bursts.push({kind,x:e.x,y:e.y,z:e.z,t:0})
  if(bursts.length>10)bursts.shift()
 }
 function event(w,e,own,actor){
  if(e.type==='land'&&e.slam)stone.play(w,e)
  if(e.type==='kill'&&own&&e.drop)life.play(e.drop)
  if(e.type==='magnet'){links.push({...e,age:0});return}
  if(e.type==='fire'||e.type==='ice'){
   burst(e,e.type);flash.play(e)
   const y=ground(w,e.x,e.z,e.y)
   if(e.type==='fire'&&Math.abs(e.y-y)<1)paint(e.x,y+.03,e.z,new T.Vector3(0,1,0),2.39,scorch)
  }
  if(e.type!=='hurt'||e.robot||!enabled())return
  if(e.lost&&actor&&actor.root.visible){
   const piece=severedArm(actor,e.lost)
   const a=e.yaw+e.lost*1.13
   piece.userData.skipMirror=piece.position.y<terrace-6
   scene.add(piece)
   severed.push({piece,age:0,start:piece.position.clone(),spin:piece.quaternion.clone(),a})
   if(severed.length>10)clear(severed.shift().piece)
  }
  burst(e,'hurt')
  const floor=ground(w,e.x,e.z,e.y)
  const spread=e.rupture?3:1,scale=e.rupture?1.4:Math.min(1.2,.65+e.n*.02)
  for(let i=-spread;i<=spread;i++){
   const a=e.yaw+i*.59,dx=sin(a),dz=cos(a)
   let last=0,previous=floor,blocked=false
   for(let d=.06;d<(e.rupture?3.75:2.9);d+=.075){
    const x=e.x+dx*d,z=e.z+dz*d,h=e.y+(e.hitY??1.32)-.136*d*d
    const current=ground(w,x,z,h)
    const boundary=Math.abs(x)>=extent||Math.abs(z)>=extent
    if(current>h||boundary){
     // A descending droplet reaching the floor is not a vertical wall.
     if(!boundary&&current-previous<.26)break
     blocked=true
     const axisX=Math.abs(x)>=extent||Math.abs(z)<extent&&ground(w,x,z-dz*.064,h)>h
     const n=new T.Vector3(axisX?-Math.sign(dx):0,0,axisX?0:-Math.sign(dz))
     const diameter=Math.min((1.58+i*.11)*scale,Math.max(.22,2*(h-previous)))
     paint(e.x+last*dx,h,e.z+last*dz,n,diameter)
     break
    }
    last=d;previous=current
   }
   if(!blocked&&(i||e.rupture)&&e.y-floor<4){
    const run=(.65+.34*Math.abs(i)+.27*sin(i*9))*scale
    const x=e.x+dx*run,z=e.z+dz*run,h=ground(w,x,z,e.y)
    if(Math.abs(h-floor)<.5){
     const gx=ground(w,x-.09,z,e.y)-ground(w,x+.09,z,e.y)
     const gz=ground(w,x,z-.09,e.y)-ground(w,x,z+.09,e.y)
     if(Math.abs(gx)+Math.abs(gz)<.3)paint(x,h+.026,z,new T.Vector3(gx,.18,gz).normalize(),1.58*scale)
    }
   }
  }
 }
 // Build a few disposable wolf rigs during loading. Only the shell is
 // shared across time. Its cuts, physics, direction and equipment must
 // always come from the actual death event, including a remote one.
 const spareBodies=new Map()
 function bodyKey(q){return JSON.stringify([q.kind,q.claw,q.design,q.ink,q.marks])}
 function prepareBodies(players,local){
  for(const q of [local,...Object.values(players)]){
   if(spareBodies.size>=4)break
   if(!q?.wolf||q.dead||q.maimed)continue
   const key=bodyKey(q)
   if(spareBodies.has(key))continue
   const {kind,claw,design,ink,marks}=q
   const state={wolf:true,kind,claw,design,ink,marks:marks?.slice(),x:0,y:0,z:0,yaw:0}
   const actor=character(scene,state,true,{gore:violent,viewModel:false})
   actor.root.removeFromParent()
   spareBodies.set(key,actor)
  }
 }
 function falls(w,p,dt){
  for(const [id,actor] of corpses)if(!w.remains?.some(b=>b.id===id)){
   clear(actor.root);corpses.delete(id)
  }
  for(const b of w.remains||[]){
   const age=w.time-b.at
   if(age>=10||distance(p,b)>51){
    const old=corpses.get(b.id);if(old)old.root.visible=false
    continue
   }
   let actor=corpses.get(b.id)
   if(!actor){
    const state={...b,dead:0,hp:0,charge:0,pitch:0,vy:0,swing:0,swap:0,veil:0,roar:0,climb:0,hand:1,forward:0,strafe:0,landing:0}
    const key=state.wolf?bodyKey(state):null
    actor=spareBodies.get(key)
    if(actor){
     spareBodies.delete(key)
     scene.add(actor.root)
    }else actor=character(scene,state,true,{gore:violent,viewModel:false})
    actor.update(state,0,0,false,false,true)
    actor.fall=collapse(actor,violent?b:{...b,rupture:0,severed:false},(x,z)=>ground(w,x,z,b.base))
    // A body on the arena floor cannot cross the reflection plane. Avoid
    // compiling clipped variants of the whole rig when its owner respawns.
    actor.root.userData.skipMirror=Math.max(b.y,b.base)<terrace-6
    corpses.set(b.id,actor)
    actor.root.traverse(o=>{o.castShadow=false})
    if(violent&&!(b.kind===4&&b.wolf))paint(b.x,b.base+.053,b.z,new T.Vector3(0,1,0),b.rupture?3.84:2.8)
   }
   actor.root.visible=true
   actor.fall(age)
  }
 }
 const color=new T.Color()
 function update(w,p,models,cam,dt,yaw,pitch){
  if(violent!==enabled()){violent=enabled();reset()}
  for(const q of Object.values(w.players)){
   const actor=models[q.id]
   if(!actor)continue
   if(q.id===p.id)cloak(actor,q.wolf&&q.veil&&!q.dead)
   if(actor.root.visible)actorDetails(actor,q,w.time,violent)
  }
  for(let i=severed.length-1;i>=0;i--){
   const f=severed[i],{piece,start,spin,a}=f,t=f.age+=dt
   if(t>7){severed.splice(i,1);clear(piece);continue}
   if(f.rest)continue
   const u=Math.min(1,t/.68),dist=2.04*u
   const x=start.x+sin(a)*dist,z=start.z+cos(a)*dist
   const floor=ground(w,x,z,start.y)+.141
   const h=start.y+3.54*t-10*t*t
   piece.position.set(x,Math.max(floor,h),z)
   piece.quaternion.copy(spin).slerp(new T.Quaternion().setFromEuler(new T.Euler(1.55,a,0,'YXZ')),Math.min(1,t*2.6))
   piece.rotateY(4*PI*u)
   if(h<=floor)f.rest=true
  }
  falls(w,p,dt);flash.update(dt,cam);stone.update(dt);life.update(dt,p,cam)
  mark.visible=false
  if(p.launch&&p.kind!==4&&pitch>.25&&!p.dead){
   const spot=divePlan(w,p,yaw,pitch)
   mark.visible=spot.aimed
   mark.position.set(spot.x,spot.y+.065,spot.z)
   mark.scale.setScalar(Math.max(.7,cam.position.distanceTo(mark.position)*.084))
  }
  line.visible=reticle.visible=!!p.aimIce&&!p.dead
  if(line.visible){
   const target=previewOrb(w,p,yaw,pitch)
   const trace=target.trace
   let n=0
   const wrist=models[p.id]?.joints.wrists[1]
   if(wrist){
    wrist.localToWorld(palm.set(0,-.38,-.28))
    positions.setXYZ(n++,palm.x,palm.y,palm.z)
   }
   for(const o of trace)positions.setXYZ(n++,o.x,o.y,o.z)
   positions.setXYZ(n++,target.x,target.y,target.z)
   for(let i=1;i<n;i++)lengths.setX(i,lengths.getX(i-1)+Math.hypot(positions.getX(i)-positions.getX(i-1),positions.getY(i)-positions.getY(i-1),positions.getZ(i)-positions.getZ(i-1)))
   positions.needsUpdate=lengths.needsUpdate=true;trail.setDrawRange(0,n)
   line.material.color.set(target.element==='fire'?0xffb259:0x94f4ff)
   ring.material.color.set(target.hit?0xff5b39:line.material.color)
   line.material.dashSize=.31;line.material.gapSize=.21
   reticle.position.set(target.x,target.y,target.z);reticle.quaternion.copy(cam.quaternion)
   reticle.scale.setScalar(Math.max(.69,reticle.position.distanceTo(cam.position)*.053))
  }
  fluid.update(w,cam,dt)
  let count=0
  for(let i=bursts.length-1;i>=0;i--){
   const b=bursts[i],ice=b.kind==='ice',a=b.t+=dt,life=.67
   if(a>life){bursts.splice(i,1);continue}
   const f=a/life
   for(let j=0;j<41;j++){
    const phi=j*2.4,wave=sin(4.39*j)
    const ang=phi
    const radius=2.65*Math.pow(f,.76)*(.69+.31*wave)
    const size=(1-f)*(ice?.089:.048)*(.85+.41*cos(j*2))
    const dx=radius*sin(ang),dz=radius*cos(ang)
    r.position.set(b.x+dx,b.y+1.61*sin(phi*.69)*f+f*(1-f)*3.94-1.71*f*f,b.z+dz)
    r.rotation.set(phi+a*6,ang,a*7)
    r.scale.set(size,size*(ice?2.9:3.41),size)
    r.updateMatrix();drops.setMatrixAt(count,r.matrix)
    color.set(ice?(j%2?'#52ade6':'#dafaff'):(j%3===1?'#ff551d':j%2?'#ffcc63':'#ff8622'))
    drops.setColorAt(count++,color)
   }
  }
  drops.visible=count>0;drops.count=count
  if(count)drops.userData.skipMirror=bursts.every(b=>b.y<terrace-4)
  if(count){drops.instanceMatrix.needsUpdate=true;drops.instanceColor.needsUpdate=true}
  let n=0
  arcs.userData.skipMirror=true
  for(let i=links.length-1;i>=0;i--){
   const e=links[i],u=w.players[e.to],v=w.players[e.msg]
   if(!u||!v||(e.age+=dt)>.46){links.splice(i,1);continue}
   if(n>=1920)continue
   if(Math.max(u.y,v.y)>=terrace-4)arcs.userData.skipMirror=false
   for(const s of [-1,1])for(let j=0;j<24;j++)for(const k of [j,j+1]){
    const f=k/24,wave=sin(f*PI),a=19*f+e.age*14
    arcPos.setXYZ(n++,u.x+(v.x-u.x)*f+s*wave*.62*cos(a),u.y+1.57+(v.y-u.y)*f+s*wave*(.57*sin(a)+.15*cos(k*11)),u.z+(v.z-u.z)*f+s*wave*.62*sin(a))
   }
  }
  arcs.visible=!!n;arcs.geometry.setDrawRange(0,n);arcPos.needsUpdate=true
  stains.update(dt)
 }
 function reset(){
  for(const c of spareBodies.values())clear(c.root)
  spareBodies.clear()
  for(const c of corpses.values())clear(c.root)
  fluid.reset();flash.reset();stone.reset();life.reset()
  for(const f of severed)clear(f.piece)
  severed.length=0
  corpses.clear();stains.reset()
  bursts.length=links.length=0;mark.visible=drops.visible=line.visible=arcs.visible=reticle.visible=false
 }
 function contact(w,e){
  const hit=hitFallen(w,e,corpses,violent)
  if(hit?.blood)burst({...hit,hitY:0,n:6},'hurt')
  return hit
 }
 return {update,event,reset,contact,prepareBodies}
}
