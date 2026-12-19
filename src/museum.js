import * as T from 'three'
import {museum,terrace} from './terrain.js'

// All three exhibits are fixed objects. Gallery coordinates face the centre
// of the hall. X is right along the wall, Z projects toward visitors.
export const exhibits=[
 {title:'Mustafa Kemal Atatürk',year:'1881 – 1938',z:0,eye:3.72,aim:2.42,dist:11.9,
  body:'Selanik’te doğan Mustafa Kemal, Millî Mücadele’ye önderlik etti. 29 Ekim 1923’te Cumhuriyet ilan edildi ve Meclis onu Türkiye’nin ilk cumhurbaşkanı seçti.'},
 {title:'Bandırma Vapuru',year:'19 MAYIS 1919',z:-museum.wing,eye:2.89,aim:1.84,dist:5.96,
  body:'Mustafa Kemal Paşa ve beraberindeki heyet, 16 Mayıs’ta İstanbul’dan Bandırma Vapuru ile yola çıktı. Üç gün sonra Samsun’a ulaştılar.'},
 {title:'Birinci Meclis',year:'23 NİSAN 1920',z:museum.wing,eye:2.92,aim:1.68,dist:5.65,
  body:'Ankara’da Büyük Millet Meclisi açıldı. Ertesi gün milletvekilleri Mustafa Kemal Paşa’yı Meclis Başkanı seçti. Cumhuriyet de bu binada ilan edildi.'}
]
export function galleryView(cam,index){
 const {z,eye,aim,dist}=exhibits[index]
 cam.fov=44;cam.updateProjectionMatrix()
 cam.position.set(museum.wall-dist*Math.max(1,1.08/cam.aspect),terrace+eye,z+(z>0?-1.22:z<0?.94:0))
 cam.lookAt(museum.wall-1.15,terrace+aim,z)
}

// Hand-built sections of a bronze casting, in image coordinates. Project the
// front of the school bust onto the face, wrapping solid bronze around the back.
function sculpture(parent,photo){
 const geo=new T.BufferGeometry(),points=[],uv=[],idx=[],col=[]
 // Y, left, right, half-depth
 const profile=[[244,493,493,.01],[249,463,519,37],[261,435,546,64],[269,405,561,76],
  [284,396,576,90],[300,390,581,100],[326,389,582,105],[353,393,582,106],
  [369,391,585,105],[389,391,586,103],[409,397,584,100],[426,410,581,95],
  [449,417,574,89],[467,423,566,85],[484,424,565,83],[504,426,565,81],
  [514,425,566,78],[532,413,589,81],[550,402,591,84],[570,400,590,87],
  [598,406,583,91],[622,412,578,91]]
 const lobes=[[506,323,64,27,11],[511,396,17,37,24],[513,405,22,15,11],[507,439,37,11,7],
  [510,479,34,22,15],[466,364,23,17,-10],[551,363,18,16,-9],[458,397,30,25,9],[554,397,27,23,8]]
 const n=112
 for(let i=0;i<=126;i++){
  const y=244+378*i/126
  let h=1
  while(h<profile.length-1&&profile[h][0]<y)h++
  const a=profile[h-1],b=profile[h],at=k=>T.MathUtils.lerp(a[k],b[k],(y-a[0])/(b[0]-a[0]))
  const cx=(at(1)+at(2))/2,w=(at(2)-at(1))/2
  for(let j=0;j<=n;j++){
   const angle=(j/n-.5)*2*Math.PI,d=Math.cos(angle),x=cx+w*Math.sin(angle)
   const face=Math.max(0,d)
   let depth=at(3)*d
   for(const [px,py,rx,ry,f] of lobes)depth+=face*f*Math.exp(-(((x-px)/rx)**2+((y-py)/ry)**2))
   if(y>492)depth-=(1-Math.exp(-(y-492)/12))*24
   points.push((x-494)*.0071,(622-y)*.0071,depth*.0071)
   const side=T.MathUtils.smoothstep(d,-.39,.14)
   uv.push((x*side+492*(1-side))/1920,1-(y*side+255*(1-side))/1080)
   const c=.45+.55*side
   col.push(c,c,c)
   const k=i*(n+1)+j
   if(i&&j)idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
  }
 }
 geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals()
 const bronze=new T.MeshPhongMaterial({map:photo,vertexColors:true,emissive:0xffdeb8,emissiveMap:photo,emissiveIntensity:.68,shininess:24,specular:0x513923})
 const head=new T.Mesh(geo,bronze)
 head.name='Atatürk büstü';head.position.set(0,2.33,1.37);parent.add(head)
}

export function memorial(upper,{batch,group,cube,round,stone,masonry,silver,wood,lit,museumMap}){
 const root=group(upper,museum.wall,0,0)
 root.name='Atatürk Müzesi';root.rotation.y=-Math.PI/2
 root.userData.stationaryRoom=true
 const b=batch(root),ink='#142029',gilt='#c48943',gold='#f1c985',cream='#ffefce',mahogany='#753722'
 const matte=new T.MeshPhongMaterial({shininess:9,specular:0x111418})
 const box=(x,y,z,w,h,d,color,m=matte)=>b(color,x,y,z,w,h,d,0,0,0,cube,m)
 const post=(x,y,z,w,h,color,m=silver)=>b(color,x,y,z,w,h,w,0,0,0,round,m)
 const light=(x,y,z,w,h,d)=>box(x,y,z,w,h,d,'#ffd492',lit)
 const plane=new T.PlaneGeometry()
 function panel(x,y,z,w,h,draw,angle=0){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=Math.min(2048,Math.max(96,Math.round(1024*h/w)))
  const c=canvas.getContext('2d')
  draw(c,canvas.width,canvas.height)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const p=new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:true,alphaTest:.02,side:T.FrontSide}))
  p.position.set(x,y,z);p.scale.set(w,h,1);p.rotation.x=angle;root.add(p)
 }
 function label(x,y,z,w,h,text,size,color=cream,serif=true){
  panel(x,y,z,w,h,(c,W,H)=>{
   c.textAlign='center';c.textBaseline='middle'
   c.font=(serif?'600 ':'bold ')+Math.round(H*size)+'px '+(serif?'Georgia, serif':'Arial')
   c.fillStyle=color;c.shadowBlur=7;c.shadowOffsetY=4;c.shadowColor='#080402'
   c.fillText(text,W/2,H*.526,W*.97)
  })
 }
 // Fluted stone wall, recessed wine-coloured centre, bronze cornices.
 box(0,4.19,-.25,16.46,8.38,.6,ink,masonry)
 box(0,3.52,.09,7.42,6.96,.22,'#511524',wood)
 for(let i=-23;i<=23;i++)box(i*.146,3.55,.23,.066,6.67,.056,'#772233',wood)
 for(const y of [.17,6.99,8.3]){
  box(0,y,.15,16.55,.26,.62,mahogany,wood)
  box(0,y+.12,.474,16.57,.043,.075,gold,silver)
  box(0,y-.115,.477,16.5,.047,.084,gilt,silver)
 }
 box(0,7.64,.14,16.32,1.02,.22,ink)
 label(0,7.63,.279,9.2,.96,'ATATÜRK MÜZESİ',.78,gold)
 for(const s of [-1,1]){
  light(s*6,7.62,.304,3.16,.025,.08)
  for(let n=0;n<3;n++)b(gold,s*(4.04+.2*n),7.62,.314,.094,.094,.085,0,.785,0,cube,lit)
  for(const x of [3.75,8.04]){
   box(s*x,3.54,.3,.34,6.95,.48,'#342d2a',masonry)
   for(const r of [-1,1])box(s*x+.126*r,3.54,.546,.026,6.6,.054,gold,silver)
   for(const y of [.43,6.73])box(s*x,y,.335,.55,.22,.66,gilt,silver)
  }
  // Paired Turkish flags, hanging with the star below the crescent.
  const x=s*2.52
  box(x,6.44,.51,1.88,.083,.1,gold,silver)
  panel(x,4.48,.49,1.62,3.84,(c,w,h)=>{
   c.fillStyle='#b10723';c.fillRect(0,0,w,h)
   c.save();c.translate(w/2,h*.428);c.rotate(Math.PI/2)
   const circle=(x,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x*w,0,r*w,0,2*Math.PI);c.fill()}
   circle(-.13,.264,'#fff8e6');circle(-.067,.21,'#b10723')
   c.fillStyle='#fff8e6';c.beginPath()
   for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI,r=(i%2?.053:.136)*w;c.lineTo(.213*w+Math.cos(a)*r,Math.sin(a)*r)}
   c.closePath();c.fill();c.restore()
   const folds=c.createLinearGradient(0,0,w,0)
   for(let i=0;i<=32;i++)folds.addColorStop(i/32,'rgba(26,0,3,'+(.12+.10*Math.cos(i*.71)+.018*Math.sin(i*1.6))+')')
   c.fillStyle=folds;c.fillRect(0,0,w,h)
   c.fillStyle=gold;c.fillRect(0,h-24,w,18)
  })
 }
 // Marble plinth and its nameplate.
 for(const [y,w,h,d,m,color] of [[.13,3.54,.26,2.68,stone,'#acaba9'],[.36,3.08,.24,2.39,stone,'#c1b9a4'],[.536,2.54,.13,1.93,silver,gilt],[1.3,2.27,1.48,1.84,masonry,'#e5dccd'],[2.09,2.48,.14,2.03,stone,'#f4e9d7'],[2.19,2.48,.055,2.03,silver,gold],[2.28,1.67,.125,1.43,silver,gilt]]){
  box(0,y,1.34,w,h,d,color,m)
 }
 box(0,1.31,2.29,2.08,1.024,.094,gold,silver)
 box(0,1.31,2.344,1.991,.947,.035,'#13181a')
 label(0,1.58,2.37,1.87,.23,'MUSTAFA KEMAL',.78)
 label(0,1.293,2.37,1.84,.34,'ATATÜRK',.88,gold)
 label(0,1.02,2.37,1.71,.2,'1881   –   1938',.91)
 sculpture(root,museumMap)
 // Narrow carpet with woven brass borders.
 box(0,.042,6.84,3.36,.04,8.4,'#8d1228',wood)
 for(const s of [-1,1]){
  for(const x of [1.45,1.58])box(s*x,.068,6.84,.029,.008,8.4,gold,silver)
  for(let i=0;i<24;i++)b(gilt,s*1.515,.072,2.9+i*.34,.07,.008,.07,.785,0,0,cube,silver)
 }
 // Model cases on each side of the memorial.
 for(let i=1;i<3;i++){
  const {z:x,title,year}=exhibits[i]
  box(x,3.58,.119,3.91,6.84,.19,'#203241',wood)
  box(x,5.07,.23,3.41,2.71,.13,ink)
  for(const s of [-1,1]){
   box(x+s*1.719,5.07,.31,.03,2.76,.04,gold,silver)
   box(x,5.07+s*1.37,.31,3.47,.03,.04,gold,silver)
  }
  label(x,5.53,.316,3.21,1.15,year.slice(-4),.91,gold)
  label(x,4.53,.316,3.07,.52,year,.62,cream,false)
  box(x,.66,1.05,3.95,1.32,2.18,'#452b21',wood)
  for(const y of [.16,1.29])box(x,y,1.07,4,.103,2.2,gilt,silver)
  box(x,.71,2.161,3.57,.77,.052,ink)
  label(x,.71,2.196,3.23,.56,title,.65)
  box(x,1.39,1.17,3.78,.12,1.86,i===1?'#1d4b5a':'#766342',masonry)
  for(const s of [-1,1])for(const z of [.37,2.04])post(x+s*1.87,2.48,z,.036,2.18,gilt)
  box(x,3.62,1.19,3.94,.14,1.93,'#392725',wood)
  light(x,3.54,1.99,3.67,.043,.054)
 }
 // Miniature steamship with a tapered keel, bridge, funnel, rigging and rails.
 const ship=-museum.wing
 for(let i=0;i<4;i++){
  const width=3.21+.12*i
  b(i?'#20303b':'#a03124',ship,1.49+.078*i,1.22,width,.112,.86+.055*i,0,0,0,round)
 }
 box(ship,1.816,1.22,2.88,.103,.774,'#e1b279',wood)
 for(const x of [-1.14,1.14])box(ship+x,1.87,1.22,.33,.15,.61,cream)
 box(ship,1.987,1.22,1.89,.294,.714,cream)
 box(ship,2.15,1.22,2.04,.085,.805,'#905339',wood)
 box(ship+.51,2.27,1.22,.58,.23,.67,cream)
 box(ship+.51,2.415,1.22,.72,.066,.747,'#733b28',wood)
 for(let i=-5;i<=5;i++)box(ship+i*.161,2.013,1.586,.086,.105,.045,'#152c39')
 for(let i=0;i<3;i++)box(ship+.34+i*.17,2.289,1.565,.107,.102,.042,ink)
 for(const s of [-1,1]){
  post(ship+1.117*s,2.405,1.21,.04,1.44,gilt)
  box(ship+1.117*s,2.85,1.21,.44,.03,.04,gilt,silver)
  b('#292320',ship+1.37*s,2.476,1.21,.013,1.38,.013,0,.381*s,0,cube)
  b('#292320',ship+.796*s,2.77,1.21,.013,.923,.013,0,-.78*s,0,cube)
  for(let n=-7;n<=7;n++)box(ship+.181*n,1.897,1.22+s*.384,.02,.147,.02,gold,silver)
  box(ship,1.97,1.22+s*.384,2.63,.016,.024,gold,silver)
 }
 post(ship-.23,2.48,1.22,.312,.56,'#b3612e')
 post(ship-.23,2.79,1.22,.331,.12,'#17242a')
 // Ankara stone assembly hall. Its central portico faces the gallery.
 const house=museum.wing
 const roof=new T.CylinderGeometry(.05,.66,1,4).rotateY(Math.PI/4)
 box(house,1.856,1.22,3.21,.82,1.07,'#caa580',matte)
 box(house,2.266,1.22,3.38,.103,1.2,'#edd19e')
 b('#9f3924',house,2.48,1.22,3.72,.398,1.35,0,0,0,roof,wood)
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const x=house+s*(.56+.271*i)
   box(x,1.899,1.77,.138,.385,.05,'#232d37')
   box(x,2.115,1.78,.185,.06,.07,'#f9d096')
   box(x,1.899,1.81,.015,.36,.017,'#dfc5a0')
  }
  box(house+s*1.16,2.554,1.19,.143,.42,.18,'#ce9a67',matte)
  box(house+s*.317,1.83,1.898,.1,.68,.119,cream,matte)
 }
 box(house,1.804,1.778,.411,.68,.1,'#40271f',wood)
 box(house,2.183,1.822,.858,.125,.401,'#ffde9e')
 for(let i=0;i<3;i++)box(house,1.471+i*.07,1.981-i*.067,.779,.087,.168,'#ddc49e')
 post(house,2.864,1.2,.023,.69,gold)
 panel(house+.173,3.082,1.21,.34,.226,(c,w,h)=>{
  c.fillStyle='#ce1126';c.fillRect(0,0,w,h)
  for(const [x,r,color] of [[.5,.25,'white'],[.5625,.2,'#ce1126']]){
   c.beginPath();c.arc(x*h,h/2,r*h,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  c.beginPath()
  for(let i=0;i<10;i++){
   const a=Math.PI+i*Math.PI/5,r=(i%2?.048:.125)*h
   c.lineTo(.833*h+Math.cos(a)*r,h/2+Math.sin(a)*r)
  }
  c.closePath();c.fillStyle='white';c.fill()
 })
 b.end()
 return root
}

