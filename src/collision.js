import {museumCases,vault,terrace,hallRadius,opening,mines,podiums,terrainAt,ramps,rampHeight,columns} from './terrain.js'
import {courts,local} from './duel.js'

const edges=mines.flatMap(m=>[-1,1].flatMap(i=>[-1,1].map(j=>({
 x:m.x+i*(m.w/2+.24),z:m.z+j*(m.d/2+.24),h:j===Math.sign(m.z)?3.6+m.tier*.43:.57,r:.44
}))))
const ornaments=[...podiums.map(p=>({...p,h:p.h+2.6,r:1.43})),
 ...[-1,1].flatMap(s=>[-1,1].map(t=>({x:s*7,z:t*9.98,h:3.3,r:.66})))]
const cells=new Map(columns.map((c,i)=>[c.x*512+c.z,i]))
// A single portal test for player capsules and the chase camera.
export function vaultBarrier(w,x,z,top,r){
 const edge=Math.abs(x)+r,dz=z-vault.front
 if(dz<-.84-r)return edge>vault.half-1.12||z<vault.back+1.16+r
 if(dz>.84+r)return edge>vault.gate-.03
 if(edge>=vault.gate-.03||top>=terrace+vault.lintel-.08)return true
 return Math.abs(dz)<.42+r&&edge>vault.gate*(w.vaultOpen||0)
}
function hits(w,x,y,z,r,height,stations,camera){
 const top=y+height
 if(top>=terrace-1.95){
  const radius=Math.hypot(x,z)
  const wing=z<vault.front+3.2&&Math.abs(x)<vault.half+1&&z>vault.back-2
  if(camera&&radius>opening-.56&&(radius<hallRadius+1.6||wing)&&
   (y<=terrace+.12||top>terrace+9.1||!wing&&radius>hallRadius-1.95))return true
  if(wing&&top>=terrace&&radius>hallRadius-(camera?1.95:2.35)&&vaultBarrier(w,x,z,top,r))return true
  if(top>=terrace){
   if(x>26-r)for(const a of museumCases)if(Math.abs(x-a.x)<a.w/2+r&&Math.abs(z-a.z)<a.d/2+r)return true
   for(const a of ornaments)if((!camera||y<terrace+a.h)&&Math.hypot(x-a.x,z-a.z)<a.r+r)return true
   for(const s of stations)if((!camera||y<terrace+3.25)&&Math.abs(x-s.x)<1.38+r&&Math.abs(z-s.z)<1+r)return true
  }
 }
 if(y>13)return false
 const area=terrainAt(x,z)
 for(const a of area.blocks)if(y<a.h-(camera?.01:1.01)&&Math.abs(a.x-x)<a.w/2+r&&Math.abs(a.z-z)<a.d/2+r)return true
 for(const a of ramps)if(Math.abs(a.x-x)<a.w/2+r&&Math.abs(a.z-z)<a.d/2+r&&rampHeight(a,x)>y+.94)return true
 if(y<6.2){
  if(area.ore)for(const a of edges)if((!camera||y<a.h)&&Math.hypot(x-a.x,z-a.z)<a.r+r)return true
  for(let i=0;i<courts.length;i++){
   const a=courts[i]
   if(Math.max(Math.abs(x-a.x),Math.abs(z-a.z))>a.r+r+.7)continue
   const {u,v}=local(a,x,z),side=Math.abs(u)
   if(Math.abs(side-a.r)<r+.21||Math.abs(v+a.r)<r+.21)return true
   if(Math.abs(v-a.r)<r+.35&&(side>2.85-r||y>5||top>5.25||w.duels[i].phase!=='open'))return true
  }
  if(!area.ore)return false
  const pad=camera?.27:.48
  for(let X=Math.floor(x-pad);X<=x+pad;X++)for(let Z=Math.floor(z-pad);Z<=z+pad;Z++){
   const i=cells.get(X*512+Z)
   if(i!=null&&columns[i].h-w.cut[i]>y+(camera?-.22:1.01))return true
  }
 }
 return false
}
export const blocksBody=(w,p,x,z,stations)=>hits(w,x,p.y,z,.88,2.46,stations,false)
export const cameraHit=(w,x,y,z,stations)=>hits(w,x,y-.22,z,.34,.44,stations,true)


// Keep the support until the whole footprint has cleared the lip. Without this
// a character leaving a roof can fall into the expanded wall and get stuck.
export function footing(p,base){
 if(p.y>13||base>=p.y-.001)return base
 const r=.88
 for(const a of terrainAt(p.x,p.z).blocks){
  if(p.y<a.h-.001||Math.abs(a.x-p.x)>=a.w/2+r||Math.abs(a.z-p.z)>=a.d/2+r)continue
  if(a.style==='depot'&&ramps.some(b=>Math.abs(b.z-p.z)<=b.d/2&&Math.abs(b.x-p.x)<=b.w/2))continue
  return Math.max(base,a.h)
 }
 return base
}
