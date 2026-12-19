import {missingPairs} from './progression.js'
import {pieceRate} from './ink.js'

// Whole percentages, shared by the authoritative roll and the preview.
// Once the tattoo collection is complete its share returns to the gold pool.
export function caseOdds(p,k){
 const tattoo=pieceRate(p,k)
 const heart=k?7:10
 const pair=missingPairs(p).length?(k?12:5):0
 return [tattoo,100-tattoo-heart-pair,heart,pair]
}
export function rollPrize([tattoo,,heart,pair],roll=Math.random()){
 const n=roll*100
 return n<tattoo?0:n<tattoo+heart?2:n<tattoo+heart+pair?3:1
}
export const caseNames=['Dövme','Altın','Can puanı','Kurt ve insan']
export const prizeModels=[22,18,19,22]
export const healPrize=k=>k?4:2
export const goldRange=cost=>[Math.floor(cost*.5),Math.ceil(cost*2.1)-1]
