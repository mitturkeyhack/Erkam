# ERKAM — Devam Notu (17 Aralık 2026)

Bu dosya, Claude ile yapılan çalışmanın son durumunu özetler. Antigravity'de (ya da başka bir asistanla) kaldığın yerden devam etmek için önce bunu oku.

> Bu depo herkese açık. Bu dosyaya şifre, API anahtarı, testçi e-postaları veya telefon numarası yazma.

---

## 1. Google Play — kapalı test durumu

- **Uygulama:** ERKAM — paket adı `com.mitturkeyhack.erkam`
- **Geliştirici hesabı:** ERKAM YAZILIM (Play Console'a `erkamsocialmedya` hesabıyla girilir)
- **Kanal:** Kapalı test — Alpha (son sürüm 41 / 0.1.41)
- **Test linki:** https://play.google.com/apps/testing/com.mitturkeyhack.erkam
- **Testçi yönetimi:** Kanal "Google Grupları" yöntemiyle çalışıyor. Ekli gruplar:
  - `erkam-testcler@googlegroups.com` (kendi grubumuz)
  - `erkam-imece@googlegroups.com`
  - `developers-community-official@googlegroups.com`
  - `tester-grubu@googlegroups.com` (WhatsApp "12 User 14 days" test grubunun ortak grubu, 17 Ara'da eklendi ve onaylandı)
- **Önemli:** Play Console bir kanalda ya e-posta listesi ya Google Grubu kullanır, ikisi birden olmaz. Yeni testçi eklemek için kişiyi `erkam-testcler` grubuna ekle; kanaldaki ayarı değiştirme.

### Üretime geçiş şartları (12 testçi / 14 gün)
- ✅ Kapalı test sürümü yayında
- ✅ En az 12 testçi kayıtlı — **17 Aralık 2026'da tamamlandı**
- ⏳ 12 testçiyle 14 gün kesintisiz test — sayaç 17 Aralık'ta başladı. Sayı 12'nin altına düşmezse **en erken ~31 Aralık 2026** "Üretime başvur" butonu açılır.

### 14 gün boyunca yapılacaklar
1. Testçi sayısını koru: WhatsApp grubuna haftada bir "uygulamayı silmeyin, arada açın" hatırlatması.
2. Testçilerden gelen her yorumu ve hatayı not al (başvuruda sorulacak).
3. Bu süre içinde kapalı teste **1-2 güncelleme** yükle (geri bildirimle geliştirildiğinin en iyi kanıtı).
4. Play Console > "Test geri bildirimleri" bölümünü takip et.
5. İndirme istatistikleri (cihaz edinme / ilk açılış) 17 Ara'da henüz boştu; Google 1-2 gün gecikmeyle gösteriyor.

### Üretim başvurusunda sorulanlar (yazılı anket, dosya yüklenmez)
- Testçileri nasıl buldun? → Türk Android tester grubu üzerinden karşılıklı test.
- Testçiler uygulamayı nasıl kullandı, hangi özellikleri denedi?
- Ne geri bildirim aldın, neleri değiştirdin?
- Uygulama yayına hazır mı?
Testçilerin uygulamaya kayıt olması zorunlu değil; ama birkaç kişinin hesap açıp kelam paylaşması başvuruyu güçlendirir.

---

## 2. Google Grubu — ERKAM TESTCİLER (`erkam-testcler`)

- 17 Ara'da test grubundaki 32 e-posta gruba eklendi (Google tek seferde en fazla 10 kişi ekletiyor, her turda captcha istiyor).
- Durum: **34 üye**, **2 bekleyen davet** (bu iki kişi Google'dan gelen daveti kabul etmeli).
- Grup yönetimi: groups.google.com → ERKAM TESTCİLER → İnsanlar → Üyeler / Bekleyen üyeler.

---

## 3. Supabase

- **Proje:** `erkam` (id `xzbprcsiwaoxcmzklayu`, bölge eu-central-1) — durum: aktif ve sağlıklı.
- Web sitesi için ayrı proje: `erkam-web` (İmece). Karıştırma.
- **Ücretsiz plan uyarısı:** 7 gün kimse kullanmazsa proje uykuya alınır. Uygulama "bağlanamıyor" derse Supabase panelinden **Restore**. Veriler silinmez.
- **Hesaplar (17 Ara):** 7 kayıtlı hesap (resmî @erkam yönetim hesabı + test/aile hesapları + 2 yeni testçi).
- **17 Ara'da yapılan temizlik:**
  - Tüm mesajlar silindi (`mesajlar` ve `oda_mesajlari` boş). Grup odası ve üyeleri duruyor.
  - Şûra sıfırlandı: tüm eski kelamlar (ve bağlı tasdik/heybe/görenler) silindi. @erkam hesabından yeni bir **hoş geldin / tanıtım kelamı** paylaşıldı ve profilde öne çıkarıldı (`profiller.seckin`).

### Güvenlik taramasındaki uyarılar (acil değil, sıkılaştırılabilir)
- 7 `SECURITY DEFINER` fonksiyon giriş yapmamış kişilerce (`anon`) çağrılabiliyor: `firebase_ayar`, `istisare_gorebilir`, `istisare_json`, `istisare_kelam`, `kunye_musait`, `oda_kanal_izni`, `oda_mesaj_json`. Gerçekten herkese açık olması gerekmeyenlerin `anon` yetkisi kaldırılabilir (`kunye_musait` kayıt ekranında gerekli olabilir, kontrol et).
- 12 tabloda RLS açık ama politika yok (bunlar zaten sadece fonksiyonlar üzerinden erişiliyorsa sorun değil).
- Sızdırılmış şifre koruması (HaveIBeenPwned) kapalı — Auth ayarlarından açılabilir.

---

## 4. Sıradaki iş — fikir aşamasında, TASARIM ONAYI BEKLİYOR

> Kural: Tasarım onaylanmadan koda başlanmaz.

Giriş (e-posta) ekranıyla ilgili iki özellik konuşuldu, öneri ikisini birlikte yapmak:

1. **Açılış sayacı (Supabase'de)**
   - Uygulama ilk açılışta rastgele bir cihaz kimliği (UUID) üretip saklar; her açılışta Supabase'e anonim kayıt atar (cihaz kimliği, tarih, Android sürümü, uygulama sürümü).
   - E-posta/isim tutulmaz. Amaç: kayıt olmayan testçileri de görmek ("bugün 15 cihaz açtı, 3'ü kaydoldu").
   - Yeni tablo örneği: `acilislar (cihaz_id uuid, surum text, android text, zaman timestamptz default now())` + sadece insert'e izin veren RLS politikası.
2. **Misafir girişi**
   - Giriş ekranına "Misafir olarak gez" butonu. Misafir Şûra'yı ve Suffe'yi okuyabilir; kelam neşretmek, tasdik, mesaj için kayıt istenir.
   - Supabase'in anonim girişi (`signInAnonymously`) kullanılabilir.

**Play Store kuralı:** İkisi de serbest, ama toplanan veri **Play Console > Uygulama içeriği > Veri güvenliği** formunda ve uygulamanın gizlilik/KVKK metninde (`docs/gizlilik`, `docs/kvkk`) beyan edilmeli ("uygulama etkinliği", "cihaz kimliği", amaç: analiz).

Alternatif: Firebase Analytics (projede Firebase zaten var, FCM için). En az kod, ama veriler Google'da durur.

---

## 5. Hatırlatmalar
- APK, GitHub Releases'tan doğrudan indirme linkiyle verilir (Actions zip değil).
- Yeni sürümü vermeden önce emülatörde açıp dene.
- Testçi grubu: Pazartesi, Çarşamba, Cuma günleri test edilen uygulamaların ekran görüntüleri SS grubuna atılmalı (grup kuralı).
