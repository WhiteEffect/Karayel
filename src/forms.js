import * as T from 'three'
import {bone} from './rig.js'
import * as M from '../art/models.js'
import * as Forge from '../art/forge.js'

const half=new T.TorusGeometry(.5,.108,8,28,Math.PI*1.53)
const hoop=new T.TorusGeometry(.5,.058,8,32)
const oval=new T.SphereGeometry(.5,16,12)
const link=new T.CylinderGeometry(.49,.45,1,10)
const shape=new T.ConeGeometry(.5,1,6)
const {PI,sin,cos}=Math
// Female lynx scout. The muzzle, split ear tips, mantle and flexible tail
// are independent of the canine skull and its jaw pivot.
export function lynx({face,b,belt,pivot,hair,silver,leather,lit,armor,batch,head,joints,look}){
 let sienna='#cc8145',gold='#ffce7b',cream='#ffe6ae',coat='#251a2d',plum='#83324a'
 if(look)[sienna,plum,coat,cream,gold]=look.colors
 face(sienna,0,2.16,-.451,.545,.563,.521,0,0,.13,M.skull,hair)
 face(cream,0,2.04,-.589,.368,.242,.314,0,0,0,M.skull,hair)
 face(coat,0,2.096,-.771,.113,.073,.066,0,PI,0,shape,leather)
 const jaw=joints.jaw=bone(head,0,2.024,-.586),bite=batch(jaw)
 bite(coat,0,-.015,-.14,.163,.024,.045,0,0,0,oval)
 bite(cream,0,-.043,-.091,.209,.089,.182,0,0,.04,M.skull,hair);bite.end()
 face(plum,0,2.345,-.454,.518,.132,.471,0,0,.23,M.pad,leather)
 face(gold,0,2.314,-.696,.112,.147,.041,0,0,.04,M.crystal,silver)
 for(const s of [-1,1]){
  const pin=bone(head,s*.16,2.291,-.46),ear=batch(pin)
  joints.ears.push(pin)
  ear(sienna,s*.034,.118,.012,.19,.348,.146,0,-s*.38,.19,M.pinna,hair)
  ear(coat,s*.051,.165,-.045,.115,.244,.065,0,-s*.38,.19,M.pinna,hair)
  ear(coat,s*.115,.324,.075,.04,.192,.067,0,-s*.36,.29,M.tuft,hair)
  ear(gold,s*.082,.124,-.004,.165,.163,.166,.46,0,0,hoop,silver);ear.end()
  face(cream,s*.065,2.06,-.69,.174,.108,.151,0,0,0,oval,hair)
  face(coat,s*.115,2.188,-.68,.202,.076,.053,-s*.41,s*.34,0,oval)
  face(look?gold:'#fbe468',s*.104,2.185,-.701,.117,.043,.035,-s*.41,s*.34,0,oval,lit)
  face('#1a111a',s*.105,2.188,-.719,.014,.045,.012,0,0,0,oval)
  for(let i=0;i<4;i++){
   face(i===2?cream:sienna,s*(.231-i*.008),2.146-i*.057,-.535+i*.058,.137,.267,.16,0,s*(2.17+.11*i),.81,M.tuft,hair)
   face(coat,s*.17,2.264+i*.021,-.62,.026,.15,.055,s*.38,s*1.1,0,M.blade,hair)
  }
  face(cream,s*.086,2.001,-.72,.029,.074,.027,0,PI,0,M.fang)
  for(let i=0;i<3;i++)face('#fff3cb',s*.229,2.055-.026*i,-.687,.005,.32,.008,0,-s*(1.46+i*.18),0,link)
  for(let i=0;i<3;i++){
   b(i===2?gold:plum,s*(.356+i*.039),1.998-i*.07,-.125,.447,.193,.592,0,-s*.31,.09,M.pad,i===2?silver:leather)
   b(gold,s*(.041+i*.058),1.633-i*.072,-.341,.027,.245,.046,0,-s*.91,-.22,M.blade,silver)
  }
  belt(plum,s*.322,.847,.05,.243,.486,.478,0,s*.21,.12,M.jeans,leather)
 }
 b(coat,0,1.379,-.076,.651,.648,.558,0,0,-.097,M.chest,leather)
 b(plum,0,1.68,-.108,.834,.547,.607,0,0,-.027,M.chest,armor)
 b(gold,0,1.285,-.344,.105,.279,.057,0,0,0,M.crystal,silver)
 b(plum,0,2.01,-.156,.72,.255,.606,0,0,-.22,M.limb,leather)
 const tail=joints.tail
 let stem=pivot
 for(let i=0;i<9;i++){
  const joint=new T.Bone();joint.position.set(0,i?-.155:.903,i?0:.242);stem.add(joint)
  const stripe=batch(joint),w=.118+.053*sin(i/8*PI)
  stripe(i>=7||i%3===1?coat:sienna,0,-.084,0,w,.23,w,0,0,0,i===8?M.tuft:M.limb,hair)
  stripe(i===1?gold:coat,0,-.107,0,w+.01,.026,w+.01,0,0,0,link,i===1?silver:hair)
  stripe.end();stem=joint;tail.push(joint)
 }
 return (p,t)=>{
  const curled=p.dive||p.shot
  tail.forEach((o,i)=>o.rotation.set(i?-.177+.046*sin(t*4-i*.46):curled?-1.96:-1.16-(p.run?.39:0),.051*cos(t*2-i*.51),.115*sin(t*3.1-i*.36)+(curled?.203:.013)))
 }
}

export function poles({face,b,torso,armor,silver,lit,batch,look}){
 let iron='#334151',turquoise='#4bffce',bronze='#da925c'
 if(look)[iron,,,bronze,turquoise]=look.colors
 const rotors=[]
 for(const s of [-1,1]){
  face(iron,s*.177,2.295,-.653,.227,.091,.244,-s*.4,s*.32,0,M.pad,armor)
  face(bronze,s*.249,2.4,-.352,.154,.557,.137,0,-s*.51,.79,M.fang,silver)
  face(iron,s*.25,2.093,-.59,.179,.31,.338,0,s*.27,.42,M.gauntlet,armor)
  for(let n=0;n<3;n++)face(turquoise,s*.29,2.137-n*.047,-.681,.097,.019,.147,-s*.48,0,0,link,lit)
  b(iron,s*.622,1.941,-.121,.772,.497,.817,0,-s*.32,.12,M.pad,armor)
  b(bronze,s*.638,1.987,-.115,.808,.145,.828,0,-s*.32,.12,M.pad,silver)
  b(iron,s*.412,1.825,-.44,.563,.572,.295,s*.29,s*.18,0,M.chest,armor)
  for(let n=0;n<4;n++)b(n===2?turquoise:bronze,s*(.683+n*.044),2.069+n*.037,-.119,.27,.265,.264,0,-s*.79,0,link,n===2?lit:silver)
  const joint=new T.Group()
  torso.add(joint);joint.position.set(s*.658,2.063,.266);rotors.push(joint)
  const wheel=batch(joint)
  wheel(bronze,0,0,0,.694,.694,.805,0,0,0,half,silver)
  wheel(turquoise,0,0,.045,.578,.578,.324,0,0,0,half,lit)
  wheel(iron,0,0,.02,.34,.34,.25,0,0,0,M.crystal,armor)
  wheel(turquoise,0,0,.153,.169,.239,.083,0,0,0,M.crystal,lit)
  wheel.end()
 }
 b(bronze,0,1.78,-.542,.327,.327,.351,0,0,0,hoop,silver)
 b(turquoise,0,1.78,-.54,.29,.291,.16,0,0,0,M.crystal,lit)
 return (p,t)=>rotors.forEach((o,i)=>{
  const a=p.magnet?1-p.magnet/.48:0
  o.rotation.set(.04,(i?1:-1)*.34,(i?1:-1)*(t*.79+a*PI*4))
  o.position.y=2.063+.07*sin(t*3)+.26*sin(PI*a)
 })
}

// Silhouettes built on the chest and skull, so the pieces remain attached
// through the full shoulder and neck range, including a backward fall.
const basalt=new T.DodecahedronGeometry(.5,0)
const silverPlate=Forge.inlay(M.pad,13),lavastone=Forge.inlay(basalt,14)
const ice=Forge.inlay(M.crystal,15),leatherStrap=Forge.inlay(link,11)
const horns=[-1,1].map(s=>{
 const path=new T.CatmullRomCurve3([[.18,2.27,-.44],[.31,2.45,-.38],[.48,2.48,-.44],
  [.57,2.35,-.54],[.53,2.19,-.63],[.43,2.13,-.67],[.369,2.191,-.71],[.391,2.254,-.72]]
  .map(([x,y,z])=>new T.Vector3(s*x,y,z)))
 const tube=new T.TubeGeometry(path,48,.121,10,false),v=tube.attributes.position
 const pt=new T.Vector3()
 for(let i=0;i<=48;i++){
  const t=i/48,center=path.getPointAt(t)
  for(let j=0;j<=10;j++){
   const n=i*11+j
   pt.fromBufferAttribute(v,n).sub(center).multiplyScalar((1-t**1.55)*(.948+.064*cos(i*2.64))).add(center)
   v.setXYZ(n,pt.x,pt.y,pt.z)
  }
 }
 tube.computeVertexNormals()
 return Forge.inlay(tube,14)
})
const bronze='#d88746'
const wraps=[11,15,14,13].map(tile=>Forge.inlay(M.jeans,tile))
export function greaves(kind,{L,D,s,plan,shape,forged,lit,c}){
 const width=shape.thigh
 const plate=wraps[kind-12],color=['#dabd94','#ccefff','#ffdbc5','#ffba6f'][kind-12]
 L(color,s*.055,-plan.upper*.484,-.104,.381*width,plan.upper+.148,.468*width,0,s*.21,.398,plate,forged)
 if(kind===12){
  L('#dfc296',s*.204,-.209,-.252,.246,.32,.181,s*-.475,s*.07,.37,silverPlate,forged)
  D('#f7c796',.04*s,-.036,-.029,1.56,.924,1.498,0,s*.13,-.57,Forge.armorParts[2],forged)
 }else if(kind===13){
  for(let j=0;j<3;j++)D('#ffffff',s*(.068+j*.052),-.099+j*.035,-.069+j*.11,.139,.44,.18,0,-s*(.11+.232*j),.447,ice,forged)
 }else if(kind===14){
  D('#fff1da',.026*s,-.09,.042,.446,.51,.469,0,s*.24,-.421,lavastone,forged)
  D(c,.026*s,-.187,.084,.434,.074,.406,0,s*.18,-.421,link,lit)
 }else{
  for(let j=0;j<4;j++)D(j===1?c:color,.043*s,-.036-j*.061,.036+.031*j,.359-.018*j,.05,.35-.019*j,0,s*.133,-.54,j===1?link:leatherStrap,j===1?lit:forged)
 }
}
export function mantle(kind,{b,face,torso,batch,hair,silver,forged,leather,armor,lit,c,fur,hide,dark,pale}){
 const moving=[]
 for(const s of [-1,1]){
  if(kind===8){
   // Split copper conductor with a hooked blade at each end.
   face(bronze,s*.224,2.234,-.558,.102,.46,.138,0,-s*.56,.97,M.blade,silver)
   face(c,s*.251,2.276,-.521,.043,.398,.068,0,-s*.56,.97,M.blade,lit)
   b(dark,s*.52,1.928,-.091,.54,.34,.6,0,-s*.26,0,M.pad,armor)
   for(let i=0;i<3;i++){
    const x=s*(.41+i*.141),y=2.13-.093*i,z=.18-i*.054
    b(bronze,x,y,z,.176,.694-i*.089,.158,0,-s*(.42+i*.21),.53,M.gauntlet,silver)
    b(c,x+s*.043,y+.047,z+.05,.063,.61-i*.084,.083,0,-s*(.42+i*.21),.53,M.crystal,lit)
    b(bronze,s*(.37-.101*i),1.86-.15*i,.256,.066,.409,.062,.1,s*.86,0,M.blade,silver)
   }
   b(bronze,s*.234,1.72,-.393,.115,.548,.114,0,-s*.62,.11,M.blade,silver)
  }else if(kind===9){
   face(dark,s*.212,2.231,-.553,.23,.21,.32,-s*.23,s*.32,.29,basalt,armor)
   face(pale,s*.154,1.974,-.9,.087,.242,.082,0,-s*.16,-.47,M.fang,silver)
   for(let i=0;i<4;i++){
    const x=s*(.253+.183*i),y=2.019+.114*sin(i*1.48),w=.633-i*.053
    b(i%2?hide:fur,x,y,-.038,w,w,.78,.56*i,s*.38,-.36,basalt,armor)
    b(c,x+s*.042,y+.041,.067,w*.72,w*.75,.688,.56*i,s*.38,-.36,basalt,lit)
    b(dark,x,y-.08,.026,w*.91,w*.84,.82,.56*i,s*.38,-.36,basalt,armor)
   }
   for(let i=0;i<3;i++){
    b(hide,s*(.359-i*.067),1.791-i*.139,-.4+i*.036,.622-i*.055,.326,.301,0,s*.38,0,basalt,armor)
    b(dark,s*(.293-i*.07),1.82-i*.16,.291,.52,.332,.267,0,-s*.36,0,basalt,armor)
   }
  }else if(kind===10){
   // The long guard hairs flare as the wolf brakes in the air.
   const fan=new T.Group()
   fan.position.set(s*.418,1.924,.084);torso.add(fan);moving.push(fan)
   const feathers=batch(fan)
   for(let i=0;i<7;i++){
    const a=.32+i*.164,h=.889-i*.055
    feathers(i%2?hide:pale,s*(.061+.024*i),.196-.066*i,.119,.172,h,.211,.31*s,-s*a,.923,M.tuft,hair)
    feathers(i===2?c:dark,s*(.103+.028*i),.224-.068*i,.21,.064,h*.8,.067,.31*s,-s*a,.923,M.blade,i===2?lit:hair)
   }
   feathers.end()
   for(let i=0;i<3;i++)face(i===2?dark:pale,s*.198,2.236-.049*i,-.531,.114,.532-.052*i,.101,.2*s,-s*.48,1.05+.36*i,M.tuft,hair)
   b(dark,s*.295,1.699,-.312,.16,.714,.102,0,-s*.46,.17,M.gauntlet,leather)
   b('#bbf5fa',s*.175,1.71,-.405,.127,.637,.138,0,-s*.6,.17,M.blade,silver)
  }else if(kind===11){
   // A branching antler crown with leaf-shaped quills down the shoulder.
   const antler=(x,y,z,h,a,r)=>face(r>.06?'#af8750':'#c9b988',s*x,y,z,r,h,r,0,-s*a,.29,M.fang,leather)
   antler(.317,2.515,-.399,.64,.55,.135)
   antler(.502,2.868,-.291,.416,.21,.079)
   antler(.315,2.732,-.337,.312,-.264,.054)
   antler(.587,2.802,-.294,.301,.98,.055)
   for(let i=0;i<5;i++){
    const x=s*(.39+i*.091),y=1.977-.021*i
    b(i%2?hide:fur,x,y,-.023,.316,.703-i*.068,.357,0,-s*(.535+.212*i),.39,M.tuft,hair)
    b(i===1?c:pale,x,y+.102,.133,.08,.502-i*.047,.088,0,-s*(.49+.207*i),.52,M.fang,i===1?lit:leather)
   }
   for(let i=0;i<5;i++)b(i%2?hide:dark,s*(.04+.025*i),1.849-i*.078,.342,.167,.286,.169,0,-s*.91,2.4,M.tuft,hair)
  }else if(kind===12){
   // Fang necklace spans the chest. A single engraved pauldron covers the left shoulder.
   for(let i=0;i<5;i++){
    const x=.055+.084*i,y=1.595+.081*i,z=-.506+.029*i
    b('#d3a755',s*x,y,z,.083,.076,.08,0,s*.41,0,oval,silver)
    b('#fff4d1',s*x,y-.076,z-.035,.071,.229-.024*i,.088,0,-s*.41,2.84,Forge.fang,forged)
    b(i%2?pale:hide,s*(.32+.076*i),2.02-.026*i,.128,.213,.51,.303,0,-s*(.52+.156*i),.55,M.tuft,hair)
   }
   b('#f5d5b6',s*.237,1.777,-.405,.106,.703,.087,0,-s*.827,0,leatherStrap,forged)
   b('#d3ae92',s*.264,1.768,.315,.145,.772,.099,0,-s*.767,.18,leatherStrap,forged)
   if(s===1){
    b('#fff8ef',s*.574,1.975,-.109,.612,.42,.835,0,-s*.32,-.22,silverPlate,forged)
    b('#edae4a',s*.6,1.922,-.11,.615,.412,.837,0,-s*.32,-.22,silverPlate,forged)
   }
  }else if(kind===13){
   for(let i=0;i<5;i++){
    const l=.94-i*.108,x=s*(.45+.081*i),y=2.194-.078*i,angle=-s*(.329+.231*i)
    b('#ecffff',x,y,.157,.232,l,.236,0,angle,.32,ice,forged)
    b(c,x,y,.157,.042,l*1.04,.248,0,angle,.32,M.crystal,lit)
    b(pale,x,y-.17,-.074,.192,.56,.166,0,angle,.723,M.tuft,hair)
   }
   face('#cefbff',s*.283,2.239,-.442,.107,.47,.123,0,-s*.445,1.026,ice,forged)
   b('#ffffff',s*.252,1.763,-.396,.172,.616,.167,0,-s*.633,.21,ice,forged)
  }else if(kind===14){
   face('#ffe8de',0,-.622,-.031,1,1.306,1,0,0,0,horns[s>0?1:0],forged)
   for(let i=0;i<3;i++){
    const x=s*(.507+.192*i),y=2.203-.058*i
    b('#ffcdb6',x,y,-.071,.566,.531,.882,0,-s*(.48+.202*i),.32*i,lavastone,forged)
    b(c,x,y-.07,-.071,.548,.49,.89,0,-s*(.48+.202*i),.32*i,basalt,lit)
    b('#ffdcc0',x,y-.153,-.071,.583,.518,.915,0,-s*(.48+.202*i),.32*i,lavastone,forged)
    b('#ffbc98',s*(.409-.097*i),1.824-.13*i,.276,.452,.259,.235,0,-s*.35,.13*i,lavastone,forged)
   }
  }else if(kind===15){
   const gold='#ffd071'
   for(let i=0;i<5;i++){
    const tone=i%2?'#27b5aa':gold,mat=i%2?armor:forged
    for(const back of [1,-1]){
     b(tone,s*.275,1.924-.071*i,back>0?.306:-.431,.082,.701,.105,0,-s*.46,0,i%2?link:leatherStrap,mat)
    }
   }
   for(let i=0;i<8;i++){
    face(i%2?'#103444':gold,s*(.322+.009*i),2.195-.058*i,-.407,.192,.076,.277,0,s*.16,-.12,i%2?link:leatherStrap,i%2?armor:forged)
   }
   face(gold,s*.133,2.298,-.665,.05,.284,.086,-s*.422,s*1.316,0,link,silver)
   b(gold,s*.597,1.953,-.06,.41,.264,.668,0,-s*.406,0,silverPlate,forged)
  }
 }
 if(kind===12||kind===15){
  for(const z of [-.514,.372]){
   b('#eab663',0,1.526,z,.275,.311,.205,0,0,0,hoop,silver)
   b(c,0,1.526,z,.142,.281,.115,0,0,0,M.crystal,lit)
  }
 }
 if(kind===8||kind===11){
  b(bronze,0,1.865,.322,.374,.384,.28,0,0,0,hoop,silver)
  b(c,0,1.865,.332,.14,.302,.103,0,.24,0,M.crystal,lit)
 }
 return (p,t)=>moving.forEach((o,i)=>{
  const s=i?1:-1
  o.rotation.z=-s*((p.braking?.58:p.launch?.29:p.dive?-.24:.05)+.038*sin(t*4))
  o.rotation.x=p.gallop?.7:.04
 })
}
