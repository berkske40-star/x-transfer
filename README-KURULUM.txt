X TRANSFER – YENİ FIREBASE BAŞLANGIÇ DOSYASI

ÖNEMLİ:
Bu paket çalışan bir başlangıç sürümüdür; tamamlanmış ticari uygulama veya APK değildir.
Telefonla giriş ve Realtime Database için HTTPS üzerinde yayınlanmalıdır. index.html dosyasını
telefonun dosya yöneticisinden doğrudan açmak Firebase telefon doğrulamasını çalıştırmaz.

DOSYALAR
- index.html: uygulama ekranları
- app.js: Firebase giriş ve çağrı işlemleri
- firebase-config.js: mevcut x-transfer-5a4b2 projesinin web ayarları
- database.rules.json: başlangıç güvenlik kuralları
- manifest.webmanifest / sw.js: PWA kurulumu için temel dosyalar

FIREBASE'DE YAPILACAKLAR
1) Firebase Console > Realtime Database > Rules bölümünü açın.
2) database.rules.json içeriğini kontrol etmeden ve test etmeden yayımlamayın.
   Bu kurallar başlangıç taslağıdır; canlı kullanıma geçmeden önce Firebase Emulator ile
   test edilmeli ve tüm kullanıcı senaryoları doğrulanmalıdır.
3) Authentication > Sign-in method içinde Phone etkin olmalı.
4) Authentication > Settings > Authorized domains içinde şu alan adları bulunmalı:
   x-transfer-5a4b2.firebaseapp.com
   x-transfer-5a4b2.web.app
5) Dosyalar HTTPS destekleyen bir web barındırma hizmetine yüklenmelidir.

ANA YÖNETİCİ VE YARDIMCI YÖNETİCİLER
- İlk kullanıcı hesabıyla telefon doğrulaması yapıldıktan sonra Firebase Authentication
  bölümünden o kullanıcının UID numarasını alın.
- Realtime Database verisinde /roles/UID altına { "role": "owner" } kaydı yalnızca
  Firebase Console üzerinden eklenmelidir.
- Yardımcı yöneticilerin UID kayıtları /roles/UID altında { "role": "dispatcher" }
  şeklinde yine yalnızca Firebase Console üzerinden eklenmelidir.
- Yardımcı yöneticiler sadece çağrıları görür, şoför atar ve çağrı durumunu değiştirir.
- Rol atama ekranı bu başlangıç sürümünde yoktur; kullanıcılar kendilerini yönetici yapamaz.

MEVCUT SINIRLAMALAR
- SMS doğrulama Firebase projesindeki kota/ödeme ve telefon doğrulama ayarlarına bağlıdır.
- Bildirim sesi / anlık push bildirimi henüz eklenmemiştir.
- Fiyat yönetimi ve gelişmiş üye yönetimi henüz tamamlanmamıştır.
- Canlı kullanımdan önce güvenlik kuralları profesyonelce test edilmeli; özellikle
  üyelik başvurusu ve çağrı alanları için ek alan doğrulamaları yapılmalıdır.
- Bu sürüm APK değildir. Önce HTTPS üzerinde test edilir; Android'e ana ekrana ekleme
  veya daha sonra APK paketleme aşaması yapılır.

İLK TEST
1) HTTPS adresinden uygulamayı açın.
2) Kendi telefonunuzla SMS doğrulaması yapın.
3) UID'nizi Firebase Authentication > Users ekranından alın.
4) /roles/UID kaydına owner rolünü Console üzerinden ekleyin.
5) Uygulamadan çıkış yapıp yeniden giriş yapın.
6) Test kullanıcı hesabı ile üyelik başvurusu gönderin; ana yönetici hesabından onaylayın.
7) Onaylı test hesabıyla taksi talebi gönderin; yönetici ekranından atama yapın.

Gerçek yolcu/şoför bilgilerini girmeden önce test hesaplarıyla deneyin.
