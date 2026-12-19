// Shared values for the server, workshop, equipment and materials.
export const talons=[
 {name:'Kemik',color:'#f1e4c9',length:.43,text:'Standart pençe'},
 {name:'Kırağı',color:'#57e5ff',length:.565,text:'1,2 sn yavaşlatır'},
 {name:'Volkan',color:'#ff641d',length:.62,text:'Her üçüncü vuruş +6 ateş hasarı'},
 {name:'Elektrik',color:'#659bff',length:.59,text:'Şimşek 5 m içindeki ikinci rakibe 12 hasar verir'},
 {name:'Vampir',color:'#ea1747',length:.65,text:'Verdiğin hasarın %25’i kadar iyileştirir'},
 {name:'Prizma',color:'#a963ff',length:.55,text:'Renk değiştirir. Üçüncü vuruş rakibi 0,6 sn sabitler'},
 {name:'Alev',color:'#ff8720',length:.602,text:'Rakibi yakar. 0,75 sn arayla 3 kez 3 hasar verir'},
 {name:'Fırtına',color:'#64f5dd',length:.586,text:'Güçlü geri itme ve havaya savurma'},
 {name:'Asit',color:'#bcfa51',length:.546,text:'Rakibin 3 sn boyunca %20 fazla hasar almasını sağlar'}
]
// Permanent account milestones. No coins are spent. Keep previously earned gear.
export const clawXP=[0,150,400,750,1200,1800,2600,3600,4800]
export const runXP=100,viewXP=[0,0,300,900]
export function unlockGear(p){
 const earned=[]
 if(!p.trained&&p.xp>=runXP){p.trained=true;earned.push('Dört ayak koşusu')}
 for(const lens of [2,3])if(p.xp>=viewXP[lens]&&!p.views.includes(lens)){
  p.views.push(lens);earned.push(lens+'× kurt bakışı')
 }
 for(let i=0;i<clawXP.length;i++)if(p.xp>=clawXP[i]&&!p.unlocked.includes(i)){
  p.unlocked.push(i);earned.push(talons[i].name+' pençe')
 }
 return earned
}
export const flight={seconds:3.5,turns:10,speed:62.5/3.5}
export function pigment(index,t,color){
 return index===5?color.setHSL((.61+t*.27)%1,.93,.58):color.set(talons[index].color)
}
