import * as T from 'three'
import {drawFragment,emblemCanvas,fragments} from './fragments.js'
import {inkSources} from './rigsurface.js'
import {inks} from './ink.js'

// Project the same outlines used by the collection into bind space. Working
// before skinning keeps the ink on the surface as the joint bends.
const cache=new Map()
export function pieceMask(id,zone){
 const code=zone*inks.length+id
 if(!cache.has(code)){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const c=canvas.getContext('2d')
  c.scale(2.56,2.56);c.fillStyle='white'
  drawFragment(c,id,zone)
  cache.set(code,new T.CanvasTexture(canvas))
 }
 return cache.get(code)
}
export const masks=inks.map((_,i)=>pieceMask(i,0))

// Keep all limb masks at their original 256px resolution in one R8 texture.
// CanvasTexture flips Y on upload. Typed array textures need that flip here.
let arrayTexture,prepared,maskWorker
const n=256,count=4*inks.length
// Pure rasterizer shared by the inline worker and the file:// fallback.
function bakeLayers(canvas,paths,n){
 const bytes=new Uint8Array(n*n*paths.length)
 canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.scale(n/100,n/100);ctx.fillStyle='white'
 for(let layer=0;layer<paths.length;layer++){
  ctx.clearRect(0,0,100,100)
  ctx.fill(new Path2D(paths[layer]),'evenodd')
  const data=ctx.getImageData(0,0,n,n).data
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)
   bytes[(layer*n+n-y-1)*n+x]=data[(n*y+x)*4+3]
 }
 return bytes
}
function paths(){
 return Array.from({length:count},(_,layer)=>fragments[layer%inks.length][1+Math.floor(layer/inks.length)])
}
function endBake(){
 maskWorker?.terminate();maskWorker=null
}
export function prepareInk(){
 if(prepared||arrayTexture||maskWorker||typeof Worker!=='function'||typeof OffscreenCanvas!=='function')return
 const code='onmessage=({data})=>{try{const a=('+bakeLayers.toString()+')(new OffscreenCanvas(1,1),data.paths,data.size);postMessage(a,[a.buffer])}catch{postMessage(null)}}'
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
 try{
  maskWorker=new Worker(url,{name:'Karayel • Dövme dokuları'})
  maskWorker.onmessage=({data})=>{
   if(!arrayTexture&&data?.length===n*n*count)prepared=data
   endBake()
  }
  maskWorker.onerror=endBake
  maskWorker.postMessage({paths:paths(),size:n})
 }catch{endBake()}finally{URL.revokeObjectURL(url)}
}
export function maskLayers(){
 if(arrayTexture)return arrayTexture
 endBake()
 const bytes=prepared||bakeLayers(document.createElement('canvas'),paths(),n)
 prepared=null
 const texture=new T.DataArrayTexture(bytes,n,n,count)
 texture.format=T.RedFormat
 texture.magFilter=T.LinearFilter
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=texture.needsUpdate=true
 arrayTexture=texture
 return texture
}
export function marked(source,areas){
 const mat=source.clone()
 const key=source.customProgramCacheKey()+'-skin-marks-'+areas.length
 mat.customProgramCacheKey=()=>key
 if(areas.length===1){
  const {zone,id,x,y,w,h,howlGlow}=areas[0]
  if(zone>=1&&zone<=4)inkSources.set(mat,{source,layer:(zone-1)*inks.length+id,
   sx:1/w,sy:1/h,dx:.5-x/w,dy:.5-y/h,dz:0,data:new T.Color(inks[id].color),glow:howlGlow||{value:0}})
 }
 mat.onBeforeCompile=function(shader,renderer){
  source.onBeforeCompile.call(this,shader,renderer)
  shader.vertexShader='varying vec3 inkPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   #ifdef USE_INSTANCING
    inkPoint=(instanceMatrix*vec4(position,1.)).xyz;
   #else
    inkPoint=position;
   #endif
  `)
  shader.uniforms.howlGlow=areas[0].howlGlow||{value:0}
  let header='varying vec3 inkPoint;uniform float howlGlow;\n',paint=''
  areas.forEach(({id,zone,x,y,w,h},i)=>{
   const name='brand'+i
   shader.uniforms[name]={value:pieceMask(id,zone)}
   shader.uniforms[name+'Area']={value:new T.Vector4(x,y,1/w,1/h)}
   shader.uniforms[name+'Tint']={value:new T.Color(inks[id].color)}
   header+='uniform sampler2D '+name+';uniform vec4 '+name+'Area;uniform vec3 '+name+'Tint;\n'
   paint+=`{
    vec2 markUv=(inkPoint.xy-${name}Area.xy)*${name}Area.zw+.5;
    if(inkPoint.z>.002 && all(lessThan(abs(markUv-.5),vec2(.5)))){
     float alpha=texture2D(${name},markUv).a;
     float light=clamp(.46+.52*length(outgoingLight),.48,1.12);
     outgoingLight=mix(outgoingLight,${name}Tint*(light+2.08*howlGlow),alpha*.91);
    }
   }\n`
  })
  shader.fragmentShader=header+shader.fragmentShader.replace('#include <opaque_fragment>',paint+'#include <opaque_fragment>')
 }
 return mat
}
const medallions=new Map()
export function medal(id,zone){
 const key=zone*inks.length+id
 if(!medallions.has(key)){
  const map=new T.CanvasTexture(emblemCanvas(id,zone,inks[id].color))
  map.colorSpace=T.SRGBColorSpace
  medallions.set(key,map)
 }
 const mat=new T.MeshBasicMaterial({map:medallions.get(key),transparent:true,depthWrite:false,side:T.DoubleSide})
 const mesh=new T.Mesh(new T.PlaneGeometry(.55,.55),mat)
 mesh.userData.dynamicMaterial=mesh.userData.dynamicGeometry=true
 mesh.position.z=.1
 return mesh
}