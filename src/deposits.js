import * as T from 'three'
import {columns,mines} from './terrain.js'
import {receiveDetail} from './relief.js'

// Keep each material in one dense instance buffer. Removing an instance moves
// only the last one into its slot, even when the two belong to different columns.
function pool(parent,zone,near,far,material,capacity){
 const mesh=new T.InstancedMesh(near,material,capacity)
 const entries=[]
 const centre=new T.Vector3(zone.x,2.5,zone.z)
 mesh.boundingSphere=new T.Sphere(centre,Math.hypot(zone.w/2,zone.d/2,3)+1.5)
 mesh.castShadow=mesh.receiveShadow=!!(material.isMeshPhongMaterial||material.isMeshLambertMaterial)
 mesh.count=0
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.setColorAt(0,new T.Color())
 mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 parent.add(mesh)
 return {
  mesh,near,far,
  put(cell,matrix,color){
   const link={pool:this,index:mesh.count++}
   cell.entries.push(link)
   entries.push(link)
   mesh.setMatrixAt(link.index,matrix)
   mesh.setColorAt(link.index,color)
  },
  remove(i){
   const end=--mesh.count,last=entries.pop()
   if(i===end)return
   entries[i]=last;last.index=i
   mesh.instanceMatrix.array.copyWithin(16*i,16*end,16*end+16)
   mesh.instanceColor.array.copyWithin(3*i,3*end,3*end+3)
  }
 }
}

export function deposits(scene,{rock,distantRock,crystal,gem,stone,silver,rune,ores}){
 const transform=new T.Object3D(),color=new T.Color()
 const zones=mines.map(mine=>({mine,cells:[]}))
 columns.forEach((c,i)=>zones[c.zone].cells.push({i,column:c,entries:[]}))
 for(const zone of zones){
  const {mine,cells}=zone,root=new T.Group()
  root.userData.skipMirror=true;scene.add(root)
  const dx=mine.w/2+3,dz=mine.d/2+3
  ;(scene.userData.lowerRooms??=[]).push({mesh:root,box:new T.Box3(
   new T.Vector3(mine.x-dx,-2,mine.z-dz),new T.Vector3(mine.x+dx,9,mine.z+dz))})
  const layers=cells.reduce((n,c)=>n+c.column.h,0)
  zone.parts=[
   pool(root,mine,rock,distantRock,stone,layers),
   pool(root,mine,crystal,gem,silver,layers+cells.length),
   pool(root,mine,crystal,gem,rune,cells.length)
  ]
  receiveDetail(root)
 }
 function rebuild(cell,zone,layers,y){
  for(const entry of cell.entries)entry.pool.remove(entry.index)
  cell.entries.length=0
  if(y<=0)return
  const {x,z,h}=cell.column,u=x+.5,v=z+.5,a=cell.i*1.713,n=layers[h-y]
  const [rocks,gems,glow]=zone.parts
  function add(part,tint,x,y,z,w,height,d,ry,rz,rx){
   transform.position.set(x,y,z);transform.scale.set(w,height,d)
   transform.rotation.set(rx,ry,rz);transform.updateMatrix()
   part.put(cell,transform.matrix,color.set(tint))
  }
  for(let level=0;level<y;level++){
   const band=a+level*3.41
   add(rocks,level===y-1?'#a2b4bd':'#748790',u,level+.43,v,1.63,1.39,1.62,band,.095*Math.sin(band),.1)
   if(level<y-1)add(gems,ores[layers[h-level-1]],u+.46*Math.sin(band),level+.54,v+.46*Math.cos(band),.32,.7,.39,band,.52,.3)
  }
  for(let j=0;j<3;j++){
   const angle=a+j*2.3,height=.45+.28*Math.sin(angle)+n*.054
   add(j?gems:glow,j===2?ores[n]:zone.mine.color,u+Math.cos(angle)*.26,y-.045,v+Math.sin(angle)*.26,.235,height,.22,angle,.48,.1)
  }
 }
 let rev,oreData
 return (w,player,zoom=0)=>{
  const dirty=rev!==w.revision||oreData!==w.ore
  rev=w.revision;oreData=w.ore
  for(const zone of zones){
   // Switch geometry only beyond the edge of the mine. Hysteresis prevents
   // flickering, and the zoom restores fine detail at the longer viewing range.
   if(player){
    const {x,z,w:width,d}=zone.mine
    const dx=Math.max(0,Math.abs(player.x-x)-width/2),dz=Math.max(0,Math.abs(player.z-z)-d/2)
    const mobile=scene.userData.mobilePerformance&&!zoom
    const range=(mobile?(zone.far?14:18):zone.far?26:32)*(1+3*zoom)
    const distance2=dx*dx+dz*dz+Math.max(0,player.y-5)**2
    const far=distance2>range*range
    // Beyond the arena, preserve the rock outline and luminous ore tops.
    // Only the tiny inset shards can be skipped, never the mine simulation.
    zone.sparse=mobile&&distance2>(zone.sparse?40:46)**2
    zone.parts[1].mesh.visible=!zone.sparse
    if(far!==zone.far){
     zone.far=far
     for(const part of zone.parts)part.mesh.geometry=far?part.far:part.near
    }
   }
   if(!dirty)continue
   let changed=false
   for(const cell of zone.cells){
    const layers=w.ore[cell.i],cut=w.cut[cell.i]
    // Four ore colours per layer. Include buried colours on a full mine reset.
    let key=cut
    for(let j=0;j<layers.length;j++)key=key*4+layers[j]
    if(cell.key===key)continue
    cell.key=key;changed=true
    rebuild(cell,zone,layers,cell.column.h-cut)
   }
   if(changed)for(const {mesh} of zone.parts){
    mesh.instanceMatrix.needsUpdate=true
    mesh.instanceColor.needsUpdate=true
   }
  }
 }
}
