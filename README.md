# Karayel · Kurt Arenası

[![Karayel tanıtım filmi](kapak.jpg)](https://www.youtube.com/watch?v=ck6Wf9w5rE4)

[Karayel](https://karayel.m-tr.com/)　•　[Filmi izle](https://www.youtube.com/watch?v=ck6Wf9w5rE4)　•　[Oyun rehberi](https://karayel.m-tr.com/#/rehber)　•　[Sürüm notları](CHANGELOG.md)

Karayel, bilgisayar ve telefon tarayıcıları için geliştirilen bir arena oyunu. Sığınağın altındaki meydanda bir hedefin var. Sezonu en yüksek puanla tamamla.

## İlk turun

Alp ile madene in. Beş blok kırdığında ilk sezon puanını alırsın. Yaklaşan bir rakip görürsen Tıfıl’a dönüş. Duvara tutunup yukarı çıkabilir, pençenle karşılık verebilir veya cevherlerini satmak için sığınağa çekilebilirsin. Bir sonraki kararın meydandaki taç için dövüşmek mi, biraz daha altın biriktirmek mi?

## Arenayı keşfet

| Bölüm | İçerik |
| --- | --- |
| [Kurtlar](https://karayel.m-tr.com/#/kurtlar) | Her biri farklı yetenekler taşıyan 16 insan ve kurt ikilisi |
| [Pençeler](https://karayel.m-tr.com/#/penceler) | Elektrik, ateş ve diğer vuruş etkileriyle 9 pençe |
| [Dövmeler](https://karayel.m-tr.com/#/dovmeler) | 13 desen ve ayrı ayrı toplanan 65 parça |
| [Sezon](https://karayel.m-tr.com/#/rehber/sezon/hesapla) | Av, taç ve madencilik puanı hesabı |
| [Mobil](https://karayel.m-tr.com/#/rehber/mobil) | Dokunmatik hareket, nişan ve envanter kontrolleri |

## Yayın durumu

Oyun geliştirme aşamasında. Herkese açık çok oyunculu sunucunun açılışı [duyurularda](https://karayel.m-tr.com/#/duyurular) paylaşılacak. Yeni sürümlerin notlarını bu depodan ve [oyun sitesinden](https://karayel.m-tr.com/#/notlar) takip edebilirsin.

Kapalı test için hazırlanan sürüm Zonely Public Server ile çalışır. Oda açıldığında [Oyna](https://karayel.m-tr.com/#/oyna) sayfasından katılabilirsin. Test ilerlemesi sezon dışıdır. Davet anahtarını yalnızca resmî Karayel sayfasında kullan. Hata raporlarına anahtarlarını veya giriş bilgilerini ekleme.

Hata bildirirken oynadığın sürümü, cihazını ve hatayı tekrarlamak için izlediğin adımları ekle. Hesap bilgilerini veya güvenlik açıklarını herkese açık yazma. Özel bildirimler için [destek bölümünü](https://karayel.m-tr.com/support) kullan.

## İstemci kodunu incele

Karayel'in [tarayıcı kodu](src/) inceleme amacıyla yayımlanıyor. Aşağıdaki dosyalar oyunun farklı bölümlerinin nasıl çalıştığını gösteriyor.

| Bölüm | Başlangıç noktası |
| --- | --- |
| Oyun döngüsü ve girişler | [İstemci](src/client.js) ve [dokunmatik kontroller](src/touch.js) |
| Hareket | [Kamera takibi](src/camera.js), [yürüyüş](src/gait.js) ve [pençe duruşları](src/claw-pose.js) |
| Görüntü | [Işıklandırma](src/light.js), [gün döngüsü](src/daylight.js) ve [efektler](src/effects.js) |
| Arayüz | [Envanter](src/inventory.js) ve [topluluk ekranları](src/community.js) |
| Kapalı test | [Oda bağlantısı](src/public-room.js), [üye kayıtları](src/room-records.js) ve [sürüm doğrulama](src/room-loader.js) |

Bu kod, özgün görseller, modeller, sesler ve sunucu bileşenleri olmadan tam oynanabilir paket oluşturmaz. Kapalı test istemcisi ayrı bir dalda şifrelenmiş olarak dağıtılır. Test davetleri, hesap bilgileri ve sunucu anahtarları bu depoda paylaşılmaz.

[Oda başlatıcısı](launcher/Baslatici.html) imzalı sürüm kaydını okur. İstemci paketi indirilir ve bütünlüğü denetlenir. Daha yeni bir sürüm hazırlandığında oyuncuya kapanıştan 15 saniye önce haber verilir. Tanıtım sayfasındaki düzenlemeler, oyun sürümünü değiştirmez.

## Kullanım hakları

**WhiteEffect · M-TR Studios**

Tüm hakları saklıdır. Kaynak kodunu burada okuyabilirsin. GitHub'ın platform içi görüntüleme ve çatallama izinleri saklıdır. Özgün kodu veya oyun varlıklarını kendi projelerinde kullanmak, uyarlamak veya yeniden dağıtmak için yazılı izin gerekir. Kendi oynanış videolarını paylaşabilirsin. Ayrıntılar [kullanım koşullarında](LICENSE) ve [künye sayfasında](https://karayel.m-tr.com/#/lisanslar) yer alıyor.
