import * as T from 'three'
import {extent,relief,roadWidth} from './terrain.js'

export function valleyGeometry(){
 const geo=new T.BufferGeometry(),xyz=[],indices=[],edge=extent*2+1
 for(let z=-extent;z<=extent;z++)for(let x=-extent;x<=extent;x++){
  const i=xyz.length/3
  xyz.push(x,relief(x,z)-.025,z)
  if(x<extent&&z<extent)indices.push(i,i+edge,i+1,i+1,i+edge,i+edge+1)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(indices);geo.computeVertexNormals()
 // The shader samples world coordinates. Only collapse patches with identical
 // height and normals. Keep every edge vertex shared with a detailed neighbour.
 const size=5,side=edge-1,flat=new Uint8Array(edge*edge)
 const pos=geo.attributes.position,normal=geo.attributes.normal
 for(let z=0;z<=side-size;z+=size)for(let x=0;x<=side-size;x+=size){
  const start=x+edge*z
  flat[start]=1
  check:for(let v=0;v<=size;v++)for(let u=0;u<=size;u++){
   const i=start+u+v*edge
   if(pos.getY(i)!==pos.getY(0)||normal.getX(i)||normal.getZ(i)){
    flat[start]=0;break check
   }
  }
 }
 indices.length=0
 for(let z=0;z<side;z+=size)for(let x=0;x<side;x+=size){
  const a=x+z*edge
  if(!flat[a]){
   for(let v=z;v<Math.min(z+size,side);v++)for(let u=x;u<Math.min(x+size,side);u++){
    const i=u+v*edge
    indices.push(i,i+edge,i+1,i+1,i+edge,i+1+edge)
   }
   continue
  }
  const b=a+size*edge,c=b+size,d=a+size
  const left=x===0||flat[a-size],right=x+size===side||flat[a+size]
  const top=z===0||flat[a-size*edge],bottom=z+size===side||flat[a+size*edge]
  if(left&&right&&top&&bottom){indices.push(a,b,d,d,b,c);continue}
  const mid=a+Math.floor(size/2)*(edge+1)
  function border(i,step,coarse){
   const stride=coarse?size:1
   for(let j=0;j<size;j+=stride)indices.push(mid,i+step*j,i+step*(j+stride))
  }
  border(a,edge,left);border(b,1,bottom);border(c,-edge,right);border(d,-1,top)
 }
 geo.setIndex(indices)
 return geo
}

export function valley(scene,land){
 const geo=valleyGeometry()
 const terrain=new T.MeshLambertMaterial({map:land.map})
 terrain.onBeforeCompile=s=>{
  Object.assign(s.uniforms,scene.userData.sky)
  s.vertexShader='varying vec3 place;varying float flatness;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n place=position;flatness=normal.y;')
  s.fragmentShader='uniform vec3 solar,sunlight;varying vec3 place;varying float flatness;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 p=place.xz;
   vec2 texel=.008+(.482*abs(fract(p*.104)*2.-1.));
   vec3 grass=texture2D(map,texel+vec2(0.,.5)).rgb;
   vec3 dirt=texture2D(map,texel+.5).rgb;
   vec3 normalWorld=abs(normalize(cross(dFdx(place),dFdy(place))));
   vec3 weights=pow(normalWorld,vec3(3.));
   weights/=max(.001,dot(weights,vec3(1.)));
   vec3 uv=.008+.483*abs(fract(place*.087)*2.-1.);
   vec3 cliff=texture2D(map,uv.zy).rgb*weights.x
             +texture2D(map,uv.xz).rgb*weights.y
             +texture2D(map,uv.xy).rgb*weights.z;
   // Break up mirrored tiling with a rotated fine layer of sand and grit.
   vec2 detail=.008+.482*abs(fract(mat2(.72,-.69,.69,.72)*p*.453)*2.-1.);
   vec3 grit=texture2D(map,detail+.5).rgb;
   float closeRange=1.-smoothstep(6.,26.,length(place-cameraPosition));
   float grain=clamp(dot(grit,vec3(.39,.46,.15))-.22,-.24,.52)*closeRange;
   float n=sin(p.x*.39)*cos(p.y*.27)+.44*sin(p.y*1.34+p.x*.8)+grass.g*.8;
   float trail=min(min(abs(p.x),abs(p.y)),min(abs(abs(p.x)-abs(p.y))*.74,abs(length(p)-31.)));
   trail=min(trail,abs(length(p)-6.));
   float cover=smoothstep(1.25,3.05,trail+.77*n+place.y*2.);
   vec3 soil=mix(dirt*vec3(1.,1.08,1.24),grass*vec3(.97,.87,1.),cover);
   vec3 base=mix(cliff*vec3(.76,.88,1.),soil,smoothstep(.49,.87,flatness+.05*n));
   float luma=dot(base,vec3(.25,.65,.1));
   vec3 meadow=mix(base,vec3(luma),.26);
   float cloud=sin(p.x*.082+p.y*.029)*cos(p.y*.067-p.x*.046);
   // Radial flagstones with inset brass rings and a broken stone garden border.
   vec2 lane=vec2(abs(p.x)-abs(p.y),abs(p.x)+abs(p.y))*.70710678;
   float u=abs(lane.x),v=lane.y,halfWidth=${(roadWidth/2).toFixed(1)};
   float radius=length(p),aa=max(.018,fwidth(radius));
   float road=min(u,min(abs(p.x),abs(p.y)));
   float mask=max(1.-smoothstep(27.,31.,radius+.48*n),1.-smoothstep(halfWidth-.2,halfWidth+.63,road+.25*n));
   float wear=clamp(.5*grass.g+.72*dirt.r+.26*cliff.r,0.,1.);
   vec2 grid=vec2(p.x+1.23*mod(floor(p.y/1.48),2.),p.y)/vec2(2.46,1.48);
   vec2 seam=(.5-abs(fract(grid)-.5))*vec2(2.46,1.48);
   float blocks=smoothstep(.012,.048+aa,min(seam.x,seam.y));
   float veins=sin(p.x*3.+grit.g*5.+cos(p.y*7.))*.014;
   float dye=sin(dot(floor(grid),vec2(18.73,61.31)))*.09;
   vec3 slab=vec3(.112,.142,.169)*(.56+wear+.16*cloud+dye)*(.58+.42*blocks)+veins;
   float ring=min(abs(radius-10.4),min(abs(radius-10.77),abs(radius-25.3)));
   float braid=abs(road-halfWidth+.32);
   float line=min(ring,braid+max(0.,11.-radius));
   float brass=(1.-smoothstep(.046,.046+aa,line))*(.5+wear);
   slab=mix(slab,vec3(.68,.391,.115),min(brass,.9));
   float jade=(1.-smoothstep(.035,.035+aa,abs(radius-10.63)))*.71;
   slab=mix(slab,vec3(.064,.69,.57),jade);
   meadow=mix(meadow,slab,mask*(1.-smoothstep(.01,.43,place.y)));
   diffuseColor.rgb*=meadow*(1.+.87*grain)*(.76+.072*n+.13*cloud)*vec3(.9,.94,1.08);
  `).replace('#include <opaque_fragment>',`
   vec3 eyeRay=normalize(place-cameraPosition);
   vec3 sunDir=solar;
   float wet=mask*smoothstep(.035,.27,dirt.g+.062*n);
   vec2 micro=clamp(vec2(dFdx(grain),dFdy(grain)),vec2(-.09),vec2(.09));
   vec3 norm=normalize(vec3((grass.r-.19)*.09+micro.x,1.,(grass.b-.25)*.11+micro.y));
   float spot=max(0.,dot(reflect(eyeRay,norm),sunDir));
   float glint=pow(spot,66.)+.61*pow(spot,340.);
   float fres=pow(1.-abs(eyeRay.y),4.);
   outgoingLight+=wet*(.66+.32*grain)*(sunlight*glint*.72+vec3(.14,.23,.32)*fres*.51);
   #include <opaque_fragment>
  `)
 }
 const soil=new T.Mesh(geo,terrain);soil.renderOrder=930;soil.userData.landscape=true;soil.receiveShadow=true;soil.castShadow=true;scene.add(soil)
}
