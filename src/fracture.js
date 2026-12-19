import * as T from 'three'
import {ground} from './world.js'

const {sin,cos,PI,random}=Math
const count=42,tile=new T.Object3D()
function chip(outline){
 const face=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
 const geo=new T.ExtrudeGeometry(face,{depth:.88,bevelSize:.101,bevelThickness:.19,bevelSegments:1})
 geo.center().rotateX(-PI/2)
 const {position:v,uv}=geo.attributes
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
  v.setXYZ(i,x+.12*y,y+.19*x-.17*z,z-.14*y)
  uv.setXY(i,.49+.34*x+.15*y,.49+.31*z-.13*y)
 }
 geo.computeVertexNormals()
 return geo
}
const slabs=[
 chip([[-.99,-.7],[-.12,-.88],[.95,-.37],[.69,.6],[-.43,.96],[-.84,.47]]),
 chip([[-.97,-.37],[-.52,-.8],[.99,-.51],[.84,.27],[-.47,.96]])
]
const grid=new T.PlaneGeometry(8.6,8.6,26,26).rotateX(-PI/2)

// Each imprint owns its height samples. Triangles crossing a ledge are clipped.
export function fitImpact(geo,w,e){
 const pos=geo.attributes.position,index=grid.index.array,draw=[]
 for(let i=0;i<pos.count;i++){
  const h=ground(w,e.x+pos.getX(i),e.z+pos.getZ(i),e.y)-e.y
  pos.setY(i,h+.047)
 }
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2]
  const y=pos.getY(a),u=pos.getY(b),v=pos.getY(c)
  if(Math.max(Math.abs(y),Math.abs(u),Math.abs(v))<1.9&&Math.max(y,u,v)-Math.min(y,u,v)<.42)draw.push(a,b,c)
 }
 pos.needsUpdate=true
 geo.setIndex(draw)
 geo.computeBoundingSphere()
}

export function impactsOnStone(scene){
 const atlas=new T.TextureLoader().load('FRACTUREPNG')
 function quadrant(x,y,paint){
  const tex=atlas.clone()
  tex.repeat.set(.486,.486);tex.offset.set(.007+x*.5,.007+y*.5)
  if(paint)tex.colorSpace=T.SRGBColorSpace
  tex.needsUpdate=true
  return tex
 }
 const charcoal=quadrant(1,1,true),slate=quadrant(1,0,true)
 const pool=[]
 function build(){
  const group=new T.Group()
  scene.add(group)
  const print=new T.Mesh(grid.clone(),new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   uniforms:{ink:{value:atlas},age:{value:0}},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform sampler2D ink;uniform float age;
   void main(){
    float r=length(v-.5);
    float density=1.-texture2D(ink,vec2(.007,.507)+.486*v).g;
    float mask=(1.-smoothstep(.4,.49,r))*(1.-smoothstep(age*2.7,age*2.7+.11,r));
    gl_FragColor=vec4(.024,.018,.017,mask*min(1.,density*1.36)*(1.-smoothstep(5.5,7.,age)));
   }`
  }))
  group.add(print)
  const stones=[slate,charcoal].map((map,i)=>{
   const m=new T.InstancedMesh(slabs[i],new T.MeshStandardMaterial({map,roughness:.94}),count/2)
   group.add(m);m.frustumCulled=false;return m
  })
  const dust=Array.from({length:7},()=>{
   const m=new T.Sprite(new T.SpriteMaterial({color:0xc5baa9,alphaMap:atlas,transparent:true,depthWrite:false}))
   m.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',`
     vec2 uvDust=vAlphaMapUv;
     float fogTex=texture2D(alphaMap,.007+.486*uvDust).g;
     diffuseColor.a*=fogTex*(1.-smoothstep(.28,.48,length(uvDust-.5))); `)
   }
   group.add(m);return m
  })
  return {group,print,stones,dust,age:0,particles:[]}
 }
 function play(w,e){
  let f=pool.find(a=>!a.group.visible)
  if(!f){
   if(pool.length<5){f=build();pool.push(f)}
   else f=pool.reduce((a,b)=>a.age>b.age?a:b)
  }
  f.group.visible=true;f.group.position.set(e.x,e.y,e.z);f.age=0
  fitImpact(f.print.geometry,w,e)
  f.particles.length=0
  for(let i=0;i<count;i++){
   const angle=i*2.39996+random()*.4
   const outer=i>=17,r=outer?1.34+random()*2.05:.58+random()*1.14
   const x=cos(angle)*r,z=sin(angle)*r
   const h=ground(w,e.x+x,e.z+z,e.y)-e.y
   f.particles.push({x,z,h,size:Math.abs(h)>1.3?0:outer?.055+random()*.114:.2+random()*.235,
    duration:outer?.52+random()*.4:.26+random()*.27,angle,outer})
  }
 }
 function update(dt){
  for(const f of pool){
   if(!f.group.visible)continue
   const t=f.age+=dt
   if(t>=7){f.group.visible=false;continue}
   f.print.material.uniforms.age.value=t
   const fade=1-T.MathUtils.smoothstep(t,5.3,6.85)
   if(t<1.1||t>5.3){
    f.particles.forEach(({x,z,h,angle,size,duration,outer},i)=>{
     const u=Math.min(1,t/duration),d=1-(1-u)**2
     const y=4.91*duration**2*u*(1-u)
     tile.position.set(x*d,h*d+y+size*.25*fade,z*d)
     tile.scale.set(size*1.28*fade,size*.45*fade,size*.81*fade)
     tile.rotation.set(.27*sin(angle)+(1-u)*(outer?9:2),angle+4*u,cos(angle)*.35)
     tile.updateMatrix()
     f.stones[i%2].setMatrixAt(i>>1,tile.matrix)
    })
    for(const s of f.stones)s.instanceMatrix.needsUpdate=true
   }
   f.dust.forEach((m,i)=>{
    m.visible=t<1.15
    if(!m.visible)return
    const a=i*2*PI/7,u=1-(1-t/1.15)**3
    const width=1.39+2.26*u,height=.86+1.03*u
    m.position.set(sin(a)*u*2.68,.52*height+.09*sin(3*a)+.15*t,cos(a)*u*2.68)
    m.material.opacity=.78*(1-t/1.15)**2
    m.material.rotation=.079*sin(a)+.072*t
    m.scale.set(width,height,1)
   })
  }
 }
 return {play,update,reset(){for(const f of pool)f.group.visible=false}}
}


// Only the player who earned the point sees the drop travel to them.
export function lifeDrops(scene){
 const shape=new T.Shape()
 shape.moveTo(0,-.95)
 shape.bezierCurveTo(-.32,-.57,-1,.01,-1,.43)
 shape.bezierCurveTo(-1,.98,-.37,1.16,0,.65)
 shape.bezierCurveTo(.37,1.16,1,.98,1,.43)
 shape.bezierCurveTo(1,.01,.32,-.57,0,-.95)
 const gem=new T.ExtrudeGeometry(shape,{depth:.2,bevelSegments:2,bevelSize:.125,bevelThickness:.12,curveSegments:6})
 gem.center()
 const enamel=new T.MeshStandardMaterial({color:0xef2030,roughness:.23,metalness:.25,emissive:0x861023})
 const gold=new T.MeshStandardMaterial({color:0xffd78a,roughness:.28,metalness:.38,emissive:0x744820})
 const pool=[]
 function play(start){
  let m=pool.find(o=>!o.visible)
  if(!m){
   if(pool.length>=8)m=pool.reduce((a,b)=>a.userData.age>b.userData.age?a:b)
   else{
    m=new T.Mesh(gem,enamel)
    const rim=new T.Mesh(gem,gold);rim.scale.set(1.13,1.13,.68);m.add(rim)
    scene.add(m);pool.push(m)
   }
  }
  m.userData={age:0,start};m.visible=true
 }
 function update(dt,p,cam){
  for(const m of pool)if(m.visible){
   const t=m.userData.age+=dt,s=m.userData.start
   if(t>1.34||p.dead){m.visible=false;continue}
   const u=T.MathUtils.smoothstep(t,.69,1.34)
   m.position.set(s.x+(p.x-s.x)*u,s.y+1.42+.83*sin(PI*t/1.34)+u*(p.y-s.y),s.z+(p.z-s.z)*u)
   m.quaternion.copy(cam.quaternion);m.rotateY(.58*sin(t*6))
   m.scale.setScalar(.235*(1-u)*Math.min(1,t*8))
  }
 }
 return {play,update,reset(){for(const m of pool)m.visible=false}}
}
