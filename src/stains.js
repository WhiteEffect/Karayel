import * as T from 'three'
import {terrace} from './terrain.js'

// Floor and wall marks use opaque cutouts. Keep their full lifetimes and
// insertion order, and send the transforms only when a mark changes.
export function impactMarks(scene,materials,capacity=88){
 const plane=new T.PlaneGeometry()
 const pools=materials.map(mat=>{
  const mesh=new T.InstancedMesh(plane,mat,capacity)
  mesh.count=0
  mesh.matrixAutoUpdate=mesh.visible=false
  mesh.userData.preload=true
  // Use a single test instance, never the gameplay counter or the live marks.
  scene.userData.strikeSamples?.add(new T.InstancedMesh(plane,mat,1))
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
 })
 const stamps=Array.from({length:capacity},()=>({matrix:new T.Matrix4()}))
 let start=0,size=0,clock=0,dirty=false
 function add(matrix,kind=0){
  const stamp=stamps[(start+size)%capacity]
  if(size===capacity)start=(start+1)%capacity
  else size++
  stamp.matrix.copy(matrix)
  stamp.kind=kind
  stamp.expires=clock+60
  dirty=true
 }
 function update(dt){
  clock+=dt
  while(size&&clock>stamps[start].expires){
   start=(start+1)%capacity
   size--;dirty=true
  }
  if(!dirty)return
  dirty=false
  for(const mesh of pools){mesh.count=0;mesh.userData.skipMirror=true}
  for(let j=0;j<size;j++){
   const stamp=stamps[(start+j)%capacity],mesh=pools[stamp.kind]
   const m=stamp.matrix.elements
   if(m[13]+.5*(Math.abs(m[1])+Math.abs(m[5]))>=terrace-.02)mesh.userData.skipMirror=false
   mesh.setMatrixAt(mesh.count++,stamp.matrix)
  }
  for(const mesh of pools){
   mesh.visible=!!mesh.count
   if(!mesh.visible)continue
   mesh.instanceMatrix.needsUpdate=true
   mesh.computeBoundingSphere()
  }
 }
 function reset(){
  start=size=clock=0;dirty=true
  update(0)
 }
 return {add,update,reset}
}
