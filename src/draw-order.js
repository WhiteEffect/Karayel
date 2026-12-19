// Only the opaque list uses this ordering. Preserve groups, explicit priorities,
// nearby bodies and material variants. A cold material has no linked program
// yet. Use a stable bucket until Three has rendered it for the first time.
export function opaqueOrder(renderer,group=true){
 const program=m=>renderer.properties.get(m).currentProgram?.id??-1
 return (a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||
  (Number(!!b.object.userData.frontBody)-Number(!!a.object.userData.frontBody))||
  (group&&a.material!==b.material&&!a.renderOrder?program(a.material)-program(b.material):0)||
  a.material.id-b.material.id||a.materialVariant-b.materialVariant||a.z-b.z||a.id-b.id
}
