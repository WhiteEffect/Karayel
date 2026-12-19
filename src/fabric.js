import * as T from 'three'
import {designParts,maskPixels,side} from './pelts.js'

// Clothing is shaded in bind space so the print follows the spine, even when
// the character is wearing an independently instanced chest plate.
export function fabricPaint(root,code,body){
 const look=designParts(code)
 if(!look)return null
 const textile=look.colors.map(c=>new T.Color(c))
 const image=new T.DataTexture(new Uint8Array(side*side),side,side,T.RedFormat)
 image.minFilter=image.magFilter=T.LinearFilter
 const materials=new Map()
 let previous
 const paint=(source,plate=false)=>{
  if(materials.has(source))return materials.get(source)
  const mat=source.clone()
  materials.set(source,mat)
  mat.customProgramCacheKey=()=>plate?'custom-breastplate':'custom-fabric'
  mat.onBeforeCompile=shader=>{
   const cropped=!plate&&(body===3||body===5)
   shader.uniforms.printArea={value:cropped?new T.Vector3(.202,.16,1.387):new T.Vector3(.282,.246,1.409)}
   shader.uniforms.thread={value:textile}
   shader.uniforms.sealMap={value:image}
   const varying='varying vec3 cutPoint; varying float sectionId;\n'
   shader.vertexShader=varying+(plate?'':'attribute float fabricZone;\n')+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n'+(plate?'cutPoint=(instanceMatrix*vec4(position,1.)).xyz;sectionId=1.;':'cutPoint=position;sectionId=fabricZone;'))
   shader.fragmentShader=varying+'uniform vec3 printArea;uniform vec3 thread[6];uniform sampler2D sealMap;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    if(sectionId>.5){
     vec3 tint=thread[int(sectionId+.5)-1];
     if(min(tint.r,min(tint.g,tint.b))<.998){
      float lightness=dot(diffuseColor.rgb,vec3(.213,.715,.072));
      vec3 cloth=tint*(.067+1.57*sqrt(max(lightness,0.)));
      diffuseColor.rgb=mix(diffuseColor.rgb,cloth,.88);
     }
     if(sectionId<4.5){
      vec2 area=vec2((cutPoint.z>0.?1.:-1.)*cutPoint.x/printArea.x,(printArea.z-cutPoint.y)/printArea.y)+.5;
      float edge=min(min(area.x,1.-area.x),min(area.y,1.-area.y));
      float mark=texture2D(sealMap,area).r*smoothstep(0.,.022,edge);
      diffuseColor.rgb=mix(diffuseColor.rgb,thread[5]*(.78+.32*diffuseColor.rgb),mark);
     }
    }`)
  }
  return mat
 }
 const fabric=root.userData.fabric={paint,set(mask){
  if(previous===mask)return
  previous=mask
  const pixels=maskPixels(mask)
  for(let i=0;i<pixels.length;i++)image.image.data[i]=pixels[i]*255
  image.needsUpdate=true
 },dispose(){
  image.dispose()
  for(const mat of materials.values())mat.dispose()
 }}
 fabric.set(look.mask)
 return fabric
}
