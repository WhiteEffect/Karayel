import * as T from 'three'
import {clawPose} from './claw-pose.js'

const tile=new T.PlaneGeometry(1,1)
export const noise=`
float hash(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float smoke(vec2 q){
 vec2 i=floor(q),f=fract(q);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
`
// Local burning points stay on the blade. Flame tongues rise in view space
// regardless of the direction the hand is facing.
export function flames(parent,count,acid=false){
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{time:{value:0},venom:{value:acid?1:0}},
  vertexShader:`uniform float time; varying vec2 st;varying float seed;
   void main(){
    st=uv;seed=3.78*float(gl_InstanceID)+.91;
    vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    float size=instanceMatrix[0].x;
    p.xy+=vec2(position.x*.88,(position.y+.31)*1.36)*size;
    p.x+=size*.128*uv.y*sin(time*6.+seed);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:noise+`
   uniform float time,venom;varying vec2 st;varying float seed;
   void main(){
    vec2 pt=vec2(st.x*2.-1.,st.y);
    vec2 scroll=vec2(2.48*pt.x+seed,4.2*pt.y-time*4.13);
    float n=smoke(scroll)*.64+.27*smoke(scroll*2.31-1.2)+.09*smoke(scroll*5.);
    float curve=.26*sin(pt.y*7.-time*5.+seed)*pt.y;
    float x=abs(pt.x+curve+(n-.5)*.8*pt.y);
    float v=1.-1.55*x-pt.y*1.07+(n-.52)*.93;
    float opacity=smoothstep(.04,.26,v)*smoothstep(.01,.18,pt.y)*(1.-smoothstep(.74,1.,pt.y));
    vec3 fire=mix(vec3(.97,.034,.001),vec3(1.,.41,.011),smoothstep(.06,.48,v));
    fire=mix(fire,vec3(1.,.95,.55),smoothstep(.54,.89,v));
    vec3 rot=mix(vec3(.034,.24,.014),vec3(.78,1.,.13),v);
    gl_FragColor=vec4(mix(fire,rot,venom),opacity*(.82-venom*.24));
    #include <colorspace_fragment>
   }`
 })
 material.forceSinglePass=true
 const mesh=new T.InstancedMesh(tile,material,count)
 mesh.userData.dynamicMaterial=true;mesh.userData.skipMirror=true
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parent.add(mesh)
 const matrix=new T.Matrix4()
 return {mesh,point(i,x,y,z,size){
  matrix.makeScale(size,size,size);matrix.setPosition(x,y,z);mesh.setMatrixAt(i,matrix)
 },draw(t){
  material.uniforms.time.value=t;mesh.instanceMatrix.needsUpdate=true;mesh.visible=true
 }}
}
function storm(root,wind){
 // One camera-facing ribbon buffer for all six discharges and their branches.
 const pieces=520,geo=new T.BufferGeometry()
 const start=new T.BufferAttribute(new Float32Array(pieces*4*3),3).setUsage(T.DynamicDrawUsage)
 const end=new T.BufferAttribute(new Float32Array(pieces*4*3),3).setUsage(T.DynamicDrawUsage)
 const attributes=[],indices=[]
 for(let i=0;i<pieces;i++){
  const n=i*4
  attributes.push(0,-1,0,1,1,-1,1,1)
  indices.push(n,n+1,n+2,n+2,n+1,n+3)
 }
 geo.setIndex(indices);geo.setAttribute('position',start);geo.setAttribute('other',end)
 geo.setAttribute('corner',new T.Float32BufferAttribute(attributes,2))
 const mat=new T.ShaderMaterial({
  uniforms:{voltage:{value:new T.Color(wind?0x39fbd5:0x418cff)},thickness:{value:1}},
  depthWrite:false,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`attribute vec3 other;attribute vec2 corner;uniform float thickness;varying float side;
  void main(){
   vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(other,1.);
   vec2 d=normalize((b.xy-a.xy)+vec2(.00001));
   vec4 q=mix(a,b,corner.x);
   q.xy+=vec2(-d.y,d.x)*corner.y*.038*thickness+d*(corner.x-.5)*.021*thickness;
   side=corner.y;gl_Position=projectionMatrix*q;
  }`,
  fragmentShader:`uniform vec3 voltage;varying float side;
  void main(){
   float f=abs(side),g=exp(-4.1*f),core=1.-smoothstep(.012,.186,f);
   gl_FragColor=vec4(voltage*1.67+vec3(.9)*core,g+.78*core);
  }`
 })
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=7;mesh.userData.preload=true
 mesh.userData.dynamicGeometry=mesh.userData.dynamicMaterial=mesh.userData.skipMirror=true
 root.add(mesh)
 const prev=new T.Vector3(),pt=new T.Vector3(),fork=new T.Vector3()
 let n=0
 function segment(a,b){
  for(let k=0;k<4;k++){start.setXYZ(n,a.x,a.y,a.z);end.setXYZ(n,b.x,b.y,b.z);n++}
 }
 function arc(a,b,seed,width,steps){
  prev.copy(a)
  for(let i=1;i<=steps;i++){
   const phase=i/steps,f=width*Math.sin(Math.PI*phase)
   const r=seed+i*(wind?.39:13.512)
   pt.lerpVectors(a,b,phase)
   pt.x+=Math.sin(r*1.8)*f;pt.y+=Math.cos(r*.94)*f;pt.z+=Math.sin(r*2.61)*f
   segment(prev,pt)
   if(i%4===1&&!wind){
    fork.copy(pt);fork.x+=Math.cos(r*4.72)*.068;fork.y+=Math.sin(r+.34)*.096;fork.z+=Math.cos(r)*.065
    segment(pt,fork)
   }
   prev.copy(pt)
  }
 }
 mesh.name=wind?'windThreads':'electricThreads'
 const history=tipsHistory(),previous=new T.Vector3(),next=new T.Vector3(),spur=new T.Vector3()
 function tipsHistory(){
  return Array.from({length:6},()=>Array.from({length:12},()=>({pt:new T.Vector3(),at:-Infinity})))
 }
 let lastView,previousTime=-Infinity
 return {mesh,draw(base,tips,t,first,p,inverse){
  n=0
  const tick=wind?t*8:Math.floor(t*19)*8.971
  for(let i=0;i<6;i++){
   if(p.maimed===(i<3?-1:1))continue
   const k=tick+i*7.41
   arc(base[i],tips[i],k,wind?.058:.087,14)
   if(i%3!==2)arc(tips[i],tips[i+1],k+.3,.058,7)
   if(!wind&&i%3===1)arc(base[i-1],tips[i+1],k+.65,.134,11)
  }
  // Draw branched bolts on the actual path traced by the moving fingertips.
  // Sample in world coordinates to preserve a spinning character's forward travel.
  const spinning=!!(p.dive||p.shot||p.slam),cut=p.swing>.018&&p.swing<.356
  const reset=first!==lastView||t-previousTime>.18||t<=previousTime
  previousTime=t;lastView=first
  if(!wind)for(let i=0;i<6;i++){
   if(p.maimed===(i<3?-1:1))continue
   const active=spinning||cut&&p.hand===(i<3?-1:1)
   const list=history[i],sample=list.pop()
   sample.pt.copy(tips[i]).applyMatrix4(root.matrixWorld);sample.at=t
   if(reset||!active||sample.pt.distanceToSquared(list[0].pt)>20)for(const point of list)point.at=-Infinity
   list.unshift(sample)
   if(!active)continue
   const phase=tick+i*7.39
   arc(base[i],tips[i],phase+3,first?.105:.203,9)
   // Each bolt can travel only along its own claw. Expire samples on the
   // first frame of a camera switch, teleport or a break in the animation.
   previous.copy(tips[i])
   for(let j=1;j<list.length;j++){
    const a=list[j],age=(t-a.at)/(first?.094:spinning?.149:.119)
    if(age>=1)break
    const r=phase+j*18.24,f=(first?.036:.101)*Math.sin(age*Math.PI)
    next.copy(a.pt).applyMatrix4(inverse)
    next.x+=Math.sin(r*1.7)*f;next.y+=Math.cos(r*2.28)*f;next.z+=Math.sin(r*.57)*f
    // A long segment is a fast spin or a low frame rate. Break it into
    // short discharges so the trail never becomes a solid straight rod.
    const pieces=Math.min(4,Math.ceil(previous.distanceTo(next)/.27))
    if(pieces>1)arc(previous,next,r+6.7,first?.045:.115,pieces)
    else segment(previous,next)
    if(j%4===2){
     spur.copy(next);spur.x+=2*f*Math.sin(r);spur.y+=f*1.77*Math.cos(r)
     segment(next,spur)
    }
    previous.copy(next)
   }
  }
  mat.uniforms.thickness.value=(first?.57:1)*(1+.133*Math.sin(t*41))*(spinning?1.42:cut?1.16:1)
  geo.setDrawRange(0,n/4*6)
  start.needsUpdate=end.needsUpdate=true;mesh.visible=true
 }}
}
// Keep one reference to both shader variants so a weapon swap cannot
// evict their programs between fights. No particles are drawn by these.
export function previewElements(){
 const holder=new T.Group()
 storm(holder,false)
 flames(holder,1)
 return holder
}
export function enchanted(root,hands,joints,kind){
 if(![2,3,6,7,8].includes(kind))return
 const electric=kind===3||kind===7
 const fx=electric?storm(root,kind===7):flames(root,18,kind===8)
 const fingers=joints.fingers
 const clones=hands?fingers.map(d=>hands.getObjectByName(d.joint.name)):[]
 const bodyTips=fingers.map(d=>d.joint)
 const bodyPose=clawPose(root,bodyTips)
 const viewPose=hands?clawPose(root,bodyTips.map((tip,i)=>clones[i]||tip)):bodyPose
 const base=fingers.map(()=>new T.Vector3()),tips=fingers.map(()=>new T.Vector3())
 const inverse=new T.Matrix4(),jointSpace=new T.Matrix4(),point=new T.Vector3()
 return (p,t,first,distant)=>{
  fx.mesh.visible=false
  if(p.dead||p.veil||distant||p.shield)return
  fx.mesh.layers.set(first?1:0)
  if(first)viewPose()
  else bodyPose()
  inverse.copy(root.matrixWorld).invert()
  for(const [i,d] of fingers.entries()){
   const node=first&&clones[i]||d.joint
   jointSpace.multiplyMatrices(inverse,node.matrixWorld)
   base[i].copy(d.base).applyMatrix4(jointSpace)
   tips[i].copy(d.end).applyMatrix4(jointSpace)
  }
  if(electric){fx.draw(base,tips,t,first,p,inverse);return}
  const flare=kind===6?.295:kind===2?.161:.135
  for(let i=0;i<6;i++)for(let h=0;h<3;h++){
   const k=i*3+h
   if(p.maimed===(i<3?-1:1)){fx.point(k,0,0,0,0);continue}
    point.lerpVectors(base[i],tips[i],.12+.375*h)
   const size=flare*(.90+.26*Math.sin(8*t+5.31*k))*(first?.58:1)*(p.swing?1.21:1)
   fx.point(k,point.x,point.y,point.z,size)
  }
  fx.draw(t)
 }
}
