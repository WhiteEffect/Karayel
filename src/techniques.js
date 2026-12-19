import {types,powers} from './world.js'

const main=[
 '5 m içindeki rakiplere 32 hasar verir.',
 '35 can yeniler. 6 m içindeki rakipleri 4 sn yavaşlatır.',
 '4 sn gizlenir, hızlanır ve ilk darbeyi güçlendirir.',
 'R ile gücü doldur. Sağ tıkla yavaşlamayı kaldır ve 5 sn boyunca iki kat hızlı kaz.',
 'Sıçrayıp yere vurur. 6 m içindeki rakiplere hasar verir.',
 '10 tur döner. İlk rakipte durup 18 hasar verir.',
 'İleri atılır. 4 sn içinde ilk isabette 12 can yeniler.',
 'Öndeki rakipleri 14 m içinden çeker ve 21 hasar verir.',
 '9 m içinde bir hedefe 24, ikincisine 14 hasar verir.',
 '5 m içindeki rakipleri havaya savurur ve 23 hasar verir.',
 'Havada da sıçrar. Yere basınca yenilenir.',
 '7 m içindeki rakipleri 2,5 sn yavaşlatır ve 16 hasar verir.',
 '8 sn gizli avları görür. İlk 2,5 sn hızlanır.',
 '5 m içindeki rakipleri 0,8 sn dondurur ve 13 hasar verir.',
 '5 m içindeki rakiplere 16 hasar verir ve onları yakar.',
 '10 m içinde 14 hasar verir. Hedef 4 sn %20 fazla hasar alır.'
]
export const extra=[
 ['Alev küresi','Tut ve bırak. Hedefe 27, çevresine alan hasarı verir.'],
 ['Buz küresi','Tut ve bırak. İsabette 16 hasar verir ve 2 sn dondurur.'],
 null,null,['Kalkan','3 sn hasarı engeller. Tekrar basarsan kapanır.']
]
export function technique(k,slot){
 if(slot==='altZ')return ['Hız','5 sn boyunca %60 daha hızlı hareket eder.']
 if(slot==='alt'&&extra[k])return extra[k]
 if(slot==='altX')return [powers[k].name,powers[k].text]
 return [types[k].skill,main[k]]
}
export function choices(k){
 const slots=['alt']
 if(extra[k])slots.push('altQ')
 if(k!==4)slots.push('altX')
 slots.push('altZ')
 return slots
}
export function skillCard(k,preview=false){
 const v=types[k],power=powers[k]
 const label=(slot,text)=>preview?'<button data-rehearse="'+slot+'" title="Hareketi izle">▶ '+text+'</button>':'<b>'+text+'</b>'
 return label('altQ',(k===3?'Sağ tık · ':'Q · ')+v.skill)+'　'+(k===3?'R ile gücü doldur. ':'')+v.desc+'<br>'+label('altX','X · '+power.name)+'　'+power.text+
 (extra[k]?'<br>'+label('alt','Sağ tık · '+extra[k][0])+'　'+extra[k][1]:'')+
 '<div class="bindHelp">Tekerlekle güç seç　·　Sağ tıkla kullan</div>'
}
