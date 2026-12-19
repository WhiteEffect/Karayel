import {terrace,opening,hallRadius} from './terrain.js'

// A bounding box is hidden only when its projection through the eye onto
// the floor fits entirely in the solid ring, including clearance at both rims.
// Per-axis extremes occur at the nearest or farthest end of the box.
const outer2=(hallRadius-.12)**2,inner2=(opening+.12)**2
export function behindDeck(eye,{min,max}){
 const h=eye.y-terrace
 if(h<.18||max.y>=terrace-.1)return false
 const near=h/(eye.y-max.y),far=h/(eye.y-min.y)
 const x=eye.x,z=eye.z
 const left=x+(min.x-x)*(min.x<x?near:far)
 const right=x+(max.x-x)*(max.x>x?near:far)
 const front=z+(min.z-z)*(min.z<z?near:far)
 const back=z+(max.z-z)*(max.z>z?near:far)
 const dx=Math.max(0,left,-right),dz=Math.max(0,front,-back)
 if(dx*dx+dz*dz<=inner2)return false
 return Math.max(left*left,right*right)+Math.max(front*front,back*back)<outer2
}
