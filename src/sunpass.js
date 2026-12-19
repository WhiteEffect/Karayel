import * as T from 'three'
import {instancePass} from './drawpacks.js'

// Capture the light's list before applying camera-only occlusion. This keeps
// off-screen shadows while letting the colour pass cull on atlas frames too.
// Three r186 calls shadowMap.render during projection, with the renderer's
// target and lighting state already set up. Only replace its input scene.
export function sunPass(){
 const casters=new T.Scene(),hidden=[]
 casters.matrixWorldAutoUpdate=false
 const packs=[T.FrontSide,T.BackSide,T.DoubleSide].map(side=>instancePass(new T.MeshDepthMaterial({side})))
 let volume
 function visit(o){
  if(!o.visible)return
  if(o.castShadow&&(o.isMesh||o.isLine||o.isPoints)){
   const m=o.material
   // Custom depth, cutouts, and deformed meshes use Three's own depth path.
   if(o.isInstancedMesh&&o.userData.rigid&&!o.children.length&&o.layers.isEnabled(0)&&
      m.visible&&!m.transparent&&!m.alphaTest&&!m.alphaMap&&!m.displacementMap&&
      !m.wireframe&&m.shadowSide==null&&!o.customDepthMaterial&&!m.clippingPlanes&&!m.isShaderMaterial){
    // Packing replaces the leaves with an uncullable draw. Apply the same
    // light frustum test as WebGLShadowMap before dropping their bounds.
    if(volume&&o.frustumCulled&&!o.intersectsFrustum(volume))return
    if(packs[m.side]?.collect(o))return
   }
   casters.children.push(o)
   // WebGLShadowMap will descend into this branch itself.
   return
  }
  for(const child of o.children)visit(child)
 }
 let original,map
 function draw(lights,scene,camera){
  // Restore direct leaf visibility just for the atlas. Parent visibility was
  // already resolved in visit(), before the view pass packed the live rigs.
  for(const obj of casters.children)if(!obj.visible){hidden.push(obj);obj.visible=true}
  try{return original.call(this,lights,casters,camera)}
  finally{
   for(const obj of hidden)obj.visible=false
   hidden.length=0
   this.render=original
  }
 }
 function capture(renderer,scene){
  map=renderer.shadowMap
  original=map.render
  const sun=scene.userData.sun
  if(sun?.isDirectionalLight&&sun.castShadow){
   sun.shadow.updateMatrices(sun)
   volume=sun.shadow.getFrustum()
  }
  visit(scene)
  volume=null
  for(const pack of packs)pack.flush(casters.children)
  map.render=draw
 }
 function restore(){
  if(map?.render===draw)map.render=original
  casters.children.length=0
  map=original=null
 }
 return {capture,restore}
}
