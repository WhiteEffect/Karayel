// Entry points share the same pages in the lobby and the in-world guide.
const desktopSections=[
 ['İlk oyun','Sığınaktan arenaya',2,[
  ['Sağ tık','Sığınakta başla','Karakter hologramına sağ tıkla. Seçtiğin insanın kendi kurdu vardır. Alp ve Tıfıl ile başlarsın. 250 XP’de Boran ve Köz açılır. İki formu da boyayabilirsin.'],
  ['W A S D','Arenaya in','Salonun ortasındaki açıklıktan aşağı atla. M tuşunu basılı tutarak madenleri ve düello kapılarını bul.'],
  ['F','Kurda dönüş','Arenada F ile veya hızlı erişimdeki pençeyi seçerek kurda dönüş. Kükremek için R, insana dönmek için tekrar F kullan.'],
  ['Sol tık','İlk cevherini çıkar','Bir damara yaklaş. Kazmayla veya pençeyle kayaya bakıp sol tuşu basılı tut.'],
  ['I','Etkinlik sıralaması','Takımlı ölüm kalımda 30 ava ulaş. Soygunda rakibe vurarak kasa çal. Alan hâkimiyetinde merkezi takımınla tut. Kazanan aktif oyuncular anahtar alır.'],
  ['Home → E','Cevheri sat','Son vuruştan 6 sn sonra Home veya sohbette /spawn ile tam canla dön. Eşyaların ve kalplerin korunur. Envanterden bir cevher seçip çantanı sat.']
 ]],
 ['Hareket','Koşu ve takla',1,[
  ['F1 / F3','Ekran','F1 arayüzü ve sohbeti gizler. F3 sol üstte sistem bilgilerini açar. Aynı tuşa tekrar basarak geri dön.'],
  ['W A S D','Koş','Otomatik koşu başlangıçta açık. Ayarlardan kapatırsan Shift ile koşarsın. Boşluk ile zıpla.'],
  ['W W','Dört ayak koşusu','İki kez W veya bir kez G ile koş. Süre sınırı yok. S ile geri koş, G ile dur. Hemen yeniden koşabilirsin.'],
  ['Boşluk → Sağ tık','Takla at','Dört ayak koşusunda sıçra. Havadayken sağ tıkla ya da Sol Alt’a bas. S ile havada geri çekil. Taklada fareyle yön ver. İnişte vurursun.'],
  ['Shift','Yavaşla','Koşuda ve taklada basılı tutarak frenle. Bırakınca hızın geri gelir. Havada düşüşü kısa süre yavaşlatır.'],
  ['Ctrl','Eğil','İnsan ve kurt formunda basılı tut. Bırakınca doğrulursun.'],
  ['1 – 6','Eşya seç','Boş bir yuvayı seçerek insan formunda ellerini boşalt.'],
  ['Shift + Sağ tık','Duvara tutun','Duvara bakarak sıçra. W ve S ile tırman veya in. A ve D ile yana ilerle. Sağ tıkla bırak.'],
  ['V / Orta tuş','Kamerayı değiştir','Arenada gözünden, taklada arkadan bakarsın. Sığınakta V ile arkaya, ikinci V ile öne geç. Orta tuşla etrafına bak. Y ile görüşü genişlet. C’ye basılı tutarak yakınlaştır.']
 ]],
 ['Savaş','Pençe ve güçler',1,[
  ['Sol tık','Saldır','İnsan kılıçla, kurt pençeyle vurur. Tek vuruş için kurtla yüksekten hızla inerken korumasız rakibin başının ortasına vur. Art arda gelen üçüncü darbeden itibaren hasar azalır.'],
  ['R','Kükre','Tıfıl ile kükreyerek gücünü doldur. Güç dolunca sağ tıkla İçgüdü’yü kullan. Yavaşlatma kalkar ve 5 saniye boyunca iki kat hızlı kazarsın. Mobilde önce Kükre, sonra Güç düğmesine bas. Gölge ile kükrediğinde arenada 4 saniye gizlenirsin.'],
  ['Tekerlek','Güç seç','Tekerleği çevirip gücün etkisini oku. Sağ tıklayıp kullan. Her kurt seçimini hatırlar. Q ve X özel güçler, Z hızlanma içindir.'],
  ['Sağ tık','Nişan al','Köz ve Ayaz ile basılı tut, işareti hedefe getir ve bırak. Çelik ile yerde kalkan aç, havada yere vur.'],
  ['4 / H','Yaralarını sar','Her av bir can puanı verir. Kalp başlangıçta 4. yuvada. Kalbin tuşuyla veya H ile yaralarını sar. 4 saniye hasar almazsan canın dolar.'],
  ['20 av','Kelle ödülü','6 sn içinde peş peşe yapılan avlar zincir oluşturur. Ölmeden 20 avda 200 altın ödül konur. Sonraki her avda 10 altın artar. O ile kelle defterini aç.'],
  ['1v1','Düello','Kapıya iki oyuncu girince 3 saniyelik geri sayım başlar. 90 saniye içinde kazanan çıkmazsa maç berabere biter.']
 ]],
 ['Ekipman','Maden ve ganimet',0,[
  ['M','Damar bul','Dört başlangıç madeninden birine git. Orta kademe 80, en üst kademe 300 blok kazınca açılır.'],
  ['E / 1 – 6','Kuşan','E ile envanteri aç. Eşyaya gel veya seç. 1–6 ile yuvasını değiştir. Sağ tıkla kuşan. Tab ile form değiştir.'],
  ['E','Dövme tak','Kurt sekmesinde bir bölge seç. Parçaya tıklayarak tak, bölgeye sağ tıklayarak çıkar. Dövmeler yalnızca kurtta görünür.'],
  ['Sağ tık','Kasa aç','Sığınakta kuzeydeki altın kapıdan geç. Güneş ve Ay kasalarından yeni ikili, dövme parçası, can puanı veya altın çıkar. Anahtarın varsa önce o kullanılır.'],
  ['E · Y','Pençe ve görüş','Pençeler 150, 400, 750, 1.200, 1.800, 2.600, 3.600 ve 4.800 XP’de envantere eklenir. 300 ve 900 XP’de açılan görüşleri Y ile seç.'],
  ['%40','Çantanı koru','Başka bir oyuncuya yenildiğinde çantanın %40’ı ona geçer. Botlarla dövüşün ganimeti ve sezon puanını etkilemez.']
 ]],
 ['Sığınak','Sezon ve loncalar',3,[
  ['B','Dans ve ifadeler','Tekerlek veya oklarla sayfa değiştir. Bir harekete tıkla ya da 1–0 ile seç. Yürüyerek durdur.'],
  ['Tab / P','Oyuncular ve sezon','Tab ile oyuncuları ve seviyelerini gör. Sığınakta P ile sezonun ilk beşini gör.'],
  ['XP','Seviye atla','Bir blok 2 XP, bot avı 5 XP, oyuncu avı 25 XP ve merkezi almak 20 XP verir. Seviyen yeni sezonda korunur.'],
  ['10 sn','Merkezi tut','Ortadaki kurt mührünü tek başına tutarak 55 altın ve 10 sezon puanı kazan. Mühür 60 saniyede yenilenir.'],
  ['L / T','Lonca ve sohbet','L ile davetleri ve başvuruları yanıtla. T veya Enter ile sohbeti aç, Enter ile gönder. Lonca mesajına /lonca ile başla. O ile kelle defterine bak.'],
  ['Sağ tık','İstiklâl Marşı','Sığınakta kasa kapısının dışında, soldaki holograma yaklaş. Ok tuşlarıyla 10 kıtayı oku. Sağ tıkla dinle.'],
  ['J → Sağ tık','Atatürk Müzesi','Sığınakta J ile doğu galerisine git. Sağ tıkla sergiyi aç. Ok tuşlarıyla eserler arasında gez.'],
  ['N / Esc','Yardım ve ayarlar','N ile rehberi, Esc ile oyun menüsünü aç. Tek oyuncuda bot sayısını ve görüntü kalitesini Ayarlar’dan değiştir.']
 ]]
]
const mobileGuide=['Dokunmatik','İki başparmakla kontrol',2,[
 ['Sol çubuk','Hareket et','Çubuğu sürükle. Ortadaki açıklıktan arenaya in. Yukarı okla zıpla. Sağ tarafı sürükleyerek etrafına bak.'],
 ['Kullan','Sığınakta etkileşim','Tezgâha, kasaya veya panoya yaklaş. El simgesine dokun. Üstteki çantadan envantere gir.'],
 ['Kurt','Dönüş ve saldırı','Arenada Kurt’a veya alttaki pençeye dokun. Büyük saldırı düğmesini kaydırarak nişan al. Kazmak için basılı tut. Kalbe dokunarak iyileş.'],
 ['Güç','Yetenek seç','Yetenek adına dokunarak sıradakine geç. Güç ile kullan. Küreyi tutup nişan al ve parmağını kaldırarak fırlat.'],
 ['Takla','Dört ayak koşusu','Koşan adam simgesine dokun, zıpla, ardından Takla’ya bas. Geriye koşmak için çubuğu geri çek. Taklada ve düşüşte çift aşağı okla yavaşla. Eğilmek için çömelme simgesini basılı tut. Duvara doğru zıplayıp çubukla tırman.'],
 ['Menü','Diğer işlemler','Üstteki menüden oyunculara, danslara ve loncana ulaş. Haritayı veya büyüteci basılı tut. Sohbeti açıp klavyeden gönder.']
]]
export function fieldGuide(modal,index=0){
 const sections=document.documentElement.classList.contains('touch')?[mobileGuide,...desktopSections]:desktopSections
 const [title,heading,scene,steps]=sections[index]
 const tabs=sections.map(([name],i)=>'<button data-lesson="'+i+'" aria-pressed="'+(index===i)+'">'+name+'</button>').join('')
 const rows=steps.map(([key,action,body])=>'<div><kbd>'+key+'</kbd><section><strong>'+action+'</strong><p>'+body+'</p></section></div>').join('')
 modal('Nasıl oynanır?',`<section id="guide">
  <div class="lessonTabs">${tabs}</div>
  <div class="lesson">
   <div class="lessonArt"><div class="scene" style="--px:${scene%2*100}%;--py:${Math.floor(scene/2)*100}%"></div>
   <div><small>0${index+1}　/　0${sections.length}</small><h3>${heading}</h3></div></div>
   <div class="lessons">${rows}</div>
  </div>
  <div class="guideFoot">
   <button data-tab="anthem" class="visitAnthem"><i>♪</i> İstiklâl Marşı</button>
   <button class="chapterNext" data-lesson="${(index+1)%sections.length}">${sections[(index+1)%sections.length][0]}　→</button>
  </div>
 </section>`)
 const dialog=document.getElementById('dialog')
 dialog.scrollTop=0
 for(const b of dialog.querySelectorAll('[data-lesson]'))b.onclick=()=>fieldGuide(modal,+b.dataset.lesson)
}


export const verses=[
 'Korkma, sönmez bu şafaklarda yüzen al sancak;',
 'Sönmeden yurdumun üstünde tüten en son ocak.',
 'O benim milletimin yıldızıdır, parlayacak;',
 'O benimdir, o benim milletimindir ancak.',
 'Çatma, kurban olayım, çehreni ey nazlı hilâl!',
 'Kahraman ırkıma bir gül! Ne bu şiddet, bu celâl?',
 'Sana olmaz dökülen kanlarımız sonra helâl...',
 'Hakkıdır, Hakk’a tapan, milletimin istiklâl!',
 'Ben ezelden beridir hür yaşadım, hür yaşarım.',
 'Hangi çılgın bana zincir vuracakmış? Şaşarım!',
 'Kükremiş sel gibiyim, bendimi çiğner, aşarım.',
 'Yırtarım dağları, enginlere sığmam, taşarım.',
 'Garbın âfâkını sarmışsa çelik zırhlı duvar,',
 'Benim iman dolu göğsüm gibi serhaddim var.',
 'Ulusun, korkma! Nasıl böyle bir imanı boğar,',
 '“Medeniyet!” dediğin tek dişi kalmış canavar?',
 'Arkadaş! Yurduma alçakları uğratma sakın.',
 'Siper et gövdeni, dursun bu hayâsızca akın.',
 'Doğacaktır sana va’dettiği günler Hakk’ın...',
 'Kim bilir, belki yarın, belki yarından da yakın.',
 'Bastığın yerleri “toprak!” diyerek geçme, tanı!',
 'Düşün altındaki binlerce kefensiz yatanı.',
 'Sen şehit oğlusun, incitme, yazıktır, atanı.',
 'Verme, dünyaları alsan da, bu cennet vatanı.',
 'Kim bu cennet vatanın uğruna olmaz ki fedâ?',
 'Şühedâ fışkıracak toprağı sıksan, şühedâ!',
 'Cânı, cânânı, bütün varımı alsın da Hudâ,',
 'Etmesin tek vatanımdan beni dünyada cüdâ.',
 'Ruhumun senden, İlâhî, şudur ancak emeli:',
 'Değmesin mabedimin göğsüne nâmahrem eli.',
 'Bu ezanlar ki şehâdetleri dinin temeli,',
 'Ebedî yurdumun üstünde benim inlemeli.',
 'O zaman vecd ile bin secde eder varsa taşım,',
 'Her cerîhamdan, İlâhî, boşanıp kanlı yaşım,',
 'Fışkırır rûh-i mücerret gibi yerden na’şım,',
 'O zaman yükselerek arşa değer belki başım.',
 'Dalgalan sen de şafaklar gibi ey şanlı hilâl!',
 'Olsun artık dökülen kanlarımın hepsi helâl.',
 'Ebediyen sana yok, ırkıma yok izmihlâl.',
 'Hakkıdır, hür yaşamış bayrağımın hürriyet;',
 'Hakkıdır, Hakk’a tapan milletimin istiklâl!'
]
export const stanzas=Array.from({length:10},(_,i)=>verses.slice(i*4,i===9?undefined:i*4+4))
export let versePage=0
export function turnVerses(by){
 versePage=by?(versePage+by+5)%5:0
}
const flag=`<svg viewBox="0 0 180 120" class="nationalFlag" role="img" aria-label="Türk bayrağı">
 <rect width="180" height="120" fill="#bb1829"/>
 <circle cx="60" cy="60" r="30" fill="#fff"/>
 <circle cx="67.5" cy="60" r="24" fill="#bb1829"/>
 <path fill="#fff" d="M90 60 100.36 56.63 100.36 45.73 106.77 54.55 117.14 51.18 110.73 60 117.14 68.82 106.77 65.45 100.36 74.27 100.36 63.37Z"/>
</svg>`
import {musicTrack} from './sound.js'
const song='ANTHEM_OGG'
let recording,inHall=false
export const hallPlaying=()=>inHall
export function toggleHallAnthem(error){
 if(inHall)return stopAnthem()
 stopAnthem()
 const audio=recording=new Audio()
 inHall=true;musicTrack(audio)
 audio.onended=()=>{if(recording===audio)stopAnthem()}
 audio.src=song
 audio.play().catch(()=>{if(recording===audio){stopAnthem();error('Kayıt açılamadı.')}})
}
export function stopAnthem(){
 inHall=false
 if(!recording)return
 recording.pause()
 recording.removeAttribute('src')
 recording.load()
 recording=null
 musicTrack(null)
}
export function anthem(modal){
 stopAnthem()
 modal('İstiklâl Marşı',`<section id="anthem">
  <aside>${flag}<small>12 MART 1921</small>
   <p>Söz<br><b>Mehmet Âkif Ersoy</b></p>
   <p>Beste<br><b>Osman Zeki Üngör</b></p>
  </aside>
  <div class="verses">
   ${stanzas.map(lines=>'<p>'+lines.join('<br>')+'</p>').join('')}
  </div>
  <div class="anthemPlayer">
   <button id="marchPlay" aria-label="Marşı dinle">▶　Dinle</button>
   <div><small>Enstrümantal　·　United States Navy Band</small><input type="range" id="marchSeek" aria-label="Kaydı ileri veya geri sar" min="0" max="1" step=".1" value="0"></div>
   <output id="marchTime">0:00</output>
  </div>
 </section>`)
 const el=id=>document.getElementById(id)
 const play=el('marchPlay'),seek=el('marchSeek'),time=el('marchTime')
 const audio=recording=new Audio()
 musicTrack(audio)
 const stamp=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
 function sync(){
  if(audio!==recording)return
  const paused=audio.paused
  play.textContent=paused?'▶　Dinle':'Ⅱ　Duraklat'
  play.setAttribute('aria-label',paused?'Marşı dinle':'Marşı duraklat')
  if(Number.isFinite(audio.duration)){
   seek.max=audio.duration
   seek.value=audio.currentTime
   time.textContent=stamp(audio.currentTime)+' / '+stamp(audio.duration)
  }
 }
 audio.ontimeupdate=audio.onloadedmetadata=audio.onpause=audio.onplay=audio.onended=sync
 audio.src=song
 play.onclick=async()=>{
  if(!audio.paused)return audio.pause()
  try{await audio.play()}catch{if(recording===audio)time.textContent='Kayıt açılamadı.'}
 }
 seek.oninput=()=>{if(audio.duration)audio.currentTime=+seek.value}
}
