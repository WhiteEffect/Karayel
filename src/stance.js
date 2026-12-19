// Shared by the simulation, both cameras, the rig and the tattoo shaders.
export const skidSeconds=.26
export const roarSeconds=1.02
export const roarPulse=remaining=>remaining>0?Math.sin(Math.PI*Math.min(1,remaining/roarSeconds)):0
export const crouchDrop=p=>(p.crouch||0)*(p.wolf?.51:.39)
export function updateStance(p,a,dt){
 const free=!p.lock&&!p.wall&&!p.climb&&!p.landing&&!p.dance&&!p.shot&&!p.slam&&!p.roll&&!p.dive&&!p.launch&&!p.approach&&!p.vy&&!a.jump
 const target=a.crouch&&free?1:0
 const step=dt*(target?6.5:8)
 p.crouch=free?Math.max(0,Math.min(1,(p.crouch||0)+(target?step:-step))):0
}
