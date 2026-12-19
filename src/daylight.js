import * as T from 'three'

const {sin,cos,PI}=Math
const day=360
// A shared clock drives the visible disc, the shadow camera, the metal
// highlights and the shafts in the final pass.
export function sunPath(t,mode=0){
 const phase=(t%day)*2*PI/day
 const evening=mode===1?0:mode===2?1:.5-.5*cos(phase)
 const azimuth=mode===1?-.77:mode===2?.23:-.27-.5*cos(phase)+.56*sin(phase)
 const elevation=.748-.543*evening
 return {evening,x:sin(azimuth)*cos(elevation),y:sin(elevation),z:-cos(azimuth)*cos(elevation)}
}
function weather(){
 let state=1651
 const data=new Uint8Array(256*256)
 for(let i=0;i<data.length;i++)data[i]=((state=state*16807%2147483647)>>>11)&255
 const map=new T.DataTexture(data,256,256,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}

const globals=`uniform vec3 solar,zenith,horizon,sunlight;
uniform float dusk,nightMix,windTime;
uniform sampler2D cloudNoise;
float turbulence(vec2 p){
 float v=0.;
 mat2 r=mat2(.84,.54,-.54,.84);
 for(int i=0;i<5;i++){
  v+=texture2D(cloudNoise,p).r*(.515/pow(2.,float(i)));
  p=r*p*2.09+.013;
 }
 return v;
}`
const skyShader=globals+`
varying vec3 heading;
void main(){
 vec3 view=normalize(heading);
 float h=max(0.,view.y);
 float sun=max(0.,dot(view,solar));
 float angle=length(view-solar);
 vec3 tint=mix(horizon,zenith,1.-exp(-h*3.9));
 float aureole=.28*pow(sun,6.)+.21*pow(sun,38.);
 tint+=aureole*sunlight;
 float air=smoothstep(.008,.18,h);
 vec2 p=view.xz/(h+.105)*.012+windTime*vec2(.000069,-.000021);
 float layers=turbulence(p)+.14*(turbulence(p*2.31+.17)-.5);
 float cloud=smoothstep(.448,.641,layers)*air;
 float light=turbulence(p+solar.xz*.00166);
 float softness=clamp(.49+(layers-light)*2.2+.29*sun,0.,1.);
 vec3 shade=mix(vec3(.345,.475,.64),vec3(.108,.082,.17),dusk);
 vec3 silver=mix(vec3(1.,.982,.937),vec3(1.,.419,.18),dusk);
 silver=mix(silver,vec3(.39,.52,.72),nightMix);
 shade=mix(shade,vec3(.031,.049,.103),nightMix);
 vec3 vapour=mix(shade,silver,softness);
 vapour+=sunlight*pow(sun,13.)*(1.-cloud)*1.46;
 float corona=.73*exp(-angle*21.)+.38*exp(-angle*7.);
 tint+=sunlight*corona;
 tint=mix(tint,vapour,cloud*.9);
 float disc=1.-smoothstep(.016,.018+fwidth(angle),angle);
 tint+=mix(mix(vec3(1.4,1.34,1.07),vec3(1.74,1.18,.58),dusk),vec3(.87,1.04,1.3),nightMix)*disc*(1.-.69*cloud);
 gl_FragColor=vec4(tint,1.);
 #include <colorspace_fragment>
}`

// Distant ridges have real silhouettes and receive light from the same direction.
function mountainBand(scene,uniforms,layer){
 const points=[],indices=[],uv=[]
 const count=640,rows=19
 const r=277+layer*99
 for(let i=0;i<=count;i++){
  const angle=i*PI*2/count,a=angle+.68*layer
  const cut=Math.exp(-(((Math.atan2(sin(angle-.23),cos(angle-.23)))/.28)**2))
  const ridge=74+layer*14+22*sin(a*5)+16*cos(a*9)+10*sin(23*a)+5*sin(a*57)+3*cos(a*117)
  for(let j=0;j<=rows;j++){
   const f=j/rows
   const radius=r+f*40+11*sin(7*a)+5*cos(34*a+2*f)+2*sin(111*a+4*f)
   const y=-18+f*(ridge+17)*(1-.65*cut)+1.55*cos(97*a-7*f)+.8*sin(167*a+11*f)
   points.push(radius*sin(angle),y,-radius*cos(angle))
   uv.push(i/count,f)
   const n=i*(rows+1)+j
   if(i<count&&j<rows)indices.push(n,n+rows+1,n+1,n+1,n+rows+1,n+rows+2)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
  vertexShader:`varying vec3 loc,n;varying vec2 coord;
   void main(){loc=position;n=normal;coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:globals+`varying vec3 loc,n;varying vec2 coord;
   void main(){
    vec3 norm=normalize(n);
    vec2 rock=vec2(coord.x*4.,coord.y*.155);
    float rough=turbulence(rock+vec2(.067*coord.y,.171));
    float lit=max(0.,dot(norm,solar));
    float snow=smoothstep(81.,105.,loc.y+13.*norm.y+29.*(rough-.5));
    vec3 face=mix(vec3(.082,.12,.18),vec3(.61,.76,.88),snow)*(.52+rough);
    face=face*(1.-.68*dusk)+face*sunlight*lit*(.42+rough);
    float haze=(.28+.33*pow(max(0.,1.-coord.y),1.25)+${layer?'.17':'0.'})*(1.-.21*dusk);
    vec3 sky=mix(zenith,horizon,.61+.39*max(0.,dot(normalize(loc-cameraPosition),solar)));
    gl_FragColor=vec4(mix(face,sky,haze),1.);
    #include <colorspace_fragment>
   }`})
 const mountain=new T.Mesh(g,m)
 // Shade distant rock only where closer opaque surfaces left depth open.
 mountain.renderOrder=970+layer
 mountain.userData.landscape=true
 mountain.userData.skipMirror=true;scene.add(mountain)
}
export function daylight(scene,sun,hemi,rim){
 const uniforms={solar:{value:new T.Vector3()},sunlight:{value:new T.Color()},zenith:{value:new T.Color()},
  horizon:{value:new T.Color()},dusk:{value:0},nightMix:{value:0},windTime:{value:0},cloudNoise:{value:weather()}}
 const dome=new T.Mesh(new T.SphereGeometry(1,48,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms,fragmentShader:skyShader,
  vertexShader:`varying vec3 heading;void main(){
   heading=position;
   vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
   gl_Position=clip.xyww;
  }`}))
 dome.frustumCulled=false;dome.renderOrder=990;dome.userData.skipMirror=true
 scene.userData.sky=uniforms
 scene.add(dome)
 mountainBand(scene,uniforms,0);mountainBand(scene,uniforms,1)
 const end=new T.Color()
 function paint(c,a,b,f){c.setHex(a).lerp(end.setHex(b),f)}
 function update(t,mode=0,indoors=false,wind=t){
  // The courtyard remains visible through the open shaft even when the
  // camera is inside. Interior surfaces reject sunlight in relief.js.
  scene.userData.indoors=indoors
  rim.color.setHex(0xc8dcff)
  const {evening:f,x,y,z}=sunPath(t,mode)
  const twilight=T.MathUtils.smoothstep(f,.51,1)
  const night=mode===0?T.MathUtils.smoothstep(f,.81,.98):0
  uniforms.windTime.value=wind;uniforms.dusk.value=twilight;uniforms.nightMix.value=night
  uniforms.solar.value.set(x,y,z)
  paint(uniforms.zenith.value,0x3475b4,0x272747,twilight)
  paint(uniforms.horizon.value,0xd8e7ec,0xf69058,twilight)
  paint(sun.color,0xffe6bc,0xff924c,twilight)
  uniforms.sunlight.value.copy(sun.color)
  sun.intensity=3.48-1.42*twilight
  paint(hemi.color,0xddeaff,0xa9b3f3,twilight);paint(hemi.groundColor,0xb7a494,0xa46862,twilight)
  hemi.intensity=1.11-.19*twilight
  rim.intensity=.58+.08*twilight
  paint(scene.fog.color,0x99afbd,0x9e6870,twilight)
  if(night){
   uniforms.zenith.value.lerp(end.setHex(0x0d1533),night)
   uniforms.horizon.value.lerp(end.setHex(0x536892),night)
   scene.fog.color.lerp(end.setHex(0x414f70),night)
   hemi.color.lerp(end.setHex(0x9db7ee),night)
   hemi.groundColor.lerp(end.setHex(0x646780),night)
   sun.color.lerp(end.setHex(0xa8c9ff),night)
   uniforms.sunlight.value.copy(sun.color)
   sun.intensity-=.58*night
  }
  sun.position.copy(sun.target.position).addScaledVector(uniforms.solar.value,98)
 }
 update(0)
 return update
}
