import * as T from 'three'

// The valley and outer ramparts surround the camera. A single bounding
// sphere cannot reject the part behind the viewer. Keep one indexed draw,
// ordering triangles around the map, with a second copy of just the indices
// to span the seam. All vertex data, normals, material and UVs stay put.
const count=24
const vp=new T.Matrix4(),volume=new T.Frustum()
export function angularRanges(mesh,verify=false){
 const g=mesh.geometry,pos=g.attributes.position,src=g.index.array,n=src.length
 const slots=Array.from({length:count},()=>({box:new T.Box3(),length:0}))
 const keys=new Uint8Array(n/3),point=new T.Vector3()
 // Allocate only once on map creation. Each box encloses all three vertices
 // even if a triangle crosses a sector boundary or the world origin.
 function expand(box,i){box.expandByPoint(point.fromBufferAttribute(pos,i))}
 for(let i=0;i<n;i+=3){
  const a=src[i],b=src[i+1],c=src[i+2]
  const angle=Math.atan2(pos.getX(a)+pos.getX(b)+pos.getX(c),pos.getZ(a)+pos.getZ(b)+pos.getZ(c))
  const key=Math.min(count-1,Math.floor(count*(.5+angle/(2*Math.PI))))
  keys[i/3]=key
  const bucket=slots[key]
  expand(bucket.box,a);expand(bucket.box,b);expand(bucket.box,c)
  bucket.length+=3
 }
 const indices=new src.constructor(n*(verify?3:2))
 let offset=0
 const buckets=slots.filter(b=>b.length)
 for(const b of buckets){
  b.next=b.start=offset;offset+=b.length
  b.box.expandByScalar(.025)
 }
 for(let i=0;i<n;i+=3){
  const b=slots[keys[i/3]]
  indices[b.next++]=src[i];indices[b.next++]=src[i+1];indices[b.next++]=src[i+2]
 }
 indices.copyWithin(n,0,n)
 if(verify)indices.set(src,n*2)
 g.setIndex(new T.BufferAttribute(indices,1))
 g.setDrawRange(0,n)
 function select(camera){
  if(verify&&mesh.userData.originalOrder){g.setDrawRange(2*n,n);return}
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  volume.setFromProjectionMatrix(vp)
  // Discard the largest continuous invisible run. If several visible arcs
  // exist, drawing the gaps between them conservatively keeps every pixel.
  let start=0,gap=0,end=0,first=-1
  for(const b of buckets){
   if(!volume.intersectsBox(b.box))continue
   if(first===-1)first=b.start
   else if(b.start-end>gap){start=b.start;gap=start-end}
   end=b.next
  }
  if(first===-1){g.setDrawRange(0,0);return}
  if(first+n-end>gap){start=first;gap=first+n-end}
  g.setDrawRange(start,n-gap)
 }
 mesh.onBeforeRender=(renderer,scene,camera)=>select(camera)
 // Use the light camera, not the view camera, for off-screen shadow casters.
 mesh.onBeforeShadow=(renderer,obj,camera,lightCamera)=>select(lightCamera)
 mesh.userData.angular=true
}
