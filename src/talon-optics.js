import * as T from 'three'

// Trace the reflected eye ray through the resolved arena depth. Only the
// separate view-model pass may sample the arena targets; never sample an
// attachment while the same framebuffer is bound for writing.
const state=new WeakMap()
function bindings(renderer){
 let u=state.get(renderer)
 if(!u){
  u={clawScene:{value:null},clawDepth:{value:null},clawView:{value:new T.Vector4()},clawSteps:{value:0}}
  state.set(renderer,u)
 }
 return u
}
export function traceClaws(renderer,cam,rt,steps){
 const u=bindings(renderer)
 u.clawSteps.value=steps||0
 u.clawScene.value=steps?rt.texture:null
 u.clawDepth.value=steps?rt.depthTexture:null
 if(steps)u.clawView.value.set(cam.projectionMatrix.elements[0]*.5,cam.projectionMatrix.elements[5]*.5,cam.near,cam.far)
}
const reflection=`
 uniform sampler2D clawScene, clawDepth;
 uniform vec4 clawView;
 uniform int clawSteps;
 vec3 talonReflect(vec3 base,vec3 normalV,vec3 toEye){
  if(clawSteps<1)return base;
  vec3 eyeDir=normalize(toEye);
  vec3 r=reflect(-eyeDir,normalV);
  vec3 start=-toEye+normalV*.018;
  float edge=pow(1.-clamp(dot(eyeDir,normalV),0.,1.),3.);
  vec3 env=mix(vec3(.049,.027,.017),vec3(.28,.39,.52),smoothstep(-.34,.74,r.y));
  float prev=.0;
  for(int stepId=1;stepId<=10;stepId++){
   if(stepId>clawSteps)break;
   float f=float(stepId)/float(clawSteps);
   float travel=.07+f*(1.25+15.*f);
   vec3 samplePos=start+r*travel;
   if(samplePos.z>=-clawView.z)break;
   vec2 uv=.5-clawView.xy*samplePos.xy/samplePos.z;
   float margin=max(abs(uv.x-.5),abs(uv.y-.5));
   if(margin>=.499)break;
   float d=texture2D(clawDepth,uv).r;
   float surface=clawView.z*clawView.w/mix(clawView.w,clawView.z,d);
   float gap=-samplePos.z-surface;
   if(gap>=.0&&gap<.18+(travel-prev)*abs(r.z)){
    vec3 radiance=texture2D(clawScene,uv).rgb;
    env=mix(env,min(radiance,vec3(2.4)),1.-smoothstep(.40,.5,margin));
    break;
   }
   prev=travel;
  }
  return base*(.96-.085*edge)+env*(.22+.54*edge);
 }`
export function polishedClaw(mat){
 mat.specular.setHex(0xb9cbd1);mat.shininess=72
 mat.customProgramCacheKey=()=>'claw-reflection-v1'
 mat.onBeforeCompile=function(s,renderer){
  Object.assign(s.uniforms,bindings(renderer))
  s.fragmentShader=reflection+'\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight=talonReflect(outgoingLight,normal,vViewPosition);
   #include <opaque_fragment>`)
 }
}
