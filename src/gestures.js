// Arm channels in radians: forward lift, inward sweep, outward spread, elbow bend.
// Mirroring happens at the shoulder so an off-hand can lead independently.
const open=[.34,-.22,1.13,.41],low=[-.42,-.23,.31,.55],high=[2.37,-.17,.48,.36],
 reach=[1.46,.24,.15,.21],close=[.5,.84,.36,1.71],face=[1.15,.63,.19,1.63],
 rake=[.83,-.22,.75,.63],across=[1.12,1.07,.04,.53],down=[.36,.09,.24,.16],
 cock=[-.63,.22,.49,1.74],wing=[-.87,-.23,.94,.22],lift=[1.57,-.25,.63,1.19]
const pose=(l,r,bend,turn,chin,drop=0)=>({l,r,bend,turn,chin,drop})
const brace=pose(close,close,-.18,0,-.17,.09)
const gather=pose(rake,cock,-.22,.51,.04,.12)
const cross=pose(across,across,-.26,0,-.26,.13)
const sweep=pose(open,open,.14,0,.24)
const pin=pose(low,reach,-.32,-.5,.12,.12)
const spring=pose(high,high,.15,0,.23)
// Wind-up, release, and the fraction of the action spent winding up.
// Steel and Gülle use full locomotion tracks during their charges.
const primary=[
 [brace,pose(open,rake,-.12,-.45,.14),.23], // Köz tears open the flame curtain
 [cross,pose(rake,rake,.29,0,.65),.38], // Ayaz throws back the muzzle
 [sweep,pose(across,face,-.45,.42,-.38,.19),.26],
 [pose(high,cock,.11,-.42,.19),pose(down,rake,-.48,.37,-.2,.21),.32],
 null,null,
 [pose(cock,low,-.49,.44,.13,.22),pose(reach,wing,-.4,.51,.29),.15],
 [pose(reach,reach,-.34,0,.07),pose(cock,cock,.18,0,.13),.4],
 [pose(across,high,.15,.55,.36),pin,.22],
 [spring,pose(down,down,-.64,0,-.18,.28),.31],
 [brace,pose(wing,wing,.28,0,.35),.17],
 [pose(down,cock,-.5,.33,-.15,.21),pose(lift,high,.14,-.3,.39),.34],
 [pose(low,face,.09,.58,.15),pose(open,low,.17,-.6,.54),.35],
 [pose(face,across,-.2,.21,.11),pose(reach,open,-.08,.41,.04),.27],
 [pose(down,down,-.49,0,-.17,.16),spring,.34],
 [pose(high,close,.08,-.36,.17),pose(face,reach,-.04,-.46,.09),.3]
]
const secondary=[
 [sweep,pose(close,across,-.12,.25,-.07,.08),.22],
 [pose(lift,face,.13,-.2,.28),pose(reach,low,-.32,.49,-.09,.14),.28],
 [gather,pose(face,across,-.23,-.32,-.08,.12),.28],
 [pose(cock,face,-.28,.47,.01,.1),pose(rake,low,-.38,-.48,.32,.2),.24],
 null,
 [pose(open,high,.08,.49,.21),pose(cock,close,-.19,-.31,-.16,.11),.34],
 [pose(wing,open,.13,-.32,.18),pose(across,low,-.42,.59,-.21,.19),.23],
 [brace,pose(reach,reach,-.28,0,.13,.14),.25],
 [pose(open,cock,-.23,.63,-.04,.09),pose(low,lift,.11,-.33,.18),.32],
 [sweep,pose(close,close,-.38,0,-.28,.2),.31],
 [pose(low,wing,.11,.46,.06),pose(across,reach,-.32,-.52,.23),.26],
 [pose(reach,rake,-.25,.27,-.13,.1),pose(close,face,.16,-.28,.32),.37],
 [brace,pose(wing,reach,-.41,-.47,.19),.16],
 [cross,pose(high,open,.19,.4,.42),.31],
 [pose(face,cock,.15,.44,.27),pose(rake,across,-.16,-.55,-.13,.14),.33],
 [pose(rake,lift,-.08,-.32,.17),pose(lift,rake,.15,.35,.28),.35]
]
const quick=[cross,pose(wing,low,-.38,.23,.22,.14),.16]
const lerp=(a,b,t)=>a+(b-a)*t
function smooth(x,a,b){
 const f=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return f*f*(3-2*f)
}
export function gesture(p){
 if(!p.gesture||!p.wolf||p.dead||p.swing||p.roll||p.climb||p.shot||p.slam||p.roar||p.howl||p.lock||p.shield||p.dive||p.launch||p.aimIce||p.castIce||p.approach||p.gallop)return
 const {left,slot}=p.gesture
 const track=slot==='altZ'?quick:(slot==='altX'?secondary:primary)[p.kind]
 if(!track)return
 const [prep,peak,cue]=track,u=1-left/.84
 const f=smooth(u,cue*.7,cue+.19),weight=smooth(u,-.035,cue*.68)*(1-smooth(u,.61,1))
 return {prep,peak,weight,u,f,slot}
}

export function castBody(j,move){
 const {prep,peak,f,weight:w}=move
 const at=k=>w*lerp(prep[k],peak[k],f)
 const twist=at('turn'),sink=at('drop')
 j.spine.rotation.x+=at('bend')
 j.spine.rotation.y+=twist
 j.neck.rotation.x+=at('chin')
 j.neck.rotation.y-=.58*twist
 j.pivot.position.y-=sink*.62
 for(let i=0;i<2;i++){
  const arm=j.arms[i].rotation,elbow=j.elbows[i].rotation,s=i?1:-1
  const a=i?prep.r:prep.l,b=i?peak.r:peak.l
  const set=(v,n,sign=1)=>lerp(v,sign*lerp(a[n],b[n],f),w)
  arm.set(set(arm.x,0),set(arm.y,1,s),set(arm.z,2,s),'YXZ')
  elbow.x=set(elbow.x,3)
  j.legs[i].rotation.x+=sink*1.35
  j.knees[i].rotation.x-=sink*2.76
 }
}
// The camera rig has shorter arms and its own projection. Translate the
// corresponding wrist path into this space without crossing the crosshair.
export function castHand(hand,i,move){
 const {prep,peak,weight:w,f}=move,a=i?prep.r:prep.l,b=i?peak.r:peak.l
 const channel=n=>lerp(a[n],b[n],f)
 const up=channel(0),pull=channel(1),spread=channel(2),fold=channel(3),s=i?1:-1
 hand.position.x-=s*w*(.19+.145*pull-.127*spread)
 hand.position.y+=w*(.094+.124*up+.042*fold)
 hand.position.z+=w*(.075*fold-.131*up)
 hand.rotation.x+=w*(.146*up-.087*fold)
 hand.rotation.y+=s*w*(.34*pull-.26*spread-.12)
 hand.rotation.z+=s*w*(.54*spread-.35*fold)
}
