// Slots are references to owned items. Stacks live on the player.
export const hotCount=6, capacity=30
export function balance(p,values){
 return p.bag-p.stacks.reduce((total,n,i)=>total+n*values[i],0)
}
export function syncPack(p,values){
 const available=new Set(['sword','pick','heal','a0','a1','a2',...p.unlocked.map(i=>'c'+i)])
 p.stacks.forEach((n,i)=>{if(n)available.add('o'+i)})
 if(balance(p,values)>0)available.add('loot')
 const old=p.grid||[]
 p.grid=Array.from({length:capacity},(_,i)=>available.delete(old[i])?old[i]:null)
 // Give older saves a fourth-slot heart without replacing the player's gear.
 if(available.delete('heal')){
  const displaced=p.grid[3]
  p.grid[3]='heal'
  if(displaced){
   const next=p.grid.indexOf(null,4)
   p.grid[next<0?p.grid.indexOf(null):next]=displaced
  }
 }
 for(const id of available){
  const start=['sword','pick','c0'].includes(id)?0:hotCount
  let slot=p.grid.indexOf(null,start)
  if(slot<0)slot=p.grid.indexOf(null)
  p.grid[slot]=id
 }
}
export function swapCells(p,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=capacity||to>=capacity)return
 ;[p.grid[from],p.grid[to]]=[p.grid[to],p.grid[from]]
}
// Transfer as many whole ores as possible. Fractional stack value goes to loot.
export function steal(p,v,amount,values){
 p.bag+=amount;v.bag-=amount
 let left=amount
 for(let i=values.length-1;i>=0;i--){
  const n=Math.min(v.stacks[i],Math.floor(left/values[i]))
  p.stacks[i]+=n;v.stacks[i]-=n;left-=n*values[i]
 }
 for(let i=0;i<values.length&&balance(v,values)<0;i++){
  v.stacks[i]-=Math.min(v.stacks[i],Math.ceil(-balance(v,values)/values[i]))
 }
 syncPack(v,values);syncPack(p,values)
}
