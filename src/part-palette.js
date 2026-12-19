import * as T from 'three'

// Rigid pieces sharing a material but not a geometry cannot use one ordinary
// instance draw. Keep the indexed triangles and send their transforms as one
// uniform palette. The unused bottom row carries the original instance tint.
const capacity=160
function compatible(g){
 const a=g.attributes
 if(!a.position||g.drawRange.start!==0||g.drawRange.count<(g.index?.count??a.position.count))return false
 for(const name of ['position','normal','uv']){
  const v=a[name]
  if(!v||v.itemSize!==(name==='uv'?2:3)||v.count!==a.position.count||
     v.isInterleavedBufferAttribute||v.normalized||!(v.array instanceof Float32Array))return false
 }
 return !a.tangent&&!a.skinIndex&&!g.morphAttributes.position
}

export function partGeometry(rows){
 let nv=0,ni=0
 for(const {geo:g,total} of rows){
  nv+=g.attributes.position.count*total
  ni+=(g.index?.count??g.attributes.position.count)*total
 }
 const xyz=new Float32Array(nv*3),normals=new Float32Array(nv*3)
 const uv=new Float32Array(nv*2),ids=new Uint8Array(nv),indices=new Uint16Array(ni)
 let vertex=0,at=0,part=0
 for(const {geo:g,total} of rows){
  const {position,normal,uv:tex}=g.attributes,n=position.count
  const src=g.index?.array
  for(let i=0;i<total;i++){
   xyz.set(position.array,3*vertex)
   normals.set(normal.array,3*vertex)
   uv.set(tex.array,2*vertex)
   ids.fill(part++,vertex,vertex+n)
   if(src)for(let j=0;j<src.length;j++)indices[at++]=vertex+src[j]
   else for(let j=0;j<n;j++)indices[at++]=vertex+j
   vertex+=n
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(xyz,3))
 g.setAttribute('normal',new T.BufferAttribute(normals,3))
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.setAttribute('partIndex',new T.BufferAttribute(ids,1))
 g.setIndex(new T.BufferAttribute(indices,1))
 return g
}

function pageFor(base){
 const data=new Float32Array(capacity*16),mat=base.clone()
 // clawFan animates the original colours in place after the shader warmup.
 // Keep the live material values on the combined draw as well.
 mat.emissive=base.emissive
 mat.specular=base.specular
 mat.color=base.color
 const key=base.customProgramCacheKey(),prior=base.onBeforeCompile
 mat.vertexColors=true
 mat.customProgramCacheKey=()=>key+'-part-palette'
 mat.onBeforeCompile=function(shader,renderer){
  prior.call(this,shader,renderer)
  shader.uniforms.partPose={value:data}
  shader.vertexShader='attribute float partIndex; uniform mat4 partPose['+capacity+'];\n'+
   shader.vertexShader.replace('#include <color_vertex>',`
    #define USE_INSTANCING
    mat4 instanceMatrix=partPose[int(partIndex)];
    vColor=vec4(instanceMatrix[0].w,instanceMatrix[1].w,instanceMatrix[2].w,1.);
    instanceMatrix[0].w=0.;instanceMatrix[1].w=0.;instanceMatrix[2].w=0.;
   `)
 }
 const mesh=new T.Mesh(new T.BufferGeometry(),mat)
 mesh.frustumCulled=mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
 mesh.receiveShadow=mesh.userData.frontBody=true
 return {mesh,data,rows:[],layout:[],candidate:[],age:0}
}

function matches(a,b){
 if(a.length!==2*b.length)return false
 for(let i=0;i<b.length;i++)if(a[i*2]!==b[i].geo.id||a[i*2+1]!==b[i].total)return false
 return true
}

export function partPalette(place){
 const pages=new WeakMap(),active=[]
 let built
 function obtain(m){
  let page=pages.get(m)
  if(!page){
   page=pageFor(m)
   pages.set(m,page)
   m.addEventListener('dispose',function release(){
    m.removeEventListener('dispose',release)
    pages.delete(m)
    page.mesh.geometry.dispose()
    page.mesh.material.dispose()
   })
  }
  return page
 }
 function accepts(m){
  return m.isMeshPhongMaterial&&!m.transparent&&!m.vertexColors&&!m.wireframe&&m.visible
 }
 function warm(o,samples){
  const m=o.material
  if(!o.userData.rigid||o.userData.dynamicMaterial||!o.receiveShadow||!accepts(m))return
  const page=obtain(m)
  if(page.warmed)return
  page.warmed=true
  new T.Matrix4().makeTranslation(0,-5000,0).toArray(page.data)
  const geometry=new T.PlaneGeometry()
  geometry.setAttribute('partIndex',new T.BufferAttribute(new Uint8Array(4),1))
  const sample=new T.Mesh(geometry,page.mesh.material)
  sample.frustumCulled=false
  sample.receiveShadow=true
  samples.add(sample)
 }
 function submit(page,list){
  const {rows,mesh,data,layout}=page
  if(rows.length<2)return
  if(!matches(layout,rows)){
   // Keep the last complete layout while a transient combination is visible.
   // Limit geometry uploads when several opponents enter the view together.
   const candidate=page.candidate
   if(!matches(candidate,rows)){
    candidate.length=0
    let n=0,v=0
    for(const slot of rows){
     candidate.push(slot.geo.id,slot.total)
     n+=slot.total;v+=slot.total*slot.geo.attributes.position.count
    }
    page.age=n<=capacity&&v<=65535?0:-1
    return
   }
   if(page.age<0||++page.age<5||built)return
   mesh.geometry.dispose()
   mesh.geometry=partGeometry(rows)
   page.layout=candidate
   page.candidate=layout
   built=true
  }
  page.candidate.length=0
  let k=0
  for(const slot of rows){
   for(const o of slot.sources){
    const rgb=o.instanceColor.array
    place(data,k,o.matrixWorld.elements,o.instanceMatrix.array,o.count)
    for(let j=0;j<o.count*3;j+=3){
     const p=k++*16
     data[p+3]=rgb[j];data[p+7]=rgb[j+1];data[p+11]=rgb[j+2]
    }
   }
   slot.combined=true
  }
  list.push(mesh)
 }
 function group(slots,list){
  built=false
  for(const slot of slots){
   if(slot.surface||slot.inlay||slot.attached?.length||!slot.singleList)continue
   if(slot.page===undefined){
    const m=slot.material,o=slot.sources[0]
    slot.page=accepts(m)&&o.receiveShadow&&compatible(o.geometry)?obtain(m):null
    if(slot.page)slot.geo=o.geometry
   }
   const page=slot.page
   if(!page)continue
   if(!page.rows.length)active.push(page)
   page.rows.push(slot)
  }
  for(const page of active){
   submit(page,list)
   page.rows.length=0
  }
  active.length=0
 }
 return {warm,group}
}
