import * as T from 'three'
import {flames,noise} from './elements.js'

// One batch of live flames and one of drifting smoke, sparks and reflected heat.
export function hearths(parent,b,{round,cube,wood,armor,silver,lit}){
 const fires=[]
 const cup=new T.CylinderGeometry(.46,.24,.31,14)
 const rim=new T.TorusGeometry(.44,.033,6,20)
 const glow=new T.CircleGeometry(.5,20)
 const foot=new T.CylinderGeometry(.16,.31,.3,10)
 function place(x,y,z,r=1,post=0){
  const mesh=(shape,mat,color,h,w=1,d=w,a=w,tilt=0)=>b(color,x,y+h*r,z,w*r,d*r,a*r,0,0,tilt,shape,mat)
  if(post){
   b('#673224',x,y-post/2,z,.161*r,post,.161*r,0,0,0,round,wood)
   b('#82624b',x,y-post+.15*r,z,r,r,r,0,0,0,foot,armor)
   for(const k of [.19,.64,.89])b('#fbc17a',x,y-k*post,z,.215*r,.068*r,.215*r,0,0,0,round,silver)
  }
  mesh(cup,armor,'#704231',-.163)
  mesh(rim,silver,'#ffb461',-.04,1,1,1,Math.PI/2)
  mesh(round,lit,'#ff4e0c',-.021,.79,.043,.79)
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4,u=Math.sin(a),v=Math.cos(a)
   b('#ba864f',x+.409*u*r,y-.021*r,z+.409*v*r,.053*r,.304*r,.062*r,a,0,.42,cube,silver)
   b(j%2?'#45231c':'#21191c',x+.167*u*r,y+.004*r,z+.167*v*r,.119*r,.108*r,.41*r,a,0,.32,cube,wood)
  }
  if(post)mesh(glow,halo,'#ff741a',(.026-post)/r,2.66,2.66,1,-Math.PI/2)
  fires.push({x,y,z,r})
 }
 const halo=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{t:{value:0}},
  vertexShader:'varying vec2 st;varying float phase; void main(){st=uv;phase=3.18*float(gl_InstanceID);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 st;varying float phase;uniform float t;void main(){float d=length(st-.5)*2.;gl_FragColor=vec4(1.,.34,.05,pow(max(0.,1.-d),2.)*(.64+.14*sin(7.*t+phase)));}'
 })
 function finish(){
  const blaze=flames(parent,3*fires.length)
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{t:{value:0}},
   vertexShader:`uniform float t;varying vec2 st;varying float seed;
    void main(){
     st=uv;seed=float(gl_InstanceID)*13.17;
     vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
     float r=instanceMatrix[0].x;
     p.xy+=vec2(position.x*2.45,(position.y+.5)*3.96-.47)*r;
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:noise+`
    uniform float t;varying vec2 st;varying float seed;
    void main(){
     vec2 q=vec2((st.x-.5)*2.45,st.y*3.96-.47);
     float a=q.y;
     float edge=1.-smoothstep(.88,1.22,abs(q.x));
     float puff=smoke(q*vec2(3.4,2.5)+vec2(seed,-t*1.29));
     float ash=.65*puff+.35*smoke(q*vec2(7.,5.1)+vec2(seed,-t*2.65));
     float trail=q.x-(.18*sin(2.1*a-1.5*t+seed)+.1)*a-.46*(ash-.5);
     float density=smoothstep(.24,.79,ash)*exp(-trail*trail*4.9/(.17+max(0.,a)))*smoothstep(.2,.84,a)*(1.-smoothstep(1.12,3.46,a));
     float bloom=.29*exp(-3.51*length(q-vec2(0.,.39)))*smoothstep(-.47,-.13,a);
     float sparks=0.;
     for(int i=0;i<5;i++){
      float angle=seed+float(i)*4.31;
      float u=fract(t*(.52+.13*sin(angle))+angle);
      vec2 d=q-vec2(.22*cos(angle+u*5.)+.29*sin(angle*1.5)*u,.13+u*1.87);
      sparks+=exp(-dot(d*d,vec2(9100.,900.)))*(1.-u);
     }
     float hot=bloom+sparks;
     float alpha=.49*density+hot;
     vec3 color=(vec3(.31,.275,.255)*.49*density+vec3(1.,.372,.041)*hot)/max(.001,alpha);
     gl_FragColor=vec4(color,clamp(alpha*edge,0.,1.));
    }`
  })
  const wisps=new T.InstancedMesh(new T.PlaneGeometry(),mat,fires.length)
  wisps.name='Ocak dumanı';wisps.frustumCulled=false;wisps.renderOrder=5;parent.add(wisps)
  const transform=new T.Matrix4()
  fires.forEach(({x,y,z,r},i)=>{
   wisps.setMatrixAt(i,transform.makeScale(r,r,r).setPosition(x,y,z))
   for(let j=-1;j<=1;j++)blaze.point(i*3+j+1,x+.18*r*j,y+.18*r,z+.111*r*Math.cos(i+j*2),r*(j?.79:1.36))
  })
  const light=new T.PointLight(0xff7c32,0,5.8,1.85)
  light.layers.enable(1)
  parent.add(light)
  parent.userData.fireLight=light
  return (t,p)=>{
   wisps.visible=blaze.mesh.visible=!!p&&p.y>=parent.position.y-8
   if(!wisps.visible){light.intensity=0;return}
   mat.uniforms.t.value=halo.uniforms.t.value=t;blaze.draw(t)
   let best=6,target
   for(const f of fires){
    const gap=Math.hypot(f.x-p.x,f.z-p.z)
    if(gap<best){best=gap;target=f}
   }
   if(target)light.position.set(target.x,target.y+.48,target.z)
   light.intensity=target?(1-T.MathUtils.smoothstep(best,1.7,5.7))*(9.8+.86*Math.sin(12*t)+.57*Math.sin(t*19)):0
  }
 }
 return {place,finish}
}