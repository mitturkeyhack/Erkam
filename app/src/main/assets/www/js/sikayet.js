// ERKAM — Şikâyet: iki adım. Önce sebep, sonra neyin gideceği ve isteğe bağlı açıklama. Kelam, hesap, sohbet ve oda mesajı ortak kullanır.
(function (E) {
  'use strict';
  var esc = E.esc, ikon = E.ikon;
  var SEBEP = ['Hakaret veya zorbalık', 'Nefret veya ayrımcılık', 'Müstehcen içerik', 'Tehdit veya şiddet', 'Dolandırıcılık', 'İstenmeyen reklam', 'Başka bir sebep'];
  var HESAP = ['Taklit hesap', 'Hakaret veya zorbalık', 'Nefret veya ayrımcılık', 'Müstehcen içerik', 'Dolandırıcılık veya reklam', '15 yaşından küçük', 'Başka bir sebep'];
  // s: { kisi, metin, hedef: { p_kelam | p_kisi | p_mesaj | p_oda_mesaj }, baslik: 'Kelamı' | 'Hesabı' | 'Mesajı', sessizsiz }
  E.sikayet = function (s) {
    var k = s.kisi || {}, liste = s.hedef.p_kisi ? HESAP : SEBEP, secim = null, not = '', sessiz = !s.sessizsiz && !!k.id, hesap = E.veri, suren = false;
    var p = E.katmanAc('<div class="sky"></div>', 'yaprak kisa'), kap = E.$('.sky', p);
    function adim1() {
      kap.innerHTML = '<div class="sky-b"><h3>Neden şikâyet ediyorsun?</h3><small>1 / 2</small></div><p>Şikâyet ettiğin kişi bunu bilmez.</p><div class="sky-l">' +
        liste.map(function (x, i) { return '<button data-s="' + i + '"><span>' + x + '</span>' + ikon('chevron-right') + '</button>'; }).join('') + '</div>';
    }
    function adim2() {
      kap.innerHTML = '<div class="sky-b"><button class="sky-g" data-geri aria-label="Geri">' + ikon('arrow-left') + '</button><h3>' + esc(secim) + '</h3><small>2 / 2</small></div>' +
        '<div class="sky-o">' + E.avatar(k) + '<div><b>' + esc(k.isim || 'Yoldaş') + '</b><span>' + esc(s.metin || '') + '</span></div></div>' +
        '<textarea class="girdi" rows="3" maxlength="300" placeholder="Açıklama (isteğe bağlı)" aria-label="Açıklama">' + esc(not) + '</textarea>' +
        (s.sessizsiz || !k.id ? '' : '<button class="sky-s" role="switch" aria-checked="' + sessiz + '">' + ikon('sessiz') + '<span>Bu yoldaşı sessize de al</span>' + E.$anahtar(sessiz) + '</button>') +
        '<button class="dolu sky-y">Yönetime bildir</button>';
      E.$('textarea', kap).oninput = function () { not = this.value; };
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && kap.animate) kap.animate([{ opacity: .3, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    function gonder(b) {
      suren = true; E.$('textarea', kap).readOnly = true; b.disabled = true; b.innerHTML = '<span class="cark kucuk"></span>';
      var is = Object.assign({ p_sebep: secim, p_not: not.trim() || null }, s.hedef);
      E.rpc('sikayet_et', is).catch(function (h) {
        // Eski sunucu yalnız kelamı ve sebebi tanır
        if (s.hedef.p_kelam && /PGRST202|schema cache/.test((h && h.code || '') + (h && h.message || ''))) return E.rpc('sikayet_et', { p_kelam: s.hedef.p_kelam, p_sebep: (secim + (not.trim() ? ': ' + not.trim() : '')).slice(0, 300) });
        throw h;
      }).then(function () {
        if (hesap !== E.veri) return;
        return sessiz ? E.rpc('engelle', { p_kisi: k.id, p_tur: 'sessiz' }).then(function () { return true; }, function () { return false; }) : null;
      }).then(function (oldu) {
        if (hesap !== E.veri) return;
        E.oldu(b, 'İletildi', function () { E.katmanimiKapat(b); if (oldu && E.meclisYenile && hesap === E.veri) E.meclisYenile(); });
      }).catch(function (h) { suren = false; E.$('textarea', kap).readOnly = false; b.disabled = false; b.textContent = 'Yönetime bildir'; E.tost(E.hataMetni(h), 'kotu'); });
    }
    kap.addEventListener('click', function (o) {
      var b = o.target.closest('button'); if (!b || b.disabled || suren) return;
      if (b.dataset.s) { secim = liste[+b.dataset.s]; E.dokun('hafif'); adim2(); }
      else if (b.hasAttribute('data-geri')) adim1();
      else if (b.classList.contains('sky-s')) { sessiz = !sessiz; b.setAttribute('aria-checked', sessiz); E.$('.anahtar', b).classList.toggle('acik', sessiz); E.dokun('hafif'); }
      else if (b.classList.contains('sky-y')) gonder(b);
    });
    adim1();
  };
})(window.E);
