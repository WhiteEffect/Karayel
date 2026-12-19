import * as T from 'three'

// Use bind-space coordinates so the cut deforms with the skin. The muzzle and
// moving jaw are separate batches, both expressed in the same head coordinates.
export const woundLight=`
 if(abs(cutData.w)>.1){
  float layers=floor(abs(cutData.w)),dir=sign(cutData.w);
  float size=mix(1.,.52,cutHead);
  vec2 radial=cutLocal.xz-vec2(0.,-.54*cutHead);
  float side=smoothstep(-.05,.10,dot(radial,cutData.xy));
  vec2 q=vec2(dot(radial,vec2(-cutData.y,cutData.x)),cutLocal.y-cutData.z)/size;
  float grain=fract(sin(dot(floor(q*117.),vec2(13.13,41.35)))*313.1);
  float u=dot(q,vec2(.78*dir,-.626));
  float v=dot(q,vec2(.626*dir,.78))+.046*sin(4.5*u)+.019*(grain-.5);
  float lane=fract(abs(cutData.w))>.2?clamp(floor(v/.128+.5),-1.,1.):0.;
  float edge=abs(v-.128*lane);
  float taper=1.-smoothstep(.15,.45+.035*layers,abs(u+.047*lane));
  float stain=taper*(1.-smoothstep(.02,.132,edge))*(.54+.32*grain);
  float core=1.-smoothstep(.008,.009+(.023+.005*layers)*taper,edge);
  float fresh=taper*core;
  // Streaks run from the brow toward the cheek and from the lip down the jaw.
  float trail=0.;
  if(cutHead>.5&&cutLocal.z<-.57){
   vec2 cheek=vec2(cutLocal.x*dir,cutLocal.y);
   float y=2.18-cheek.y;
   float run=abs(cheek.x-.156+.083*y+.009*sin(32.*y));
   float chin=abs(abs(cheek.x)-.091+.016*sin(y*21.));
   trail=(1.-smoothstep(.004,.026,run))*smoothstep(-.03,.025,y)*(1.-smoothstep(.13,.21+.045*layers,y));
   trail=max(trail,(1.-smoothstep(.004,.022,chin))*smoothstep(.145,.21,y)*(1.-smoothstep(.27,.36,y)));
   stain=max(stain,.62*exp(-16.*abs(cheek.x-.155)-19.*abs(y)));
  }
  float wet=max(fresh,trail);
  vec3 red=mix(vec3(.12,.001,.003),vec3(.72,.014,.014),.53+.30*grain+.17*sin(u*60.));
  outgoingLight=mix(outgoingLight,vec3(.12,.001,.002),stain*side);
  outgoingLight=mix(outgoingLight,red,wet*side);
  outgoingLight=mix(outgoingLight,vec3(.035,.0005,.001),taper*side*(1.-smoothstep(.002,.012,edge)));
 }
`
// Use the same shader before and after a strike. Its inactive material can
// be shared across rigs. Only the struck zone needs a private uniform.
export const cutSurfaces=new WeakMap()
const dormant=new WeakMap(),intact=new T.Vector4(0,0,0,0),origin=new T.Vector3()
function patch(mat,base,data,face,offset){
  const compile=base.onBeforeCompile,cache=base.customProgramCacheKey()
  mat.customProgramCacheKey=()=>cache+'-wound'
  mat.onBeforeCompile=function(s,renderer){
   compile.call(this,s,renderer)
   s.uniforms.cutData={value:data}
   s.uniforms.cutHead={value:face?1:0}
   s.uniforms.cutOffset={value:offset}
   s.vertexShader='varying vec3 cutLocal; uniform vec3 cutOffset;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #ifdef USE_INSTANCING
     cutLocal=(instanceMatrix*vec4(position,1.)).xyz+cutOffset;
    #else
     cutLocal=position+cutOffset;
    #endif
    #include <project_vertex>`)
   s.fragmentShader='varying vec3 cutLocal; uniform vec4 cutData; uniform float cutHead;\n'+s.fragmentShader.replace('#include <opaque_fragment>',woundLight+'\n#include <opaque_fragment>')
  }
  if(mat!==base)cutSurfaces.set(mat,{
   base,hook:mat.onBeforeCompile,layer:face?-2:-1,dx:offset.x,dy:offset.y,dz:offset.z,data
  })
  mat.needsUpdate=true
  return mat
}
export function paintCuts({head,jaw,pivot,torso}){
 const installed=new WeakSet()
 const faceData=intact.clone(),bodyData=intact.clone(),faceParts=[],bodyParts=[]
 function mount(parent,face,offset,accept){
  const local=new Map(),data=face?faceData:bodyData
  for(const mesh of parent?.children||[]){
   if(!mesh.isMesh||!accept(mesh)||mesh.material.isShaderMaterial)continue
   const base=mesh.material
   if(mesh.userData.dynamicMaterial){
    if(!installed.has(base)){
     installed.add(base)
     patch(base,base,data,face,offset)
    }
    continue
   }
   let mat=dormant.get(base)
   if(!mat){
    mat=patch(base.clone(),base,intact,false,origin)
    dormant.set(base,mat)
   }
   mesh.material=mat
   const parts=face?faceParts:bodyParts
   parts.push({mesh,local,base,face,data,offset})
  }
 }
 mount(head,true,origin,()=>true)
 mount(jaw,true,jaw?.position.clone(),()=>true)
 mount(pivot,false,origin,o=>o.isSkinnedMesh)
 mount(torso,false,origin,o=>o.isInstancedMesh)
 function activate(parts){
  for(const {mesh,local,base,data,face,offset} of parts){
   if(!local.has(base))local.set(base,patch(base.clone(),base,data,face,offset))
   mesh.material=local.get(base)
   mesh.userData.dynamicMaterial=true
  }
  parts.length=0
 }
 return (cuts,visible=true)=>{
  if(cuts?.head){
   faceData.fromArray(cuts.head)
   if(visible&&faceParts.length)activate(faceParts)
  }else faceData.w=0
  if(cuts?.body){
   bodyData.fromArray(cuts.body)
   if(visible&&bodyParts.length)activate(bodyParts)
  }else bodyData.w=0
 }
}
