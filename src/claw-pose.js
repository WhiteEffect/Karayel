// All six tips are sampled at one instant. Resolve shared ancestors once,
// parent first. A detached or reattached limb still follows its current
// chain, including any new parents outside the original rig.
export function clawPose(root,tips){
 const seen=new Set([root]),nodes=[],parents=[]
 function include(node){
  if(!node||seen.has(node))return
  include(node.parent)
  seen.add(node)
  nodes.push(node)
  parents.push(node.parent)
 }
 for(const tip of tips)include(tip)
 return ()=>{
  root.updateWorldMatrix(true,false)
  for(let i=0;i<nodes.length;i++){
   const node=nodes[i]
   node.updateWorldMatrix(node.parent!==parents[i],false)
  }
 }
}
