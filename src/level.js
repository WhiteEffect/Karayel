import {unlockByXP} from './progression.js'
// Account XP is independent of the monthly season and the mining gates.
export const rewards={ore:2,bot:5,hunt:25,center:20}
const count=n=>Number.isSafeInteger(n)&&n>0?n:0
export function restoreXp(save){
 if(Number.isSafeInteger(save.xp)&&save.xp>=0)return save.xp
 // Older profiles have lifetime block and player kill totals, but just one season of crowns.
 const xp=count(save.blocks)*rewards.ore+count(save.kills)*rewards.hunt+count(save.crowns)*rewards.center
 return count(xp)
}
export const threshold=level=>25*(level-1)*(level+2)
export const levelOf=xp=>Math.floor((Math.sqrt(9+4*count(xp)/25)-1)/2)
export function progress(xp){
 const level=levelOf(xp),base=threshold(level)
 return {level,earned:count(xp)-base,needed:threshold(level+1)-base}
}
export function awardXp(p,event,amount){
 if(p.bot||!Number.isSafeInteger(p.xp+amount))return
 const before=levelOf(p.xp)
 p.xp+=amount
 event.xp=amount
 const after=levelOf(p.xp)
 if(after>before)event.levelUp=after
 if(p.owned){
  const unlocked=unlockByXP(p)
  if(unlocked.length)event.unlockedPairs=unlocked
 }
}
