import * as T from 'three'

// Every group of rigid pieces changes its world matrices together. Give each
// group a stable byte offset so ANGLE can keep the attribute bindings, and
// publish all of the matrices on a page with one buffer update.
class MatrixSlice extends T.InterleavedBufferAttribute{
 constructor(data,start,count){
  super(data,16,16*start)
  this.slice=data.array.subarray(16*start,16*(start+count))
 }
 // InstancedMesh's CPU methods (getMatrixAt, bounds) start at element zero.
 get array(){return this.slice}
 get count(){return this.slice.length/16}
}

export function matrixStream(capacity=1024){
 const pages=[]
 function attach(mesh){
  const original=mesh.instanceMatrix,n=original.count
  if(n>capacity/2)return
  let page,hole
  for(const candidate of pages){
   hole=candidate.free.find(r=>r.size>=n)
   if(hole){page=candidate;break}
  }
  if(!page){
   const data=new T.InstancedInterleavedBuffer(new Float32Array(capacity*16),16,1)
   data.setUsage(T.StreamDrawUsage)
   hole={start:0,size:capacity}
   page={data,free:[hole],refs:0}
   pages.push(page)
  }
  const start=hole.start
  hole.start+=n;hole.size-=n
  if(!hole.size)page.free.splice(page.free.indexOf(hole),1)
  page.refs++
  mesh.instanceMatrix=new MatrixSlice(page.data,start,n)
  // Attach before the first render. WebGLObjects removes instanceMatrix
  // on dispose, so let only the last owner release the underlying buffer.
  function release(){
   mesh.removeEventListener('dispose',release)
   if(--page.refs===0){
    pages.splice(pages.indexOf(page),1)
    return
   }
   mesh.instanceMatrix=original
   const free=page.free
   free.push({start,size:n})
   free.sort((a,b)=>a.start-b.start)
   for(let i=free.length-1;i>0;i--){
    const a=free[i-1],b=free[i]
    if(a.start+a.size===b.start){a.size+=b.size;free.splice(i,1)}
   }
  }
  mesh.addEventListener('dispose',release)
 }
 return {attach}
}
