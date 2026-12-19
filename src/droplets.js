import * as T from 'three'

const {sin,cos,min,max}=Math
const ease=T.MathUtils.smoothstep
const up=new T.Vector3(0,1,0)

// A single batch of tapered fluid drops, aligned with the current velocity.
// The last part of the path fades out before the near plane can magnify it.
export function droplets(scene,surface){
 const geo=new T.SphereGeometry(1,8,6),vertices=geo.attributes.position
 for(let i=0;i<vertices.count;i++){
  const h=vertices.getY(i),taper=.88-.26*h
  vertices.setXYZ(i,vertices.getX(i)*taper,h,vertices.getZ(i)*taper)
 }
 geo.computeVertexNormals()
 const material=new T.MeshPhongMaterial({color:0xffffff,shininess:53,specular:0x643531,emissive:0x190103})
 const mesh=new T.InstancedMesh(geo,material,320)
 mesh.name='Kan damlaları';mesh.userData.preload=true
 // Precompile the same colour attribute used on impact.
 mesh.setColorAt(0,new T.Color());mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 mesh.count=0;mesh.frustumCulled=false;mesh.visible=false;mesh.userData.skipMirror=true
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const pool=[],node=new T.Object3D(),direction=new T.Vector3()
 const palette=['#710509','#92060d','#aa1116','#62030b'].map(x=>new T.Color(x))
 let write=0
 function splash(e){
  const force=e.rupture?1.25:.58+.43*min(1,e.n/32)
  let seed=37+(e.id||1)*173
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let j=0;j<Math.round(44*force);j++){
   const d=pool[write]??={}
   write=(write+1)%320
   // Most droplets rebound from the visible side of the struck surface.
   const yaw=(e.yaw||0)+Math.PI,back=j%5!==0
   const angle=yaw+(rnd()-.5)*(back?3.35:6.28),speed=(1.1+4.5*rnd())*force
   const gap=e.fallen?0:e.hitY>1.91?.59:.32
   d.x=e.x+gap*sin(yaw)+.18*(rnd()-.5);d.y=e.y+(e.hitY??1.27)+.14*(rnd()-.5);d.z=e.z+gap*cos(yaw)+.18*(rnd()-.5)
   d.vx=sin(angle)*speed;d.vy=5.7*rnd()-1.76;d.vz=cos(angle)*speed
   d.radius=(.009+.021*rnd()**2)*force;d.life=.39+.42*rnd()
   d.tone=palette[j%4]
  }
 }
 function update(w,cam,dt){
  let n=0
  for(const d of pool){
   if(d.life<=0)continue
   d.life-=dt
   d.vy-=17.6*dt
   d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt
   if(d.life<=0||d.y<surface(w,d.x,d.z,d.y)+.012){d.life=0;continue}
   node.position.set(d.x,d.y,d.z)
   const r=d.radius*ease(node.position.distanceToSquared(cam.position),.26,1.27)*ease(d.life,0,.17)
   if(r<.001)continue
   direction.set(-d.vx,-d.vy,-d.vz)
   const stretch=min(3.2,.97+direction.length()*.28)
   node.scale.set(r,r*stretch,r)
   node.quaternion.setFromUnitVectors(up,direction.normalize())
   node.updateMatrix()
   mesh.setMatrixAt(n,node.matrix);mesh.setColorAt(n++,d.tone)
  }
  mesh.visible=!!n;mesh.count=n
  if(n){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
 return {splash,update,reset(){pool.length=write=mesh.count=0;mesh.visible=false}}
}


// The close splashes are kept on a transparent layer below the crosshair.
// A heavy bead runs down, leaving a thinner, fading trail behind it.
export function lensDrops(canvas){
 const ctx=canvas?.getContext('2d'),list=[]
 // The shape and highlights are identical at every scale. Keep the vector
 // paths and colour stops, applying the live transform when the drop moves.
 let bead
 function shape(){
  const gel=ctx.createRadialGradient(.12,.22,.1,0,0,1.13)
  gel.addColorStop(0,'rgba(134,0,5,.68)');gel.addColorStop(.68,'#750206')
  gel.addColorStop(.9,'#390007');gel.addColorStop(1,'rgba(54,0,3,.42)')
  const outline=new Path2D(),glint=new Path2D(),rim=new Path2D()
  outline.moveTo(-.13,-1.12);outline.bezierCurveTo(.58,-1.01,1.04,-.48,.97,.27)
  outline.bezierCurveTo(.89,1.17,-.53,1.41,-.91,.41)
  outline.bezierCurveTo(-1.19,-.38,-.6,-1.02,-.13,-1.12)
  glint.moveTo(-.6,-.27);glint.quadraticCurveTo(-.53,-.63,-.21,-.79)
  rim.arc(.08,.07,.69,.45,1.38)
  return {gel,outline,glint,rim}
 }
 const reduced=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)')
 let clock=0,priming=false
 function splash(e,onSelf,side){
  if(!ctx)return
  let seed=(e.id+7)*127
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const n=onSelf?3:1
  for(let i=0;i<n;i++){
   const right=i===0?side>0:i===1?side<0:rnd()>.5
   const x=right?.77+.19*rnd():.04+.19*rnd(),y=.08+.57*rnd()
   for(let j=0;j<15;j++){
    const size=(j?.86+5.5*rnd()**3:7+8*rnd())*(onSelf?1:.75)
    const angle=rnd()*6.28,r=j?.116*rnd()**1.65:0
    list.push({x:x+r*cos(angle),y:y+r*1.44*sin(angle),size,t:0,life:.67+size*.107,flow:reduced?.matches?0:rnd()+.57,dx:6*rnd()-3,tilt:rnd()-.5,stretch:j%4===1?1.1+1.5*rnd():.25*rnd()})
   }
  }
  if(list.length>65)list.splice(0,list.length-65)
  clock=1/32
 }
 function reset(){
  if(!canvas)return
  list.length=0;canvas.hidden=true;priming=false
 }
 // Exercise the exact two gradients, curves and highlight strokes behind
 // the loading screen. Never put synthetic hits in the simulation or retain
 // their drops in the next frame, even if an actual hit arrives immediately.
 function prime(){
  if(!ctx||list.length||priming)return
  splash({id:1},true,1)
  for(const drop of list)drop.t=.57
  draw(0,true)
  list.length=0;priming=true
 }
 function draw(dt,enabled){
  if(priming){canvas.hidden=true;priming=false}
  if(!ctx||!list.length)return
  if(!enabled){reset();return}
  clock+=dt
  if(clock<1/32)return
  const ratio=innerWidth/innerHeight,w=min(1600,Math.round(900*ratio)),h=Math.round(w/ratio)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  canvas.hidden=false;ctx.clearRect(0,0,w,h)
  const {gel,outline,glint,rim}=bead??=shape()
  for(let i=list.length-1;i>=0;i--){
   const a=list[i],t=a.t+=min(clock,.1),u=t/a.life
   if(u>=1){list.splice(i,1);continue}
   const r=a.size*h/900,x=a.x*w,y=a.y*h
   const run=a.flow*r*max(0,t-.12)**1.62*2.7
   const dx=sin(t*2)*a.dx*.21*r
   ctx.save()
   ctx.globalAlpha=(1-ease(u,.41,1))*.91
   ctx.translate(x,y)
   if(run>r*.35){
    const tail=ctx.createLinearGradient(0,0,0,run)
    tail.addColorStop(0,'rgba(72,0,2,.12)');tail.addColorStop(1,'rgba(108,3,9,.7)')
    ctx.beginPath();ctx.moveTo(-r*.29,0);ctx.quadraticCurveTo(-r*.21,run*.56,dx-r*.65,run)
    ctx.lineTo(dx+r*.65,run);ctx.quadraticCurveTo(r*.12,run*.54,r*.37,0)
    ctx.closePath();ctx.fillStyle=tail;ctx.fill()
   }
   ctx.translate(dx,run)
   ctx.rotate(a.tilt*(1-min(1,t*1.4)))
   ctx.scale(r*(1-.23*u),r*(1.07+a.stretch*(1-u)+min(.55,run/r)))
   ctx.fillStyle=gel;ctx.fill(outline)
   ctx.strokeStyle='rgba(255,202,181,.55)';ctx.lineCap='round';ctx.lineWidth=.083
   ctx.stroke(glint)
   ctx.strokeStyle='#ef412969';ctx.lineWidth=.13
   ctx.stroke(rim);ctx.restore()
  }
  if(!list.length)reset()
  clock=0
 }
 return {splash,draw,reset,prime}
}
