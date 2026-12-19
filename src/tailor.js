import {heroes,traits,appearance,lookBody,lookFace,lookCode} from './kin.js'
import {portraitTile} from './art.js'
import {swatches,symbolPad,brushEditor} from './designer.js'
const byId=id=>document.getElementById(id)

export function tailor(modal,p,hero,back){
 const code=appearance(p,hero)
 let face=lookFace(code),body=lookBody(code),part='face'
 modal('İnsan tasarla',`<div id="tailor">
  <div class="mirror">
   <canvas width="480" height="565" id="figure" data-form="h${hero}" data-outfit="${code}"></canvas>
   <small>Fareyle döndür　·　Tekerlekle yakınlaş</small>
  </div>
  <div class="fitting">
   <h3>${heroes[hero]} <small>${traits[hero]}</small></h3>
   <div class="pickPart"><button id="pickFace"></button><button id="pickBody"></button><button id="pickPaint">Boya ve çiz</button></div>
   <div class="looks"></div>
   <section id="tailorPaint" hidden>
    ${swatches(['Üst','Alt','Deri','Metal','Saç','Arma'],'suitDyes')}
    ${symbolPad('Giysinin ön ve arka yüzüne')}
    <nav class="suitTurn"><button data-show="0">Ön</button><button data-show="1">Arka</button><button data-show="2">Armayı büyüt</button></nav>
   </section>
   <p>Bu görünüm ${heroes[hero]} için kaydedilir. Yeteneğin ve ekipmanın korunur.</p>
   <div class="tailorActions"><button id="cancelLook" class="opt">Geri</button><button id="resetLook" class="opt">İlk hâli</button><button class="cta" id="equipLook">Kaydet ve kuşan</button></div>
  </div>
 </div>`)
 const fig=byId('figure'),list=document.querySelector('#tailor .looks')
 const tools=byId('tailorPaint')
 const original='ffffff'.repeat(5)+'ffcc70'+'01'
 const brush=brushEditor(tools,fig,original,p.costumes?.[hero],value=>{
  fig.dataset.costume=value
  refresh()
 })
 function refresh(){
  fig.dataset.outfit=lookCode(face,body)
  byId('pickFace').textContent='Yüz  ·  '+heroes[face]
  byId('pickBody').textContent='Gövde  ·  '+heroes[body]
  byId('equipLook').dataset.do='look:'+hero+':'+face+':'+body+':'+fig.dataset.costume
  byId('pickFace').setAttribute('aria-pressed',part==='face')
  byId('pickBody').setAttribute('aria-pressed',part==='body')
  byId('pickPaint').setAttribute('aria-pressed',part==='paint')
  for(const b of list.children)b.setAttribute('aria-pressed',+b.dataset.choice===(part==='face'?face:body))
 }
 function select(next){
  fig.paintCenter=null;fig.paintX=0
  part=next;fig.zoom=part==='face'?.91:0;fig.angle=-.14
  tools.hidden=part!=='paint';list.hidden=!tools.hidden
  if(tools.hidden)fig.classList.remove('directBrush')
  if(part==='paint'){
   fig.dataset.pose='fixed';fig.focus='body';fig.angle=0;fig.zoom=.68
   if(!tools.querySelector('.modelPalette').hidden)byId('modelMode').click()
   refresh();return
  }
  delete fig.dataset.pose;fig.focus=''
  list.innerHTML=heroes.map((name,i)=>'<button data-choice="'+i+'"><canvas width="120" height="120" data-'+(part==='face'?'skin':'suit')+'="'+i+'"></canvas><span>'+name+'</span></button>').join('')
  for(const b of list.children)b.onclick=()=>{
   if(part==='face')face=+b.dataset.choice
   else body=+b.dataset.choice
   refresh()
  }
  if(part==='face'){
   const fill=()=>{
    if(!list.isConnected||part!=='face')return
    let waiting=false
    for(const c of list.querySelectorAll('[data-skin]'))if(!portraitTile(c,Number(c.dataset.skin)))waiting=true
    if(waiting)requestAnimationFrame(fill)
   }
   fill()
  }
  refresh()
 }
 byId('pickFace').onclick=()=>select('face')
 byId('pickBody').onclick=()=>select('body')
 byId('pickPaint').onclick=()=>select('paint')
 for(const button of tools.querySelectorAll('[data-show]'))button.onclick=()=>{
  fig.paintCenter=null;fig.paintX=0
  const side=+button.dataset.show
  if(side===2)fig.zoom=fig.zoom>.9?0:1
  else{fig.angle=side*Math.PI;fig.zoom=.42}
 }
 byId('cancelLook').onclick=back
 byId('resetLook').onclick=()=>{face=body=hero;fig.zoom=0;brush.reset();refresh()}
 select('face')
}