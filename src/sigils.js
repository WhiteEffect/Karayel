import * as T from 'three'

// Two short streams start at the animated claw tips. The same mesh follows
// the camera rig in first person. No new geometry is allocated between casts.
const gem=new T.OctahedronGeometry(1)
const count=48
const {sin,cos,PI}=Math
export function sigil(root,k,color){
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 const sparks=new T.InstancedMesh(gem,mat,count)
 sparks.visible=false;sparks.frustumCulled=false
 sparks.userData.dynamicMaterial=sparks.userData.skipMirror=true
 sparks.renderOrder=7
 sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const tone=new T.Color(color),temp=new T.Color(),hot=new T.Color('#fff0c1')
 for(let i=0;i<count;i++){
  temp.copy(tone).lerp(hot,i%5===0?.81:.07)
  if(k===7&&i%2)temp.set('#ff5733')
  sparks.setColorAt(i,temp)
 }
 root.add(sparks)
 const point=new T.Object3D()
 return function draw(move,actor,first){
  sparks.visible=!!move
  if(!move)return
  const {u,slot,weight,f}=move
  const secondary=slot==='altX'
  sparks.layers.set(first?1:0)
  mat.opacity=weight*(first?.78:1)
  const palms=[0,1].map(i=>root.worldToLocal(actor.paw(i,first)))
  const reach=first?.55:1
  for(let i=0;i<count;i++){
   const side=i%2?1:-1,palm=palms[i%2]
   const seed=i*2.39996,v=(i*.61803+u*1.62)%1
   const spin=side*(u*8.3+seed),ray=.08+.27*v,glow=sin(v*PI)
   let x=cos(spin)*ray,y=sin(spin)*ray,z=v*.35
   let width=.023,length=.084
   if(slot==='altZ'){z=v*1.45;length=.19}
   else switch(k){
    case 0:case 14: // Rising embers / cinders
     y=v*(k===14?1.27:.83);z=.21*sin(seed)+.19*v;x+=.1*sin(seed+19*u)
     width=.032;length=.13;break
    case 1:case 13: // Suspended ice facets
     y+=v*.41;z=cos(seed)*.38-v*.27;length=k===13?.185:.125;width=.043;break
    case 2:case 6: // Shadows slide around the forearm
     z=.67*v;y-=.46*v;x+=side*.16*v;width=.039;length=.166;break
    case 3:case 9: // Stone splinters fall back towards the floor
     x+=side*v*.37;y+=.62*glow-v*v*(k===3?.66:1.14);z=.26*cos(seed)
     width=k===9?.068:.033;length=.085;break
    case 7: // Diverging poles for repulsion, converging for attraction
     z=-1.85*(secondary?v:1-v);x*=1.2;y*=1.2;length=.15;break
    case 8:
     x=.17*sin(i*23+Math.floor(u*26));z=-v*(secondary?.38:1.48);length=.17;break
    case 10:case 12:
     z=v*(secondary?-1.6:1.12);y+=sin(v*4)*.21;length=.22;width=.016;break
    case 11:
     y+=v*.76-.36;z=-.26+cos(spin)*.25;length=.101;width=.045;break
    case 15: // Sand rises along the vertical axis of each palm
     y=.88*(v-.42);z=sin(spin)*ray;length=.055;break
   }
   point.position.set(palm.x+x*reach,palm.y+y*reach,palm.z+z*reach)
   const size=reach*glow*(.61+f*.55)
   point.scale.set(width*size,length*size,width*size)
   const streak=slot==='altZ'||[7,8,10,12].includes(k)
   point.rotation.set(streak?1.55+.2*sin(seed):.24*sin(spin),spin,streak?.14*cos(seed):.31*sin(seed)+.2*v)
   point.updateMatrix()
   sparks.setMatrixAt(i,point.matrix)
  }
  sparks.instanceMatrix.needsUpdate=true
 }
}