import * as T from 'three'

// Soft, rotating wisps. One draw for all players and no per-frame canvas work.
export function changeMist(scene){
 const count=48,slots=new Array(count),attr=new T.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const g=new T.PlaneGeometry(),mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`attribute vec3 vapor;
   varying vec2 uvMist;
   varying float fade;
   void main(){
    vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    float c=cos(vapor.z),s=sin(vapor.z);
    uvMist=mat2(c,-s,s,c)*(uv-.5)+.5;
    fade=vapor.y*smoothstep(.27,.94,-p.z);
    p.xy+=position.xy*vapor.x;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying vec2 uvMist;
   varying float fade;
   float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
   float grain(vec2 q){
    vec2 p=floor(q),f=fract(q);f=f*f*(3.-2.*f);
    return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
   }
   void main(){
    float r=length(uvMist-.5);
    if(r>.49)discard;
    float v=grain(uvMist*5.3)*.62+grain(uvMist*13.)*.27+grain(uvMist*27.)*.11;
    float a=smoothstep(.0,.55,.5-r+.26*(v-.56))*(1.-smoothstep(.36,.49,r));
    gl_FragColor=vec4(mix(vec3(.23,.22,.22),vec3(.86,.82,.74),v),fade*a*(.19+v));
    #include <colorspace_fragment>
   }`
 })
 g.setAttribute('vapor',attr)
 const cloud=new T.InstancedMesh(g,mat,count),m=new T.Matrix4()
 cloud.instanceMatrix.setUsage(T.DynamicDrawUsage)
 cloud.visible=false;cloud.count=0;cloud.frustumCulled=false
 cloud.name='changeMist';cloud.userData.skipMirror=cloud.userData.preload=true
 scene.add(cloud)
 let cursor=0
 function emit(e){
  for(let i=0;i<10;i++){
   const a=i*2.4+.32*Math.random(),r=.34+.32*Math.random()
   slots[cursor]={x:e.x,y:e.y+.18+Math.random()*.81,z:e.z,dx:Math.cos(a)*r,dz:Math.sin(a)*r,
    age:-.12*Math.random(),life:.82+.54*Math.random(),size:.74+.62*Math.random(),a}
   cursor=(cursor+1)%count
  }
 }
 function update(dt){
  let n=0
  for(let i=0;i<slots.length;i++){
   const s=slots[i]
   if(!s)continue
   const u=(s.age+=dt)/s.life
   if(u<0)continue
   if(u>=1){slots[i]=null;continue}
   const d=1+.87*Math.sqrt(u)
   m.makeTranslation(s.x+s.dx*d+.17*u*u,s.y+1.68*u,s.z+s.dz*d)
   cloud.setMatrixAt(n,m)
   attr.setXYZ(n++,s.size*(.74+u),.35*Math.min(1,u*7)*(1-u*u),s.a+u*(s.dx>0?1:-1))
  }
  cloud.visible=n>0;cloud.count=n
  if(n)cloud.instanceMatrix.needsUpdate=attr.needsUpdate=true
 }
 return {emit,update,reset(){slots.fill(null);cloud.visible=false;cloud.count=0}}
}