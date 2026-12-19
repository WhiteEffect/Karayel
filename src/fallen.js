import * as T from 'three'

// Mark the rendered triangles on a settled body. A single shader variant
// holds the six most recent strokes, without leaving a floating quad behind.
const count=6
const stamp=`
 for(int i=0;i<6;i++){
  vec4 stroke=impactStroke[i];
  if(abs(stroke.w)<.01)break;
  vec3 delta=impactPos-impactPoint[i].xyz;
  if(dot(delta,delta)>.184)continue;
  float u=dot(delta,stroke.xyz);
  float v=dot(delta,impactCross[i].xyz);
  float endFade=1.-smoothstep(.18,.36,abs(u)+abs(v)*.27);
  float surface=1.-smoothstep(.135,.247,abs(dot(delta,cross(stroke.xyz,impactCross[i].xyz))));
  float f=endFade*surface;
  v+=.022*sin(8.*u)+.003*sin(146.*u);
  if(stroke.w>0.)v-=clamp(floor(v/.092+.5),-1.,1.)*.092;
  float line=abs(v);
  vec3 tone=impactCross[i].w>.5?vec3(.31,.014,.006):vec3(.48,.34,.21);
  outgoingLight=mix(outgoingLight,tone,f*(1.-smoothstep(.011,.047,line)));
  outgoingLight=mix(outgoingLight,vec3(.017,.006,.003),f*(1.-smoothstep(.005,.016,line)));
  outgoingLight+=vec3(.36,.23,.14)*f*(1.-smoothstep(.001,.009,abs(v-.022)));
 }
`
const V=T.Vector3
function engrave(mesh,ink){
 if(ink.done.has(mesh)||ink.done.has(mesh.material))return
 ink.done.add(mesh)
 const src=mesh.material,key=src.customProgramCacheKey(),fn=src.onBeforeCompile
 const mat=mesh.userData.dynamicMaterial?src:src.clone()
 mesh.material=mat;mesh.userData.dynamicMaterial=true;ink.done.add(mat)
 mat.customProgramCacheKey=()=>key+'-fallen'
 mat.onBeforeCompile=function(s,r){
  fn.call(this,s,r)
  s.uniforms.impactPoint={value:ink.points}
  s.uniforms.impactStroke={value:ink.axes}
  s.uniforms.impactCross={value:ink.sides}
  s.vertexShader='varying vec3 impactPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec4 marked=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    marked=instanceMatrix*marked;
   #endif
   impactPos=(modelMatrix*marked).xyz;
   #include <project_vertex>`)
  s.fragmentShader='varying vec3 impactPos;uniform vec4 impactPoint[6],impactStroke[6],impactCross[6];\n'+s.fragmentShader.replace('#include <opaque_fragment>',stamp+'\n#include <opaque_fragment>')
 }
 mat.needsUpdate=true
}
function marks(){
 const rows=()=>Array.from({length:count},()=>new T.Vector4(0,0,0,0))
 return {points:rows(),axes:rows(),sides:rows(),done:new WeakSet(),next:0}
}
export function hitFallen(w,e,corpses,violent){
 if(!e.from||e.victim||!w.remains?.length)return
 const start=new V().fromArray(e.from),dir=new V(e.x,e.y,e.z).sub(start)
 const ray=new T.Raycaster(start,dir.clone().normalize(),.01,Math.min(3.32,dir.length()+.012))
 let actor,body,hit
 for(const b of w.remains){
  const candidate=corpses.get(b.id)
  const age=w.time-b.at
  if(!candidate?.root.visible||age<.66+Math.sqrt(Math.max(0,b.y-b.base)/10)||age>=9.5||Math.hypot(start.x-b.x,start.z-b.z)>7)continue
  candidate.root.updateMatrixWorld(true)
  candidate.joints.pivot.traverseVisible(mesh=>{
   const mat=mesh.material
   if(!mesh.isMesh||!mat||mat.transparent||!(mat.isMeshPhongMaterial||mat.isMeshStandardMaterial||mat.isMeshLambertMaterial))return
   if(mesh.isSkinnedMesh){mesh.skeleton.update();mesh.computeBoundingSphere()}
   const contact=ray.intersectObject(mesh,false)[0]
   if(!contact||hit&&contact.distance>=hit.distance)return
   actor=candidate;body=b;hit=contact
   ray.far=contact.distance
  })
 }
 if(!hit)return
 const mesh=hit.object,matrix=mesh.matrixWorld.clone()
 if(mesh.isInstancedMesh){
  const instance=new T.Matrix4()
  mesh.getMatrixAt(hit.instanceId,instance);matrix.multiply(instance)
 }
 const n=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(matrix))
 if(n.dot(dir)>0)n.negate()
 if(n.y<.45)n.lerp(new V(0,1,0),.32).normalize()
 const axis=new V(Math.cos(e.yaw),0,Math.sin(e.yaw))
 axis.addScaledVector(n,-axis.dot(n))
 if(axis.lengthSq()<.01)axis.crossVectors(n,new V(0,0,1))
 axis.normalize().applyAxisAngle(n,.68*(e.hand||1))
 const across=new V().crossVectors(n,axis).normalize()
 const ink=actor.root.userData.wounds??=marks(),i=ink.next++%count
 const blood=violent&&!(body.wolf&&body.kind===4)
 ink.points[i].copy(hit.point)
 ink.axes[i].set(axis.x,axis.y,axis.z,e.n>=0?1:-1)
 ink.sides[i].set(across.x,across.y,across.z,blood?1:0)
 engrave(mesh,ink)
 return {...e,x:hit.point.x,y:hit.point.y,z:hit.point.z,normal:n.toArray(),fallen:body.id,blood,air:false}
}
