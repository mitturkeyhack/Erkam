// ERKAM — Ulak: kelamı dışarıya (WhatsApp, Telegram, X...) görselli kartla paylaşma
(function () {
  'use strict';
  var E = window.E;

  // ---------- paylaşılacak yazı ----------
  E.ulakMetni = function (k) {
    var y = k.yazar || {};
    var icerik = (k.icerik || '').trim();
    if (icerik.length > 280) icerik = icerik.slice(0, 277).replace(/\s+\S*$/, '') + '…';
    var satir = [];
    satir.push('☪️ ERKAM\'da bir kelam');
    satir.push('');
    if (icerik) { satir.push('“' + icerik + '”'); satir.push(''); }
    else if (E.medyaListesi(k).length) { satir.push(E.medyaListesi(k)[0].tur === 'video' ? '🎬 Bir video nakşetti.' : '🖼️ Bir görsel nakşetti.'); satir.push(''); }
    satir.push('— ' + (y.isim || 'Bir yoldaş') + (y.kunye ? ' (@' + y.kunye + ')' : ''));
    if (k.muhurler && k.muhurler.length) satir.push(k.muhurler.map(function (m) { return '#' + m; }).join(' '));
    satir.push('');
    satir.push('🌙 Meclise sen de katıl. ERKAM\'ı Google Play\'den indir:');
    satir.push(E.PLAY_ADRES);
    return satir.join('\n');
  };

  // ---------- paylaşım kartı (görsel) ----------
  function resimAl(url) {
    return new Promise(function (coz) {
      if (!url) return coz(null);
      var i = new Image();
      i.crossOrigin = 'anonymous';
      i.onload = function () { coz(i); };
      i.onerror = function () { coz(null); };
      setTimeout(function () { coz(null); }, 6000);
      i.src = url;
    });
  }
  function satirlaraBol(x, metin, gen) {
    var cikti = [];
    metin.split('\n').forEach(function (p) {
      var kel = p.split(/\s+/), s = '';
      if (!p.trim()) { cikti.push(''); return; }
      kel.forEach(function (w) {
        var t = s ? s + ' ' + w : w;
        if (x.measureText(t).width > gen && s) { cikti.push(s); s = w; }
        else s = t;
        while (x.measureText(s).width > gen && s.length > 1) {   // tek uzun kelime
          var n = s.length; while (n > 1 && x.measureText(s.slice(0, n)).width > gen) n--;
          cikti.push(s.slice(0, n)); s = s.slice(n);
        }
      });
      cikti.push(s);
    });
    return cikti;
  }
  function yuvarlak(x, a, b, w, h, r) {
    x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }
  function hilal(x, cx, cy, boy, renk) {
    x.save(); x.translate(cx - boy / 2, cy - boy / 2); x.scale(boy / 24, boy / 24);
    x.fillStyle = renk; x.fill(new Path2D(window.IKON['star-crescent'])); x.restore();
  }

  E.ulakKarti = function (k, resimsiz) {
    var y = k.yazar || {}, W = 1080, P = 60, KP = 58, KW = W - P * 2, IW = KW - KP * 2;
    var F = 'Figtree,Roboto,sans-serif', B = 'Alexandria,Figtree,sans-serif';
    var m = E.medyaListesi(k)[0];
    var medyaUrl = resimsiz || !m ? null : E.gorselUrl(m.tur === 'video' ? m.kapak : m.yol);
    var yazi = document.fonts && document.fonts.load ? Promise.all(['500 60px Figtree', '700 60px Figtree', '700 60px Alexandria'].map(function (f) { return document.fonts.load(f, 'Aşğ'); })).catch(function () { /* sistem yazısı */ }) : null;
    return Promise.all([resimsiz ? null : resimAl(y.avatar_yol ? E.gorselUrl(y.avatar_yol) : null), resimAl(medyaUrl), yazi]).then(function (r) {
      var av = r[0], md = r[1];
      var c = document.createElement('canvas'), x = c.getContext('2d');
      var icerik = (k.icerik || '').trim(), n = icerik.length, boy = md ? 46 : n > 420 ? 44 : n > 220 ? 48 : n > 90 ? 58 : 66, ara = Math.round(boy * 1.46);
      if (n > 600) icerik = icerik.slice(0, 597) + '…';
      x.font = '500 ' + boy + 'px ' + F;
      var sat = icerik ? satirlaraBol(x, icerik, IW) : [];
      if (sat.length > 16) { sat = sat.slice(0, 16); sat[15] = sat[15].replace(/.{0,2}$/, '') + '…'; }
      var mh = md ? Math.min(620, Math.round(IW * md.height / md.width)) : 0;
      var muh = (k.muhurler || []).slice(0, 5), ust = 208, avB = 124;
      var kartH = KP + avB + (sat.length ? 40 + sat.length * ara : 0) + (mh ? mh + 36 : 0) + (muh.length ? 84 : 0) + KP - 6;
      var H = ust + kartH + 150;
      c.width = W; c.height = H;
      var g = x.createLinearGradient(0, 0, W * .55, H);
      g.addColorStop(0, '#0B2A33'); g.addColorStop(1, '#0A4A5C');
      x.fillStyle = g; x.fillRect(0, 0, W, H); x.textBaseline = 'middle';
      hilal(x, P + 44, 108, 84, '#7CD3EA');
      x.fillStyle = '#fff'; x.font = '700 58px ' + B; x.fillText('ERKAM', P + 108, 111);
      yuvarlak(x, P, ust, KW, kartH, 62); x.fillStyle = '#fff'; x.fill();
      var sx = P + KP, sy = ust + KP, r2 = avB / 2;
      x.save(); x.beginPath(); x.arc(sx + r2, sy + r2, r2, 0, Math.PI * 2); x.closePath();
      if (av) { var ao = Math.max(avB / av.width, avB / av.height); x.clip(); x.drawImage(av, sx + r2 - av.width * ao / 2, sy + r2 - av.height * ao / 2, av.width * ao, av.height * ao); }
      else { x.fillStyle = '#0B6C86'; x.fill(); x.fillStyle = '#fff'; x.font = '700 54px ' + F; x.textAlign = 'center'; x.fillText((y.isim || 'Y').charAt(0).toLocaleUpperCase('tr'), sx + r2, sy + r2 + 3); x.textAlign = 'left'; }
      x.restore();
      var rozet = y.rol === 'yonetim' || y.onayli, ad = y.isim || 'Yoldaş', enAd = IW - avB - 32 - (rozet ? 58 : 0);
      x.fillStyle = '#0A2029'; x.font = '700 48px ' + F;
      while (x.measureText(ad).width > enAd && ad.length > 2) ad = ad.replace(/…$/, '').slice(0, -1) + '…';
      x.fillText(ad, sx + avB + 32, sy + 36);
      if (rozet) E.rozetCanvas(x, sx + avB + 32 + x.measureText(ad).width + 12, sy + 14, 44);
      x.fillStyle = '#4F6973'; x.font = '500 42px ' + F; x.fillText('@' + (y.kunye || ''), sx + avB + 32, sy + 92);
      var ty = sy + avB;
      x.fillStyle = '#0A2029'; x.font = '500 ' + boy + 'px ' + F;
      if (sat.length) { ty += 40; sat.forEach(function (s, i) { x.fillText(s, sx, ty + ara / 2 + i * ara); }); ty += sat.length * ara; }
      if (md) {
        ty += 36;
        x.save(); yuvarlak(x, sx, ty, IW, mh, 34); x.clip();
        var o = Math.max(IW / md.width, mh / md.height), dw = md.width * o, dh = md.height * o;
        x.drawImage(md, sx + (IW - dw) / 2, ty + (mh - dh) / 2, dw, dh); x.restore();
        if (m.tur === 'video') {
          x.fillStyle = 'rgba(7,21,28,.62)'; x.beginPath(); x.arc(sx + IW / 2, ty + mh / 2, 62, 0, Math.PI * 2); x.fill();
          x.fillStyle = '#fff'; x.beginPath(); x.moveTo(sx + IW / 2 - 20, ty + mh / 2 - 32); x.lineTo(sx + IW / 2 + 34, ty + mh / 2); x.lineTo(sx + IW / 2 - 20, ty + mh / 2 + 32); x.fill();
        }
        ty += mh;
      }
      if (muh.length) {
        ty += 56; var mx = sx; x.font = '600 40px ' + F; x.fillStyle = '#0B6C86';
        muh.forEach(function (t) { var w = x.measureText('#' + t).width; if (mx + w > sx + IW) return; x.fillText('#' + t, mx, ty); mx += w + 22; });
      }
      var ay = ust + kartH + 74;
      x.font = '500 40px ' + F; x.fillStyle = '#B3CBD4'; x.fillText('Yoldaş meclisi', P + 6, ay);
      x.font = '600 40px ' + F; x.fillStyle = '#fff'; x.textAlign = 'right'; x.fillText('Google Play\'de: ERKAM', W - P - 6, ay); x.textAlign = 'left';
      return c.toDataURL('image/jpeg', 0.92);
    }).catch(function (h) {
      if (!resimsiz) return E.ulakKarti(k, true);   // resimler tuvali kirlettiyse resimsiz dene
      throw h;
    });
  };

  // ---------- Ulak düğmesi ----------
  E.is.ulak = function (el) {
    var k = E._kelamVeri[el.getAttribute('data-id')];
    if (!k) return;
    var metin = E.ulakMetni(k);
    el.disabled = true; el.classList.add('ulak-gidiyor');
    E.dokun('hafif');
    return E.ulakKarti(k).then(function (resim) { return resim; }, function () { return null; }).then(function (resim) {
      el.disabled = false; el.classList.remove('ulak-gidiyor');
      if (window.Android && Android.paylas) {
        Android.paylas(metin, resim ? resim.split(',')[1] : '');
        return;
      }
      // tarayıcı: Web Share ya da panoya kopyala
      if (navigator.share) return navigator.share({ text: metin }).catch(function () {});
      if (navigator.clipboard) return navigator.clipboard.writeText(metin).then(function () { E.tost('Ulak hazır: metin panoya kopyalandı.', 'iyi'); });
    });
  };
})();
