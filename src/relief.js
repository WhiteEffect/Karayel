import * as T from 'three'
import {inkSources,surfaceInfo} from './rigsurface.js'
import {fixedLimb,instancePass} from './drawpacks.js'
import {castsInPose,poseBatch} from './pose-depth.js'
import {terrace,opening,hallRadius,vault} from './terrain.js'

// The sun atlas holds the environment. A separate, tightly framed depth texture
// tracks nearby poses. No per-player lights, copied skeletons or cloned geometry.
const contexts=new WeakMap(),patched=new WeakSet(),rigged=new WeakSet(),rigMaterials=new WeakMap()
const vertex=`
 #include <shadowmap_vertex>
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
   localProjection=detailVP*vec4(worldPosition.xyz+shadowWorldNormal*detailParams.y,1.);
 #endif`
// The large environment map uses hardware bilinear depth comparison.
// Only the foreground needs a multi-sample penumbra.
const environmentPCF=`
 #include <shadowmap_pars_fragment>
 #if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF)
 float environmentSun(sampler2DShadow atlas,vec2 size,float strength,float bias,float softness,vec4 coord){
  vec3 uv=coord.xyz/coord.w;
  vec3 bound=abs(uv*2.-1.);
  float edge=max(bound.x,max(bound.y,bound.z));
  if(edge>=1.)return 1.;
  uv.z+=bias;
  float farFade=smoothstep(12.,26.,vViewPosition.z);
  vec2 tap=vec2(.48,.19)*(softness/size.x)*(1.-farFade);
  float shade=texture(atlas,uv+vec3(tap,0.));
  if(farFade<1.){
   shade=(shade+texture(atlas,uv-vec3(tap,0.))+
    texture(atlas,uv+vec3(-tap.y,tap.x,0.))+
    texture(atlas,uv+vec3(tap.y,-tap.x,0.)))*.25;
  }
  return mix(1.,shade,strength*(1.-smoothstep(.92,1.,edge)));
 }
 #define getShadow environmentSun
 #endif
`
// Keep the torch and overhead point lights in the hall. Mask only the
// directional sky lights, per surface, so both floors share one depth pass.
// View-space position already includes skinning and instance transforms.
const zonedLights=`
 vec3 surfacePos=cameraPosition-vViewPosition*mat3(viewMatrix);
 float interior=0.,returnLight=0.,well=0.;
 vec3 fromBelow=vec3(0.,-1.,0.);
 // Keep well and fromBelow in scope for the polished metal shader.
 if(surfacePos.y>${(terrace-7).toFixed(1)}){
 float shaftRadius=length(surfacePos.xz);
 float vaultEdge=max(abs(surfacePos.x)-${vault.half.toFixed(1)},max(surfacePos.z-(${vault.front}),${vault.back.toFixed(1)}-surfacePos.z));
 float roofEdge=min(shaftRadius-${hallRadius.toFixed(1)},vaultEdge);
 float above=surfacePos.y-${terrace.toFixed(1)};
 interior=smoothstep(-6.,-.5,above)*(1.-smoothstep(-.35,.6,roofEdge))*(1.-smoothstep(12.6,13.5,above));
 float lip=shaftRadius-${opening.toFixed(1)};
 well=(1.-smoothstep(-.8,5.,lip))*smoothstep(-7.,-1.,above)*(1.-smoothstep(.2,11.,above));
 fromBelow=normalize(vec3(-surfacePos.x,-8.-max(above,0.),-surfacePos.z));
 returnLight=well*(.27+.95*max(0.,dot(normal,mat3(viewMatrix)*fromBelow)));
 }
 // The ceiling light and braziers have finite range. Bypass normalization,
 // attenuation and specular calculations entirely outside their spheres.
 vec3 lampDelta;
 ${T.ShaderChunk.lights_fragment_begin
   .replace('getPointLightInfo( pointLight, geometryPosition, directLight );',`
     lampDelta=pointLight.position-geometryPosition;
     if((pointLight.distance<=0. || dot(lampDelta,lampDelta)<pointLight.distance*pointLight.distance)
         && dot(geometryNormal,lampDelta)>0.){
       getPointLightInfo( pointLight, geometryPosition, directLight );`)
   .replace('getDirectionalLightInfo( directionalLight, directLight );',`
     if(interior<1. && dot(geometryNormal,directionalLight.direction)>0.){
       getDirectionalLightInfo( directionalLight, directLight );
       directLight.color *= 1. - interior;`)
   .replace(/(get(?:Point|Directional)LightInfo\([\s\S]*?RE_Direct\( directLight,[^;]*;)/g,'$1\n }')}
 #ifdef RE_IndirectDiffuse
   float skyFacing=.5+.5*dot(normal,viewMatrix[1].xyz);
   vec3 vaultGlow=mix(vec3(.51,.346,.287),vec3(1.23,.946,.68),skyFacing);
   irradiance=mix(irradiance,vaultGlow,interior)+wellColor*returnLight;
 #endif`
const fragment=`
 #include <lights_fragment_end>
 // Soft coloured spill at the bevel, under the lip and on the nearest
 // downward-facing surfaces, including a held weapon.
 reflectedLight.indirectDiffuse+=wellColor*returnLight*(.022+.086*sqrt(max(diffuseColor.rgb,vec3(0.))));
 float localVisibility=1.;
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  vec3 st=localProjection.xyz*.5+.5;
  vec3 edgeCoord=abs(localProjection.xyz);
  float border=max(max(edgeCoord.x,edgeCoord.y),edgeCoord.z);
  if(detailParams.z>0. && border<1. && receiveShadow){
   // Four rotated hardware PCF taps. Normal bias is in world units.
   st.z-=detailParams.y*.0065;
   float texel=detailParams.x;
   #ifdef NEAR_RIG
   float clearLight=.25*(
    texture(detailMap,st+vec3(.87*texel,.37*texel,0.))+
    texture(detailMap,st+vec3(-.37*texel,.87*texel,0.))+
    texture(detailMap,st+vec3(-.87*texel,-.37*texel,0.))+
    texture(detailMap,st+vec3(.37*texel,-.87*texel,0.)));
   #else
   float clearLight=texture(detailMap,st);
   #endif
   localVisibility=mix(clearLight,1.,smoothstep(.76,1.,border));
   reflectedLight.directDiffuse*=mix(.20,1.,localVisibility);
   reflectedLight.directSpecular*=mix(.12,1.,localVisibility);
   reflectedLight.indirectDiffuse*=mix(.73,1.,localVisibility);
  }
 #endif`
// A broad sky lobe on the upper planes and warm light reflected by the ground.
// Sample the posed normal after skinning, instancing and the material normal map.
const bounce=`
 vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
 float upLight=clamp(.47+.53*nWorld.y,0.,1.);
 float grazing=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
 float edgeLight=grazing*grazing*(.28+.72*upLight);
 vec3 fill=mix(skyBounce,vec3(.132,.095,.067),interior);
 vec3 indirect=mix(mix(groundBounce,vec3(.067,.031,.012),interior),fill,upLight*upLight);
 vec3 diffuseLift=sqrt(max(vec3(.0),diffuseColor.rgb));
 float bounceOcclusion=mix(.47,1.,localVisibility);
 reflectedLight.indirectDiffuse+=indirect*diffuseLift*bounceOcclusion;
 reflectedLight.indirectSpecular+=edgeLight*fill*(.32+.75*diffuseLift)*bounceOcclusion;
`
const sharedDecl=`
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  uniform vec3 detailParams;
  varying vec4 localProjection;
 #endif
`
function patch(mat,rig){
 if(patched.has(mat))return
 patched.add(mat)
 if(rig)rigged.add(mat)
 const original=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+(rig?'-actor-light':'-world-light')
 mat.onBeforeCompile=function(s,renderer){
  const context=contexts.get(renderer)
  if(!context)return original.call(this,s,renderer)
  // A tattoo, cut or pigment material can in turn call another patched source.
  if(s.uniforms.detailVP)return original.call(this,s,renderer)
  Object.assign(s.uniforms,context.uniforms)
  original.call(this,s,renderer)
  s.fragmentShader='#define SHELTER_LIGHT\nuniform vec3 wellColor;\n'+s.fragmentShader.replace('#include <lights_fragment_begin>',zonedLights)
  if(rig)s.fragmentShader='#define NEAR_RIG\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>',environmentPCF)
  s.vertexShader=sharedDecl+'uniform mat4 detailVP;\n'+s.vertexShader.replace('#include <shadowmap_vertex>',vertex)
  s.fragmentShader=sharedDecl+'uniform highp sampler2DShadow detailMap; uniform vec3 skyBounce,groundBounce;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',fragment+(rig?bounce:''))
 }
 mat.needsUpdate=true
}
const lit=m=>m&&(m.isMeshPhongMaterial||m.isMeshLambertMaterial||m.isMeshStandardMaterial)
export function receiveDetail(root){
 root.traverse(o=>{if(o.receiveShadow&&lit(o.material))patch(o.material,false)})
}
// The foreground uses the display colour space while the world renders
// into linear HDR. Keep immutable materials separate so switching passes
// doesn't rebuild both program parameter lists every frame.
const handMaterials=new WeakMap()
function actorMaterial(source,cache=rigMaterials){
 if(rigged.has(source))return source
 let own=cache.get(source)
 if(!own){
  own=source.clone()
  own.onBeforeCompile=source.onBeforeCompile
  const key=source.customProgramCacheKey()
  own.customProgramCacheKey=()=>key
  patch(own,true)
  cache.set(source,own)
 }
 return own
}
export function lightActor(root,pivot,hands){
 const casters=[]
 function attach(o){
  fixedLimb(o)
  const source=o.material
  if(!o.isMesh||!lit(source)||source.transparent)return
  o.receiveShadow=true
  o.userData.frontBody=true
  if(o.castShadow)casters.push(o)
  const privateMat=o.userData.dynamicMaterial||source===root.userData.blade||source===root.userData.toes
  if(!privateMat)o.material=actorMaterial(source,o.layers.mask===2?handMaterials:rigMaterials)
  else{
   patch(source,true)
   const ink=inkSources.get(source)
   if(ink&&o.isInstancedMesh)surfaceInfo.set(source,{...ink,base:actorMaterial(ink.source),hook:source.onBeforeCompile})
  }
 }
 pivot.traverse(attach)
 hands?.traverse(attach)
 return casters
}
// The hands, tag and strike trail are siblings of the rolling body. Only
// postpone the hidden branch, and only when the pivot is its sole child.
export function updateViewRig(actor,first){
 const {root,roll,joints}=actor
 actor.pendingRoll=false
 if(!first||joints.pivot.visible||roll.parent!==root||
    roll.children.length!==1||roll.children[0]!==joints.pivot){
  root.updateMatrixWorld()
  return
 }
 root.updateWorldMatrix(false,false,true)
 for(const child of root.children)if(child!==roll)child.updateMatrixWorld(true)
 actor.pendingRoll=true
}
export function syncCaster(actor){
 if(!actor.pendingRoll)return
 actor.roll.updateMatrixWorld(true)
 actor.pendingRoll=false
}

export function poseLighting(renderer,sky,fire){
 const camera=new T.OrthographicCamera(-6,6,6,-6,.1,28)
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
 depth.compareFunction=T.LessEqualCompare
 depth.minFilter=depth.magFilter=T.LinearFilter
 const rt=new T.WebGLRenderTarget(1,1,{depthTexture:depth,format:T.RedFormat})
 const tube=new T.Scene()
 tube.matrixWorldAutoUpdate=false
 tube.overrideMaterial=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
 const depthPass=instancePass(tube.overrideMaterial)
 const batches=new WeakMap()
 function batchFor(actor){
  if(!batches.has(actor))batches.set(actor,poseBatch(actor.casters,renderer.capabilities?.maxVertexUniforms))
  return batches.get(actor)
 }
 const vp=new T.Matrix4(),params=new T.Vector3(),focus=new T.Vector3(),half=new T.Vector3()
 const eveningWell=new T.Color(.91,.42,.21),cool=new T.Color(),warm=new T.Color(),toLamp=new T.Vector3(),direction=new T.Vector3()
 const uniforms={wellColor:{value:new T.Color()},detailVP:{value:vp},detailMap:{value:depth},detailParams:{value:params},skyBounce:{value:cool},groundBounce:{value:warm}}
 contexts.set(renderer,{uniforms})
 let due=0,lastOwner,lastZone,lastMode,lastQuality
 const active=[],previousActors=[],fallback=[]
 // Exercise all the pose depth layouts (including the non-instanced
 // tattooed limbs) in a tiny target before the first melee exchange.
 function prime(actors){
  if(!renderer.shadowMap.enabled)return
  const seen=new Set(),previous=renderer.getRenderTarget(),changed=[]
  for(const actor of actors)if(actor.casters?.length){
   batchFor(actor)?.submit(tube.children,actor.joints.pivot)
  }
  for(const actor of actors)for(const mesh of actor.casters||[]){
   if(!mesh.visible||mesh.children.length)continue
   const key=mesh.isSkinnedMesh?'skin':mesh.isInstancedMesh?(mesh.instanceColor?'colour':'rigid'):'plain'
   if(seen.has(key))continue
   seen.add(key)
   if(mesh.frustumCulled){mesh.frustumCulled=false;changed.push(mesh)}
   tube.children.push(mesh)
  }
  try{
   renderer.setRenderTarget(rt)
   renderer.render(tube,camera)
  }finally{
   renderer.setRenderTarget(previous)
   for(const mesh of changed)mesh.frustumCulled=true
   tube.children.length=0
  }
 }
 function sample(t,p,models,owner,quality,base,mode){
  cool.copy(sky.horizon.value).lerp(sky.zenith.value,.28).multiplyScalar(.26)
  warm.copy(sky.sunlight.value).multiplyScalar(.057)
  uniforms.wellColor.value.setRGB(.54,1.02,1.22).lerp(eveningWell,sky.dusk.value)
  if(!renderer.shadowMap.enabled||quality<.9){
   params.z=0;due=0;active.length=previousActors.length=0;lastOwner=null;return
  }
  const main=models[owner]
  const changed=main!==lastOwner||lastZone!==base||lastMode!==mode||lastQuality!==quality
  lastOwner=main;lastZone=base;lastMode=mode;lastQuality=quality
  active.length=0
  for(const id in models){
   const actor=models[id]
   if(!actor.root.visible||actor.root.userData.releaseVeil||!actor.casters?.length)continue
   const pos=actor.root.position
   const d=(pos.x-p.x)**2+(pos.y-p.y)**2+(pos.z-p.z)**2
   if(d>46)continue
   actor.shadowDistance=d
   active.push(actor)
  }
  active.sort((a,b)=>a.shadowDistance-b.shadowDistance)
  active.length=Math.min(active.length,quality>=1?4:2)
  if(!active.length){params.z=0;due=0;previousActors.length=0;return}
  // Cloaking, deaths and equipment swaps invalidate a cached silhouette immediately.
  const action=p.swing||p.roll||p.dive||p.launch||p.shot||p.slam||p.climb||p.castIce
  const moving=action||p.dance||p.run||p.vy||active.length>1
  const hz=quality>=1?(action?60:moving?45:24):(moving?30:15)
  const compare=typeof __VERIFY_MESHES__!=='undefined'&&__VERIFY_MESHES__?renderer.comparePose:null
  if(compare==null&&!changed&&params.z&&active.length===previousActors.length&&
     t+1e-5<due&&active.every(actor=>previousActors.includes(actor)))return
  previousActors.length=0
  for(const actor of active)previousActors.push(actor)
  due=compare==null?t+1/hz:0
  const res=quality>=1?1024:640
  rt.setSize(res,res)
  params.set(1/res,12/res*.86,1)
  focus.set(p.x,p.y+1.22,p.z)
  direction.copy(sky.solar.value).lerp(toLamp.set(0,1,0),base).normalize()
  if(base&&fire?.intensity>0){
   // Use the vector from the actor to the nearest live flame. The blend
   // goes to zero at the edge of the light pool, preserving a single pass.
   toLamp.setFromMatrixPosition(fire.matrixWorld).sub(focus)
   // Brightness flicker must not swing the silhouette from side to side.
   const amount=1-T.MathUtils.smoothstep(Math.hypot(toLamp.x,toLamp.z),2.4,5.7)
   toLamp.y=Math.max(.8,toLamp.y)
   direction.lerp(toLamp.normalize(),amount*base).normalize()
  }
  camera.position.copy(focus).addScaledVector(direction,14)
  camera.lookAt(focus);camera.updateMatrixWorld()
  // Snap in light space to avoid shimmering as the player walks.
  half.set(0,0,0).applyMatrix4(camera.matrixWorldInverse)
  const step=12/res
  camera.translateX(half.x-Math.round(half.x/step)*step)
  camera.translateY(half.y-Math.round(half.y/step)*step)
  camera.updateMatrixWorld()
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const previous=renderer.getRenderTarget()
  // Borrow world transforms, even in first person. Only the real body casts
  // onto the floor, never the duplicate view-model held by the camera.
  for(const actor of active){
   syncCaster(actor)
   const batch=compare===false?null:batchFor(actor),pivot=actor.joints.pivot
   const regular=batch?.submit(tube.children,pivot)?batch.other:actor.casters
   for(const mesh of regular)if(castsInPose(mesh,pivot)&&!depthPass.collect(mesh))tube.children.push(mesh)
  }
  depthPass.flush(tube.children)
  try{
   renderer.setRenderTarget(rt)
   renderer.render(tube,camera)
  }finally{
   renderer.setRenderTarget(previous);tube.children.length=0
  }
 }
 // Nearby actors are already resolved by the moving depth texture. Exclude
 // them only while updating the large sun atlas to avoid stale double shadows.
 function hold(){
  for(const actor of active)if(actor.shadowDistance<16)for(const mesh of actor.casters){
   if(mesh.castShadow){fallback.push(mesh);mesh.castShadow=false}
  }
 }
 function restore(){for(const mesh of fallback)mesh.castShadow=true;fallback.length=0}
 return {prime,sample,hold,restore}
}
