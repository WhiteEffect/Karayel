import * as T from 'three'

// Map the same sky that wraps the arena onto the polished parts of the weapons.
export function polished(material,sky,strength){
 material.specular.setHex(0xb4defb)
 material.shininess=48
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,sky)
  s.uniforms.shine={value:strength}
  s.fragmentShader='uniform vec3 solar,zenith,horizon,sunlight; uniform float shine;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   // Wear follows the texture atlas, including the brushed direction on blades.
   float wear=dot(diffuseColor.rgb,vec3(.28,.58,.14));
   float height=texture2D(map,vMapUv).g;
   vec2 grain=vec2(dFdx(height),dFdy(height));
   normal=normalize(normal+vec3(clamp(grain,vec2(-.12),vec2(.12))*.46,0.));
   vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   vec3 env=mix(horizon,zenith,1.-exp(-max(0.,ray.y)*3.9));
   float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.);
   float polish=shine*(.52+.55*smoothstep(.07,.57,wear));
   vec3 skyGlint=sunlight*pow(max(0.,dot(ray,solar)),36.);
   #ifdef SHELTER_LIGHT
    env=mix(env,mix(vec3(.31,.19,.11),vec3(.14,.086,.064),clamp(ray.y,0.,1.)),interior);
    skyGlint*=1.-interior;
    skyGlint+=wellColor*well*pow(max(0.,dot(ray,fromBelow)),5.)*.48;
   #endif
   outgoingLight+=polish*((.1+edge*.57)*mix(vec3(.14,.18,.2),env,smoothstep(.05,.44,ray.y))+skyGlint);
   #include <opaque_fragment>
  `)
 }
 material.needsUpdate=true
}

// Render a second view below the paving. Project it into world space, so a
// lower refresh rate on slower GPUs doesn't make the reflections slide.
export function wetStone(floors){
 const rt=new T.WebGLRenderTarget(512,288)
 const reflection=new T.PerspectiveCamera()
 const matrix=new T.Matrix4()
 const active={value:0}
 const direction=new T.Vector3()
 const hidden=[]
 function exclude(o){
  if(!o.visible)return
  if(o.userData.skipMirror||o.isSprite||o.isPoints||floors.includes(o.material)){
   hidden.push(o)
   o.visible=false
   return
  }
  for(const child of o.children)exclude(child)
 }
 let last=-1,previousY,primed=false
 for(let mat of floors){
  mat.onBeforeCompile=s=>{
   s.uniforms.mirrorTex={value:rt.texture}
   s.uniforms.mirrorVP={value:matrix}
   s.uniforms.mirrorAmount=active
   s.vertexShader='uniform mat4 mirrorVP; varying vec4 mirrorPoint;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    mirrorPoint=mirrorVP*modelMatrix*instanceMatrix*vec4(transformed,1.);
   `)
   s.fragmentShader='uniform sampler2D mirrorTex; uniform float mirrorAmount; varying vec4 mirrorPoint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float wet=smoothstep(.012,.132,diffuseColor.g);
    float gloss=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    if(mirrorAmount<0.){
     // The low-power floor catches the lit stone at grazing angles without a second world pass.
     outgoingLight+=wet*gloss*gloss*(outgoingLight*.18+vec3(.018,.024,.034));
    }else if(mirrorAmount>0.){
    vec2 uvR=mirrorPoint.xy/max(.001,mirrorPoint.w)*.5+.5;
    vec2 n=vec2(dFdx(diffuseColor.g),dFdy(diffuseColor.g));
    uvR+=clamp(n*vec2(.052,.098),vec2(-.009),vec2(.009));
    vec2 fade=smoothstep(vec2(.0),vec2(.055),min(uvR,1.-uvR));
    vec2 blur=vec2(.0017,.004);
    vec3 image=texture2D(mirrorTex,uvR).rgb*.44;
    image+=(texture2D(mirrorTex,uvR+blur).rgb+texture2D(mirrorTex,uvR-blur).rgb+texture2D(mirrorTex,uvR+vec2(blur.x,-blur.y)).rgb+texture2D(mirrorTex,uvR+vec2(-blur.x,blur.y)).rgb)*.14;
    outgoingLight=mix(outgoingLight,image*vec3(.86,.94,1.),mirrorAmount*fade.x*fade.y*(.14+.24*gloss)*(.24+.76*wet));
    }
    #include <opaque_fragment>
   `)
  }
  mat.needsUpdate=true
 }
 return (renderer,scene,cam,time,quality,planeY=-.01)=>{
  if(scene.userData.mobilePerformance){
   active.value=cam.position.y>planeY+.025?-1:0
   last=-1
   return
  }
  active.value=cam.position.y>planeY+.025?1:0
  if(planeY!==previousY){last=-1;previousY=planeY}
  if(!active.value||time-last<(quality<1?.14:.056))return
  last=time
  const width=quality<1?320:640
  const height=Math.max(128,Math.min(640,Math.round(width/cam.aspect)))
  rt.setSize(width,height)
  reflection.copy(cam,false)
  reflection.far=82;reflection.updateProjectionMatrix()
  reflection.position.y=2*planeY-cam.position.y
  cam.getWorldDirection(direction);direction.y*=-1
  reflection.up.set(0,1,0)
  reflection.lookAt(direction.add(reflection.position))
  reflection.updateMatrixWorld()
  matrix.multiplyMatrices(reflection.projectionMatrix,reflection.matrixWorldInverse)
  const bg=scene.background
  const prev=renderer.getRenderTarget(),clips=renderer.clippingPlanes,shadows=renderer.shadowMap.autoUpdate
  renderer.shadowMap.autoUpdate=false
  try{
   scene.background=new T.Color(0x1e2733)
   exclude(scene)
   renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),-planeY)]
   renderer.setRenderTarget(rt)
   // Pre-link the clipped variants in one group, using the same exclusions
   // as the actual mirror. Do this only once during the first preparation.
   if(!primed){
    primed=true
    const queue=new T.Group()
    scene.traverseVisible(o=>{
     if((o.isMesh||o.isLine)&&o.layers.test(reflection.layers))queue.children.push(o)
    })
    renderer.compile(queue,reflection,scene)
   }
   renderer.render(scene,reflection)
  }finally{
   scene.background=bg
   renderer.clippingPlanes=clips
   renderer.shadowMap.autoUpdate=shadows
   renderer.setRenderTarget(prev)
   for(const o of hidden)o.visible=true
   hidden.length=0
  }
 }
}
