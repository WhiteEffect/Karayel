import * as T from 'three'
import {alphabet} from './pelts.js'

// Quantized XYZ, radius with eraser bit, and three channels in sRGB.
// A stroke is expressed in the rest pose, independent of the animation and camera.
const byte=n=>Math.min(255,Math.max(0,Math.round(n)))
export function dabCode(pos,size,hex,erase){
 const bits=byte(pos.x*255)<<16|byte(pos.y*255)<<8|byte(pos.z*255)
 const rgb=parseInt(hex.slice(1),16)
 return [bits>>18,bits>>12&63,bits>>6&63,bits&63,(erase?32:0)|size,rgb>>18,rgb>>10&63,rgb>>2&63].map(i=>alphabet[i]).join('')
}
export const brushRadius=tool=>1.42+(tool&31)*.49
export const volumeSize=wolf=>wolf?[88,104,84]:[52,112,48]
export const floodCode=hex=>dabCode({x:0,y:0,z:0},31,hex,false)
export function bodyPaint(root,pivot,wolf,initial){
 const [W,H,D]=volumeSize(wolf)
 const scale=wolf?30:48
 const low=new T.Vector3(-W/(2*scale),-.09,-D/(2*scale))
 const size=new T.Vector3(W/scale,H/scale,D/scale)
 const ray=new T.Raycaster(),meshes=[],transforms=new Map()
 pivot.updateWorldMatrix(true,true)
 const inv=pivot.matrixWorld.clone().invert()
 function attach(o){
  if(o.name==='held-tool')return
  if(o.isMesh&&!o.material.isShaderMaterial&&!(o.material.transparent&&!o.material.depthWrite)){
   meshes.push(o)
   transforms.set(o,new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  }
  for(const child of o.children)attach(child)
 }
 attach(pivot)
 let bytes,texture,previous=''
 function mount(){
  bytes=new Uint8Array(W*H*D*4)
  texture=new T.Data3DTexture(bytes,W,H,D)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.unpackAlignment=1
  const shared=new Map()
  for(const mesh of meshes){
   const original=mesh.material,bind=transforms.get(mesh)
   const key=original.id+'/'+bind.elements.join(',')
   let mat=shared.get(key)
   if(!mat){
    const compile=original.onBeforeCompile,prior=original.customProgramCacheKey()
    mat=original.clone()
    mat.userData={...original.userData}
    mat.customProgramCacheKey=()=>prior+'-brush3d'
    mat.onBeforeCompile=function(s,renderer){
     compile.call(this,s,renderer)
     s.uniforms.pigmentMap={value:texture}
     s.uniforms.inkBind={value:bind}
     s.uniforms.inkLow={value:low}
     s.uniforms.inkSpan={value:size}
     s.vertexShader='uniform mat4 inkBind; uniform vec3 inkLow,inkSpan; varying vec3 brushed;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 restPoint=vec4(position,1.);
      #ifdef USE_INSTANCING
       restPoint=instanceMatrix*restPoint;
      #endif
      brushed=((inkBind*restPoint).xyz-inkLow)/inkSpan;
      #include <project_vertex>`)
     s.fragmentShader='uniform highp sampler3D pigmentMap; varying vec3 brushed;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec4 dab=texture(pigmentMap,brushed);
      float contrast=.13+1.21*sqrt(max(.0,dot(outgoingLight,vec3(.25,.66,.09))));
      vec3 dyeLit=pow(dab.rgb/max(dab.a,.01),vec3(2.2))*contrast;
      outgoingLight=mix(outgoingLight,dyeLit,dab.a*.975);
      #include <opaque_fragment>`)
    }
    shared.set(key,mat)
   }
   if(mesh.userData.dynamicMaterial&&original!==root.userData.blade&&original!==root.userData.toes)old.add(original)
   mesh.material=mat;mesh.userData.dynamicMaterial=true
  }
 }
 const old=new Set()
 function point(code){
  const [a,b,c,d,tool,r,g,blue]=Array.from(code,v=>alphabet.indexOf(v))
  if(tool===31){
   const pixel=new Uint8Array([r*4,g*4,blue*4,255])
   new Uint32Array(bytes.buffer).fill(new Uint32Array(pixel.buffer)[0])
   return
  }
  const pos=a<<18|b<<12|c<<6|d
  const X=(pos>>16)*W/255-.5,Y=(pos>>8&255)*H/255-.5,Z=(pos&255)*D/255-.5
  const radius=brushRadius(tool),erase=tool>=32
  for(let z=Math.max(0,Math.ceil(Z-radius));z<=Math.min(D-1,Z+radius);z++)
   for(let y=Math.max(0,Math.ceil(Y-radius));y<=Math.min(H-1,Y+radius);y++)
    for(let x=Math.max(0,Math.ceil(X-radius));x<=Math.min(W-1,X+radius);x++){
     if((x-X)**2+(y-Y)**2+(z-Z)**2>radius*radius)continue
     const i=((z*H+y)*W+x)*4
     bytes[i]=erase?0:r*4;bytes[i+1]=erase?0:g*4;bytes[i+2]=erase?0:blue*4;bytes[i+3]=erase?0:255
    }
 }
 const layer=root.userData.bodyPaint={
  set(code){
   if(previous===code)return
   if(!texture)mount()
   if(!code.startsWith(previous)){bytes.fill(0);previous=''}
   for(let i=previous.length;i<code.length;i+=8)point(code.slice(i,i+8))
   previous=code;texture.needsUpdate=true
  },
  hit(camera,x,y){
   ray.setFromCamera({x,y},camera)
   const contact=ray.intersectObjects(meshes,false).find(h=>h.object.visible)
   if(!contact)return null
   const {face,object,barycoord,instanceId}=contact
   const at=T.Triangle.getInterpolatedAttribute(object.geometry.attributes.position,face.a,face.b,face.c,barycoord,new T.Vector3())
   if(instanceId!=null){
    const matrix=new T.Matrix4()
    object.getMatrixAt(instanceId,matrix);at.applyMatrix4(matrix)
   }
   return at.applyMatrix4(transforms.get(object)).sub(low).divide(size)
  },
  dispose(){texture?.dispose();for(const mat of old)mat.dispose()}
 }
 layer.set(initial)
}