import * as T from 'three'

// A small pool shared by all impacts. Advect three octaves of world-facing
// turbulence through a hot centre. The rim cools before the core disappears.
const geometry=new T.PlaneGeometry(1,1)
const vertexShader=`varying vec2 p;
void main(){
 p=uv*2.-1.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`varying vec2 p;
uniform float age,cold,seed;
float hash(vec2 q){
 vec3 h=fract(q.xyx*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.x+h.y)*h.z);
}
float noise(vec2 q){
 vec2 i=floor(q),f=fract(q);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
            mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
 float t=age;
 vec2 uv=p*vec2(1.,1.-.22*t);
 float d=length(uv);
 if(d>.99)discard;
 vec2 g=uv*4.8+vec2(seed,-t*4.1);
 mat2 spin=mat2(.8,.6,-.6,.8);
 float a=.52*noise(g)+.31*noise(spin*g*2.4+t)+.17*noise(g*6.1-t*2.);
 float heat=1.08-d*1.21+(a-.53)*1.49-t*.91;
 float glow=exp(-5.1*d*d)*(1.-t)*(1.-t);
 float core=smoothstep(.07,.75,heat);
 float flame=smoothstep(.018,.27,heat);
 float feather=1.-smoothstep(.68,.99,d);
 vec3 fire=mix(vec3(.73,.039,.004),vec3(1.,.44,.061),core);
 fire=mix(fire,vec3(1.,.96,.69),smoothstep(.61,1.,heat));
 vec3 ice=mix(vec3(.044,.37,.78),vec3(.8,1.,1.),core);
 vec3 c=mix(fire,ice,cold);
 float opacity=feather*clamp(flame*(.95-.48*cold)+.78*glow,0.,1.)*(1.-smoothstep(.32,1.,t));
 gl_FragColor=vec4(c+glow*.38,opacity);
 #include <colorspace_fragment>
}`
export function impacts(scene){
 let cursor=0
 const pool=Array.from({length:6},(_,i)=>{
  const m=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,
   uniforms:{age:{value:0},cold:{value:0},seed:{value:i*7.348}}})
  const sprite=new T.Mesh(geometry,m)
  sprite.visible=false
  if(!i)sprite.userData.preload=true
  scene.add(sprite)
  return sprite
 })
 return {
  play(e){
   const s=pool[cursor++%pool.length]
   s.position.set(e.x,e.y,e.z)
   s.material.uniforms.age.value=0
   s.material.uniforms.cold.value=+(e.type==='ice')
   s.visible=true
  },
  update(dt,cam){
   for(const s of pool)if(s.visible){
    const u=s.material.uniforms
    const t=u.age.value+=dt/(u.cold.value?.45:.68)
    if(t>=1){s.visible=false;continue}
    s.position.y+=dt*(u.cold.value?.63:1.53)
    s.quaternion.copy(cam.quaternion)
    s.scale.setScalar((u.cold.value?3.4:4.86)*(.23+.77*(1-(1-t)**6)))
   }
  },
  reset(){for(const s of pool)s.visible=false}
 }
}
