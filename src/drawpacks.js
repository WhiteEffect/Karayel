import * as T from 'three'
import {matrixStream} from './matrix-stream.js'
import {partPalette} from './part-palette.js'
import {makeSurfaceBuffer,surfaceMaterials,surfaceFor,writeSurface} from './rigsurface.js'

// Only the glowing inlay shader opts in. Other shaders may depend on their
// original model matrix, so never assume they can be batched in world space.
const inlays=new WeakMap()
export function luminousInlay(clock){
 const fragmentShader=`varying vec3 ink; varying float phase; uniform float t;
  void main(){
   float a=sin(t*4.+phase)*.5+.5;
   gl_FragColor=vec4(ink*(.64+a*.36)+.11*pow(a,5.),1.);
  }`
 const make=vertexShader=>new T.ShaderMaterial({uniforms:{t:clock},vertexColors:true,fragmentShader,
  vertexShader:`varying vec3 ink; varying float phase;
   void main(){
    ink=instanceColor;
    vec4 vertex=vec4(position,1.);
    vec3 pos=(instanceMatrix*vertex).xyz;
    ${vertexShader}
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
   }`})
 const source=make('phase=pos.x*1.5-pos.y*6.;')
 const packed=make('phase=dot(vertex,vec4(instanceMatrix[0].w,instanceMatrix[1].w,instanceMatrix[2].w,instanceMatrix[3].w));')
 inlays.set(source,packed)
 return source
}

// The instanced pieces generated for a limb store every local transform
// in instanceMatrix. Their object matrix is fixed at identity. During the
// skeleton walk, copy the bone pose instead of multiplying by that identity.
// Leave the regular Three path in place for editable/reparented objects.
const identity=new T.Matrix4()
function followBone(force){
 if(this.matrixAutoUpdate||this.children.length||!this.parent||!this.matrix.equals(identity)){
  delete this.updateMatrixWorld
  return this.updateMatrixWorld(force)
 }
 if(this.matrixWorldAutoUpdate&&(force||this.matrixWorldNeedsUpdate)){
  this.matrixWorld.copy(this.parent.matrixWorld)
  this.matrixWorldNeedsUpdate=false
 }
}
export function fixedLimb(o){
 if(o.isInstancedMesh&&o.userData.rigid&&!o.matrixAutoUpdate&&!o.children.length&&o.matrix.equals(identity)){
  o.updateMatrixWorld=followBone
 }
}

// Linking a WebGL program does not install the native skinned vertex layout.
// The local wolf may stay hidden in first person until its first fall. Submit
// that exact body in the world pass while loading, outside the camera range.
// Borrow the leaves without changing their skeleton parents or GPU ownership.
export function primeSkin(stage,root){
 const parts=new T.Group(),culling=[]
 root.traverseVisible(o=>{
  if(!o.isSkinnedMesh||o.children.length||!o.layers.isEnabled(0))return
  if(o.frustumCulled){culling.push(o);o.frustumCulled=false}
  parts.children.push(o)
 })
 if(!parts.children.length)return
 const y=root.position.y
 root.position.y=-5000
 root.updateMatrixWorld(true)
 parts.userData.skipMirror=true
 stage.add(parts)
 return ()=>{
  parts.removeFromParent()
  parts.children.length=0
  for(const o of culling)o.frustumCulled=true
  root.position.y=y
  root.updateMatrixWorld(true)
 }
}

// The local and parent transforms are affine. Compose directly into the
// streaming attribute instead of round-tripping two Matrix4 objects per part.
export function place(target,start,parent,parts,n){
 let k=start*16
 for(let i=0;i<n*16;i+=16){
  for(let j=i;j<i+12;j+=4){
   const x=parts[j],y=parts[j+1],z=parts[j+2]
   target[k++]=parent[0]*x+parent[4]*y+parent[8]*z
   target[k++]=parent[1]*x+parent[5]*y+parent[9]*z
   target[k++]=parent[2]*x+parent[6]*y+parent[10]*z
   target[k++]=0
  }
  const x=parts[i+12],y=parts[i+13],z=parts[i+14]
  target[k++]=parent[0]*x+parent[4]*y+parent[8]*z+parent[12]
  target[k++]=parent[1]*x+parent[5]*y+parent[9]*z+parent[13]
  target[k++]=parent[2]*x+parent[6]*y+parent[10]*z+parent[14]
  target[k++]=1
 }
}

// Static colours and local markings change only with equipment, damage or
// an animation affecting that specific layer. Cache IDs, not references to
// retired actor trees. Any change in list order invalidates the whole layout.
function updateParts(slot,mesh,sources){
 const log=slot.layout,packed=mesh.instanceMatrix.array
 let colour=false,marks=false,k=0,j=0
 for(const original of sources){
  const n=original.count,local=original.instanceMatrix
  if(log){
   const rgb=original.instanceColor
   if(log[j]!==original.id||log[j+1]!==n){
    log[j]=original.id;log[j+1]=n
    colour=marks=true
   }
   if(colour||log[j+2]!==rgb.version){
    const a=rgb.array
    mesh.instanceColor.array.set(a.length===n*3?a:a.subarray(0,n*3),3*k)
    log[j+2]=rgb.version;colour=true
   }
   if(slot.attributes){
    const zone=surfaceFor(original.material),value=zone.data
    const blink=zone.layer>=0?zone.glow.value:value.w
    if(marks||log[j+3]!==original.material.id||log[j+4]!==local.version||
       log[j+5]!==blink||zone.layer<0&&(log[j+6]!==value.x||log[j+7]!==value.y||log[j+8]!==value.z)){
     log[j+3]=original.material.id;log[j+4]=local.version;log[j+5]=blink
     if(zone.layer<0){log[j+6]=value.x;log[j+7]=value.y;log[j+8]=value.z}
     for(let i=0;i<n;i++)writeSurface(slot.attributes,k+i,local.array,i*16,zone)
     marks=true
    }
   }
   j+=slot.attributes?9:3
  }
  place(packed,k,original.matrixWorld.elements,local.array,n)
  if(slot.inlay){
   // xyz are the affine world transform. The inlay shader constructs w=1
   // explicitly, freeing row four for the original local wave coordinates.
   const src=local.array,base=16*k
   for(let i=0;i<n*16;i+=4)packed[base+i+3]=1.5*src[i]-6*src[i+1]
  }
  k+=n
 }
 if(log&&j<log.length)log[j]=-1
 if(colour)mesh.instanceColor.needsUpdate=true
 if(marks&&slot.attributes)slot.attributes.needsUpdate=true
 mesh.count=k
 mesh.instanceMatrix.needsUpdate=true
}

// Draw repeated rigid parts in world space. Skeletons, per-player materials,
// translucent effects and the original meshes used for gameplay stay intact.
// A shadow depth pass can share the same geometry even across surface materials.
export function instancePass(depthMaterial=null,layer=0,layers=null){
 const decorate=layers&&surfaceMaterials(layers)
 const matrices=matrixStream(decorate?1024:256)
 const slots=new Map(),active=[],hidden=[]
 const memberships=new WeakMap()
 let palette
 let serial=0
 function collect(o,flatList=null){
  if(!o.isInstancedMesh||!o.count||o.children.length)return false
  let slot
  if(depthMaterial){
   const key=o.geometry.id
   slot=slots.get(key)
   if(!slot){
    slot={sources:[],used:-1,mesh:null,material:depthMaterial}
    slots.set(key,slot)
   }
  }else{
   const src=o.material
   if(!o.userData.rigid||!o.instanceColor||!o.layers.isEnabled(layer)||src.transparent||o.renderOrder)return false
   const inlay=src.isShaderMaterial&&inlays.get(src)
   if(src.isShaderMaterial&&!inlay)return false
   const state=(decorate?0:Number(o.castShadow)*2)+Number(o.receiveShadow)
   const prior=memberships.get(o)
   if(prior&&prior.src===src&&prior.hook===src.onBeforeCompile&&prior.geo===o.geometry&&
      prior.state===state&&prior.dynamic===o.userData.dynamicMaterial&&!prior.slot.expired)slot=prior.slot
   else{
    const zone=decorate&&surfaceFor(src)
    if(o.userData.dynamicMaterial&&!zone)return false
    const material=inlay||(zone?decorate(zone.base):src)
    const key=o.geometry.id+':'+material.id+':'+state
    slot=slots.get(key)
    if(!slot){
     slot={sources:[],used:-1,mesh:null,material,surface:!!zone,inlay:!!inlay}
     slots.set(key,slot)
    }
    memberships.set(o,{src,hook:src.onBeforeCompile,geo:o.geometry,state,dynamic:o.userData.dynamicMaterial,slot})
   }
  }
  if(slot.used!==serial){
   slot.used=serial
   slot.total=0
   slot.singleList=flatList
   active.push(slot)
  }
  // Flattened rigs are absent from the renderer's tree already. Only the
  // unfurled branches (e.g. sliding doors) need temporary visibility changes.
  if(decorate&&!flatList)(slot.attached??=[]).push(o)
  slot.sources.push(o)
  slot.total+=o.count
  return true
 }
 function flush(list,usePalette=true){
  if(usePalette)palette?.group(active,list)
  for(const slot of active){
   const {sources,total}=slot,first=sources[0]
   if(slot.combined){
    slot.combined=false
    slot.singleList=null
    sources.length=0
    continue
   }
   if(sources.length<2){
    if(depthMaterial)list.push(first)
    else if(slot.singleList)slot.singleList.push(first)
    slot.singleList=null
    if(slot.attached)slot.attached.length=0
    sources.length=0
    continue
   }
   if(!slot.mesh||slot.mesh.instanceMatrix.count<total){
    if(slot.surface)slot.mesh?.geometry.dispose()
    slot.mesh?.dispose()
    const size=Math.max(8,T.MathUtils.ceilPowerOfTwo(total))
    const geo=slot.surface?first.geometry.clone():first.geometry
    const pack=slot.mesh=new T.InstancedMesh(geo,slot.material,size)
    if(slot.surface)slot.attributes=makeSurfaceBuffer(geo,size)
    pack.layers.set(layer)
    pack.userData.frontBody=!!decorate
    pack.instanceMatrix.setUsage(T.DynamicDrawUsage)
    matrices.attach(pack)
    if(depthMaterial)pack.castShadow=true
    if(!depthMaterial){
     slot.layout=new Float64Array(size*(slot.surface?9:3)).fill(-1)
     pack.instanceColor=new T.InstancedBufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
     pack.castShadow=!decorate&&first.castShadow
     pack.receiveShadow=first.receiveShadow
    }
    pack.frustumCulled=pack.matrixAutoUpdate=pack.matrixWorldAutoUpdate=false
   }
   const mesh=slot.mesh
   const attached=decorate?slot.attached:sources
   if(!depthMaterial&&attached){
    for(const original of attached){
     hidden.push(original)
     original.visible=false
    }
    if(decorate)attached.length=0
   }
   slot.singleList=null
   updateParts(slot,mesh,sources)
   list.push(mesh)
   sources.length=0
  }
  serial++
  active.length=0
  if(serial%120===0)for(const [key,slot] of slots)if(slot.used<serial-120){
   if(slot.surface)slot.mesh?.geometry.dispose()
   slot.mesh?.dispose()
   slot.expired=true
   slots.delete(key)
  }
 }
 const holder=new T.Group()
 holder.matrixAutoUpdate=false
 // While submitting the colour pass, let the renderer skip already packed
 // skeleton branches. Keep the original parent links, world transforms and
 // relative draw order of translucent leaves. Restore before any pose changes.
 const leaves=new WeakMap(),swapped=[]
 // A single pack can span the whole arena and has no useful draw-time
 // bounding sphere. Test its immutable pieces before combining them.
 // Do not cull the moving fingers or special effects by their bind pose.
 const ball=new T.Sphere()
 function gather(node,list,clip){
  for(const o of node.children){
   if(!o.visible)continue
   if(o.isBone||o.isGroup&&!o.renderOrder){gather(o,list,clip);continue}
   if(clip&&o.isInstancedMesh&&!o.matrixAutoUpdate&&o.userData.rigid&&!o.userData.flex&&
      o.frustumCulled&&!o.children.length&&o.layers.isEnabled(layer)){
    if(!o.boundingSphere)o.computeBoundingSphere()
    if(!clip.intersectsSphere(ball.copy(o.boundingSphere).applyMatrix4(o.matrixWorld)))continue
   }
   if(!collect(o,list))list.push(o)
  }
 }
 // A settled rig stays fixed until it sinks. Cache which of its rigid
 // leaves can share a conservative world-space box, including separated
 // limbs. Don't exclude other effects, skinned surfaces or moving rigs.
 const resting=new WeakMap(),bounds=new T.Box3()
 function restBox(root){
  let box=resting.get(root)
  if(box)return box
  box=new T.Box3()
  root.traverseVisible(o=>{
   if(!o.isInstancedMesh||!o.userData.rigid||o.children.length)return
   if(!o.boundingBox||o.userData.flex)o.computeBoundingBox()
   box.union(bounds.copy(o.boundingBox).applyMatrix4(o.matrixWorld))
  })
  box.expandByScalar(.02)
  resting.set(root,box)
  return box
 }
 function group(scene,volume=null,usePalette=true){
  for(const root of scene.children){
   if(!root.visible)continue
   // Only collect rigid leaves. The gates keep their current sliding pose,
   // while the transparent panes and billboards retain their own ordering.
   if(decorate&&root.userData.duelHall){root.traverseVisible(collect);continue}
   if(!root.userData.animatedBody)continue
   if(!decorate){root.traverseVisible(collect);continue}
   let list=leaves.get(root)
   if(!list){list=[];leaves.set(root,list)}
   if(volume&&root.userData.fixedPose&&!volume.intersectsBox(restBox(root))){
    // Leave unbatched parts in their normal render path and suppress only
    // rigid instances that the aggregate box has rejected.
    root.traverseVisible(o=>{
     if(o.isInstancedMesh&&o.userData.rigid&&!o.children.length){
      hidden.push(o);o.visible=false
     }
    })
    continue
   }
   // For a character completely inside the view, avoid per-mesh tests.
   let clip=null
   if(volume&&!root.userData.fixedPose){
    const middle=ball.center.setFromMatrixPosition(root.matrixWorld)
    middle.y+=1.45
    for(const plane of volume.planes)if(plane.distanceToPoint(middle)<4.5){clip=volume;break}
   }
   gather(root,list,clip)
   swapped.push(root,root.children)
   root.children=list
  }
  flush(holder.children,usePalette)
  if(holder.children.length)scene.add(holder)
 }
 function restore(){
  for(let i=0;i<swapped.length;i+=2){
   const root=swapped[i]
   root.children.length=0
   root.children=swapped[i+1]
  }
  swapped.length=0
  holder.removeFromParent()
  holder.children.length=0
  for(const mesh of hidden)mesh.visible=true
  hidden.length=0
 }
 function prepare(actors,stage,hands,maxUniforms=0){
  if(!decorate)return
  if(maxUniforms>=1024)palette??=partPalette(place)
  // A compile alone doesn't install ANGLE's vertex layout for the packed
  // markings. Submit a real mesh with the right attributes behind the
  // loading overlay. Keep the sample outside the camera's clip volume.
  const seen=new Set(),samples=new T.Group()
  const remote=new T.Matrix4().makeTranslation(0,-5000,0)
  function warm(mesh){
   if(!mesh.isInstancedMesh||(!mesh.userData.rigid&&mesh!==stage.userData.clawHighlight))return
   if(mesh.layers.isEnabled(layer))palette?.warm(mesh,samples)
   const zone=surfaceFor(mesh.material),inlay=inlays.get(mesh.material)
   const material=inlay||(zone&&decorate(zone.base))
   if(!material||seen.has(material))return
   seen.add(material)
   const geometry=new T.PlaneGeometry()
   if(zone)makeSurfaceBuffer(geometry,1)
   const sample=new T.InstancedMesh(geometry,material,1)
   sample.frustumCulled=false
   sample.receiveShadow=mesh.receiveShadow
   sample.setMatrixAt(0,remote)
   sample.setColorAt(0,new T.Color())
   samples.add(sample)
   if(inlay&&hands)hands.children.push(sample)
  }
  if(stage.userData.clawHighlight)warm(stage.userData.clawHighlight)
  for(const actor of actors)actor.root.traverse(warm)
  stage.add(samples)
  return ()=>{
   samples.removeFromParent()
   for(const item of samples.children){item.geometry.dispose();item.dispose?.()}
  }
 }
 return {collect,flush,group,restore,prepare}
}
