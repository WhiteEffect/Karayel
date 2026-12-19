// Every view of a set uses the same five paths as its skin masks.
export const inks=[
 {name:'Bozkurt',color:'#ffd58c'},
 {name:'Ayaz',color:'#71e4ff'},
 {name:'Kızıl kanat',color:'#ff7350'},
 {name:'Yıldırım',color:'#779cff'},
 {name:'Gece güvesi',color:'#cf89ff'},
 {name:'Kan yemini',color:'#ff3658'},
 {name:'Yılan',color:'#3ff2a1'},
 {name:'Güneş tacı',color:'#ffb42b'},
 {name:'Akrep',color:'#eaff65'},
 {name:'Gelgit',color:'#38f5f1'},
 {name:'Ejder',color:'#fb7440'},
 {name:'Kayı',color:'#e8ebfa'},
 {name:'Nazar',color:'#7196ff'}
]
export const inkBonus=()=>6
export function sealArt(i,cls=''){
 const {color,name}=inks[i]
 const slots=[[31,8,38],[0,13,30],[70,13,30],[15,52,34],[51,52,34]]
 const paths=slots.map(([x,y,d],z)=>'<path transform="translate('+x+' '+y+') scale('+d/100+')" d="'+fragments[i][z]+'"/>').join('')
 return '<div class="art ink '+cls+'" aria-label="'+name+'" style="color:'+color+'"><svg viewBox="0 0 100 92" fill="currentColor" fill-rule="evenodd">'+paths+'</svg></div>'
}


export const zones=['Gövde','Sol kol','Sağ kol','Sol bacak','Sağ bacak']
export const ownsMark=(p,zone,id)=>!!(p.inkParts?.[zone]&(1<<id))
export const countParts=(p,id)=>zones.reduce((n,_,i)=>n+Number(ownsMark(p,i,id)),0)
export const collectionSize=p=>inks.reduce((n,_,i)=>n+countParts(p,i),0)
export const totalParts=zones.length*inks.length
export const pieceRate=(p,chest)=>collectionSize(p)===totalParts?0:chest?55:35

// Five independent bit masks. Preserve paid legacy designs, including the
// pieces a player was actually wearing. Debug formerly granted every set.
export function restoreInk(save,debug){
 const old=save.ink??(save.armored&&save.gear?.[2]>1?0:-1)
 const marks=zones.map((_,zone)=>{
  const id=save.marks?.[zone]??old
  return Number.isInteger(id)&&inks[id]?id:-1
 })
 const inkParts=zones.map((_,zone)=>{
  let mask=(save.inkParts?.[zone]||0)&((1<<inks.length)-1)
  if(zone===0)mask|=1
  if(!save.inkParts&&!debug)for(const id of save.inks||[])if(id>0&&inks[id])mask|=1<<id
  if(marks[zone]!==-1)mask|=1<<marks[zone]
  return mask
 })
 return {marks,ink:marks[0],inkParts}
}
export function drawPiece(p,roll=Math.random()){
 const missing=[]
 for(const zone of zones.keys())for(const id of inks.keys()){
  if(!ownsMark(p,zone,id))missing.push({zone,id})
 }
 if(!missing.length)return null
 const piece=missing[Math.floor(roll*missing.length)]
 p.inkParts[piece.zone]|=1<<piece.id
 return piece
}
import {fragments,emblemLayers} from './fragments.js'
export function pieceArt(id,zone){
 const {color,name}=inks[id]
 const paths=emblemLayers(id,zone,color).map(([d,fill,[sx,sy,x,y],stroke='none',width=0])=>
  '<path transform="matrix('+sx+' 0 0 '+sy+' '+x+' '+y+')" d="'+d+'" fill="'+fill+'" fill-rule="evenodd" stroke="'+stroke+'" stroke-width="'+width+'"/>'
 ).join('')
 return '<div class="art ink fragment" data-zone="'+zone+'" title="'+name+' · '+zones[zone]+'"><svg viewBox="0 0 100 100" aria-hidden="true">'+paths+'</svg></div>'
}