// Shared by rendering, camera, combat and the authoritative movement solver.
// The island overlaps the lower arena in X/Z. Both use the same cutout.
export const terrace=36,extent=130
export const limit={left:-extent+.94,right:extent-.94,front:-extent+.94,back:extent-.94}
export const contains=(a,x,z)=>x>=a.x-a.w/2&&x<a.x+a.w/2&&z>=a.z-a.d/2&&z<a.z+a.d/2
export const hallRadius=32, opening=10.4
// East gallery. The three cases project into the hall from a common backdrop.
export const museum={wall:29.65,spot:18.2,wing:5.87,half:8.24}
export function atMuseum(p){
 return p.y>=terrace-.001&&p.x>=museum.spot-1.1&&Math.abs(p.z)<museum.half
}
export const museumCases=[{x:29.78,z:0,w:.93,d:16.48},{x:28.29,z:0,w:2.66,d:3.48},
 ...[-1,1].map(s=>({x:28.57,z:s*museum.wing,w:2.3,d:4.06}))]
// The north wing shares the safe deck's elevation. The pit underneath stays open.
export const vault={front:-30.8,back:-49,half:11,gate:3.55,lintel:6.7}
export const insideVault=(x,z)=>z<=vault.front&&z>=vault.back&&Math.abs(x)<=vault.half
export const atDoor=(x,z)=>Math.abs(z-vault.front)<8.2&&Math.abs(x)<6.4
export function onDeck(x,z){
 const r2=x*x+z*z
 return r2>=opening**2&&r2<=hallRadius**2||insideVault(x,z)
}
// Eight deposits, between the radial duel halls and the haul roads.
export const mines=[
 [-32,-74,0,'DEMİR','#cdf3ff'],[32,-74,0,'BAKIR','#ff873e'],
 [74,-32,1,'AMETİST','#ba7bff'],[74,32,2,'SAFİR','#4794ff'],
 [32,74,0,'KUVARS','#63ffe4'],[-32,74,0,'KÖMÜR','#b7c4da'],
 [-74,32,1,'BUZ','#30d4ff'],[-74,-32,2,'YAKUT','#ff484f']
].map(([x,z,tier,name,color])=>({x,z,w:14,d:14,tier,name,color}))
export const columns=mines.flatMap((m,zone)=>Array.from({length:m.w*m.d},(_,i)=>{
 const x=i%m.w,z=Math.floor(i/m.w),rim=Math.min(x,z,m.w-1-x,m.d-1-z)
 return {x:m.x-m.w/2+x,z:m.z-m.d/2+z,h:1+Math.min(2+m.tier,rim),zone,tier:m.tier}
}))
const wall=(x,z,w,d,h=8)=>({x,z,w,d,h,style:'wall'})
const cover=(x,z,w,d,h=2.6)=>({x,z,w,d,h,style:'cover'})
export const platforms=[]
// Four radial districts, each with a low approach, a high keep and a split outer gate.
for(let face=0;face<4;face++){
 const along=(make,x,z,w,d,h)=>{
  for(let i=0;i<face;i++) [x,z,w,d]=[-z,x,d,w]
  platforms.push(make(x,z,w,d,h))
 }

 along(wall,0,-100,25,8,11)
 for(const s of [-1,1]){
  along(wall,s*24,-44,6,15,5.7)
  along(wall,s*53,-85,16,5,8)
  along(wall,s*92,-54,6,25,10)
  along(cover,s*49,-31,11,2,2.6)
  along(wall,s*79,-101,5,19,9)
 }
}
// A continuous 1:3 loading ramp leads up the inland face of each ore depot.
export const sector=(x,z)=>z<0?(x<0?0:1):(x<0?3:2)
export const roadWidth=10
export const diagonalDistance=(x,z)=>Math.abs(Math.abs(x)-Math.abs(z))*Math.SQRT1_2
export const ramps=[]
for(const m of mines.filter(m=>Math.abs(m.x)===32)){
 const sx=Math.sign(m.x),sz=Math.sign(m.z)
 const roof={...wall(sx*94,sz*114,10,22,7),style:'depot',color:m.color}
 platforms.push(roof)
 ramps.push({x:sx*78.5,z:sz*121,w:21,d:7,h:roof.h,sx})
}
// Broad approaches to the inner bastions. The four loading ramps remain at the mines.
export const approaches=[]
for(const sx of [-1,1])for(const sz of [-1,1]){
 const x=36*sx,z=10*sz
 platforms.push({...wall(x,z,8,8,3.6),style:'bastion'})
 approaches.push({x:26.5*sx,z,w:11,d:6,h:3.6,sx})
}
export const rampHeight=(r,x)=>r.h*(.5+(x-r.x)*r.sx/r.w)
// Boundary faces support hanging and traversing, but have no exit above the arena.
const faces=[...platforms]
for(const s of [-1,1])faces.push({...wall(s*(extent+1),0,2,extent*2,23),outer:true},{...wall(0,s*(extent+1),extent*2,2,23),outer:true})
export const podiums=[3,1,0,2,4].map((rank,i)=>({rank,x:-26+Math.abs(i-2)*.52,z:(i-2)*3.08,h:[2,1.5,1.23,.88,.7][rank]}))
export const center={x:0,z:0}
// Exposed sandstone ridges. The same profile is sampled for terrain vertices and feet.
export const ridges=[
 ...[-1,1].flatMap(s=>[-1,1].flatMap(t=>[
  [s*46,t*19,6,7,8],[s*51,t*55,8,7,10],[s*65,t*100,10,9,11],
  [s*104,t*72,8,10,12],[s*76,t*76,9,9,7],[s*116,t*23,9,14,9],
  [s*14,t*111,9,8,8]
 ]))
]
// Immutable map geometry. Insert in scan order so shared edges and ties
// resolve identically on both client and server. Include the largest player
// capsule, wall assist, mine ray and ridge footprint in the broad phase.
const cellSize=8,offset=Math.ceil((extent+4)/cellSize),stride=offset*2
const fields=Array.from({length:stride*stride},()=>({slopes:[],blocks:[],faces:[],ridges:[],ore:false,nearOre:false}))
const full={slopes:[...approaches,...ramps],blocks:platforms,faces,ridges,ore:true,nearOre:true}
function register(x,z,w,d,place){
 const left=Math.max(0,Math.floor((x-w)/cellSize)+offset),right=Math.min(stride-1,Math.floor((x+w)/cellSize)+offset)
 const near=Math.max(0,Math.floor((z-d)/cellSize)+offset),far=Math.min(stride-1,Math.floor((z+d)/cellSize)+offset)
 for(let j=near;j<=far;j++)for(let i=left;i<=right;i++)place(fields[j*stride+i])
}
for(const a of full.slopes)register(a.x,a.z,a.w/2+.9,a.d/2+.9,c=>c.slopes.push(a))
for(const a of platforms)register(a.x,a.z,a.w/2+.9,a.d/2+.9,c=>c.blocks.push(a))
for(const a of faces)register(a.x,a.z,a.w/2+2.22,a.d/2+2.22,c=>c.faces.push(a))
for(const a of ridges)register(a[0],a[1],a[2]*1.2+.001,a[3]*1.2+.001,c=>c.ridges.push(a))
export const mineRayLength=6.5
for(const a of mines){
 // The pillars at the corners extend .24 + .44 beyond the deposit.
 register(a.x,a.z,a.w/2+1.6,a.d/2+1.6,c=>{c.ore=true})
 register(a.x,a.z,a.w/2+mineRayLength,a.d/2+mineRayLength,c=>{c.nearOre=true})
}
export function terrainAt(x,z){
 const i=Math.floor(x/cellSize)+offset,j=Math.floor(z/cellSize)+offset
 return i>=0&&j>=0&&i<stride&&j<stride?fields[j*stride+i]:full
}
export function relief(x,z){
 return ridgeHeight(x,z,terrainAt(x,z).ridges)
}
function ridgeHeight(x,z,area){
 if(!area.length)return 0
 let y=0
 for(const [cx,cz,rx,rz,h] of area){
  if(Math.abs(x-cx)>rx*1.2||Math.abs(z-cz)>rz*1.2)continue
  const dx=(x-cx)/rx,dz=(z-cz)/rz
  const d=Math.hypot(dx,dz)+.071*Math.sin(x*1.28)*Math.cos(z*.95)+.05*Math.sin(z*2+x)
  const a=Math.max(0,Math.min(1,(1-d)*1.29))
  y=Math.max(y,h*(a*.84+.16*a*a)+a*.29*Math.sin(a*24))
 }
 // Feather the cuts outside the road shoulder. The renderer samples this same profile.
 const t=Math.max(0,Math.min(1,(diagonalDistance(x,z)-roadWidth/2-1.5)/4))
 return y*t*t*(3-2*t)
}
export function elevation(x,z){
 const area=terrainAt(x,z)
 for(const r of area.slopes)if(contains(r,x,z))return rampHeight(r,x)
 for(const a of area.blocks)if(contains(a,x,z))return a.h
 return ridgeHeight(x,z,area.ridges)
}
export function wallAt(p,assist=false){
 if(p.y>=terrace-1)return null
 const range=assist?2.21:1.65
 let best=null,score=-Infinity
 for(const a of terrainAt(p.x,p.z).faces){
  if(a.h<=p.y+.01||Math.abs(p.x-a.x)>a.w/2+range||Math.abs(p.z-a.z)>a.d/2+range)continue
  for(const axis of ['x','z']){
   const u=axis==='x'?'z':'x',span=(u==='x'?a.w:a.d)/2-.34
   const sign=Math.sign(a[axis]-p[axis]),edge=a[axis]-sign*(axis==='x'?a.w:a.d)/2
   const gap=(edge-p[axis])*sign,alignment=sign*(axis==='x'?Math.sin(p.yaw):-Math.cos(p.yaw))
   if(gap<-.001||gap>range||alignment<(assist?-.16:.18)||Math.abs(p[u]-a[u])>span+.38)continue
   if(alignment-gap*.27<=score)continue
   score=alignment-gap*.27;best={axis,u,sign,edge,h:a.h,outer:!!a.outer,mid:a[u],span}
  }
 }
 return best
}
export const gate=[0,80,300]



// Two small stands flank the southern drop. The anthem is outside the north portal.
export const lecterns=[
 {x:-3.44,z:10.91,tab:'help',title:'Nasıl oynanır?',tint:'#ffce79'},
 {x:3.44,z:10.91,tab:'news',title:'Güncelleme notları ve lisans',tint:'#ff9e62'},
 {x:-9.2,z:-26.85,tab:'anthem',title:'İstiklâl Marşı',tint:'#ff9180'}
]
export function nearbyLectern(p){
 if(!p||p.dead||p.y<terrace-.001||!onDeck(p.x,p.z)||insideVault(p.x,p.z))return
 return lecterns.find(s=>Math.hypot(s.x-p.x,s.z-p.z)<(s.tab==='anthem'?4.8:3.1))
}