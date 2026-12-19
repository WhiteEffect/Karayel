import * as T from 'three'
import {scars} from './scars.js'
import {columns,ores} from './world.js'
const ball=new T.SphereGeometry(1,40,24)
const ice=new T.IcosahedronGeometry(.285,3),gem=new T.OctahedronGeometry(.21),fracture=new T.DodecahedronGeometry(.509)
// Faceted ice with a view-dependent rim and two internal layers of frost.
const frozenCore=new T.ShaderMaterial({
 vertexShader:`varying vec3 crystal,eye,n;
 void main(){
  crystal=position*3.5;
  vec4 v=modelViewMatrix*vec4(position,1.);
  eye=-v.xyz;n=normalMatrix*normal;
  gl_Position=projectionMatrix*v;
 }`,
 fragmentShader:`varying vec3 crystal,eye,n;
 void main(){
  vec3 v=normalize(eye),h=normalize(n),q=crystal;
  float rim=pow(1.-abs(dot(h,v)),2.2);
  vec3 refracted=refract(-v,h,.76);
  vec3 inner=q+refracted*.59;
  float line=abs(sin(10.*inner.x+4.*cos(3.*inner.y)+3.*inner.z)+.26*cos(q.z*31.));
  float crack=1.-smoothstep(.005,.049+fwidth(line),line);
  float frost=.5+.5*sin(q.z*11.+2.5*cos(5.*q.y)+2.*sin(q.x*7.));
  vec3 shine=reflect(-v,h);
  float sky=smoothstep(.08,.74,shine.y);
  float spec=pow(max(0.,dot(shine,normalize(vec3(.42,.73,1.)))),32.);
  vec3 ice=mix(vec3(.013,.095,.23),vec3(.08,.55,.87),.14+.45*frost+.4*sky);
  gl_FragColor=vec4(ice+vec3(.48,.94,1.)*(.4*crack+1.6*rim)+1.41*spec+.17*sky,1.);
  #include <colorspace_fragment>
 }`
})
function glow(parent,geo,color,alpha){
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,opacity:alpha,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))
 m.userData.dynamicMaterial=true;parent.add(m)
 return m
}
const ember=new T.ShaderMaterial({
 vertexShader:`varying vec3 q,n,v;void main(){q=position;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 q,n,v;void main(){
  vec3 p=q*23.;float rim=1.-max(0.,dot(normalize(n),normalize(v)));
  float a=.5+.26*sin(p.x+cos(p.y*2.)+sin(p.z))+.24*cos(p.z+sin(p.x*2.)+p.y);
  vec3 c=mix(vec3(.55,.012,.001),vec3(1.,.39,.023),a);
  gl_FragColor=vec4(c+smoothstep(.58,.78,a)*vec3(.28,.59,.24)+pow(rim,2.)*vec3(1.,.56,.154),1.);
 }`
})
export function aura(root,kind,color,wrist){
 if(kind===1||kind===0){
  const prism=new T.Group()
  wrist.add(prism);prism.position.set(0,-.38,-.28)
  const heart=new T.Mesh(ice,kind===0?ember:frozenCore);prism.add(heart)
  for(let i=0;i<7;i++){
   const shard=glow(prism,gem,kind===0?'#ff8c18':'#6eeaff',.74)
   shard.position.set(.29*Math.cos(i*2.4),.13*Math.sin(i*4),.29*Math.sin(i*2.4))
   shard.scale.set(.19,.61,.18);shard.rotation.z=i*.92
  }
  return (p,t)=>{
   prism.visible=!!p.aimIce||p.castIce>.24
   if(!prism.visible)return
   prism.scale.setScalar(.25+.75*T.MathUtils.smoothstep(p.aimIce||1,0,.23))
   prism.rotation.set(t*.9,t*3.1,0)
  }
 }

}
export function fieldEffects(scene){
 const shots=[],drops=[],cuts=scars(scene)
 const oreMats=ores.map(color=>new T.MeshPhongMaterial({color,emissive:color,emissiveIntensity:.55,shininess:64}))
 const frost=frozenCore
 // Reveal branching fissures on the actual rock as the mining stroke progresses.
 const cracks=new T.Mesh(fracture,new T.ShaderMaterial({
  uniforms:{amount:{value:0}},transparent:true,depthWrite:false,
  vertexShader:'varying vec3 pt;void main(){pt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 pt;uniform float amount;
   vec2 seed(vec2 q){
    return fract(sin(vec2(dot(q,vec2(114.1,311.7)),dot(q,vec2(258.3,155.1))))*43758.5453);
   }
   void main(){
    vec2 p=vec2(pt.x+.49*pt.z,pt.y-.76*pt.z)*5.2;
    p+=.036*sin(15.*p.yx)+.059*cos(6.*p.yx)+.016*sin(42.*p.yx);
    vec2 grid=floor(p),f=fract(p);
    float a=9.,b=9.;
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
      vec2 shift=vec2(float(x),float(y));
      vec2 v=shift+.11+.78*seed(grid+shift)-f;
      float d=dot(v,v);
      if(d<a){b=a;a=d;}else b=min(b,d);
    }
    float edge=sqrt(b)-sqrt(a);
    float reach=length(p)*.207+.13*sin(2.1*p.x+p.y);
    float cut=(.028+.087*amount)*(1.-smoothstep(amount+.02,amount+.19,reach));
    if(edge>cut||cut<.001)discard;
    float spark=smoothstep(cut*.61,cut,edge);
    gl_FragColor=vec4(mix(vec3(.002,.002,.005),vec3(.93,.56,.19),spark),.96);
   }`
 }))
 scene.add(cracks)
 // An actual draw on the loading frame also lets the GPU build its pipelines.
 // Compiling the programs alone still stalled on the first ice/fire exchange.
 const samples=scene.userData.strikeSamples=new T.Group()
 samples.add(new T.Mesh(ice,frozenCore),new T.Mesh(ice,ember),new T.Mesh(gem,oreMats[0]),new T.Mesh(fracture,cracks.material))
 glow(samples,gem,'#65f3ff',.9)
 function drop(e){
  for(let i=0;i<8;i++){
   const piece=new T.Mesh(gem,oreMats[e.ore])
   scene.add(piece)
   drops.push({piece,e,i,age:0})
  }
 }
 function update(w,p,dt){
  cuts.update(w,p,dt)
  const i=p.mine
  cracks.visible=i>=0&&p.progress>0
  if(cracks.visible){
   const c=columns[i],h=c.h-w.cut[i]-1,b=i*1.713+h*3.41
   cracks.position.set(c.x+.5,h+.43,c.z+.5);cracks.scale.set(1.63,1.39,1.62)
   cracks.rotation.set(.1,b,.095*Math.sin(b));cracks.material.uniforms.amount.value=p.progress
  }
  for(let i=drops.length-1;i>=0;i--){
   const d=drops[i],o=d.piece,e=d.e,age=d.age+=dt
   if(age>=.84){o.removeFromParent();drops.splice(i,1);continue}
   const n=d.i*2.4,h=Math.max(.14,age*(2.04+d.i*.158)-7*age*age),u=T.MathUtils.smoothstep(age,.43,.84)
   o.position.set(e.x+Math.sin(n)*age*1.42,e.y+h,e.z+Math.cos(n)*age*1.42)
   const q=w.players[e.to]
   if(q)o.position.lerp(new T.Vector3(q.x,q.y+1,q.z),u)
   o.rotation.set(age*7,n+age*4,.43);o.scale.setScalar((d.i? .45:1)*(1-u))
  }
  for(let i=0;i<Math.max(w.bolts.length,shots.length);i++){
   if(!shots[i]){
    const shot=new T.Mesh(ice,frost)
    glow(shot,ball,'#36d4ff',.26).scale.setScalar(.48)
    for(let j=0;j<10;j++)glow(shot,gem,'#65f3ff',.9-j*.08)
    scene.add(shot);shots.push(shot)
   }
   const b=w.bolts[i],o=shots[i];o.visible=!!b
   if(b){
    o.position.set(b.x,b.y,b.z)
    o.material=b.element==='fire'?ember:frozenCore
    if(o.userData.element!==b.element){
     o.userData.element=b.element
     for(const part of o.children)part.material.color.set(b.element==='fire'?'#ff6d0e':'#72eaff')
    }
    for(let j=0;j<10;j++){
     const snow=o.children[j+1],age=(j+1)*.011,a=w.time*19+j*2.4
     snow.position.set(-b.vx*age+Math.sin(a)*.21,-b.vy*age+Math.cos(a)*.28,-b.vz*age)
     snow.scale.setScalar(1-j*.078);snow.rotation.set(a,.6,0)
    }
   }
  }
 }
 return {update,drop,imprint:cuts.add,reset(){cuts.reset();for(const d of drops)d.piece.removeFromParent();drops.length=0;shots.forEach(s=>s.visible=false)}}
}
