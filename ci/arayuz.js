// ERKAM — çevrimdışı arayüz denemesi: ci/ornek/derle.py ile sahte sunuculu tek HTML derler,
// 18 senaryoyu başsız Chrome (puppeteer-core) üzerinde sırayla yürütür.
// Ekran görüntüleri ve rapor.json dosyası ci/rapor-arayuz/ altına yazılır.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');
const puppeteer = require('puppeteer-core');

const KOK = path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'www');
const DERLE = path.join(__dirname, 'ornek', 'derle.py');
const RAPOR = path.join(__dirname, 'rapor-arayuz');
const EN_COK = 5000;

fs.mkdirSync(RAPOR, { recursive: true });

const geciciKlasor = fs.mkdtempSync(path.join(os.tmpdir(), 'erkam-arayuz-'));
const ciktiHtml = path.join(geciciKlasor, 'uygulama.html');

function derle() {
  execFileSync('python3', [DERLE, KOK, ciktiHtml], { stdio: 'pipe' });
  if (!fs.existsSync(ciktiHtml)) throw new Error('Derlenen HTML oluşmadı: ' + ciktiHtml);
  return pathToFileURL(ciktiHtml).href;
}

const kisaBekle = (ms) => new Promise((c) => setTimeout(c, ms));

function bekleKosul(sayfa, fn, ...args) {
  return sayfa.waitForFunction(fn, { timeout: EN_COK }, ...args);
}

function dogrula(kosul, mesaj) {
  if (!kosul) throw new Error(mesaj);
}

async function acVeHazirla(sayfa, adres, mod) {
  await sayfa.goto(adres, { waitUntil: 'domcontentloaded' });
  if (mod === 'giris') {
    await bekleKosul(sayfa, () => {
      const a = document.querySelector('#acilis');
      const g = document.querySelector('#giris');
      return a && a.hidden && g && !g.hidden && !!document.querySelector('#g-dugme');
    });
    return;
  }
  await bekleKosul(sayfa, () => {
    const a = document.querySelector('#acilis');
    const k = document.querySelector('#kabuk');
    return a && a.hidden && k && !k.hidden &&
      !document.querySelector('.ucus') && !document.querySelector('.acilis-isik') &&
      document.querySelectorAll('#sura-liste .kelam').length >= 1;
  });
}

async function animasyonBitsin(sayfa, secici) {
  await bekleKosul(sayfa, (s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    return typeof el.getAnimations !== 'function' ||
      el.getAnimations().every((a) => a.playState !== 'running');
  }, secici);
}

async function dokunSurukle(cdp, x1, y1, x2, y2, adim = 14, aralikMs = 15) {
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: Math.round(x1), y: Math.round(y1), id: 1 }]
  });
  for (let i = 1; i <= adim; i++) {
    const t = i / adim;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: Math.round(x1 + (x2 - x1) * t), y: Math.round(y1 + (y2 - y1) * t), id: 1 }]
    });
    await kisaBekle(aralikMs);
  }
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: []
  });
}

(async () => {
  const basZaman = Date.now();
  const DOSYA_URL = derle();
  const GIRIS_URL = DOSYA_URL + '?giris';

  const tarayici = await puppeteer.launch({
    executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });

  const rapor = {
    zaman: new Date().toISOString(),
    senaryolar: []
  };

  async function yeniOturum(gorunum) {
    const baglam = tarayici.createBrowserContext
      ? await tarayici.createBrowserContext()
      : await tarayici.createIncognitoBrowserContext();
    const sayfa = await baglam.newPage();
    await sayfa.setViewport(Object.assign(
      { width: 411, height: 891, deviceScaleFactor: 1, hasTouch: true, isMobile: true },
      gorunum || {}
    ));
    // canlı örnek olaylar denemeyi bölmesin; dokunmadan önce öğenin yerine oturmasını bekle
    await sayfa.evaluateOnNewDocument(() => { window.ORNEK_CANLI = false; });
    const asilTikla = sayfa.click.bind(sayfa);
    sayfa.click = async (secici) => {
      await sayfa.waitForFunction((x) => {
        const e = document.querySelector(x);
        if (!e || e.closest('[inert]')) return false;
        const r = e.getBoundingClientRect(), y = [r.left, r.top, r.width].map(Math.round).join();
        const ayni = window.__yer === x + y; window.__yer = x + y;
        return ayni && r.width > 0;
      }, { timeout: 5000, polling: 80 }, secici);
      return asilTikla(secici);
    };
    const hatalar = [];
    sayfa.on('pageerror', (e) => hatalar.push('[pageerror] ' + String((e && e.stack) || e).slice(0, 400)));
    sayfa.on('console', (m) => {
      if (m.type() === 'error') hatalar.push('[console.error] ' + m.text().slice(0, 400));
    });
    return { baglam, sayfa, hatalar };
  }

  async function senaryo(no, ad, gorunum, fn) {
    if (typeof gorunum === 'function') { fn = gorunum; gorunum = null; }
    const kod = String(no).padStart(2, '0');
    const goruntuAdi = kod + '_' + ad.toLocaleLowerCase('tr')
      .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
      .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 32) + '.png';
    const goruntuYol = path.join(RAPOR, goruntuAdi);
    const t0 = Date.now();
    const { baglam, sayfa, hatalar } = await yeniOturum(gorunum);
    let not = null;
    let hata = null;
    try {
      not = await fn(sayfa, baglam);
      if (hatalar.length) {
        throw new Error('Konsol/sayfa hatası yakalandı: ' + hatalar.join(' | '));
      }
    } catch (e) {
      hata = String((e && e.message) || e).slice(0, 600);
      if (hatalar.length && hata.indexOf('Konsol/sayfa hatası') === -1) {
        hata += ' | Konsol/sayfa: ' + hatalar.join(' | ');
      }
    } finally {
      await sayfa.screenshot({ path: goruntuYol }).catch(() => {});
      await baglam.close().catch(() => {});
    }
    const ms = Date.now() - t0;
    const tamam = !hata;
    rapor.senaryolar.push({
      no, ad, tamam, ms,
      not: not === undefined ? null : not,
      hata,
      konsol_hatalari: hatalar,
      goruntu: goruntuAdi
    });
    console.log(
      (tamam ? '  TAMAM ' : '  HATA  ') + kod + ' ' + ad + ' (' + ms + 'ms)' +
      (tamam ? (not != null ? ' — ' + JSON.stringify(not).slice(0, 140) : '') : ' — ' + hata.slice(0, 300))
    );
  }

  try {
    // 1. Giriş ekranı; kayıt ekranına geçiş ve dönüş
    await senaryo(1, 'Giriş ve kayıt geçişi', async (s) => {
      await acVeHazirla(s, GIRIS_URL, 'giris');
      const giris = await s.evaluate(() => ({
        dugme: document.querySelector('#g-dugme').textContent.trim(),
        kunyeVar: !!document.querySelector('#g-kunye'),
        misafirVar: !!document.querySelector('#g-misafir')
      }));
      dogrula(giris.dugme === 'Meclise Gir' && !giris.kunyeVar && giris.misafirVar, 'Giriş ekranı beklenen öğeleri içermiyor: ' + JSON.stringify(giris));

      await s.click('#g-gecis');
      await bekleKosul(s, () => !!document.querySelector('#g-isim') && !!document.querySelector('#g-kunye') &&
        document.querySelector('#g-dugme').textContent.includes('Meclise Katıl'));
      const kayitMisafir = await s.evaluate(() => !!document.querySelector('#g-misafir'));
      dogrula(!kayitMisafir, 'Kayıt ekranında misafir düğmesi görünmemeli');

      await s.click('#g-gecis');
      await bekleKosul(s, () => !document.querySelector('#g-kunye') && !document.querySelector('#g-isim') &&
        document.querySelector('#g-dugme').textContent.includes('Meclise Gir') && !!document.querySelector('#g-misafir'));
      return 'giriş -> kayıt -> giriş';
    });

    // 2. Misafir: Şûra ve Suffe okunur; Mesajlar, Neşret, tasdik, menü "Yoldaş ol" açar, veri değişmez; Meclise Katıl kayıt ekranına gider
    await senaryo(2, 'Misafir modu', async (s) => {
      await acVeHazirla(s, GIRIS_URL, 'giris');
      await s.click('#g-misafir');
      await bekleKosul(s, () => window.E && E.misafir === true &&
        !document.querySelector('#kabuk').hidden &&
        document.querySelectorAll('#sura-liste .kelam').length >= 5);

      // Suffe ve ders okunabiliyor
      await s.click('#alt [data-is="sekme"][data-ekran="suffe"]');
      await bekleKosul(s, () => E.ekran === 'suffe' && document.querySelectorAll('#suffe-liste .ders').length >= 5);
      await s.click('#suffe-liste .ders');
      await bekleKosul(s, () => document.querySelectorAll('.sayfa[data-sayfa="ders"] .okuma p').length >= 1);
      await s.click('.sayfa[data-sayfa="ders"] [data-is="geri"]');
      await bekleKosul(s, () => document.querySelector('#sayfalar').children.length === 0);

      // Şûra'ya dön ve veri değişmediğini doğrulamak için yazma RPC'lerini izle
      await s.click('#alt [data-is="sekme"][data-ekran="sura"]');
      await bekleKosul(s, () => E.ekran === 'sura' && document.querySelectorAll('#sura-liste .kelam').length >= 5);

      const once = await s.evaluate(() => {
        window.__misafirYazma = [];
        const asil = E.rpc;
        E.rpc = function (ad, p) {
          if (!/^misafir_|^acilis_kaydet$/.test(ad)) window.__misafirYazma.push(ad);
          return asil.apply(this, arguments);
        };
        const t = document.querySelector('#sura-liste .kelam [data-is="tasdik"]');
        return {
          kelamSayi: document.querySelectorAll('#sura-liste .kelam').length,
          tasdikSayi: t.querySelector('span').textContent.trim(),
          tasdikAcik: t.classList.contains('acik')
        };
      });

      async function yoldasOlKontrol(etiket, tikla, kapat) {
        await tikla();
        await bekleKosul(s, () => {
          const h3 = document.querySelector('#katman .yaprak .yb h3');
          return h3 && h3.textContent.trim() === 'Yoldaş ol' && !!document.querySelector('#katman .misafir-kapi');
        });
        if (kapat) {
          await s.click('#katman .yaprak [data-is="katman-kapat"]');
          await bekleKosul(s, () => document.querySelector('#katman').children.length === 0 && E.katmanlar.length === 0);
        }
        return etiket;
      }

      await yoldasOlKontrol('tasdik', () => s.click('#sura-liste .kelam [data-is="tasdik"]'), true);
      await yoldasOlKontrol('nesret', () => s.click('#alt .orta[data-is="misafir-kapi"]'), true);
      await yoldasOlKontrol('mesajlar', async () => {
        const bulundu = await s.evaluate(() => {
          const b = Array.from(document.querySelectorAll('#alt button[data-is="misafir-kapi"]'))
            .find((x) => x.textContent.includes('Mesajlar'));
          if (!b) return false;
          b.click();
          return true;
        });
        dogrula(bulundu, 'Misafir alt çubuğunda Mesajlar düğmesi bulunamadı');
      }, true);
      await yoldasOlKontrol('menu', () => s.click('#kabuk [data-is="cekmece"]'), false);

      const sonra = await s.evaluate(() => {
        const t = document.querySelector('#sura-liste .kelam [data-is="tasdik"]');
        return {
          cekmeceBos: document.querySelector('#cekmece-kok').children.length === 0,
          yazmalar: window.__misafirYazma,
          kelamSayi: document.querySelectorAll('#sura-liste .kelam').length,
          tasdikSayi: t.querySelector('span').textContent.trim(),
          tasdikAcik: t.classList.contains('acik')
        };
      });
      dogrula(sonra.cekmeceBos, 'Misafirde çekmece açılmamalı');
      dogrula(sonra.yazmalar.length === 0, 'Misafirde yazma RPC çağrıldı: ' + sonra.yazmalar.join(','));
      dogrula(
        sonra.kelamSayi === once.kelamSayi && sonra.tasdikSayi === once.tasdikSayi && sonra.tasdikAcik === once.tasdikAcik,
        'Misafir işlemlerinde veri değişti: ' + JSON.stringify({ once, sonra })
      );

      // Meclise Katıl -> kayıt ekranı
      await s.click('#katman .misafir-kapi [data-is="misafir-katil"]');
      await bekleKosul(s, () => E.misafir === false && !document.querySelector('#giris').hidden &&
        !!document.querySelector('#g-isim') && !!document.querySelector('#g-kunye') &&
        document.querySelector('#g-dugme').textContent.includes('Meclise Katıl'));
      return 'misafir okuma + 4 engel + kayıt geçişi';
    });

    // 3. Oturumla açılış, akış gelir, açılış katmanı kalkar
    await senaryo(3, 'Oturumla açılış ve akış', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      const durum = await s.evaluate(() => ({
        acilisGizli: document.querySelector('#acilis').hidden,
        ucusVar: !!document.querySelector('.ucus'),
        acilisIsikVar: !!document.querySelector('.acilis-isik'),
        kabukGorunur: !document.querySelector('#kabuk').hidden,
        kelamSayi: document.querySelectorAll('#sura-liste .kelam').length
      }));
      dogrula(durum.acilisGizli && !durum.ucusVar && !durum.acilisIsikVar, 'Açılış katmanı tamamen kalkmadı: ' + JSON.stringify(durum));
      dogrula(durum.kabukGorunur && durum.kelamSayi >= 5, 'Akış yüklenmedi: ' + JSON.stringify(durum));
      return durum;
    });

    // 4. Beş sekme
    await senaryo(4, 'Beş sekme', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      const altSayi = await s.evaluate(() => document.querySelectorAll('#alt > button').length);
      dogrula(altSayi === 5, 'Alt çubukta 5 sekme yok: ' + altSayi);

      await s.click('#alt [data-is="sekme"][data-ekran="suffe"]');
      await bekleKosul(s, () => E.ekran === 'suffe' &&
        document.querySelector('#alt [data-ekran="suffe"]').classList.contains('aktif') &&
        document.querySelectorAll('#suffe-liste .ders').length >= 5);

      await s.click('#alt [data-is="nesret"]');
      await bekleKosul(s, () => !!document.querySelector('#katman .nesir textarea'));
      await s.click('#katman .nesir [data-is="katman-kapat"]');
      await bekleKosul(s, () => document.querySelector('#katman').children.length === 0);

      await s.click('#alt [data-is="sekme"][data-ekran="mesajlar"]');
      await bekleKosul(s, () => E.ekran === 'mesajlar' &&
        document.querySelector('#alt [data-ekran="mesajlar"]').classList.contains('aktif') &&
        document.querySelectorAll('#mesaj-liste .sohbet-satir').length >= 1);

      await s.click('#alt [data-is="sekme"][data-ekran="profil"]');
      await bekleKosul(s, () => E.ekran === 'profil' &&
        document.querySelector('#alt [data-ekran="profil"]').classList.contains('aktif') &&
        !!document.querySelector('.profil-bas h3') &&
        document.querySelectorAll('#profil-alt .kelam').length >= 1);

      await s.click('#alt [data-is="sekme"][data-ekran="sura"]');
      await bekleKosul(s, () => E.ekran === 'sura' &&
        document.querySelector('#alt [data-ekran="sura"]').classList.contains('aktif') &&
        document.querySelectorAll('#sura-liste .kelam').length >= 5);
      return 'Şûra, Suffe, Neşret, Mesajlar, Profil';
    });

    // 5. Tasdik aç/kapat, çift dokunuş ve E.rpc hatasında geri dönüş
    await senaryo(5, 'Tasdik aç/kapat, çift dokunuş, hata', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      const sec = '[data-kelam="k1"] [data-is="tasdik"]';
      const bas = await s.evaluate((q) => {
        const b = document.querySelector(q);
        return { acik: b.classList.contains('acik'), sayi: +b.querySelector('span').textContent };
      }, sec);
      dogrula(!bas.acik, 'k1 başlangıçta tasdiksiz olmalı');

      // Aç: +1
      await s.click(sec);
      await bekleKosul(s, (q, beklenen) => {
        const b = document.querySelector(q);
        return b && !b.disabled && b.classList.contains('acik') && +b.querySelector('span').textContent === beklenen;
      }, sec, bas.sayi + 1);

      // Kapat: -1
      await s.click(sec);
      await bekleKosul(s, (q, beklenen) => {
        const b = document.querySelector(q);
        return b && !b.disabled && !b.classList.contains('acik') && +b.querySelector('span').textContent === beklenen;
      }, sec, bas.sayi);

      // Çift dokunuş sayıyı bozmaz ve ikinci RPC atmaz
      await s.evaluate(() => {
        window.__tasdikCagri = 0;
        window.__asilRpc = E.rpc;
        E.rpc = function (ad, p) {
          if (ad === 'tasdik_degistir') window.__tasdikCagri++;
          return window.__asilRpc.apply(this, arguments);
        };
      });
      await s.click(sec);
      await s.click(sec);
      await bekleKosul(s, (q, beklenen) => {
        const b = document.querySelector(q);
        return b && !b.disabled && b.classList.contains('acik') && +b.querySelector('span').textContent === beklenen;
      }, sec, bas.sayi + 1);
      const cagriSayi = await s.evaluate(() => {
        E.rpc = window.__asilRpc;
        return window.__tasdikCagri;
      });
      dogrula(cagriSayi === 1, 'Çift dokunuş birden fazla tasdik RPC attı: ' + cagriSayi);

      // E.rpc hata verince eski sayıya (bas.sayi + 1) ve açık duruma döner
      const hataOnce = bas.sayi + 1;
      await s.evaluate(() => {
        const asil = E.rpc;
        E.rpc = function (ad, p) {
          if (ad === 'tasdik_degistir') {
            E.rpc = asil;
            return new Promise((_, red) => setTimeout(() => red(new Error('islem_gecersiz')), 120));
          }
          return asil.apply(this, arguments);
        };
      });
      await s.click(sec);
      await bekleKosul(s, (q, beklenen) => {
        const b = document.querySelector(q);
        const tost = document.querySelector('#tost .kotu');
        return b && !b.disabled && b.classList.contains('acik') &&
          +b.querySelector('span').textContent === beklenen && !!tost;
      }, sec, hataOnce);

      return { bas: bas.sayi, acilinca: bas.sayi + 1, ciftDokunusRpc: cagriSayi, hataSonrasi: hataOnce };
    });

    // 6. Kelam aç, cevap yaz, geri dön: kaydırma yeri ve liste korunur
    await senaryo(6, 'Kelam detay, cevap ve kaydırma koruması', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      const baslangic = await s.evaluate(() => {
        const g = document.querySelector('#govde');
        const hedefY = Math.min(260, Math.max(0, g.scrollHeight - g.clientHeight));
        g.scrollTop = hedefY;
        const idler = Array.from(document.querySelectorAll('#sura-liste .kelam')).map((k) => k.getAttribute('data-kelam'));
        const gorunen = Array.from(document.querySelectorAll('#sura-liste .kelam .metin[data-is="kelam-ac"]')).find((m) => {
          const r = m.getBoundingClientRect();
          return r.top >= 90 && r.bottom <= 740;
        });
        return {
          y: g.scrollTop,
          idler,
          secilenId: gorunen ? gorunen.getAttribute('data-id') : null
        };
      });
      dogrula(baslangic.y > 100 && baslangic.secilenId, 'Kaydırma ya da görünür kelam seçilemedi: ' + JSON.stringify(baslangic));

      await s.click('#sura-liste [data-kelam="' + baslangic.secilenId + '"] .metin[data-is="kelam-ac"]');
      await bekleKosul(s, () => !!document.querySelector('.sayfa[data-sayfa="kelam"] .kelam') &&
        !document.querySelector('.sayfa[data-sayfa="kelam"] .yukleniyor'));

      const cevapMetni = 'Otomatik deneme cevabıdır';
      await s.type('.sayfa[data-sayfa="kelam"] .yaz textarea', cevapMetni);
      await bekleKosul(s, () => !document.querySelector('.sayfa[data-sayfa="kelam"] .yaz button').disabled);
      await s.click('.sayfa[data-sayfa="kelam"] .yaz button');
      await bekleKosul(s, (m) => Array.from(document.querySelectorAll('.sayfa[data-sayfa="kelam"] .kelam.cevap'))
        .some((c) => c.textContent.includes(m)), cevapMetni);

      // Geri dönünce tazeleme RPC'sinin bitmesini takip et
      await s.evaluate(() => {
        window.__listeTazelendi = false;
        const asil = E.rpc;
        E.rpc = function (ad, p) {
          const pr = asil.apply(this, arguments);
          if (ad === 'kelam_listesi') {
            pr.finally(() => { setTimeout(() => { window.__listeTazelendi = true; }, 30); });
          }
          return pr;
        };
      });
      await s.click('.sayfa[data-sayfa="kelam"] [data-is="geri"]');
      await bekleKosul(s, () => document.querySelector('#sayfalar').children.length === 0 && window.__listeTazelendi);

      const sonuc = await s.evaluate(() => ({
        y: document.querySelector('#govde').scrollTop,
        idler: Array.from(document.querySelectorAll('#sura-liste .kelam')).map((k) => k.getAttribute('data-kelam'))
      }));
      dogrula(JSON.stringify(sonuc.idler) === JSON.stringify(baslangic.idler), 'Liste korunmadı: ' + JSON.stringify({ once: baslangic.idler, sonra: sonuc.idler }));
      dogrula(Math.abs(sonuc.y - baslangic.y) <= 5, 'Kaydırma yeri bozuldu: önce=' + baslangic.y + ' sonra=' + sonuc.y);
      return { onceY: baslangic.y, sonraY: sonuc.y, kelamSayi: sonuc.idler.length };
    });

    // 7. İstişarede oy
    await senaryo(7, 'İstişarede oy', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      await bekleKosul(s, () => !!document.querySelector('#sura-liste .istisare button[data-is="istisare-oyla"]'));
      const once = await s.evaluate(() => {
        const k = document.querySelector('#sura-liste .istisare');
        return { id: k.getAttribute('data-ist'), alt: k.querySelector('.ist-alt').textContent };
      });
      const oyM = once.alt.match(/(\d+)\s*oy/);
      dogrula(!!oyM, 'Başlangıç oy sayısı okunamadı: ' + once.alt);
      const onceOy = +oyM[1];

      await s.click('#sura-liste .istisare[data-ist="' + once.id + '"] button[data-is="istisare-oyla"][data-s="0"]');
      await bekleKosul(s, (id, beklenenOy) => {
        const k = document.querySelector('#sura-liste .istisare[data-ist="' + id + '"]');
        if (!k || !k.classList.contains('sonuc')) return false;
        const sec = k.querySelector('.ist-s.sec');
        const dugmeKaldi = k.querySelector('button[data-is="istisare-oyla"]');
        return !!sec && !dugmeKaldi && k.querySelector('.ist-alt').textContent.includes(beklenenOy + ' oy');
      }, once.id, onceOy + 1);
      return { istisare: once.id, onceOy, sonraOy: onceOy + 1 };
    });

    // 8. Sohbet aç, mesaj gönder, tek balon eklenir
    await senaryo(8, 'Sohbet ve mesaj gönderme', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      await s.click('#alt [data-is="sekme"][data-ekran="mesajlar"]');
      await bekleKosul(s, () => document.querySelectorAll('#mesaj-liste .sohbet-satir').length >= 1);
      await s.click('#mesaj-liste .sohbet-satir');
      await bekleKosul(s, () => document.querySelectorAll('.sayfa[data-sayfa="sohbet"] .balon').length >= 1);

      const onceSayi = await s.evaluate(() => document.querySelectorAll('.sayfa[data-sayfa="sohbet"] .balon').length);
      const metin = 'Selam yoldaş tek balon denemesi';
      await s.type('.sayfa[data-sayfa="sohbet"] .yaz textarea', metin);
      await bekleKosul(s, () => !document.querySelector('.sayfa[data-sayfa="sohbet"] .yaz button').disabled);
      await s.click('.sayfa[data-sayfa="sohbet"] .yaz button');

      await bekleKosul(s, (m) => Array.from(document.querySelectorAll('.sayfa[data-sayfa="sohbet"] .balon.ben'))
        .some((b) => b.textContent.includes(m)), metin);

      const durum = await s.evaluate((m) => {
        const balonlar = Array.from(document.querySelectorAll('.sayfa[data-sayfa="sohbet"] .balon'));
        const eslesen = balonlar.filter((b) => b.textContent.includes(m));
        return {
          toplam: balonlar.length,
          eslesen: eslesen.length,
          sonBen: balonlar[balonlar.length - 1].classList.contains('ben'),
          alanBos: document.querySelector('.sayfa[data-sayfa="sohbet"] .yaz textarea').value === ''
        };
      }, metin);
      dogrula(durum.toplam === onceSayi + 1 && durum.eslesen === 1, 'Tek balon eklenmedi: ' + JSON.stringify({ onceSayi, durum }));
      dogrula(durum.sonBen && durum.alanBos, 'Son balon ya da giriş alanı beklenen durumda değil: ' + JSON.stringify(durum));
      return { onceSayi, sonraSayi: durum.toplam };
    });

    // 9. Ders sonuna kaydır, yüzde 100 olur
    await senaryo(9, 'Ders sonuna kaydırma ve yüzde 100', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      await s.click('#alt [data-is="sekme"][data-ekran="suffe"]');
      await bekleKosul(s, () => document.querySelectorAll('#suffe-liste .ders').length >= 5);

      await s.evaluate(() => {
        window.__ilerletYuzde = null;
        const asil = E.rpc;
        E.rpc = function (ad, p) {
          if (ad === 'ders_ilerlet' && p) window.__ilerletYuzde = p.p_yuzde;
          return asil.apply(this, arguments);
        };
      });

      await s.click('#suffe-liste .ders[data-id="1"]');
      await bekleKosul(s, () => !!document.querySelector('.sayfa[data-sayfa="ders"] .okuma .son'));

      const ilkOkundu = await s.evaluate(() => document.querySelector('.sayfa[data-sayfa="ders"]').classList.contains('okundu'));
      dogrula(!ilkOkundu, 'Ders %62 iken baştan okundu işaretli olmamalı');

      await s.evaluate(() => {
        const ic = document.querySelector('.sayfa[data-sayfa="ders"] .ic');
        ic.scrollTop = ic.scrollHeight;
      });
      await bekleKosul(s, () => {
        const syf = document.querySelector('.sayfa[data-sayfa="ders"]');
        const cb = syf && syf.querySelector('.cubuk i');
        const ders = (E.veri.suffe || []).find((d) => d.id === 1);
        return syf && syf.classList.contains('okundu') &&
          cb && cb.style.transform === 'scaleX(1)' &&
          window.__ilerletYuzde === 100 && ders && ders.yuzde === 100;
      });
      return { dersId: 1, yuzde: 100 };
    });

    // 10. Neşret: yazmadan düğme kapalı, yazınca açık, gönderince akışın başında görünür
    await senaryo(10, 'Neşret akışı', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      await s.click('#alt [data-is="nesret"]');
      await bekleKosul(s, () => !!document.querySelector('#katman .nesir textarea') && !!document.querySelector('#katman .nesir .gonder'));

      const bosKapali = await s.evaluate(() => document.querySelector('#katman .nesir .gonder').disabled);
      dogrula(bosKapali === true, 'Metin yazmadan Neşret düğmesi kapalı olmalı');

      await s.type('#katman .nesir textarea', '   ');
      const boslukKapali = await s.evaluate(() => document.querySelector('#katman .nesir .gonder').disabled);
      dogrula(boslukKapali === true, 'Yalnızca boşluk varken Neşret düğmesi kapalı olmalı');

      const kelamMetni = 'Otomatik neşir kelamı #deneme';
      await s.evaluate(() => { document.querySelector('#katman .nesir textarea').value = ''; });
      await s.type('#katman .nesir textarea', kelamMetni);
      await bekleKosul(s, () => !document.querySelector('#katman .nesir .gonder').disabled);

      await s.click('#katman .nesir .gonder');
      await bekleKosul(s, (m) => document.querySelector('#katman').children.length === 0 &&
        E.ekran === 'sura' &&
        document.querySelector('#sura-liste .kelam') &&
        document.querySelector('#sura-liste .kelam').textContent.includes(m), 'Otomatik neşir kelamı');

      return 'akışın başında göründü';
    });

    // 11. Bildirimler: süzgeç, istek kabul, kapat
    await senaryo(11, 'Bildirimler süzgeç ve istek kabul', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      await s.click('#zil');
      await bekleKosul(s, () => document.querySelectorAll('#katman .bl-yaprak .bl-k').length >= 5);

      const tumSayi = await s.evaluate(() => document.querySelectorAll('#katman .bl-yaprak .bl-k').length);

      await s.click('#katman .bl-yaprak .bl-cip[data-suz="tasdik"]');
      await bekleKosul(s, () => document.querySelector('#katman .bl-yaprak .bl-cip[data-suz="tasdik"]').classList.contains('on') &&
        document.querySelectorAll('#katman .bl-yaprak .bl-k').length === 1);

      await s.click('#katman .bl-yaprak .bl-cip[data-suz="yoldas"]');
      await bekleKosul(s, () => document.querySelector('#katman .bl-yaprak .bl-cip[data-suz="yoldas"]').classList.contains('on') &&
        !!document.querySelector('#katman .bl-yaprak [data-istek="1"]'));

      await s.click('#katman .bl-yaprak [data-istek="1"]');
      await bekleKosul(s, () => !document.querySelector('#katman .bl-yaprak [data-istek="1"]') &&
        document.querySelectorAll('#katman .bl-yaprak .bl-pr').length >= 2);

      await s.click('#katman .bl-yaprak [data-is="katman-kapat"]');
      await bekleKosul(s, () => document.querySelector('#katman').children.length === 0 && E.katmanlar.length === 0);
      return { tumSayi, istekKabul: true };
    });

    // 12. Arama
    await senaryo(12, 'Arama', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      await s.click('#kabuk [data-is="ara"]');
      await bekleKosul(s, () => !!document.querySelector('.sayfa[data-sayfa="ara"] input') &&
        document.querySelectorAll('.sayfa[data-sayfa="ara"] .rv-satir').length >= 1);

      await s.type('.sayfa[data-sayfa="ara"] input', 'Python');
      await bekleKosul(s, () => Array.from(document.querySelectorAll('.sayfa[data-sayfa="ara"] .kelam'))
        .some((k) => k.textContent.includes('Python')));

      await s.evaluate(() => {
        const g = document.querySelector('.sayfa[data-sayfa="ara"] input');
        g.value = '';
        g.dispatchEvent(new Event('input'));
      });
      await s.type('.sayfa[data-sayfa="ara"] input', 'Zeynep');
      await bekleKosul(s, () => Array.from(document.querySelectorAll('.sayfa[data-sayfa="ara"] .kisi-satir'))
        .some((k) => k.textContent.includes('Zeynep')));

      await s.click('.sayfa[data-sayfa="ara"] [data-is="geri"]');
      await bekleKosul(s, () => document.querySelector('#sayfalar').children.length === 0);
      return 'revaçta + kelam + yoldaş araması';
    });

    // 13. Profil, nakış ya da kapak görünür, yoldaş profili aç ve geri dön
    await senaryo(13, 'Profil, nakış/kapak ve yoldaş profili', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      await s.click('#alt [data-is="sekme"][data-ekran="profil"]');
      await bekleKosul(s, () => E.ekran === 'profil' &&
        !!document.querySelector('#govde .kapak .ortu') &&
        document.querySelectorAll('#profil-alt .kelam').length >= 1);

      const kapakBilgi = await s.evaluate(() => {
        const ortu = document.querySelector('#govde .kapak .ortu');
        const nakis = ortu && ortu.querySelector('svg.nakis');
        const nr = nakis && nakis.getBoundingClientRect();
        const bg = ortu && getComputedStyle(ortu).backgroundImage;
        return {
          nakisGorunur: !!(nr && nr.width > 100 && nr.height > 50),
          kapakVar: !!(bg && bg !== 'none')
        };
      });
      dogrula(kapakBilgi.nakisGorunur || kapakBilgi.kapakVar, 'Profilde nakış veya kapak görünmüyor: ' + JSON.stringify(kapakBilgi));

      await s.click('#alt [data-is="sekme"][data-ekran="sura"]');
      await bekleKosul(s, () => !!document.querySelector('#sura-liste [data-kelam="k2"] [data-is="yoldas"]'));
      await s.click('#sura-liste [data-kelam="k2"] [data-is="yoldas"]');
      await bekleKosul(s, () => {
        const h3 = document.querySelector('.sayfa[data-sayfa="yoldas"] .profil-bas h3');
        return h3 && h3.textContent.includes('Mert Kaya') &&
          document.querySelectorAll('.sayfa[data-sayfa="yoldas"] .pa .kelam').length >= 1;
      });

      const yoldasKapak = await s.evaluate(() => {
        const ortu = document.querySelector('.sayfa[data-sayfa="yoldas"] .kapak .ortu');
        const nakis = ortu && ortu.querySelector('svg.nakis');
        const nr = nakis && nakis.getBoundingClientRect();
        const bg = ortu && getComputedStyle(ortu).backgroundImage;
        return !!(nr && nr.width > 100 && nr.height > 50) || !!(bg && bg !== 'none');
      });
      dogrula(yoldasKapak, 'Yoldaş profilinde nakış veya kapak görünmüyor');

      await s.click('.sayfa[data-sayfa="yoldas"] [data-is="geri"]');
      await bekleKosul(s, () => document.querySelector('#sayfalar').children.length === 0 && E.yigin.length === 0);
      return kapakBilgi;
    });

    // 14. Çekmece aç/kapat, Nizam, tema değişir ve yeniden yüklemede korunur
    await senaryo(14, 'Çekmece, Nizam ve tema kalıcılığı', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      const ilkTema = await s.evaluate(() => document.documentElement.getAttribute('data-tema'));
      dogrula(ilkTema === 'acik', 'Başlangıç teması acik olmalı: ' + ilkTema);

      // Çekmece aç ve perdeye dokunarak kapat
      await s.click('#kabuk [data-is="cekmece"]');
      await bekleKosul(s, () => !!document.querySelector('#cekmece-kok .cekmece'));
      await s.mouse.click(385, 445);
      await bekleKosul(s, () => document.querySelector('#cekmece-kok').children.length === 0);

      // Çekmece tekrar aç -> Nizam
      await s.click('#kabuk [data-is="cekmece"]');
      await bekleKosul(s, () => !!document.querySelector('#cekmece-kok [data-ekran="nizam"]'));
      await s.click('#cekmece-kok [data-ekran="nizam"]');
      await bekleKosul(s, () => document.querySelector('#cekmece-kok').children.length === 0 &&
        E.ekran === 'nizam' && !!document.querySelector('[data-is="ayar-fecr"]'));

      // Temayı koyu yap ve rengi çini yap
      await s.click('[data-is="ayar-fecr"]');
      await bekleKosul(s, () => document.documentElement.getAttribute('data-tema') === 'koyu' &&
        localStorage.getItem('erkam_fecr') === '0');

      await s.click('[data-is="ayar-renk"][data-renk="cini"]');
      await bekleKosul(s, () => document.documentElement.dataset.renk === 'cini' &&
        localStorage.getItem('erkam_renk') === 'cini');

      // Yeniden yüklemede korunur
      await s.reload({ waitUntil: 'domcontentloaded' });
      await bekleKosul(s, () => {
        const a = document.querySelector('#acilis');
        return a && a.hidden && document.querySelectorAll('#sura-liste .kelam').length >= 1;
      });
      const sonra = await s.evaluate(() => ({
        tema: document.documentElement.getAttribute('data-tema'),
        renk: document.documentElement.dataset.renk
      }));
      dogrula(sonra.tema === 'koyu' && sonra.renk === 'cini', 'Tema/renk yeniden yüklemede korunmadı: ' + JSON.stringify(sonra));
      return sonra;
    });

    // 15. Sol kenardan sürükleyerek geri (CDP), alt sayfayı tutamaçtan kapatma, Şûra'da aşağı çekerek yenileme
    await senaryo(15, 'Dokunma hareketleri (geri, tutamaç, yenile)', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      const cdp = await s.createCDPSession();

      // 15a: Sol kenardan sürükleyerek geri
      await s.click('#sura-liste [data-kelam="k1"] .metin[data-is="kelam-ac"]');
      await bekleKosul(s, () => !!document.querySelector('.sayfa[data-sayfa="kelam"] .kelam') &&
        !document.querySelector('.sayfa[data-sayfa="kelam"] .yukleniyor'));
      await animasyonBitsin(s, '.sayfa[data-sayfa="kelam"]');
      await dokunSurukle(cdp, 10, 320, 260, 324);
      await bekleKosul(s, () => E.yigin.length === 0 && document.querySelector('#sayfalar').children.length === 0);

      // 15b: Alt sayfayı tutamaçtan aşağı sürükleyip kapatma
      await s.click('#zil');
      await bekleKosul(s, () => !!document.querySelector('#katman .yaprak .tut') &&
        document.querySelectorAll('#katman .bl-k').length >= 1);
      await animasyonBitsin(s, '#katman .yaprak');
      const tut = await s.evaluate(() => {
        const r = document.querySelector('#katman .yaprak .tut').getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await dokunSurukle(cdp, tut.x, tut.y, tut.x, tut.y + 240);
      await bekleKosul(s, () => E.katmanlar.length === 0 && document.querySelector('#katman').children.length === 0);

      // 15c: Şûra'da aşağı çekerek yenileme
      await s.evaluate(() => {
        document.querySelector('#govde').scrollTop = 0;
        window.__yenileSayi = 0;
        const asil = E.rpc;
        E.rpc = function (ad, p) {
          if (ad === 'kelam_listesi' && p && p.p_kaynak === 'sura') window.__yenileSayi++;
          return asil.apply(this, arguments);
        };
      });
      await dokunSurukle(cdp, 205, 220, 205, 400);
      await bekleKosul(s, () => window.__yenileSayi >= 1 && !document.querySelector('.cek-isik'));
      const yenileSayi = await s.evaluate(() => window.__yenileSayi);
      await cdp.detach().catch(() => {});
      return { geri: true, tutamac: true, yenileRpc: yenileSayi };
    });

    // 16. Hızlı 5 kez sayfa aç/kapat sonrası #sayfalar ve #katman boş, window.handleBack() doğru değer döner
    await senaryo(16, 'Hızlı 5 aç/kapat ve handleBack', async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');

      for (let i = 0; i < 5; i++) {
        await s.evaluate((n) => {
          if (n % 3 === 0) E.kelamSayfa('k1');
          else if (n % 3 === 1) E.araSayfa('');
          else E.yoldasSayfa('mertkaya');
        }, i);
        await kisaBekle(40);
        const kapandi = await s.evaluate(() => window.handleBack());
        dogrula(kapandi === true, 'Sayfa açıkken handleBack() true dönmedi (tur ' + (i + 1) + ')');
        await kisaBekle(40);
      }

      // Katman da hızlı aç/kapat
      await s.evaluate(() => E.is.bildirimler());
      await kisaBekle(40);
      const katmanKapandi = await s.evaluate(() => window.handleBack());
      dogrula(katmanKapandi === true, 'Katman açıkken handleBack() true dönmedi');

      await bekleKosul(s, () => document.querySelector('#sayfalar').children.length === 0 &&
        document.querySelector('#katman').children.length === 0 &&
        E.yigin.length === 0 && E.katmanlar.length === 0);

      // handleBack dönüş doğrulamaları
      const b1 = await s.evaluate(() => window.handleBack());
      dogrula(b1 === false, 'Şûra üzerinde hiçbir şey açık değilken handleBack() false dönmeli');

      await s.click('#alt [data-is="sekme"][data-ekran="suffe"]');
      await bekleKosul(s, () => E.ekran === 'suffe');
      const b2 = await s.evaluate(() => ({ donus: window.handleBack(), ekran: E.ekran }));
      dogrula(b2.donus === true && b2.ekran === 'sura', 'Suffe ekranında handleBack() Şûra\'ya dönmeli: ' + JSON.stringify(b2));

      await s.click('#kabuk [data-is="cekmece"]');
      await bekleKosul(s, () => !!document.querySelector('#cekmece-kok .cekmece'));
      const b3 = await s.evaluate(() => ({ donus: window.handleBack(), cekmeceBos: document.querySelector('#cekmece-kok').children.length === 0 }));
      dogrula(b3.donus === true && b3.cekmeceBos, 'Çekmece açıkken handleBack() çekmeceyi kapatmalı');

      const b4 = await s.evaluate(() => window.handleBack());
      dogrula(b4 === false, 'Son durumda handleBack() false dönmeli');
      return '5x hızlı aç/kapat + handleBack doğrulandı';
    });

    // 17. prefers-reduced-motion ile açılış, sayfa ve tasdik yine çalışır
    await senaryo(17, 'Azaltılmış hareket (reduced-motion)', async (s) => {
      await s.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await acVeHazirla(s, DOSYA_URL, 'oturum');
      const az = await s.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
      dogrula(az === true, 'prefers-reduced-motion etkinleştirilemedi');

      // Sayfa aç/kapat
      await s.click('#sura-liste [data-kelam="k1"] .metin[data-is="kelam-ac"]');
      await bekleKosul(s, () => !!document.querySelector('.sayfa[data-sayfa="kelam"] .kelam') &&
        !document.querySelector('.sayfa[data-sayfa="kelam"] .yukleniyor'));
      await s.click('.sayfa[data-sayfa="kelam"] [data-is="geri"]');
      await bekleKosul(s, () => document.querySelector('#sayfalar').children.length === 0 && E.yigin.length === 0);

      // Tasdik aç/kapat
      const sec = '[data-kelam="k1"] [data-is="tasdik"]';
      const basSayi = await s.evaluate((q) => +document.querySelector(q + ' span').textContent, sec);
      await s.click(sec);
      await bekleKosul(s, (q, n) => {
        const b = document.querySelector(q);
        return b && !b.disabled && b.classList.contains('acik') && +b.querySelector('span').textContent === n &&
          !b.querySelector('.eski-sayi') && !b.querySelector('.yanki');
      }, sec, basSayi + 1);
      await s.click(sec);
      await bekleKosul(s, (q, n) => {
        const b = document.querySelector(q);
        return b && !b.disabled && !b.classList.contains('acik') && +b.querySelector('span').textContent === n;
      }, sec, basSayi);
      return 'açılış + sayfa + tasdik';
    });

    // 18. 360x640 ekranda hiçbir ana ekranda yatay taşma yok (scrollWidth <= clientWidth)
    await senaryo(18, '360x640 yatay taşma denetimi', { width: 360, height: 640 }, async (s) => {
      await acVeHazirla(s, DOSYA_URL, 'oturum');

      async function tasmaOlc(ad) {
        const olcum = await s.evaluate(() => {
          const kaplar = [
            ['html', document.documentElement],
            ['body', document.body],
            ['#uyg', document.querySelector('#uyg')],
            ['#govde', document.querySelector('#govde')]
          ];
          const tasanlar = [];
          for (const [etiket, el] of kaplar) {
            if (!el) continue;
            if (el.scrollWidth > el.clientWidth) {
              tasanlar.push(etiket + ' (' + el.scrollWidth + '>' + el.clientWidth + ')');
            }
          }
          let suclu = null;
          if (tasanlar.length) {
            const sinir = document.documentElement.clientWidth;
            const aday = Array.from(document.querySelectorAll('#govde *')).find((el) => {
              if (el.closest('.cipler')) return false;
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.right > sinir + 0.5;
            });
            if (aday) suclu = aday.tagName.toLowerCase() + (aday.className ? '.' + String(aday.className).trim().replace(/\s+/g, '.') : '');
          }
          return { tasanlar, suclu };
        });
        dogrula(olcum.tasanlar.length === 0, ad + ' ekranında yatay taşma: ' + olcum.tasanlar.join(', ') + (olcum.suclu ? ' [' + olcum.suclu + ']' : ''));
      }

      await tasmaOlc('Şûra');

      await s.click('#alt [data-is="sekme"][data-ekran="suffe"]');
      await bekleKosul(s, () => E.ekran === 'suffe' && document.querySelectorAll('#suffe-liste .ders').length >= 5);
      await tasmaOlc('Suffe');

      await s.click('#alt [data-is="sekme"][data-ekran="mesajlar"]');
      await bekleKosul(s, () => E.ekran === 'mesajlar' && document.querySelectorAll('#mesaj-liste .sohbet-satir').length >= 1);
      await tasmaOlc('Mesajlar');

      await s.click('#alt [data-is="sekme"][data-ekran="profil"]');
      await bekleKosul(s, () => E.ekran === 'profil' && document.querySelectorAll('#profil-alt .kelam').length >= 1);
      await tasmaOlc('Profil');

      await s.click('#kabuk [data-is="cekmece"]');
      await bekleKosul(s, () => !!document.querySelector('#cekmece-kok [data-ekran="nizam"]'));
      await s.click('#cekmece-kok [data-ekran="nizam"]');
      await bekleKosul(s, () => E.ekran === 'nizam' && !!document.querySelector('[data-is="ayar-fecr"]'));
      await tasmaOlc('Nizam');

      return ['Şûra', 'Suffe', 'Mesajlar', 'Profil', 'Nizam'];
    });
  } finally {
    await tarayici.close().catch(() => {});
    fs.rmSync(geciciKlasor, { recursive: true, force: true });
  }

  const gecen = rapor.senaryolar.filter((x) => x.tamam).length;
  const toplam = rapor.senaryolar.length;
  rapor.gecen = gecen;
  rapor.dusen = toplam - gecen;
  rapor.toplam = toplam;
  rapor.sure_ms = Date.now() - basZaman;
  rapor.ozet = gecen + '/' + toplam + ' senaryo geçti';

  fs.writeFileSync(path.join(RAPOR, 'rapor.json'), JSON.stringify(rapor, null, 2));
  console.log('\n' + rapor.ozet + ' (' + rapor.sure_ms + 'ms) -> ' + path.join(RAPOR, 'rapor.json'));
  process.exit(rapor.dusen === 0 ? 0 : 1);
})().catch((e) => {
  try { fs.rmSync(geciciKlasor, { recursive: true, force: true }); } catch (_) {}
  const raporYol = path.join(RAPOR, 'rapor.json');
  fs.writeFileSync(raporYol, JSON.stringify({ zaman: new Date().toISOString(), cokme: String((e && e.stack) || e) }, null, 2));
  console.error(e);
  process.exit(1);
});
