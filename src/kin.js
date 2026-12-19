// Shared by first-person rendering, hands and the gameplay aim ray.
import {crouchDrop} from './stance.js'
export const eyeHeight=p=>(p.wolf?(p.kind===4?1.96:2.32):1.58)-crouchDrop(p)
// Save IDs stay stable. Wolf order and human order are intentionally independent.
export const companion=[4,3,5,0,2,6,1,7,8,9,10,11,12,13,14,15]
export const people=[
 {name:'Alp',ability:'Kılıç +3 hasar',blade:3},
 {name:'Selin',ability:'Kazma %20 hızlı',mine:1.2},
 {name:'Sarp',ability:'Çelik formunda takla yerine yere çakılır'},
 {name:'Derya',ability:'İnsan formunda %10 hızlı koşar',speed:5.94},
 {name:'Boran',ability:'İnsan formunda +15 azami can',hp:125},
 {name:'Lal',ability:'Kılıç isabetinde 3 can yeniler',siphon:3},
 {name:'Timur',ability:'Kılıca +2 hasar ve +5 azami can',blade:2,hp:115},
 {name:'Ekin',ability:'%15 hızlı kazma ve +5 azami can',mine:1.15,hp:115},
 {name:'Yıldız',ability:'Shift ile koşarken %14 daha hızlı'},
 {name:'Doruk',ability:'+22 azami can, %5 daha yavaş',hp:132,speed:5.13},
 {name:'Ilgaz',ability:'Sıçrama hızı %10 daha yüksek'},
 {name:'Defne',ability:'H ile 50 can yeniler'},
 {name:'Asena',ability:'Canı yarının altındaysa kılıç +6 hasar'},
 {name:'Neva',ability:'Buzda kalma süresi yarıya iner'},
 {name:'Tarkan',ability:'Düşerken kılıç +5 hasar'},
 {name:'Set',ability:'Kılıç isabetinde 2 can yeniler, +5 azami can',hp:115,siphon:2}
]
export const heroes=people.map(h=>h.name),traits=people.map(h=>h.ability)
export const miningSpeed=p=>1.15*(people[p.hero]?.mine||1)
export const swordDamage=(p,max)=>19+(people[p.hero]?.blade||0)+(p.hero===12&&p.hp<max*.5?6:0)
export const freezeTime=(v,t)=>!v.wolf&&v.hero===13?t*.5:t



// The hero determines abilities. Each hero can remember a different pair of meshes.
export const lookCode=(face,body)=>body*heroes.length+face
export const lookFace=code=>code%heroes.length
export const lookBody=code=>Math.floor(code/heroes.length)
export const validLook=code=>Number.isInteger(code)&&code>=0&&code<heroes.length**2
export const appearance=(p,hero=p.hero)=>validLook(p.looks?.[hero])?p.looks[hero]:lookCode(hero,hero)
export function restoreLooks(save){
 const looks={}
 for(const h of heroes.keys())if(validLook(save.looks?.[h]))looks[h]=save.looks[h]
 return looks
}
