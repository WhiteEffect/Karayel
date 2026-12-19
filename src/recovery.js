export const healTime=.25
export const healAmount=p=>!p.wolf&&p.hero===11?24:18
export const restoreTime=4
// Recompute remaining HP against the current form, never store a second health pool.
export function recover(p,maximum,dt){
 const left=p.recoverHealth
 if(!left)return
 if(left<=dt+1e-7||p.hp>=maximum){p.recoverHealth=0;p.hp=maximum;return}
 p.hp+=(maximum-p.hp)*dt/left
 p.recoverHealth=left-dt
}
export const bountyThreshold=20
export const bountyFor=p=>!p.bot&&p.streak>=bountyThreshold?10*p.streak:0

// Practice targets count in a solo game. Server bots cannot create or cash a bounty.
export function settleBounty(w,killer,fallen){
 const award=bountyFor(fallen)
 fallen.streak=0
 if(killer===fallen||killer.bot||fallen.bot&&w.players.me!==killer)return 0
 killer.streak=(killer.streak||0)+1
 killer.coins+=award
 return award
}