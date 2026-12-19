import * as T from 'three'
import {terrace} from './terrain.js'

// Rooms can be nested under the raised deck, and the museum faces sideways.
// Register all static pieces on the actual map, using their full world pose.
export function fixedRoom(parent){
 if(!parent.isScene&&!parent.userData.stationaryRoom)return null
 let map=parent
 while(map&&!map.isScene)map=map.parent
 if(!map)return null
 const rows=map.userData.staticBatches??=[]
 return mesh=>{
  // Both deck and child may have automatic updates disabled. Computing the
  // parent's pose alone would clear its dirty flag before the first frame.
  mesh.updateWorldMatrix(true,false,true)
  mesh.computeBoundingBox()
  rows.push({mesh,box:mesh.boundingBox.clone().applyMatrix4(mesh.matrixWorld)})
 }
}

// Expand a fixed set of instances once. The shader sees the same local
// positions, inverse-transpose normals, UVs and linear per-instance colours.
// The parent remains free to move (e.g. a door or a bone).
export function fixedGeometry(meshes){
 let nv=0,ni=0
 for(const m of meshes){
  const g=m.geometry,n=g.attributes.position.count
  nv+=n*m.count
  ni+=(g.index?.count??n)*m.count
 }
 const xyz=new Float32Array(nv*3),normals=new Float32Array(nv*3)
 const colours=new Float32Array(nv*3),uv=new Float32Array(nv*2)
 const idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni)
 const point=new T.Vector3(),matrix=new T.Matrix4(),normalMatrix=new T.Matrix3(),tint=new T.Color()
 let vertex=0,cursor=0
 for(const mesh of meshes){
  const {attributes:a,index}=mesh.geometry,n=a.position.count
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix)
   mesh.getColorAt(i,tint)
   normalMatrix.getNormalMatrix(matrix)
   const start=vertex
   for(let j=0;j<n;j++,vertex++){
    point.fromBufferAttribute(a.position,j).applyMatrix4(matrix).toArray(xyz,vertex*3)
    if(a.normal)point.fromBufferAttribute(a.normal,j).applyMatrix3(normalMatrix).toArray(normals,vertex*3)
    if(a.uv){uv[vertex*2]=a.uv.getX(j);uv[vertex*2+1]=a.uv.getY(j)}
    tint.toArray(colours,vertex*3)
   }
   if(index)for(let j=0;j<index.count;j++)idx[cursor++]=start+index.getX(j)
   else for(let j=0;j<n;j++)idx[cursor++]=start+j
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(xyz,3))
 geo.setAttribute('normal',new T.BufferAttribute(normals,3))
 geo.setAttribute('color',new T.BufferAttribute(colours,3))
 geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 geo.setIndex(new T.BufferAttribute(idx,1))
 geo.computeBoundingBox();geo.computeBoundingSphere()
 return geo
}
export function tinted(source){
 const mat=source.clone()
 mat.vertexColors=true
 mat.onBeforeCompile=source.onBeforeCompile
 const key=source.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key
 return mat
}
export function stationary(scene,floor,verify=false){
 const original=scene.userData.staticBatches,output=[],groups=new Map(),materials=new Map()
 const changes=verify?[]:null
 for(const row of original){
  const {mesh:m,box}=row,mat=m.material
  if(mat===floor||mat.transparent||mat.isShaderMaterial||mat.vertexColors||m.userData.dynamicMaterial||
    !m.instanceColor||m.children.length||!m.matrix.equals(identity)){
   output.push(row);continue
  }
  // Keep the exterior and the interior independent for camera culling.
  const band=m.parent===scene?0:box.max.y<terrace-.05?1:box.min.y>terrace+1?2:3
  const key=[m.parent.id,mat.id,m.castShadow,m.receiveShadow,!!m.userData.skipMirror,band].join('/')
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(row)
 }
 for(const rows of groups.values()){
  if(rows.length===1){output.push(rows[0]);continue}
  const sources=rows.map(r=>r.mesh),first=sources[0],parent=first.parent
  if(!materials.has(first.material))materials.set(first.material,tinted(first.material))
  const geo=fixedGeometry(sources)
  const mesh=new T.Mesh(geo,materials.get(first.material))
  mesh.matrixAutoUpdate=false
  mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow
  mesh.userData.skipMirror=first.userData.skipMirror
  mesh.name='stonework'
  for(const old of sources){old.removeFromParent();if(!verify)old.dispose()}
  parent.add(mesh)
  mesh.updateWorldMatrix(true,false,true)
  output.push({mesh,box:geo.boundingBox.clone().applyMatrix4(mesh.matrixWorld)})
  if(verify)changes.push({parent,sources,mesh})
 }
 scene.userData.staticBatches=output
 if(verify)return enabled=>{
  for(const {parent,sources,mesh} of changes){
   if(enabled){for(const m of sources)m.removeFromParent();parent.add(mesh)}
   else{mesh.removeFromParent();for(const m of sources)parent.add(m)}
   parent.updateMatrixWorld(true)
  }
  scene.userData.staticBatches=enabled?output:original
 }
}
const identity=new T.Matrix4()

// A limb can contain a dozen pieces but its tattoo is projected in a single
// bone's coordinate system. The private material keeps that exact space.
export function combineMarked(parent,coats){
 for(const mat of coats.values()){
  if(mat.vertexColors||mat.transparent||mat.isShaderMaterial)continue
  const rows=parent.children.filter(m=>m.material===mat)
  if(rows.length<2||rows.some(m=>!m.isInstancedMesh||!m.instanceColor||m.children.length||
     !m.userData.rigid||m.userData.flex||!m.matrix.equals(identity)||
     m.castShadow!==rows[0].castShadow||m.receiveShadow!==rows[0].receiveShadow))continue
  const mesh=new T.Mesh(fixedGeometry(rows),mat)
  mat.vertexColors=true
  mesh.userData.dynamicMaterial=mesh.userData.dynamicGeometry=true
  mesh.castShadow=rows[0].castShadow
  mesh.receiveShadow=rows[0].receiveShadow
  mesh.matrixAutoUpdate=false
  for(const m of rows){m.removeFromParent();m.dispose()}
  parent.add(mesh)
 }
}
