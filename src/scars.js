import * as T from 'three'
import {terrace} from './terrain.js'
import {flames} from './elements.js'
import {pigment} from './gear.js'
import {eyeHeight} from './kin.js'
import {hiddenFrom} from './world.js'

// All cuts and short-lived electrical discharges share one streaming draw call.
export function scars(scene){
 const list=[],max=192,size=6*(30+8*9)*max
 const geometry=new T.BufferGeometry()
 const attr=(name,n)=>{
  const a=new T.BufferAttribute(new Float32Array(n*size),n).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute(name,a);return a
 }
 const xyz=attr('position',3),uv=attr('uv',2),tint=attr('tint',3),params=attr('params',2)
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,
  vertexShader:`attribute vec3 tint;attribute vec2 params;varying vec2 v,p;varying vec3 edge;
  void main(){v=uv;p=params;edge=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v,p;varying vec3 edge;
  void main(){
   float d=abs(v.y),lip=smoothstep(.24,.43,v.y)*(1.-smoothstep(.47,.81,v.y));
   vec3 col=vec3(.029,.017,.012)+lip*vec3(.53,.45,.35);
   col+=p.y*(edge*1.6+vec3(.74)*exp(-7.*d));
   gl_FragColor=vec4(col,p.x*(1.-smoothstep(.56,1.,d))*smoothstep(0.,.085,min(v.x,1.-v.x)));
  }`
 })
 const mesh=new T.Mesh(geometry,material)
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=2;mesh.userData.preload=true;scene.add(mesh)
 const fire=flames(scene,6*max),acid=flames(scene,6*max,true)
 const origin=new T.Vector3(),normal=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
 const axis=new T.Vector3(),cross=new T.Vector3(),edge=new T.Color()
 const a=new T.Vector3(),b=new T.Vector3(),last=new T.Vector3(),next=new T.Vector3()
 let count=0,opacity=1,heat=0
 function vertex(v,u,s,width){
  xyz.setXYZ(count,v.x+cross.x*s*width,v.y+cross.y*s*width,v.z+cross.z*s*width)
  uv.setXY(count,u,s);tint.setXYZ(count,edge.r,edge.g,edge.b);params.setXY(count++,opacity,heat)
 }
 function band(u,v,w,h){
  vertex(last,u,-1,w);vertex(next,v,-1,h);vertex(next,v,1,h)
  vertex(last,u,-1,w);vertex(next,v,1,h);vertex(last,u,1,w)
 }
 function update(w,p,dt){
  count=0
  for(const effect of [fire,acid]){effect.mesh.count=0;effect.mesh.visible=false}
  for(let i=list.length-1;i>=0;i--){
   const d=list[i],e=d.event,arc=e.type==='arc',v=w.players[e.victim],age=d.age+=dt
   const life=arc?.24:e.fallen?.34:e.victim?.64:60
   if(age>life||e.fallen&&!w.remains.some(b=>b.id===e.fallen)||e.cell!=null&&w.cut[e.cell]!==e.cut||e.victim&&(!v||hiddenFrom(p,v))){
    list.splice(i,1);continue
   }
   // The first-person body is hidden. Its chest is directly at the lens,
   // so the struck player gets the HUD response instead of a full-screen cut.
   if(v===p&&p.first&&!arc)continue
   if(p.first&&v&&e.to===p.id&&(e.n===0||e.n<0)&&!e.hot&&!e.charged)continue
   opacity=1-T.MathUtils.smoothstep(age,life>1?56:life*.64,life)
   if(arc){
    const src=w.players[e.to],dst=w.players[e.msg]
    if(!src||!dst)continue
    a.set(src.x,src.y+1.43,src.z);b.set(dst.x,dst.y+1.29,dst.z)
    // In first person end the arc at the hand, before it intersects the lens.
    if(p.first&&(src===p||dst===p)){
     const end=src===p?a:b,side=p.hand||1,co=Math.cos(p.yaw),si=Math.sin(p.yaw)
     end.set(p.x+.97*si+.46*side*co,p.y+eyeHeight(p)-.21-Math.sin(p.pitch)*.95,p.z-.97*co+.46*side*si)
    }
    last.copy(a);edge.set('#719cff');heat=1.5
    cross.set(0,1,0)
    for(let j=1;j<=14;j++){
     const t=j/14
     next.lerpVectors(a,b,t)
     if(j<14){
      const phase=j*34.9+Math.floor(age*44)
      next.y+=.175*Math.sin(phase);next.x+=.109*Math.cos(phase*2.6)
     }
     band(t-1/14,t,.037,.037);last.copy(next)
    }
    continue
   }
   if(e.n<0)edge.set('#ffbe67')
   else pigment(e.n,w.time,edge)
   heat=Math.max(0,1-age/(v?.64:.61))
   normal.fromArray(e.normal).normalize()
   if(v)origin.set(v.x,v.y+(e.hitY??1.36),v.z).addScaledVector(normal,v.wolf?(e.hitY>1.93?.82:.64):.41)
   else origin.set(e.x,e.y,e.z).addScaledVector(normal,normal.y>.5?.073:.106)
   if(Math.abs(normal.y)>.5)right.set(Math.cos(e.yaw),0,Math.sin(e.yaw))
   else right.set(normal.z,0,-normal.x)
   up.crossVectors(normal,right).normalize()
   right.crossVectors(up,normal).normalize()
   axis.copy(right).multiplyScalar(.72*e.hand).addScaledVector(up,-.69)
   cross.crossVectors(normal,axis)
   const sword=e.n<0,length=e.fallen?.72:(v?(e.hitY>1.93?.46:.79):e.cell!=null?.75:sword?1.81:1.34)
   for(let j=sword?0:-1;j<=(sword?0:1);j++){
    let width=0
    for(let k=0;k<=10;k++){
     const u=k*.1,f=Math.sin(u*Math.PI),noise=Math.sin(k*13+e.id*3+j)
     next.copy(origin).addScaledVector(axis,(u-.5)*length*(1-.12*Math.abs(j)))
      .addScaledVector(cross,(j*.135+.054*f+.006*noise)*length)
     const radius=(sword?.071:.048)*Math.sqrt(f)*(.96+.16*noise)
     if(k)band(u-.1,u,width,radius)
     last.copy(next);width=radius
    }
   }
   // Transient contact follows the struck body, then leaves the cut behind.
   if(age<.43&&(e.n===2||e.n===6||e.hot||e.n===8)){
    const effect=e.n===8&&!e.hot?acid:fire
    for(let j=0;j<6;j++){
     const r=Math.sin(i*8+j*88)
     a.copy(origin).addScaledVector(axis,(j/5-.5)*length).addScaledVector(cross,.165*r)
      .addScaledVector(normal,.048+age*.19)
     effect.point(effect.mesh.count++,a.x,a.y,a.z,(.8+.12*r)*(1-age/.43)*(e.n===6?1:.75))
    }
   }
   if(age<.39&&(e.n===3||e.charged||e.n===7||e.n===1)){
    const electric=e.n===3||e.charged
    if(electric)edge.set('#5094ff')
    const fade=1-age/.39,span=(1-fade*fade)*.71+.56
    heat=1.72*fade;opacity=fade
    for(let r=0;r<8;r++){
     const theta=r*2.4+e.id*.6,l=span*(.72+.23*Math.cos(5*r))
     last.copy(origin)
     for(let j=1;j<=9;j++){
      const f=j/9,k=Math.floor(age*25)*5.1+j*7.25+r*11.17
      const turn=theta+(e.n===7?f*1.78:0)
      const jitter=(electric?.16:.034)*Math.sin(k*3.2)
      const x=Math.cos(turn),y=Math.sin(turn)
      next.copy(origin).addScaledVector(right,l*f*x-y*jitter).addScaledVector(up,l*f*y+x*jitter)
       .addScaledVector(normal,.093+.12*Math.sin(f*3.142))
      cross.subVectors(next,last).cross(normal).normalize()
      const size=(electric?.048:.068)*(.66+.34*fade)
      band(f-1/9,f,size*(1.19-f),size*(1.08-f))
      last.copy(next)
     }
    }
   }
  }
  for(const effect of [fire,acid])if(effect.mesh.count)effect.draw(w.time)
  mesh.visible=count>0
  mesh.userData.skipMirror=!list.some(s=>s.event.y>terrace-5)
  if(!count)return
  geometry.setDrawRange(0,count)
  for(const a of [xyz,uv,tint,params]){
   a.clearUpdateRanges();a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true
  }
 }
 return {update,add(event){if(list.length>=max){
  const i=list.findIndex(d=>d.event.victim||d.event.type==='arc')
  list.splice(Math.max(0,i),1)
 }list.push({event,age:0})},reset(){list.length=0;mesh.visible=fire.mesh.visible=acid.mesh.visible=false}}
}
