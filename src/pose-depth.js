import * as T from 'three'
import {place} from './drawpacks.js'

// The close shadow pass only reads position. Store the original indexed
// triangles once and send one transform palette per character, instead of
// uploading separate instance buffers for each different talon, tooth, etc.
// Meshes with a real skin or a custom depth path stay with Three.
function supported(o){
 const g=o.geometry,a=g.attributes.position
 return o.isInstancedMesh&&o.userData.rigid&&o.count>0&&!o.children.length&&
  !o.customDepthMaterial&&a?.itemSize===3&&!a.isInterleavedBufferAttribute&&
  a.array instanceof Float32Array&&!a.normalized&&g.drawRange.start===0&&
  g.drawRange.count>=(g.index?.count??a.count)&&o.layers.isEnabled(0)
}

// The first-person body is hidden in the colour pass, but its pivot
// still casts a shadow. Injured limbs below that pivot can be hidden.
export function castsInPose(mesh,pivot){
 if(!mesh.visible||!mesh.castShadow)return false
 let branch=mesh.parent
 while(branch&&branch!==pivot&&branch.visible)branch=branch.parent
 return branch===pivot
}

function paletteMesh(rows,n,limit){
 let vertices=0,indices=0
 for(const {geometry:g,count} of rows){
  const size=g.attributes.position.count
  vertices+=size*count
  indices+=(g.index?.count??size)*count
 }
 const xyz=new Float32Array(3*vertices),joint=new Uint8Array(vertices)
 const faces=vertices<=65535?new Uint16Array(indices):new Uint32Array(indices)
 let v=0,k=0,id=0
 for(const {geometry:g,count} of rows){
  const pos=g.attributes.position,src=g.index?.array
  for(let part=0;part<count;part++){
   xyz.set(pos.array,v*3)
   joint.fill(id++,v,v+pos.count)
   if(src)for(let j=0;j<src.length;j++)faces[k++]=v+src[j]
   else for(let j=0;j<pos.count;j++)faces[k++]=v+j
   v+=pos.count
  }
 }
 const geo=new T.BufferGeometry(),matrices=new Float32Array(n*16)
 geo.setAttribute('position',new T.BufferAttribute(xyz,3))
 geo.setAttribute('piece',new T.BufferAttribute(joint,1))
 geo.setIndex(new T.BufferAttribute(faces,1))
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,colorWrite:false,uniforms:{pose:{value:matrices}},
  vertexShader:`attribute float piece;
   uniform mat4 pose[${limit}];
   void main(){
    vec4 point=pose[int(piece)]*vec4(position,1.);
    gl_Position=projectionMatrix*(viewMatrix*point);
   }`,
  fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
 })
 material.allowOverride=false
 const mesh=new T.Mesh(geo,material)
 mesh.frustumCulled=mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
 return {mesh,rows,matrices}
}

export function poseBatch(casters,maxVectors){
 // Reserve space for projection and view matrices on small WebGL2 devices.
 const limit=Math.min(256,Math.floor((maxVectors-16)/4))
 if(!(limit>=32))return null
 const rigid=[],other=[]
 for(const o of casters){
  if(supported(o)&&o.count<=limit)rigid.push({o,geometry:o.geometry,count:o.count})
  else other.push(o)
 }
 if(rigid.length<8)return null
 const pages=[]
 let start=0,n=0
 for(let i=0;i<rigid.length;i++){
  if(n+rigid[i].count>limit){
   pages.push(paletteMesh(rigid.slice(start,i),n,limit))
   start=i;n=0
  }
  n+=rigid[i].count
 }
 pages.push(paletteMesh(rigid.slice(start),n,limit))
 let disposed=false
 function dispose(){
  if(disposed)return
  disposed=true
  rigid[0].o.removeEventListener('dispose',dispose)
  for(const {mesh} of pages){mesh.geometry.dispose();mesh.material.dispose()}
 }
 // clear(root) disposes every owned InstancedMesh, including cached forms.
 rigid[0].o.addEventListener('dispose',dispose)
 function submit(list,pivot){
  if(disposed)return false
  const first=list.length
  for(const {mesh,rows,matrices} of pages){
   let index=0,any=false
   for(const {o,geometry,count} of rows){
    if(o.count!==count||o.geometry!==geometry||o.children.length||!o.layers.isEnabled(0)){
     list.length=first
     dispose()
     return false
    }
    if(castsInPose(o,pivot)){
     place(matrices,index,o.matrixWorld.elements,o.instanceMatrix.array,count)
     any=true
    }else{
     // A missing part has no area. Avoid undefined clip-space w=0.
     matrices.fill(0,index*16,(index+count)*16)
     for(let i=index;i<index+count;i++)matrices[i*16+15]=1
    }
    index+=count
   }
   if(any)list.push(mesh)
  }
  return true
 }
 return {submit,other,dispose}
}
