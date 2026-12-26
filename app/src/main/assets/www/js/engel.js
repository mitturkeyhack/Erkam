// ERKAM — Engelleme ve sessize alma (Meclis huzuru)
(function () {
  'use strict';
  var E = window.E, esc = E.esc, ikon = E.ikon;

  function yenile() {
    try { E.kabukYenile(true); } catch (e) { /* önemsiz */ }
    var t = E.yigin[E.yigin.length - 1];
    if (t && t.yukle) t.yukle();
  }

  E.meclisYenile = yenile;

  // kisi: {id, isim, kunye}; durum: engel_durumu sonucu (yoksa sorulur); el: basılan üç nokta
  E.engelMenu = function (kisi, durum, el) {
    if (!kisi || !kisi.id || (E.ben && kisi.id === E.ben.id)) return;
    function ac(d) {
      function satir(is, simge, ad, ek, kirmizi) { return '<button role="menuitem" data-is="' + is + '" data-id="' + esc(kisi.id) + '" data-kisi="' + esc(kisi.id) + '"' + (ek || '') + (kirmizi ? ' class="kir"' : '') + '>' + ikon(simge) + '<span>' + ad + '</span></button>'; }
      E._engelKisi = kisi;
      E.acilirMenu(el, (d.ben === 'sessiz' ? satir('engel-kaldir', 'volume-high', 'Sessizden çıkar') : d.ben !== 'engel' ? satir('engel-yap', 'sessiz', 'Sessize al', ' data-tur="sessiz"') : '') +
        satir('kisi-sikayet', 'flag-outline', 'Şikâyet et') + '<i></i>' +
        (d.ben === 'engel' ? satir('engel-kaldir', 'account-lock-open-outline', 'Engeli kaldır') : satir('engel-yap', 'engel', 'Engelle', ' data-tur="engel"', true)));
    }
    if (durum) return ac(durum);
    E.rpc('engel_durumu', { p_kisi: kisi.id }).then(function (d) { ac(d || {}); }, function () { ac({}); });
  };
  E.is['kisi-sikayet'] = function () {
    var k = E._engelKisi, t = E.yigin[E.yigin.length - 1], d = t && t.profil && t.profil.engel; if (!k) return;
    E.katmanKapat();
    E.sikayet({ kisi: k, metin: k.biyografi || '@' + (k.kunye || ''), hedef: { p_kisi: k.id }, baslik: 'Hesabı', sessizsiz: !!(d && d.ben) });
  };

  E.is['engel-yap'] = function (el) {
    var id = el.getAttribute('data-kisi') || el.getAttribute('data-id'), tur = el.getAttribute('data-tur'), kisi = E._engelKisi || { id: id };
    var ad = kisi.isim || 'bu yoldaşı';
    function yap() {
      return E.rpc('engelle', { p_kisi: id, p_tur: tur }).then(function () {
        E.katmanimiKapat(el);
        E.dokun('basari');
        yenile();
      });
    }
    if (tur !== 'engel') return yap();
    E.katmanKapat();
    return E.sor(ad + ' engellensin mi?', 'Birbirinizin kelamlarını göremez, mesajlaşamaz ve aynı meclis odasına eklenemezsiniz. Varsa yoldaşlığınız sona erer. Engeli istediğin zaman Nizam › Meclis Huzuru bölümünden kaldırabilirsin.', 'Engelle', true).then(function (evet) { if (evet) return yap(); });
  };

  E.is['engel-kaldir'] = function (el) {
    var id = el.getAttribute('data-id');
    return E.rpc('engel_kaldir', { p_kisi: id }).then(function () {
      E.katmanimiKapat(el);
      E.dokun('basari');
      yenile();
    });
  };

  E.is['yoldas-menu'] = function (el) {
    var t = E.yigin[E.yigin.length - 1];
    if (t && t.profil) E.engelMenu(t.profil, t.profil.engel, el);
  };

  // ---------- Engellenenler ve sessize alınanlar ----------
  E.is['engeller-ac'] = function () {
    var tanim = {
      ad: 'engeller',
      html: E.sayfaBasligi('<div class="ad">Meclis Huzuru</div>') + '<div class="ic eng"><div class="yukleniyor"><div class="cark"></div></div></div>',
      kur: function (el) {
        var ic = E.$('.ic', el);
        function yukle() {
          return E.rpc('engellerim').then(function (l) {
            l = l || [];
            var bilgi = '<div class="eng-bilgi">' + ikon('shield-account-outline') + '<span><b>Sessize al:</b> kelamlarını ve bildirimlerini görmezsin, o bunu bilmez.<br><b>Engelle:</b> birbirinizi göremez, mesajlaşamazsınız.</span></div>';
            if (!l.length) { ic.innerHTML = bilgi + '<div class="bos-not">' + ikon('emoticon-happy-outline') + 'Kimseyi engellemedin ya da sessize almadın.</div>'; return; }
            ic.innerHTML = bilgi + ['engel', 'sessiz'].map(function (tur) {
              var g = l.filter(function (k) { return k.tur === tur; });
              if (!g.length) return '';
              return '<div class="bolum">' + (tur === 'engel' ? 'Engellenenler' : 'Sessize alınanlar') + ' (' + g.length + ')' + '</div><div class="grup">' + g.map(function (k) {
                return '<div class="satir eng-s">' + E.avatar(k) + '<span class="orta"><b>' + esc(k.isim) + '</b><span>@' + esc(k.kunye) + '</span></span>' +
                  '<button class="cerceve kucuk" data-is="engel-kaldir" data-id="' + esc(k.id) + '">' + (tur === 'engel' ? 'Engeli kaldır' : 'Sessizden çıkar') + '</button></div>';
              }).join('') + '</div>';
            }).join('');
          }, function (h) { ic.innerHTML = '<div class="bos-not">' + ikon('wifi-off') + esc(E.hataMetni(h)) + '</div>'; });
        }
        tanim.yukle = yukle;
        yukle();
      }
    };
    E.sayfaAc(tanim);
  };
})();
