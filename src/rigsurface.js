import * as T from 'three'
import {woundLight,cutSurfaces} from './cuts.js'

// Keep the original material on each limb for painting, ray hits and previews.
// Only the world pass uses a shared shader. Keys are actual materials, never
// userData, so Three's mesh clones don't serialize per-player state.
export const inkSources=new WeakMap(),surfaceInfo=new WeakMap()
export function surfaceFor(mat){
 const info=surfaceInfo.get(mat)||cutSurfaces.get(mat)
 // A corpse can acquire a custom impact shader after the model was built.
 return info&&mat.onBeforeCompile===info.hook?info:null
}

const varyings=`
 varying vec3 cutLocal;
 flat varying vec4 cutData;
 flat varying float surfaceLayer;
`
const vertex=`
 attribute vec4 localX,localY,localZ,zoneData;
 attribute float zoneLayer;
`
const project=`
 vec4 pointInPart=vec4(position,1.);
 cutLocal=vec3(dot(localX,pointInPart),dot(localY,pointInPart),dot(localZ,pointInPart));
 cutData=zoneData;
 surfaceLayer=zoneLayer;
 #include <project_vertex>`
const paint=`
 if(surfaceLayer<0.){
  float cutHead=surfaceLayer< -1.5?1.:0.;
  ${woundLight}
 }else if(cutLocal.z>.002&&all(lessThan(abs(cutLocal.xy-.5),vec2(.5)))){
  float alpha=texture(brandLayers,vec3(cutLocal.xy,surfaceLayer)).r;
  float light=clamp(.46+.52*length(outgoingLight),.48,1.12);
  outgoingLight=mix(outgoingLight,cutData.rgb*(light+2.08*cutData.w),alpha*.91);
 }
 #include <opaque_fragment>`

export function surfaceMaterials(layers){
 const cache=new WeakMap()
 return base=>{
  let packed=cache.get(base)
  if(packed)return packed
  packed=base.clone()
  const prior=base.onBeforeCompile,key=base.customProgramCacheKey()
  packed.customProgramCacheKey=()=>key+'-rig-surface'
  packed.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer)
   shader.uniforms.brandLayers={value:layers()}
   shader.vertexShader=varyings+vertex+shader.vertexShader.replace('#include <project_vertex>',project)
   shader.fragmentShader=varyings+'uniform highp sampler2DArray brandLayers;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',paint)
  }
  cache.set(base,packed)
  return packed
 }
}

// Retain the bind-space coordinates before instancePass multiplies in the
// actor's world transform. The fourth component stores translation. For
// tattoos also fold the rectangle-to-UV transform into the first two rows.
export function writeSurface(buffer,i,m,at,zone){
 const a=buffer.array,k=buffer.stride*i
 const ink=zone.layer>=0,x=ink?zone.sx:1,y=ink?zone.sy:1
 a[k]=m[at]*x;a[k+1]=m[at+4]*x;a[k+2]=m[at+8]*x;a[k+3]=m[at+12]*x+zone.dx
 a[k+4]=m[at+1]*y;a[k+5]=m[at+5]*y;a[k+6]=m[at+9]*y;a[k+7]=m[at+13]*y+zone.dy
 a[k+8]=m[at+2];a[k+9]=m[at+6];a[k+10]=m[at+10];a[k+11]=m[at+14]+zone.dz
 zone.data.toArray(a,k+12)
 if(ink)a[k+15]=zone.glow.value
 a[k+16]=zone.layer
}
export function makeSurfaceBuffer(geo,size){
 const data=new T.InstancedInterleavedBuffer(new Float32Array(17*size),17,1)
 data.setUsage(T.DynamicDrawUsage)
 for(const [j,name] of ['localX','localY','localZ','zoneData','zoneLayer'].entries())
  geo.setAttribute(name,new T.InterleavedBufferAttribute(data,j===4?1:4,j*4))
 return data
}
