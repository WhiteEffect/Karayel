import * as T from 'three'
import {phalanx} from './anatomy.js'
import {bone} from './rig.js'
import {claws as forgedTalons,talonTint} from '../art/forge.js'
import {talons} from './gear.js'

// Machined silhouettes shared by all instances, with shallow chamfers that
// catch the key light along the cut edges.
function plate(outline){
 const path=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
 const g=new T.ExtrudeGeometry(path,{depth:.91,bevelEnabled:true,bevelSegments:2,bevelSize:.035,bevelThickness:.045})
 return g.center()
}
const hull=plate([[-.46,.31],[-.29,.46],[.29,.46],[.46,.31],[.42,-.18],[.22,-.46],[-.22,-.46],[-.42,-.18]])
const fin=plate([[-.46,.26],[-.35,.46],[.22,.46],[.46,.06],[.46,-.29],[-.03,-.46],[-.38,-.21]])
const rail=plate([[-.46,.36],[-.37,.46],[.37,.46],[.46,.36],[.46,-.36],[.37,-.46],[-.37,-.46],[-.46,-.36]])
const axle=new T.CylinderGeometry(.5,.5,1,12)
export function chassis(j,p,{torso,b,face,mark,batch,armor,silver,lit,blade,head,look}){
 const [steel,boneWhite,carbon,gold,signal]=look?.colors||['#6a8290','#d0d6d1','#192834','#ff9225','#40ffe4']
 const rubber='#101621'
 const {pivot,arms,elbows,legs,knees,ankles,wrists,fingers,root}=j
 // Weight-bearing frame, exposed abdominal rams and independent breastplates.
 const frame=batch(j.hips)
 frame(steel,0,.94,.02,.81,.36,.49,0,0,0,hull,armor)
 frame(rubber,0,1.03,.02,.82,.116,.53,0,0,0,rail,armor)
 frame(gold,0,1.03,-.27,.27,.115,.06,0,0,0,rail,silver)
 frame.end()
 b(carbon,0,1.42,0,.59,.84,.49,0,0,0,rail,armor)
 for(let n=0;n<4;n++)b(n===3?gold:steel,0,1.15+.096*n,-.23,.55+.047*n,.11,.11,0,0,.16,hull,armor)
 b(steel,0,1.755,-.012,1.32,.71,.7,0,0,.09,hull,armor)
 b(carbon,0,1.79,-.344,.65,.55,.148,0,0,0,hull,armor)
 b(signal,0,1.82,-.425,.19,.23,.054,0,0,0,hull,lit)
 b(carbon,0,1.78,.367,.7,.67,.27,0,0,0,rail,armor)
 for(let n=0;n<6;n++)b(n===1?signal:steel,0,1.97-n*.074,.515,.4,.031,.045,0,0,0,rail,n===1?lit:silver)
 b(rubber,0,2.056,-.109,.39,.32,.39,0,0,0,axle,armor)
 // Sensor bar sits behind a two-part titanium brow and a recessed jaw.
 face(carbon,0,2.287,-.181,.57,.6,.53,0,0,0,hull,armor)
 face(boneWhite,0,2.456,-.182,.598,.279,.576,0,0,.085,rail,silver)
 face(rubber,0,2.325,-.444,.548,.174,.137,0,0,0,rail,armor)
 face(signal,0,2.333,-.525,.454,.042,.038,0,0,0,rail,lit)
 const vent=batch(j.jaw=bone(head,0,2.21,-.35))
 vent(steel,0,-.07,-.061,.347,.231,.215,0,0,-.29,hull,armor)
 for(let n=-2;n<3;n++)vent(carbon,n*.045,-.07,-.173,.024,.098,.042,0,0,-.29,rail,armor)
 vent.end()
 const halves=[]
 for(const s of [-1,1]){
  const scan=bone(head,s*.266,2.244,-.149),sensor=batch(scan);j.ears.push(scan)
  sensor(steel,s*.027,.064,.025,.183,.348,.355,s*1.57,0,0,hull,silver)
  sensor(gold,s*.018,.109,.21,.081,.103,.082,0,0,0,rail,lit);sensor.end()
  b(boneWhite,s*.35,1.84,-.305,.48,.417,.303,-s*.25,s*.19,.16,fin,silver)
  b(signal,s*.35,1.83,-.464,.282,.043,.033,-s*.25,s*.19,0,rail,lit)
  b(steel,s*.435,1.737,.361,.407,.937,.41,0,-s*.094,.047,rail,armor)
  b(carbon,s*.41,1.47,.373,.335,.369,.321,0,-s*.09,.09,hull,armor)
  for(let n=0;n<3;n++)b(n===0?gold:steel,s*(.405+.008*n),1.41+n*.069,.546,.224,.028,.027,0,-s*.09,0,rail,n===0?lit:silver)
  b(boneWhite,s*.439,1.868,.553,.354,.481,.132,0,0,.08,hull,silver)
  mark(b,s*.34,2,.626,1.25,s,0)
  const hip=bone(j.hips,s*.224,.946,.017),knee=bone(hip,s*.078,-.409,-.114),ankle=bone(knee,s*.044,-.356,.078)
  legs.push(hip);knees.push(knee);ankles.push(ankle)
  const paw=bone(ankle),toe=bone(paw,0,-.075,-.182),plate=batch(toe)
  j.paws.push(paw);j.digits.push({toe,s,j:0})
  const L=batch(hip),D=batch(knee),shoe=batch(paw)
  L(carbon,0,-.194,-.03,.323,.56,.369,0,s*.19,.19,rail,armor)
  L(steel,s*.061,-.196,-.126,.366,.437,.292,0,s*.19,.23,hull,silver)
  L(gold,s*.192,-.136,-.013,.123,.27,.26,0,s*.19,0,hull,armor)
  D(carbon,0,0,0,.288,.425,.288,0,1.57,0,axle,armor)
  D(steel,0,-.201,.046,.281,.413,.331,0,0,-.22,rail,armor)
  D(boneWhite,0,-.154,-.089,.351,.435,.285,0,0,-.28,hull,silver)
  D(gold,0,-.045,-.213,.295,.195,.146,0,0,-.28,rail,armor)
  mark(D,-s*.034,-.094,.223,1,s,s<0?3:4)
  shoe(rubber,0,-.133,-.067,.413,.117,.625,0,0,0,rail,armor)
  shoe(steel,0,-.046,-.095,.399,.21,.556,0,0,-.13,hull,armor)
  plate(boneWhite,0,.009,-.122,.394,.154,.237,0,0,-.16,rail,silver);plate.end()
  L.end();D.end();shoe.end()
  const arm=bone(torso,s*.642,1.899,-.031),elbow=bone(arm,s*.138,-.493,.066),wrist=bone(elbow,0,-.476,-.061)
  arms.push(arm);elbows.push(elbow);wrists.push(wrist)
  const A=batch(arm),F=batch(elbow),H=batch(wrist)
  A(carbon,s*.067,-.24,0,.346,.639,.357,0,s*.23,0,rail,armor)
  A(steel,s*.092,-.25,-.117,.361,.384,.275,0,s*.23,0,hull,silver)
  A(boneWhite,s*.108,.003,.002,.666,.503,.726,0,s*.11,0,fin,silver)
  A(carbon,s*.166,.004,.351,.411,.233,.061,0,s*.14,0,rail,armor)
  for(let n=-1;n<=1;n++)A(n?gold:signal,s*(.161+.105*n),.017,.392,.051,.131,.031,0,s*.39,0,rail,lit)
  mark(A,s*.085,.131,-.39,1.1,s)
  F(carbon,0,0,0,.337,.427,.337,0,1.57,0,axle,armor)
  F(steel,0,-.262,-.038,.439,.524,.435,0,0,.119,hull,armor)
  F(boneWhite,s*.118,-.21,-.059,.301,.473,.48,0,0,.119,rail,silver)
  F(gold,0,-.41,-.05,.426,.082,.4,0,0,.119,rail,armor)
  H(carbon,0,-.112,-.023,.304,.283,.247,0,0,.19,hull,armor)
  H(boneWhite,s*.095,-.167,.07,.26,.211,.124,0,0,.18,hull,silver)
  for(let j=-1;j<=1;j++)H(gold,.104*j,-.244,.026,.094,.126,.126,0,0,.23,rail,silver)
  const thumb=bone(wrist,-s*.106,-.058,-.06),press=batch(thumb);j.thumbs.push(thumb)
  press(steel,-s*.046,-.072,-.019,.112,.218,.145,0,-s*.44,.37,rail,silver);press.end()
  for(let f=-1;f<=1;f++){
   const chain=phalanx(wrist,s*f*.101,-.194,-.066),digit=batch(chain.joint)
   const base=batch(chain.knuckle),tip=batch(chain.middle)
   const len=talons[p.claw].length*.72
   base(steel,0,-.016,0,.098,.107,.138,0,0,.24,rail,silver);base.end()
   tip(carbon,0,-.027,0,.092,.083,.114,0,0,.24,rail,armor);tip.end()
   digit(talonTint[p.claw],0,-.008-len*.4,-.037,.094,len,.078,0,Math.PI-s*f*.104,.229,forgedTalons[p.claw],blade)
   if(p.claw>=3)digit(talons[p.claw].color,0,.018,.109,.067,.158,.052,0,(p.claw===3?.52:0),.227,p.claw===4?fin:hull,lit)
   fingers.push({...chain,end:new T.Vector3(0,-.004-len*.9,-.086),base:new T.Vector3(0,-.004,.032),s,j:f})
   digit.end()
  }
  arm.rotation.order='YXZ';A.end();F.end();H.end()
  // The two locking shutters have separate grips. Counter-rotate their
  // mounts relative to each wrist so that their leading edges meet.
  const grip=bone(wrist,0,-.15,-.07),fold=bone(grip,0,0,-.145),cover=batch(fold),handle=batch(grip)
  grip.visible=false
  handle(steel,0,0,0,.378,.056,.056,0,1.57,0,axle,silver)
  for(let n of [-1,1])handle(carbon,.163*n,0,-.085,.046,.088,.214,0,0,0,rail,armor)
  cover(carbon,0,0,-.046,1.025,1.89,.17,0,0,0,rail,armor)
  cover(steel,0,-.02,-.14,.95,1.784,.094,0,0,0,hull,silver)
  cover(rubber,0,.393,-.212,.909,.276,.078,0,0,0,rail,armor)
  cover(signal,0,.4,-.26,.763,.076,.012,0,0,0,rail,lit)
  for(const n of [-1,1]){
   cover(boneWhite,n*.409,-.069,-.209,.065,1.48,.068,0,0,0,rail,silver)
   cover(signal,n*.417,.018,.056,.034,1.42,.024,0,0,0,rail,lit)
  }
  for(let n=0;n<3;n++)cover(gold,0,-.189-n*.188,-.221,.612,.065,.073,0,-s*.34,0,rail,armor)
  cover(gold,0,.73,.054,.585,.09,.043,0,0,0,rail,armor)
  handle.end();cover.end();halves.push({grip,fold,s})
 }
 const inv=new T.Quaternion(),heading=new T.Quaternion()
 return p=>{
  for(const {grip,fold,s} of halves){
   grip.visible=!!p.shield
   if(!grip.visible)continue
   const f=T.MathUtils.smoothstep(3-p.shield,s>0?.045:.115,.36)*T.MathUtils.smoothstep(p.shield,0,.19)
   grip.parent.getWorldQuaternion(inv)
   grip.quaternion.copy(inv.invert()).multiply(root.getWorldQuaternion(heading))
   fold.scale.set(.12+.88*f,.23+.77*f,1)
   fold.rotation.y=s*((1-f)*1.31+.11)
  }
 }
}
