// Shared values for the workshop, simulation, appearance and movement.
export const newcomers=[
 {
  name:'Şimşek',color:'#a7adff',hp:111,speed:7.55,hit:18,cost:9600,
  skill:'Ark sıçraması',desc:'9 m içindeki en yakın rakibe 24, yakındaki ikinci rakibe 14 yıldırım hasarı verir.',
  power:{name:'Yükleme',text:'5 sn içinde ilk vuruşuna 15 elektrik hasarı ekler.',dive:'Yıldırım inişi'},
  tale:'Fırtınalı gecelerde sırtındaki bakır iletkenler mor ışık saçar.',
  build:{rib:.936,depth:.986,thigh:.92,calf:.914,arm:.963,tempo:1.14},scale:1.071,
  coat:['#53467e','#8b79ce','#181233','#dcd7ff','#221a41'],tuft:.416,ear:.47,
  range:10.1,radius:3.3,impact:24
 },
 {
  name:'Kaya',color:'#ffa355',hp:163,speed:5.35,hit:23,cost:10200,
  skill:'Fay kırığı',desc:'5 m içindeki rakipleri havaya kaldırır ve 23 hasar verir.',
  power:{name:'Bazalt zırh',text:'3 sn boyunca hasarı yarıya indirir ve pençenin geri itmesini önler.',dive:'Heyelan'},
  tale:'Sırtında ocaktan kopan bazalt plakaları taşır.',
  build:{rib:1.39,depth:1.32,thigh:1.33,calf:1.36,arm:1.35,tempo:.82},scale:.938,
  coat:['#6a6156','#967e67','#261d1b','#ddc29e','#47342a'],tuft:.234,ear:.281,
  range:6.95,radius:4.8,impact:30
 },
 {
  name:'Poyraz',color:'#74f3ff',hp:104,speed:8.05,hit:16,cost:9900,
  skill:'Yükseliş',desc:'Yerden veya havada bir kez yukarı sıçrar. Yere basınca tekrar yükselir.',
  power:{name:'Ters rüzgâr',text:'Önündeki rakipleri 8 metreye kadar yakalayıp uzağa savurur.',dive:'Rüzgâr inişi'},
  tale:'Omuzlarından geriye uzanan tüyler, sıçrayışın tepesinde açılır.',
  build:{rib:.822,depth:.86,thigh:.91,calf:.875,arm:.851,tempo:1.23},scale:1.146,
  coat:['#9abacd','#cee7e6','#153850','#e2feff','#24506b'],tuft:.47,ear:.444,
  range:11.4,radius:3.55,impact:20
 },
 {
  name:'Diken',color:'#a5f567',hp:129,speed:6.25,hit:19,cost:10800,
  skill:'Sarmaşık',desc:'7 metre içindeki rakipleri 2,5 sn yavaşlatır ve 16 hasar verir.',
  power:{name:'Öz emişi',text:'5 m içindeki her rakipten en fazla 12 can çeker. Toplam iyileşme sınırı 36.',dive:'Kök darbesi'},
  tale:'Orman sınırını koruyan bu kurdun başında çatallı dikenler büyür.',
  build:{rib:1.069,depth:1.054,thigh:1.03,calf:1.046,arm:1.063,tempo:1.03},scale:1.043,
  coat:['#43624f','#738e63','#192c26','#d9d599','#353c29'],tuft:.341,ear:.337,
  range:8.45,radius:4.1,impact:23
 },
 {
  name:'Bozkurt',color:'#ffd97c',hp:130,speed:7.16,hit:20,cost:11500,
  skill:'İz sür',desc:'8 sn boyunca 22 m içindeki gizlenen kurtları görür. İlk 2,5 sn hızlanır.',
  power:{name:'Av hamlesi',text:'İleri atılır. 4 sn içinde ilk isabet rakibi 2 sn yavaşlatır ve 12 can yeniler.',dive:'Bozkır baskını'},
  tale:'Her başarılı avdan sonra boynuna bir diş daha takar.',
  build:{rib:1.09,depth:1.06,thigh:1.08,calf:1.06,arm:1.04,tempo:1.06},scale:1.097,
  coat:['#b6a284','#ecded1','#433127','#fff0ce','#493422'],tuft:.45,ear:.445,
  range:10.2,radius:3.5,impact:24
 },
 {
  name:'Tipi',color:'#86eaff',hp:115,speed:7.54,hit:18,cost:12300,
  skill:'Kırağı',desc:'5 m içindeki rakiplere 13 hasar verir ve onları 0,8 sn dondurur.',
  power:{name:'Arınma',text:'Yanma, asit ve yavaşlamayı temizler. 22 can yeniler.',dive:'Çığ'},
  tale:'Omuzlarında buzulun içinden söktüğü mavi kristalleri taşır.',
  build:{rib:.92,depth:.91,thigh:.94,calf:.93,arm:.95,tempo:1.17},scale:1.119,
  coat:['#d3ebff','#f5ffff','#365180','#ffffff','#315882'],tuft:.42,ear:.362,
  range:10.7,radius:3.8,impact:21
 },
 {
  name:'Kül',color:'#ff6b38',hp:152,speed:5.64,hit:21,cost:13400,
  skill:'Kor yağmuru',desc:'5 m içindeki rakiplere 16 hasar verir ve onları yakar.',
  power:{name:'Kızgın pençe',text:'5 sn içinde ilk pençe darbesi 10 ek hasar verir ve rakibi yakar.',dive:'Krater'},
  tale:'Zırhının her çatlağından kızgın kaya sızar.',
  build:{rib:1.36,depth:1.28,thigh:1.24,calf:1.24,arm:1.3,tempo:.87},scale:.984,
  coat:['#95665e','#e88e60','#211514','#ffa453','#31150f'],tuft:.257,ear:.275,
  range:7.15,radius:4.45,impact:27
 },
 {
  name:'Anubis',color:'#4affe0',hp:120,speed:7.01,hit:19,cost:14100,
  skill:'Mühür',desc:'10 m içindeki en yakın rakibe 14 hasar verir. Hedef 4 sn boyunca %20 fazla hasar alır.',
  power:{name:'Terazi',text:'7 m içinde canı en az olan rakipten en fazla 20 can çeker.',dive:'Çöl fırtınası'},
  tale:'Kumların altındaki mezarın bekçisi rakiplerini tek tek mühürler.',
  build:{rib:.94,depth:.945,thigh:.918,calf:.928,arm:.93,tempo:1.13},scale:1.154,
  coat:['#9c8270','#c39657','#211822','#f8d78f','#392b33'],tuft:.211,ear:.585,
  range:9.85,radius:3.8,impact:23
 }
]
export const wolfCount=8+newcomers.length
export const wolfOrder=[3,0,1,2,4,5,6,7,...newcomers.map((_,i)=>8+i)]

