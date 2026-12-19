import * as T from 'three'
import {maskPixels,side} from './pelts.js'
import * as M from '../art/models.js'

// A bind-space projection bends with the chest even as its skeleton turns.
// Existing tattoos continue to use their own UVs and strength.
export function insignia(root,torso,look,body){
 const bytes=new Uint8Array(side*side*4),rgb=new T.Color(look.colors[5])
 const texture=new T.DataTexture(bytes,side,side,T.RGBAFormat)
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter
 let previous
 const sign=root.userData.insignia={set(text){
  if(previous===text)return
  previous=text
  const bits=maskPixels(text)
  for(let i=0;i<bits.length;i++){
   const a=i*4
   bytes[a]=bytes[a+1]=bytes[a+2]=255;bytes[a+3]=bits[i]*255
  }
  texture.needsUpdate=true
 },dispose(){texture.dispose()}}
 sign.set(look.mask)
 if(!body){
  // The automaton has rigid plates rather than a skin.
  for(const back of [false,true]){
   const material=new T.MeshBasicMaterial({map:texture,color:rgb,transparent:true,depthWrite:false})
   const panel=new T.Mesh(new T.PlaneGeometry(.54,.48),material)
   panel.userData.dynamicGeometry=panel.userData.dynamicMaterial=true
   panel.position.set(0,1.788,back?.546:-.461)
   panel.rotation.set(0,back?0:Math.PI,0)
   texture.flipY=true
   torso.add(panel)
  }
  return
 }
 const original=body.onBeforeCompile,key=body.customProgramCacheKey()
 body.customProgramCacheKey=()=>key+'-player-insignia'
 body.onBeforeCompile=function(shader,renderer){
  original.call(this,shader,renderer)
  shader.uniforms.stamp={value:texture}
  shader.uniforms.dye={value:rgb}
  shader.vertexShader='varying vec3 originFur;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   originFur=position;`)
  shader.fragmentShader='varying vec3 originFur; uniform vec3 dye;uniform sampler2D stamp;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 area=vec2((originFur.z>0.?1.:-1.)*originFur.x/.78,(1.58-originFur.y)/.72)+.5;
   float edge=min(min(area.x,1.-area.x),min(area.y,1.-area.y));
   float coverage=texture2D(stamp,area).a*smoothstep(0.,.025,edge);
   vec3 dyed=dye*(.38+dot(outgoingLight,vec3(.42,.81,.27)));
   outgoingLight=mix(outgoingLight,dyed,coverage*.95);
   #include <opaque_fragment>`)
 }
}

export function headpiece(k,look,face,hair,armor,silver){
 const [fur,,dark,light,,accent]=look.colors
 const y=k===4?2.526:2.357,z=k===4?-.127:-.344
 for(const s of [-1,1]){
  if(look.crest===1){
   for(let i=0;i<4;i++){
    const t=i/3
    face(i===0?dark:light,s*(.204+.19*t),y+.047+.358*t,z+.06*t*t,
      .145-.079*t,.259-.031*t,.143-.079*t,0,-s*(.79-.66*t),.42*t,M.fang,silver)
   }
  }
  if(look.crest===2)for(let i=0;i<6;i++){
   const t=i/5
   face(i%3===0?accent:i%2?light:fur,s*(.07+t*.206),y+.04-.16*t,z+.58*t,
     .159,.628-.205*t,.194,0,-s*(.36+.63*t),.88+.54*t,M.tuft,hair)
  }
  if(look.crest===3)for(let i=0;i<3;i++){
   face(i===0?accent:light,s*(.053+i*.104),y+.098-i*.021,z-.116,.112,.437-i*.073,.138,0,-s*(.13+.34*i),.18,M.crystal,armor)
   face(dark,s*(.065+i*.086),y-.005,z-.143,.172,.102,.182,0,0,0,M.pad,silver)
  }
 }
}

