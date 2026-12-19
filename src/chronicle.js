import {skillCard} from './techniques.js'
import {types,heroes} from './world.js'
import {companion} from './kin.js'
import {wolfOrder} from './roster.js'

const chapters=[
 ['İlk nöbet','Taşın içindeki ses',
 'Karayel’deki ilk vardiya, <em>sekiz damardan</em> aynı anda yükselen bir ulumayla sona erdi. Ustabaşı lambasını yere bıraktı. Ocağın en dibinde, taş bir kurdun dişleri arasında bir ışık yanıyordu.',
 'En genç madenci elini uzattı. Avucunu açtığında içinde <strong>bir mühür</strong> vardı. Tünelin başındaki çan, kimse ipine dokunmadan vurdu.'],
 ['Dönüşüm','Derideki yazı',
 'Gün batarken işçiler kuyudan çıktı. Sabah taşlara kazıdıkları işaretler şimdi <em>derilerinde</em> parlıyordu. İlk uluyan, nöbet defterinde adının yanına bir pençe izi bıraktı.',
 'O gece sığınakta on altı çift bilezik dövüldü. Her çiftin birini bir insan, ötekini onun içinde uyanan <strong>kurt</strong> taşıyacaktı.'],
 ['Mühür','Son çan',
 'Madenin ağzına bir sığınak kuruldu. Loncalar cevheri paylaştı. <em>İlk mühür</em> ise tek bir avuca sığıyordu. Onu gecenin sonunda kimin koruyacağını seçmek için arenaya indiler.',
 'Her ayın son gecesi çan yeniden vurur. Beş nöbetçi adını batı duvarına kazır. Sabah olduğunda <strong>mühür</strong> yine ortada, taşın üstündedir.']
]
export const tracks=[
 'Onun ardından yürüyenler yolunu kaybetmez. Erimiş taşın üstünde sabaha kadar sönmeyen pençe izleri kalır.',
 'Kuyunun buzunda göğe bakarsan bir önceki kışı görürsün. Ayaz hâlâ o kış kaybettiği nöbetçiyi arıyor.',
 'Kemerindeki küçük çan, avından kopardığı tek hatıra. Sesi duyulduğunda Gölge çoktan arkandadır.',
 'İlk vardiyadan kalan kırık kazmayı hâlâ saklıyor. Bazen ucunu kayaya dayayıp yerin altından gelen sesleri dinler.',
 'Göğsündeki körük, eski bir ocaktan söküldü. Her darbeden önce içeriden bir çekiç sesi duyulur.',
 'Miğferdeki çiziklerin her biri aştığı bir kapı. Sonuncusunu, kuşatma bittiğinde kendi kalesine dönerken aldı.',
 'Surların dışından gelen her yolcu maskesinin bir yüzünü görür. Öteki yüzünü yalnızca geri dönebilenler bilir.',
 'Savaş bittikten sonra bile kırık kılıçlar ona doğru sürüklenir. Omuzlarından dökülen demir tozu yolları ele verir.',
 'Kuleye yıldırım düştüğü gece herkes sığınağa kaçtı. O, fırtınayı bir kez daha çağırmak için en yüksek sivriye tırmandı.',
 'Çöküşte tavanı omuzlarıyla tuttu. Son işçi geçtiğinde sırtındaki taşlar artık ondan ayrılmıyordu.',
 'Uçurumun iki yanına halatı ilk o gerdi. Karşıya nasıl geçtiğini soranlara rüzgârın yönünü gösteriyor.',
 'Sınır taşlarının arasına bir zamanlar tek bir tohum gömdü. Şimdi ormana basan her ayağı köklerinden hissediyor.',
 'Boynundaki en eski diş kendininki. İlk avında tuzağı kırarak kurtardığı yavru sürüye katıldığında onu ipe dizdi.',
 'Buzulun içinde bir kış boyunca kayboldu. Döndüğünde çantasından hâlâ sıcak bir tas çorba çıktı.',
 'Ocağın söndüğü gece son kıvılcımı avucunda sakladı. Şimdi her yumruğunu sıktığında dağın içi yeniden kızarıyor.',
 'Terazisinin bir kefesinde tüy, ötekinde eski bir sikke durur. İkisi dengelendiğinde mezarın kapısı açılır.'
]
const pos=(i,n)=>'--px:'+(i%n)*100/(n-1)+'%;--py:'+Math.floor(i/n)*100/(n-1)+'%'
export const portrait=i=>'<span class="beastPic" aria-hidden="true" style="'+pos(i,4)+'"></span>'
export function chronicle(modal,tales,page=0,back=null){
 const wolf=page>=3,k=page-3,v=types[k],hero=heroes[companion[k]]
 const [tag,title,a,b]=wolf?[hero+'  /  '+v.hp+' can',v.name,tales[k],tracks[k]]:chapters[page]
 const turn=i=>chronicle(modal,tales,i,back)
 const tabs=chapters.map(([name],i)=>'<button data-leaf="'+i+'" aria-pressed="'+(page===i)+'"><i class="scene" style="'+pos(i,2)+'"></i>'+name+'</button>').join('')
 const book=wolf?'<div class="indexLupus">'+wolfOrder.map(i=>'<button title="'+types[i].name+'" aria-label="'+types[i].name+'" aria-pressed="'+(i===k)+'" data-leaf="'+(i+3)+'">'+portrait(i)+'</button>').join('')+'</div>':''
 const info=wolf?'<div class="runes">'+skillCard(k)+'</div>':''
 modal('Karayel  /  Ocak kayıtları','<div class="leaves">'+tabs+'<button data-leaf="6" aria-pressed="'+wolf+'">'+portrait(wolf?k:3)+'Kurtlar</button></div>'+
 '<section class="folio"><div class="plate">'+(wolf?portrait(k):'<div class="scene" style="'+pos(page,2)+'"></div>')+'<span>'+(wolf?'KURTLAR　/　'+String(wolfOrder.indexOf(k)+1).padStart(2,'0'):'BÖLÜM　'+['I','II','III'][page])+'</span></div>'+
 '<article><small>'+tag+'</small><h3>'+title+'</h3><p>'+a+'</p><p>'+b+'</p>'+info+book+
 (back?'<button class="opt" id="backAtelier">‹　Atölyeye dön</button>':wolf?'':'<button class="chapterNext" data-leaf="'+(page===2?6:page+1)+'">'+(page===2?'Kurtları keşfet':chapters[page+1][0])+'　→</button><button class="guideLink" data-do="help">Nasıl oynanır?</button>')+'</article></section>')
 const dialog=document.getElementById('dialog')
 dialog.scrollTop=0
 for(const btn of dialog.querySelectorAll('[data-leaf]'))btn.onclick=()=>turn(+btn.dataset.leaf)
 if(back)document.getElementById('backAtelier').onclick=back
}
