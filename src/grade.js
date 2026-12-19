import * as T from 'three'
import {instancePass} from './drawpacks.js'
import {traceClaws} from './talon-optics.js'
import {rays} from './raytrace.js'

// Keep the HUD out of the depth, light diffusion and colour passes.
export function lightingPass(renderer){
 const size=new T.Vector2()
 // The view-model layer contains only the local rig and the arena lights.
 // Reuse their world transforms and the exact shadow textures from the world.
 const foreground=new T.Scene(),claws=instancePass(null,1)
 foreground.matrixWorldAutoUpdate=false
 const lights=[]
 const hdr=!!renderer.extensions.has('EXT_color_buffer_float')
 const fromSun=new T.Vector3(-81,48,-29).normalize(),forward=new T.Vector3()
 const rt=new T.WebGLRenderTarget(1,1,{
  // The arena is opaque. Pack the three HDR channels into one 32-bit texel.
  type:hdr?T.UnsignedInt101111Type:T.UnsignedByteType,format:hdr?T.RGBFormat:T.RGBAFormat,
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:0
 })
 // AO, ray visibility, bloom and solar scatter are spatially smooth.
 // Store signed light deltas, with eye depth for silhouette rejection.
 const lightField=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
 const uniforms={
  lightField:{value:lightField.texture},
  projectUV:{value:new T.Vector2()},sunRay:{value:new T.Vector3()},fireView:{value:new T.Vector4()},raySteps:{value:0},
  clarity:{value:1},frame:{value:rt.texture},depthMap:{value:rt.depthTexture},
  sunUV:{value:new T.Vector3()},planes:{value:new T.Vector2()},pixel:{value:new T.Vector2()},focal:{value:1}
 }
 const shader=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 coord;
   uniform sampler2D frame,depthMap,lightField;
   uniform vec2 pixel,planes;
   uniform float focal,clarity;
   uniform vec3 sunUV;
   float eye(vec2 uv){
    float z=texture2D(depthMap,uv).x;
    return planes.x*planes.y/max(.0001,planes.y*(1.-z)+planes.x*z);
   }
   ${rays}
   // Opposite samples cancel the slope of a continuous wall or floor.
   float contact(vec2 delta,float here,float radius){
    float a=here-eye(coord+delta),b=here-eye(coord-delta);
    float cut=radius*2.4;
    a*=1.-smoothstep(cut,cut*2.,abs(a));
    b*=1.-smoothstep(cut,cut*2.,abs(b));
    return smoothstep(.065,.79,(a+b)/radius);
   }
   void main(){
    vec3 c=texture2D(frame,coord).rgb;
    #ifdef INDIRECT_ONLY
     vec3 source=c;
    #else
    // Limit sharpening to local colour range so silhouettes keep smooth edges.
    {
     vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
     vec3 n=texture2D(frame,coord+dy).rgb,s=texture2D(frame,coord-dy).rgb;
     vec3 e=texture2D(frame,coord+dx).rgb,w=texture2D(frame,coord-dx).rgb;
     vec3 lo=min(min(n,s),min(e,w)),hi=max(max(n,s),max(e,w));
     vec3 mean=(n+s+e+w)*.25;
     float contrast=dot(hi-lo,vec3(.213,.715,.072))/(.06+dot(mean,vec3(.213,.715,.072)));
     vec3 detail=(c-mean)*clarity*(1.16-.88*smoothstep(.1,1.5,contrast));
     // Reuse the sharpening neighbourhood to smooth staircase edges.
     // Very fine highlights and single-pixel markings retain their contrast.
     vec3 luma=vec3(.213,.715,.072);
     vec2 grad=vec2(dot(e-w,luma),dot(n-s,luma));
     float strength=max(abs(grad.x),abs(grad.y));
     float line=smoothstep(.04,.32,strength/(.08+dot(mean,luma)));
     float corner=min(abs(grad.x),abs(grad.y))/(strength+.001);
     vec3 along=abs(grad.x)>abs(grad.y)?(n+s)*.5:(w+e)*.5;
     c=mix(clamp(c+detail,min(c,lo)*.94,max(c,hi)*1.06),along,line*(.15+.29*corner));
    }
    #endif
    #ifdef COMBINE_LIGHT
     // Reject illumination from a different surface at edges and foreground silhouettes.
     vec4 diffuse=texture2D(lightField,coord);
     float dz=abs(eye(coord)-diffuse.w);
     c+=diffuse.rgb*(1.-smoothstep(.09,.36,dz/max(.1,diffuse.w)));
    #else
    float z=eye(coord);
    if(raySteps>0)c=rayLight(c,z);
    float occ=0.;
    if(z<55.){
     vec2 ray=vec2(.958,.287);
     for(int j=0;j<6;j++){
      float d=float(j);
      float reach=.062+.021*d*d;
      float r=clamp(reach*focal/max(z,.08),1.5,30.);
      occ+=contact(ray*pixel*r,z,r*z/focal);
      ray=mat2(.362,.932,-.932,.362)*ray;
     }
     occ*=.165*(1.-smoothstep(20.,55.,z));
    }
    vec3 spill=vec3(0.);
    for(int i=0;i<7;i++){
     float a=float(i)*2.39996;
     vec2 uv=coord+vec2(cos(a),sin(a))*pixel*(1.4+float(i)*1.28);
     vec3 light=texture2D(frame,uv).rgb;
     spill+=min(light,vec3(2.4))*smoothstep(.83,1.73,max(max(light.r,light.g),light.b));
    }
    c*=vec3(1.)-vec3(.65,.59,.48)*occ;
    c+=spill*.011;
    // Occlusion from the resolved depth prevents the sun from shining through roofs.
    vec2 towards=sunUV.xy-coord;
    float angle=length(towards*vec2(pixel.y/pixel.x,1.));
    if(sunUV.z>0.&&angle<.76){
     float scatter=0.;
     for(int j=0;j<12;j++){
      float k=(float(j)+.5)/12.;
      vec2 at=coord+towards*k;
      scatter+=smoothstep(240.,325.,eye(at))*(.6+.4*k);
     }
     float falloff=exp(-5.4*angle);
     c+=vec3(1.,.71,.43)*scatter*.027*falloff*sunUV.z;
    }
     #ifdef INDIRECT_ONLY
      gl_FragColor=vec4(c-source,z);
      return;
     #endif
    #endif
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l),c,.91);
    c*=mix(vec3(.89,.985,1.092),vec3(1.09,1.025,.93),smoothstep(.032,.37,l));
    c=max(c,vec3(0.));
    // Smooth shoulder preserves chroma and detail on illuminated fur and metal.
    float peak=max(c.r,max(c.g,c.b));
    c*=1.095;
    if(peak>.51){
     float shoulder=.51+.47*(1.-exp(-2.09*(peak-.51)));
     c=mix(c*(shoulder/peak),vec3(shoulder),.11*smoothstep(1.,3.,peak));
    }
    c*=.87+.13*smoothstep(.006,.13,l);
    vec2 edge=coord*2.-1.;
    c*=1.-.145*smoothstep(.35,1.95,dot(edge,edge));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 })
 const separate=hdr
 const indirect=new T.ShaderMaterial({
  uniforms,vertexShader:shader.vertexShader,fragmentShader:shader.fragmentShader,
  defines:{INDIRECT_ONLY:1},depthTest:false,depthWrite:false,toneMapped:false
 })
 if(separate)shader.defines.COMBINE_LIGHT=1
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),shader),camera=new T.Camera()
 quad.frustumCulled=false
 function visibleMaterials(scene,cam){
  const queue=new T.Group()
  scene.traverseVisible(o=>{
   if((o.isMesh||o.isPoints||o.isSprite||o.isLine)&&o.layers.test(cam.layers))queue.children.push(o)
  })
  return queue
 }
 // ANGLE can postpone pipeline validation until the first actual draw.
 // Submit the weapon variants once behind the loading screen. The camera
 // stays on the display layer so the colour and depth formats match play.
 function primeWeapons(preload,cam){
  const limit=foreground.children.length,oldRect=renderer.getScissor(new T.Vector4())
  const oldTest=renderer.getScissorTest(),changed=[]
  try{
   preload.traverse(o=>{
    if(!o.isMesh)return
    changed.push([o,o.visible,o.frustumCulled,o.layers.mask])
    o.visible=true;o.frustumCulled=false;o.layers.set(1)
    foreground.children.push(o)
   })
   renderer.setScissor(0,0,1,1);renderer.setScissorTest(true)
   renderer.render(foreground,cam)
  }finally{
   foreground.children.length=limit
   renderer.setScissor(oldRect);renderer.setScissorTest(oldTest)
   for(const [o,visible,cull,mask] of changed){
    o.visible=visible;o.frustumCulled=cull;o.layers.mask=mask
   }
  }
 }
 function draw(scene,cam,enabled=true,hands=false,clarity=1,raySteps=0,scale=1){
  renderer.userDataSceneScale=enabled?scale:1
  function drawHands(){
   const preload=scene.userData.preloadHands
   if(!hands&&!preload)return
   if(!lights.length)scene.traverse(o=>{if(o.isLight&&o.layers.isEnabled(1))lights.push(o)})
   foreground.fog=scene.fog
   foreground.children.length=0
   foreground.children.push(...lights)
   if(scene.userData.viewActor)foreground.children.push(scene.userData.viewActor)
   const auto=renderer.autoClear
   renderer.autoClear=false
   cam.layers.set(1)
   try{
    if(preload){
     renderer.compile(preload,cam,foreground)
     primeWeapons(preload,cam)
     delete scene.userData.preloadHands
    }
    if(hands){
     renderer.clearDepth()
     traceClaws(renderer,cam,rt,enabled?raySteps:0)
     claws.group(foreground)
     renderer.render(foreground,cam)
    }
   }finally{traceClaws(renderer,null,null,0);claws.restore();cam.layers.set(0);renderer.autoClear=auto;foreground.children.length=0}
  }
  // Prepare dormant impact effects against the same lighting and output
  // format as the world. They stay invisible until the simulation needs them.
  function world(){
   let loaded
   // Queue links for the complete first view before the first draw asks
   // for active uniforms. Use the actual target, lights and camera layers.
   if(scene.userData.preload){
    const queue=visibleMaterials(scene,cam)
    queue.children.push(scene.userData.preload)
    loaded=renderer.compile(queue,cam,scene)
   }
   renderer.render(scene,cam)
   if(loaded){
    for(const material of loaded){
     const map=material.map
     if(map?.image?.width&&map.image.height&&!map.isRenderTargetTexture)renderer.initTexture(map)
    }
    delete scene.userData.preload
   }
  }
  if(!enabled){world();drawHands();return}
  cam.updateMatrixWorld()
  if(scene.userData.sky)fromSun.copy(scene.userData.sky.solar.value)
  uniforms.raySteps.value=scene.userData.cover===1&&!scene.userData.fireLight?.intensity?0:raySteps
  if(raySteps){
   const light=scene.userData.fireLight,fire=uniforms.fireView.value
   const m=cam.projectionMatrix.elements
   uniforms.projectUV.value.set(m[0]*.5,m[5]*.5)
   uniforms.sunRay.value.copy(fromSun).transformDirection(cam.matrixWorldInverse).multiplyScalar(1-(scene.userData.cover||0))
   if(light?.intensity>0){
    fire.set(0,0,0,1).applyMatrix4(light.matrixWorld).applyMatrix4(cam.matrixWorldInverse)
    fire.w=light.intensity/10
   }else fire.w=0
  }
  const uv=uniforms.sunUV.value.copy(cam.position).addScaledVector(fromSun,350).project(cam)
  uv.x=.5+.5*uv.x;uv.y=.5+.5*uv.y
  uv.z=cam.getWorldDirection(forward).dot(fromSun)>.4&&uv.x>=0&&uv.x<=1&&uv.y>=0&&uv.y<=1?1-(scene.userData.cover||0):0
  renderer.getDrawingBufferSize(size)
  if(scale<1)size.multiplyScalar(scale).round()
  rt.setSize(size.x,size.y)
  uniforms.clarity.value=clarity
  uniforms.planes.value.set(cam.near,cam.far)
  uniforms.pixel.value.set(1/size.x,1/size.y)
  uniforms.focal.value=cam.projectionMatrix.elements[5]*size.y*.5
  renderer.setRenderTarget(rt);world()
  if(separate){
   lightField.setSize(Math.ceil(size.x*.5),Math.ceil(size.y*.5))
   renderer.setRenderTarget(lightField)
   quad.material=indirect
   try{renderer.render(quad,camera)}finally{quad.material=shader}
  }
  renderer.setRenderTarget(null);renderer.render(quad,camera)
  drawHands()
 }
 // While the desktop lobby is idle, submit the static material variants only.
 // No gameplay, texture readbacks, draws, or link polling in the menu.
 draw.prime=(scene,cam,hdr)=>{
  const previous=renderer.getRenderTarget(),queue=visibleMaterials(scene,cam)
  try{
   if(hdr)renderer.setRenderTarget(rt)
   renderer.compile(queue,cam,scene)
  }finally{renderer.setRenderTarget(previous)}
 }
 return draw
}
