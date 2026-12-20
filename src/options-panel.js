import {defaults,sliders} from './options.js'
import {soundMix,play} from './sound.js'
import {preset} from './display.js'

const tabs=['Kamera','Ses','Görüntü','Kontrol']
const groups=[['fov','chaseFov','dynamicFov','cameraMotion'],
 ['masterVolume','wolfVolume','skillVolume','rewardVolume','menuVolume','musicVolume'],
 ['sharpness'],['sens','zoomSens']]
const samples={masterVolume:'click',wolfVolume:'roar',skillVolume:'turn',rewardVolume:'hunt',menuVolume:'latch'}
let selected=0
const fmt=(key,value)=>key==='sharpness'?'%'+Math.round(value*100):
 key==='sens'?value.toFixed(1).replace('.',',')+'×':sliders[key][5]==='°'?value+'°':'%'+value

export function optionsPanel(cfg,modal,btn,save){
 const high=cfg.quality>=.9,lit=high&&cfg.effects!==false
 const toggle=(key,title,on)=>btn(key,title+'　·　'+(on?'Açık':'Kapalı'))
 function slider(key){
  const [name,,min=0,max=100,step=1]=sliders[key],value=cfg[key],id=key==='sharpness'?'clarity':key
  return '<label class="tuning"><span>'+name+'</span><output for="'+id+'">'+fmt(key,value)+'</output>'+
   '<input id="'+id+'" aria-label="'+name+'" type="range" data-range="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>'
 }
 const ranges=i=>groups[i].map(slider).join('')
 const graphics=btn('quality','Grafik　·　'+preset(cfg.quality))+
  (cfg.quality>=1?btn('flow','Akıcı görüntü　·　'+(cfg.flow===false?'Kapalı':!lit?'Işığı aç':'Otomatik')):'')+
  btn('effects','Temas gölgesi ve ışık　·　'+(!high?'Dengeli ve üzeri':lit?'Açık':'Kapalı'))+
  btn('rays','Işın takibi　·　'+(!high?'Dengeli ve üzeri':!lit?'Işığı aç':(cfg.rays??cfg.quality>=1)?'Açık':'Kapalı'))+
  (lit?ranges(2):'')+toggle('gore','Kan ve parçalanma',cfg.gore!==false)+
  (cfg.online?'':btn('daylight','Gökyüzü　·　'+['Otomatik','Gündüz','Akşam'][cfg.timeMode||0]))+
  (document.fullscreenEnabled?btn('full','Tam ekranı değiştir'):'')
 const buttons=btn('touchMode','Dokunmatik kontroller　·　'+['Otomatik','Açık','Kapalı'][cfg.touchMode||0])+
  toggle('autorun','Otomatik koşu',cfg.autoRun!==false)+toggle('invertY','Dikey bakışı ters çevir',cfg.invertY)+
  (cfg.online?'':btn('bots','Arena botları　·　'+((cfg.bots??3)||'Kapalı')))
 const panels=[ranges(0),toggle('audioEnabled','Oyun sesi',cfg.sound)+ranges(1),graphics,ranges(3)+buttons]
 modal('Ayarlar','<section id="options"><div class="optionNav">'+
  tabs.map((name,i)=>'<button type="button" data-pane="'+i+'" aria-controls="pane'+i+'">'+name+'</button>').join('')+
  '</div>'+panels.map((body,i)=>'<div class="optionPane" id="pane'+i+'">'+body+'</div>').join('')+
  '<div class="optionFoot"><button type="button" class="opt" id="resetRanges">Kaydırıcıları sıfırla</button>'+
  btn('close','Tamam','cta')+'</div></section>')
 const box=document.getElementById('options')
 function show(i){
  selected=i
  box.querySelectorAll('[data-pane]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  box.querySelectorAll('.optionPane').forEach((panel,j)=>panel.hidden=i!==j)
  box.querySelector('#resetRanges').disabled=!box.querySelector('#pane'+i+' input')
  box.parentElement.scrollTop=0
 }
 box.querySelectorAll('[data-pane]').forEach((b,i)=>b.onclick=()=>show(i))
 function update(input){
  const key=input.dataset.range
  cfg[key]=Number(input.value)
  input.previousElementSibling.textContent=fmt(key,cfg[key])
  input.setAttribute('aria-valuetext',fmt(key,cfg[key]))
  if(key.endsWith('Volume'))soundMix(cfg)
 }
 for(const input of box.querySelectorAll('input')){
  input.oninput=()=>{update(input);save()}
  input.onchange=()=>{const id=samples[input.dataset.range];if(id)play(id,.32)}
 }
 box.querySelector('#resetRanges').onclick=()=>{
  for(const input of box.querySelectorAll('#pane'+selected+' input')){
   input.value=defaults[input.dataset.range]
   update(input)
  }
  save()
 }
 show(selected)
}
