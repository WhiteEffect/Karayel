import * as T from 'three'
import {mines,relief,platforms,ramps,diagonalDistance,roadWidth} from './terrain.js'
import {courts} from './duel.js'
import {beast} from '../art/models.js'

const gust={value:0}
const breeze=`
 uniform float breezeTime;
 float wind(vec2 p){
  float t=breezeTime;
  return .45*sin(dot(p,vec2(.72,.37))-t*2.8)
        +.29*sin(dot(p,vec2(.26,-.47))-t*1.77)
        +.18*sin(dot(p,vec2(1.66,.72))-t*4.1);
 }
`
function random(seed){
 return ()=>((seed=seed*16807%2147483647)/2147483647)
}
export function grassField(scene){
 const rand=random(8271),chunks=[]
 // A tuft has multiple curved, tapering blades with the roots fixed to the terrain.
 const points=[],colors=[],indices=[],weights=[]
 for(let j=0;j<8;j++){
  const a=j*2.4,dx=Math.sin(a),dz=Math.cos(a)
  const x=(rand()-.5)*.39,z=(rand()-.5)*.39,h=.12+rand()*.235,width=.008+.015*rand()
  const base=points.length/3
  for(let k=0;k<3;k++){
   const t=k*.5
   for(const side of [-1,1]){
    const w=side*width*(1-t*t),bend=h*t*t*.38
    points.push(x+dz*w+dx*bend,t*h,z-dx*w+dz*bend)
    colors.push(.22+.91*t,.32+.77*t,.32+.44*t)
    weights.push(t*t)
   }
  }
  indices.push(base,base+1,base+2,base+1,base+3,base+2,base+2,base+3,base+4)
 }
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('tip',new T.Float32BufferAttribute(weights,1))
 geo.setIndex(indices);geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 const grassRadius={value:35}
 mat.onBeforeCompile=s=>{
  s.uniforms.breezeTime=gust
  s.uniforms.grassRadius=grassRadius
  s.vertexShader=breeze+'uniform float grassRadius; attribute float tip; attribute vec3 plot, pigment;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 anchor=vec3(plot.x,-.04,plot.y);
   float distanceFade=1.-smoothstep(grassRadius*(20./35.),grassRadius,distance(cameraPosition,anchor));
   float gusting=wind(anchor.xz);
   transformed.y*=distanceFade;
   transformed.xz+=tip*distanceFade*vec2(.051+.12*gusting,.03+.061*gusting);
   transformed.y-=.042*abs(gusting)*tip*distanceFade;
   transformed=anchor+transformed*plot.z;
   vColor.rgb*=pigment*(1.+.19*tip*gusting);
  `)
 }
 const tint=new T.Color()
 for(let X=-130;X<130;X+=20)for(let Z=-130;Z<130;Z+=20){
  const sites=[]
  for(let i=0;i<680;i++){
   const x=X+20*rand(),z=Z+20*rand(),r=Math.hypot(x,z)
   if(r<11.5||diagonalDistance(x,z)<roadWidth/2+.42||ramps.some(a=>Math.abs(x-a.x)<a.w/2+.25&&Math.abs(z-a.z)<a.d/2+.25)||Math.min(Math.abs(x),Math.abs(z),Math.abs(Math.abs(x)-Math.abs(z))*.74,Math.abs(r-31))<2.35+rand()*.68)continue
   if(relief(x,z)>0||courts.some(a=>Math.max(Math.abs(x-a.x),Math.abs(z-a.z))<a.r+.65))continue
   if(mines.some(a=>Math.abs(x-a.x)<a.w/2+.95&&Math.abs(z-a.z)<a.d/2+.95))continue
   if(platforms.some(a=>Math.abs(x-a.x)<a.w/2&&Math.abs(z-a.z)<a.d/2))continue
   sites.push([x,z])
  }
  if(!sites.length)continue
  // Retain the seeded position, tint and scale of each tuft. A uniform
  // scale and two coordinates suffice in place of a full 4x4 matrix.
  const cells=new Map()
  for(const [x,z] of sites){
   const i=Math.floor((x-X)/5),j=Math.floor((z-Z)/5),key=4*i+j
   if(!cells.has(key))cells.set(key,{data:[],ball:new T.Sphere(new T.Vector3(X+5*i+2.5,.2,Z+5*j+2.5),4.6)})
   const scale=.66+rand()*.65
   tint.setHSL(.204+rand()*.064,.21+rand()*.19,.28+rand()*.16)
   cells.get(key).data.push(x,z,scale,tint.r,tint.g,tint.b)
  }
  for(const cell of cells.values())cell.data=new Float32Array(cell.data)
  chunks.push({x:X+10,z:Z+10,cells:[...cells.values()]})
 }
 // At most 5 x 5 of the original 20 m tiles can overlap the 49 m window.
 const buffer=new T.InstancedInterleavedBuffer(new Float32Array(25*680*6),6)
 buffer.setUsage(T.DynamicDrawUsage)
 geo.setAttribute('plot',new T.InterleavedBufferAttribute(buffer,3,0))
 geo.setAttribute('pigment',new T.InterleavedBufferAttribute(buffer,3,3))
 geo.instanceCount=0
 const lawn=new T.Mesh(geo,mat)
 lawn.receiveShadow=lawn.userData.skipMirror=lawn.userData.preload=true
 lawn.frustumCulled=lawn.matrixAutoUpdate=false
 scene.add(lawn)
 let owner
 const previous=[],vp=new T.Matrix4(),volume=new T.Frustum(),eye=new T.Vector3()
 const before=scene.onBeforeRender
 // The grass submits one draw and uploads only when the set of visible
 // cells changes. Include the full bend of a wind-blown tuft in its bounds.
 scene.onBeforeRender=function(renderer,world,camera,target){
  before.call(this,renderer,world,camera,target)
  if(!lawn.visible)return
  const mobile=scene.userData.mobilePerformance
  const reduced=mobile&&scene.userData.mobileScale<=.8
  grassRadius.value=reduced?23:mobile?29:35
  geo.setDrawRange(0,reduced?36:mobile?54:indices.length)
  volume.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  eye.setFromMatrixPosition(camera.matrixWorld)
  const p=owner||eye
  let count=0,cursor=0,dirty=false
  for(const c of chunks){
   if((c.x-p.x)**2+(c.z-p.z)**2>=49*49)continue
   for(const cell of c.cells){
    const {ball,data}=cell
    if(ball.center.distanceToSquared(eye)>(grassRadius.value+ball.radius)**2||!volume.intersectsSphere(ball))continue
    if(previous[count]!==cell)dirty=true
    previous[count++]=cell
    if(dirty)buffer.array.set(data,cursor)
    cursor+=data.length
   }
  }
  previous.length=count
  geo.instanceCount=cursor/6
  if(dirty){
   buffer.clearUpdateRanges()
   buffer.addUpdateRange(0,cursor)
   buffer.needsUpdate=true
  }
 }
 return (t,p)=>{
  gust.value=t
  owner=p
  lawn.visible=!p||p.y<25
 }
}

const coatCache=new Map()
function coatShape(place){
 if(coatCache.has(place))return coatCache.get(place)
 const rand=random(place===0?452:place===1?156:783)
 const pos=[],normal=[],tip=[],colors=[],ids=[]
 const v=new T.Vector3(),n=new T.Vector3(),w=new T.Vector3()
 const b=beast.attributes.position
 const rows=b.count/49-1
 function ring(i){return new T.Vector3().fromBufferAttribute(b,i)}
 const count=[6300,1470,1270][place]
 for(let i=0;i<count;i++){
  const a=rand()*Math.PI*2,s=Math.sin(a),c=Math.cos(a)
  if(place===0){
   const row=(.18+.795*rand())*rows,j=Math.floor(a/(Math.PI*2)*48)
   const k=Math.floor(row)*49+j,f=a/(Math.PI*2)*48-j
   v.copy(ring(k).lerp(ring(k+1),f)).lerp(ring(k+49).lerp(ring(k+50),f),row%1)
   if(Math.abs(s)<.57&&v.y<2.02)continue
   n.set(s,Math.max(0,(v.y-1.89)*4),c).normalize()
  }else{
   const y=2*rand()-1,r=Math.sqrt(1-y*y)
   n.set(s*r,y,c*r)
   if(place===1)v.set(n.x*.263,n.y*.239-.01,n.z*.282)
   else v.set(n.x*.29,2.145+n.y*.255,-.34+n.z*.32)
   if(place===2&&n.z<-.42)continue
  }
  const l=(.045+rand()*.123)*(place===0&&v.y>1.88?1.45:1)
  const width=.003+rand()*.009,dir=rand()-.5
  w.set(c,.3*dir,-s).normalize().multiplyScalar(width)
  const offset=pos.length/3,shade=.55+rand()*.67
  for(let j=0;j<=2;j++){
   const t=j*.5
   for(let side of [-1,1]){
    if(j===2&&side===1)continue // the tapered tip has a single indexed vertex
    const breadth=(1-t)*side,out=l*t*(.6-.12*t)-.012
    pos.push(v.x+n.x*out+w.x*breadth+l*t*(.33*dir+s*.21),
      v.y+n.y*out+w.y*breadth-l*t*(place===2?.42:.81),
      v.z+n.z*out+w.z*breadth+l*t*(place===2?.7:.23))
    normal.push(n.x,n.y,n.z)
    tip.push(l*t*t)
    const light=shade*(.57+.59*t)
    colors.push(light,light,light)
   }
  }
  ids.push(offset,offset+1,offset+2,offset+1,offset+3,offset+2,offset+2,offset+3,offset+4)
 }
 const g=new T.BufferGeometry()
 for(const [name,values,size] of [['position',pos,3],['normal',normal,3],['tip',tip,1],['color',colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(values,size))
 g.setIndex(ids);coatCache.set(place,g);return g
}
export function coat(root,body,arms,head,p,skin,look){
 const force={value:new T.Vector3()},offset={value:new T.Vector2()}
 const mat=new T.MeshPhongMaterial({color:look?new T.Color(look.colors[0]).multiplyScalar(.55):[0x304059,0x677e96,0x483654,0x384452,0x2b4245,0x492615,0x805230,0x25364c,0x342858,0x3f362f,0x42728e,0x264935,0x7b695c,0x92aabc,0x462526,0x403433][p.kind],vertexColors:true,side:T.DoubleSide,shininess:14,specular:0x20232b})
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   // Fibres scatter grazing light along the lay of the coat.
   vec3 sight=normalize(vViewPosition);
   float edge=1.-clamp(abs(dot(normal,sight)),0.,1.);
   float sheen=pow(edge,2.7)*(.38+.62*max(0.,normal.y));
   outgoingLight+=sheen*(diffuseColor.rgb*.33+vec3(.018,.026,.041));
   #include <opaque_fragment>
  `)
  s.uniforms.breezeTime=gust;s.uniforms.inertia=force;s.uniforms.origin=offset
  s.vertexShader=breeze+'attribute float tip; uniform vec3 inertia;uniform vec2 origin;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float g=wind(origin+position.xz+position.y*.35);
    float flicker=.073*sin(breezeTime*8.+position.x*32.+position.y*19.);
    transformed+=tip*(inertia+vec3(.38*g+flicker,.1*g,.18*g+flicker));
  `)
 }
 // The head and torso use separate wound coordinates. Keep the same
 // wind uniforms, but never compose both sets of cuts on one material.
 const mane=mat.clone()
 mane.onBeforeCompile=mat.onBeforeCompile
 const layers=[body,...arms,head].map((node,i)=>{
  const mesh=i?new T.Mesh(coatShape(i===3?2:1),i===3?mane:mat):skin(coatShape(0),mat)
  mesh.receiveShadow=true;mesh.userData.dynamicMaterial=i===0||i===3
  if(i)node.add(mesh);return mesh
 })
 let prev=p.yaw
 const desired=new T.Vector3()
 return (p,dt,first)=>{
  const angle=Math.atan2(Math.sin(p.yaw-prev),Math.cos(p.yaw-prev))
  prev=p.yaw;offset.value.set(p.x,p.z)
  const pace=p.gallop?1.17:p.run?p.sprint?.78:.48:0
  desired.set(T.MathUtils.clamp(-angle/Math.max(.02,dt)*.08,-.68,.68)-(p.strafe||0)*pace*.52,
   T.MathUtils.clamp(-p.vy*.035,-.31,.42)+pace*.3,(p.gallop?1:p.forward||0)*pace)
  force.value.lerp(desired,1-Math.exp(-dt*8.4))
  for(const layer of layers)layer.visible=!first&&root.visible
 }
}
