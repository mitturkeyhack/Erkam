// ERKAM — sohbet: birebir mesajlaşma, fotoğraf, emoji, çıkartma, GIF ve sesli GIF.
// Fotoğraf 'sohbet' kovasında durur, yalnız iki taraf (ya da oda) okur. GIF'ler KLIPY aramasından gelir, bizde saklanmaz; telefondan video gönderilmez.
// Çıkartmalar dosya değildir, burada çizilir ve sessizdir. Sesli GIF de dokunana kadar sessiz oynar.
(function (E) {
  'use strict';
  var esc = E.esc, ikon = E.ikon, P = Math.PI, az = matchMedia('(prefers-reduced-motion: reduce)');
  E.GIF_MB = 8; E.FOTO_YAZI = '📷 Fotoğraf';

  // ---------- emoji ----------
  var EMOJI = [
    ['emoticon-outline', 'Yüzler', '😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😋 😛 😜 🤪 🤨 🧐 🤓 😎 🥳 😏 😒 😞 😔 😟 😕 🙁 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤯 😳 🥵 🥶 😱 😨 😰 😥 🤗 🤔 🤭 🫡 🤫 😶 😐 😑 😬 🙄 😯 😲 🥱 😴 🤤 😵 🤐 🤢 🤧 😷 🤒 🤕 🤠 🤖 👻 💀'],
    ['hand-wave-outline', 'Eller ve kişiler', '👋 🤚 ✋ 👌 🤌 🤏 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🤝 🙏 💪 🧠 👀 👨‍💻 👩‍💻 🧑‍🎓 🧕 👳 🧔 👨‍👩‍👧 🏃 🧎'],
    ['heart-outline', 'Kalpler ve işaretler', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❤️‍🔥 💖 💗 💓 💞 💕 💯 ✨ ⭐ 🌟 💫 🔥 💥 ⚡ ✅ ❌ ❗ ❓ ‼️ ⚠️ 🔔 🔕 ➕ ➖ ♾️ 🆕 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪'],
    ['leaf', 'Doğa', '🌙 ☪️ 🕌 🕋 📿 ☀️ 🌤️ ⛅ 🌧️ ⛈️ ❄️ 🌈 🌊 🌍 🌸 🌹 🌷 🌻 🌿 🍀 🌳 🌲 🍁 🍂 🐑 🐏 🐄 🐓 🐈 🐕 🐎 🦅 🕊️ 🐝 🦋 🐢 🐟 🦁 🐺 🦉'],
    ['food-apple-outline', 'Yiyecek', '☕ 🍵 🫖 🥛 🧃 💧 🍞 🥖 🥯 🧀 🥚 🍳 🥗 🍲 🍚 🍖 🍗 🥩 🌮 🍕 🍔 🍟 🍎 🍐 🍊 🍋 🍉 🍇 🍓 🍒 🍑 🥝 🍅 🥕 🌽 🧄 🧅 🍯 🍪 🍰 🎂 🍫 🍬'],
    ['car-outline', 'Eşya ve yolculuk', '💻 🖥️ 📱 ⌨️ 🖱️ 💾 🔌 🔋 📡 🛰️ 🔒 🔓 🔑 🛡️ 🕵️ 🐛 📚 📖 📝 ✏️ 📌 📎 📅 ⏰ ⌛ 🎧 🎤 🎵 📷 🎥 🎁 🏆 🥇 ⚽ 🏀 🎯 🎮 🚗 🚌 🚜 🚲 🏍️ ✈️ 🚀 🏠 🏫 🏥 🧭 💡 🔧 💰 🧪 🩺 💊 🇹🇷 🇦🇿 🇵🇸 🇧🇦 🇰🇿 🇺🇿 🇹🇲 🇰🇬']
  ];
  function parcala(m) { return window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter('tr', { granularity: 'grapheme' }).segment(m), function (x) { return x.segment; }) : Array.from(m); }
  // Eski Android'de olmayan emojiler kutu ya da iki ayrı resim görünür; onları listeye koyma
  var olc;
  function destek(e) {
    if (!/[🫡🤌🫶🫖🧃🧄🧅🧎🥱🤎🤍]|❤️‍🔥/u.test(e)) return true;
    olc = olc || document.createElement('canvas').getContext('2d', { willReadFrequently: true }); if (e === '🤍') e = '🤎';
    olc.canvas.width = 60; olc.canvas.height = 44; olc.font = '28px sans-serif'; olc.textBaseline = 'top';
    if (olc.measureText(e).width > olc.measureText('😀').width * 1.4) return false;
    olc.fillText(e, 0, 5); var d = olc.getImageData(0, 0, 60, 44).data;
    for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 60 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 30) return true;
    return false;
  }
  function yalnizEmoji(m) { m = String(m == null ? "" : m); return m.length < 40 && /^[\p{Extended_Pictographic}\p{Emoji_Component}\s]+$/u.test(m) && !/[0-9#*]/.test(m) && parcala(m.replace(/\s/g, '')).length <= 3; }
  function yerel(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('erkam_' + k) || 'null'); localStorage.setItem('erkam_' + k, JSON.stringify(v)); } catch (e) { /* depo kapalı */ } return null; }

  // ---------- çıkartmalar ----------
  var KOYU = '#06231B', ACIK = '#DDF5EB', YESIL = '#2BC493', KANDIL = '#F0AE4B', AYY = null;
  function n(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
  function yu(q) { return q * q * (3 - 2 * q); }
  function ge(q) { return q <= 0 ? 0 : 1 + 2.7 * Math.pow(q - 1, 3) + 1.7 * Math.pow(q - 1, 2); }
  function rs(i) { var x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); }
  function top(c, x, y, r, f, a) { c.globalAlpha = a === undefined ? 1 : a; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 2 * P); c.fillStyle = f; c.fill(); c.globalAlpha = 1; }
  function yz(c, m, x, y, b, r) { c.font = '800 ' + b + 'px Alexandria,sans-serif'; c.fillStyle = r || ACIK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m, x, y); }
  function ay(c, x, y, b, r, r2) {
    if (!AYY) { var d = window.IKON['star-crescent'].match(/^(M[^M]+Z)\s*(M[^M]+)$/); AYY = [new Path2D(d[1]), new Path2D(d[2])]; }
    c.save(); c.translate(x - b / 2, y - b / 2); c.scale(b / 24, b / 24); c.fillStyle = r || ACIK; c.fill(AYY[0]); c.fillStyle = r2 || KANDIL; c.fill(AYY[1]); c.restore();
  }
  function harf(c, m, y, b, f) {            // satırı harf harf çizer: f(sıra) -> [renk, y kayması, ölçek]
    c.font = '800 ' + b + 'px Alexandria,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
    var x = 100 - c.measureText(m).width / 2, i = 0;
    Array.from(m).forEach(function (h) { var g = c.measureText(h).width, k = f(i++); c.save(); c.translate(x + g / 2, y + (k[1] || 0)); c.scale(k[2] || 1, k[2] || 1); c.fillStyle = k[0]; c.fillText(h, -g / 2, 0); c.restore(); x += g; });
  }
  var CIK = {
    selam: { ad: 'Selamün aleyküm', e: '🌙',
      ciz: function (c, t) { var a = Math.sin(t * 2.6) * .22 * Math.exp(-t * .25); c.save(); c.translate(100, 12); c.rotate(a); c.strokeStyle = '#5E8F80'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 34); c.stroke(); top(c, 0, 66, 42, KANDIL, .10); ay(c, 0, 66, 64); c.restore();
        ['Selamün', 'aleyküm'].forEach(function (m, s) { harf(c, m, 130 + s * 32, 29, function (i) { var q = n(t, .15 + s * .4 + i * .055, .3 + s * .4 + i * .055); return [q ? s ? KANDIL : ACIK : '#2B4B41', 0, 1 + .22 * Math.sin(q * P)]; }); }); } },
    aleykum: { ad: 'Aleyküm selam', e: '🤝',
      ciz: function (c, t) { var q = ge(n(t, .1, .55)), i; for (i = 0; i < 12; i++) { var a = i * P / 6 + t * .3, r = 34 + 16 * yu(n(t, .3, .7)); c.strokeStyle = i % 2 ? YESIL : KANDIL; c.lineWidth = 3; c.lineCap = 'round'; c.globalAlpha = n(t, .3, .6); c.beginPath(); c.moveTo(100 + r * Math.cos(a), 62 + r * Math.sin(a)); c.lineTo(100 + (r + 8) * Math.cos(a), 62 + (r + 8) * Math.sin(a)); c.stroke(); } c.globalAlpha = 1; ay(c, 100, 62, 56 * q);
        ['Aleyküm', 'selam'].forEach(function (m, s) { harf(c, m, 132 + s * 32, 29, function (i) { return [s ? KANDIL : ACIK, -5 * Math.max(0, Math.sin(t * 5 - i * .5 - s)), 1]; }); }); } },
    eyvallah: { ad: 'Eyvallah', e: '💚',
      ciz: function (c, t) { var f = t % .95, k = 1 + .16 * Math.exp(-f * 9) + .12 * Math.exp(-Math.abs(f - .28) * 14), h = n(f, 0, .8); c.save(); c.translate(100, 82); c.strokeStyle = YESIL; c.lineWidth = 3; c.globalAlpha = .7 * (1 - h); c.beginPath(); c.arc(0, 0, 40 + 34 * h, 0, 2 * P); c.stroke(); c.globalAlpha = 1; c.scale(k, k); c.beginPath(); c.moveTo(0, 38); c.bezierCurveTo(-62, -4, -40, -48, 0, -18); c.bezierCurveTo(40, -48, 62, -4, 0, 38); c.fillStyle = YESIL; c.fill(); ay(c, 0, -2, 30, KOYU, KOYU); c.restore(); yz(c, 'Eyvallah', 100, 156, 33); } },
    masallah: { ad: 'Maşallah', e: '✨',
      ciz: function (c, t) { for (var s = 0; s < 3; s++) { var b = .1 + s * .55, q = n(t, b, b + 1), x = [62, 140, 100][s], y = [58, 50, 72][s]; if (q > 0 && q < 1) for (var i = 0; i < 16; i++) { var a = i * P / 8 + s, r = 48 * (1 - Math.pow(1 - q, 3)); top(c, x + r * Math.cos(a), y + r * Math.sin(a) + 14 * q * q, 3.4 * (1 - q) + .6, [KANDIL, YESIL, ACIK][(i + s) % 3], 1 - q * q); } } harf(c, 'Maşallah', 134, 36, function (i) { var q = n(t, .1 + i * .06, .45 + i * .06); return [i % 2 ? KANDIL : ACIK, (1 - ge(q)) * 26, Math.max(.01, ge(q))]; }); c.strokeStyle = KANDIL; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); var u = yu(n(t, .7, 1.2)); c.moveTo(100 - 56 * u, 164); c.lineTo(100 + 56 * u, 164); if (u) c.stroke(); } },
    tasdik: { ad: 'Tasdik', e: '✅',
      ciz: function (c, t) { var v = .42, q = n(t, .05, v), k = t < v ? 0 : Math.exp(-(t - v) * 8), b = t < v ? 1 + 2.2 * (1 - q * q * q) : 1 + .08 * k; c.save(); c.translate(100 + k * 4 * Math.sin(t * 80), 100 + k * 4); c.rotate(-.12); c.globalAlpha = t < v ? q : 1; if (t >= v) { c.strokeStyle = KANDIL; c.lineWidth = 3; c.globalAlpha = .8 * (1 - n(t, v, v + .6)); c.beginPath(); c.arc(0, 0, 66 + 30 * n(t, v, v + .6), 0, 2 * P); c.stroke(); c.globalAlpha = 1; } c.scale(b, b); c.beginPath(); for (var i = 0; i <= 60; i++) { var a = i / 60 * 2 * P, r = 70 + 2.6 * Math.sin(a * 7 + 1) + 1.8 * Math.sin(a * 11); c[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } c.fillStyle = '#D8912F'; c.fill(); top(c, 0, 0, 56, '#C27C1F', c.globalAlpha); ay(c, 0, -16, 48, '#4A2A06', '#4A2A06'); yz(c, 'TASDİK', 0, 27, 21, '#4A2A06'); c.restore(); } },
    cay: { ad: 'Çay hazır', e: '☕',
      ciz: function (c, t) { c.strokeStyle = ACIK; c.lineCap = 'round'; for (var i = 0; i < 3; i++) { c.beginPath(); c.lineWidth = 3; for (var y = 0; y <= 30; y += 3) { var x = 84 + i * 16 + 4 * Math.sin(y * .22 + t * 3.4 + i); c[y ? 'lineTo' : 'moveTo'](x, 42 - y); } c.globalAlpha = .28 + .2 * Math.sin(t * 2 + i); c.stroke(); } c.globalAlpha = 1;
        c.beginPath(); c.moveTo(72, 50); c.bezierCurveTo(74, 76, 88, 82, 86, 96); c.bezierCurveTo(84, 110, 72, 114, 76, 130); c.lineTo(124, 130); c.bezierCurveTo(128, 114, 116, 110, 114, 96); c.bezierCurveTo(112, 82, 126, 76, 128, 50); c.closePath(); c.fillStyle = 'rgba(221,245,235,.16)'; c.fill(); c.save(); c.clip(); c.fillStyle = '#B5401C'; c.fillRect(60, 62 + Math.sin(t * 3) * 1.2, 80, 80); c.fillStyle = 'rgba(255,190,110,.25)'; c.fillRect(80, 50, 8, 90); c.restore(); c.strokeStyle = ACIK; c.lineWidth = 2.4; c.stroke();
        c.beginPath(); c.ellipse(100, 136, 46, 7, 0, 0, 2 * P); c.fillStyle = KANDIL; c.fill(); var k = Math.sin(t * 13) * 7 * (1 - n(t, 1, 1.3)); c.beginPath(); c.moveTo(104 + k, 100); c.lineTo(118 + k * .4, 30); c.lineWidth = 3; c.strokeStyle = '#9FBFB3'; c.stroke(); yz(c, 'Çay hazır', 100, 168, 30); } },
    cuma: { ad: 'Hayırlı cumalar', e: '🕌',
      ciz: function (c, t) { var g = yu(n(t, .1, 1.3)), r = c.createRadialGradient(100, 112, 0, 100, 112, 30 + 74 * g); r.addColorStop(0, '#FFE9BE'); r.addColorStop(.4, 'rgba(240,174,75,.75)'); r.addColorStop(1, 'rgba(240,174,75,0)'); c.fillStyle = r; c.fillRect(4, 8, 192, 108); c.fillStyle = '#0B4232'; c.beginPath(); c.moveTo(0, 116); c.lineTo(60, 116); c.lineTo(60, 110); c.ellipse(100, 110, 36, 42, 0, P, 0); c.lineTo(140, 116); c.lineTo(200, 116); c.lineTo(200, 124); c.lineTo(0, 124); c.fill(); [34, 166].forEach(function (x) { c.fillRect(x - 5, 52, 10, 70); c.beginPath(); c.moveTo(x - 7, 54); c.lineTo(x, 22); c.lineTo(x + 7, 54); c.fill(); c.fillRect(x - 9, 74, 18, 4); }); ay(c, 100, 56, 16, KANDIL); for (var i = -2; i < 3; i++) top(c, 100 + i * 12, 113, 2.2, '#FFE2AE', n(t, .5 + Math.abs(i) * .12, .7 + Math.abs(i) * .12)); harf(c, 'Hayırlı', 146, 27, function () { return [ACIK]; }); harf(c, 'cumalar', 175, 27, function () { return [KANDIL]; }); } },
    gece: { ad: 'Hayırlı geceler', e: '😴',
      ciz: function (c, t) { for (var i = 0; i < 22; i++) top(c, 16 + rs(i) * 168, 14 + rs(i + 40) * 96, .8 + rs(i + 9) * 1.4, ACIK, .2 + .7 * Math.abs(Math.sin(t * 1.4 + i))); var y = 66 + 4 * Math.sin(t * 1.6); top(c, 94, y, 46, ACIK, .07); ay(c, 96, y, 66); ['z', 'z', 'Z'].forEach(function (h, i) { var q = (t * .5 + i * .33) % 1; c.globalAlpha = Math.sin(q * P); yz(c, h, 142 + q * 18, 62 - q * 42, 12 + q * 12, YESIL); }); c.globalAlpha = 1; harf(c, 'Hayırlı', 134, 28, function () { return [ACIK]; }); harf(c, 'geceler', 165, 28, function () { return [YESIL]; }); } },
    gunaydin: { ad: 'Günaydın', e: '☀️',
      ciz: function (c, t) { var q = yu(n(t, .1, 1.3)), y = 128 - 62 * q, i; c.fillStyle = 'rgba(240,174,75,' + .16 * q + ')'; c.fillRect(0, 0, 200, 200); c.save(); c.beginPath(); c.rect(0, 0, 200, 116); c.clip(); c.lineCap = 'round'; c.strokeStyle = KANDIL; c.lineWidth = 5; for (i = 0; i < 12; i++) { var a = i * P / 6 + t * .4, r = 42 + 3 * Math.sin(t * 4 + i); c.beginPath(); c.moveTo(100 + r * Math.cos(a), y + r * Math.sin(a)); c.lineTo(100 + (r + 13) * Math.cos(a), y + (r + 13) * Math.sin(a)); c.stroke(); } top(c, 100, y, 33, '#FFD98A'); c.restore(); c.fillStyle = '#0F5A45'; c.beginPath(); c.moveTo(0, 122); c.quadraticCurveTo(60, 98, 112, 116); c.quadraticCurveTo(160, 100, 200, 118); c.lineTo(200, 132); c.lineTo(0, 132); c.fill(); c.fillStyle = KOYU; c.fillRect(0, 130, 200, 70); harf(c, 'Günaydın', 158, 33, function (i) { return [ACIK, -6 * Math.max(0, Math.sin(t * 5 - i * .55)), 1]; }); } },
    razi: { ad: 'Allah razı olsun', e: '🤲',
      ciz: function (c, t) { for (var i = 0; i < 26; i++) { var q = (rs(i) + t * (.12 + .1 * rs(i + 3))) % 1; top(c, 14 + rs(i + 60) * 172 + 5 * Math.sin(t * 2 + i), 196 - q * 190, 1.2 + 1.8 * rs(i + 20), i % 3 ? KANDIL : YESIL, Math.sin(q * P) * .75); } ['Allah', 'razı', 'olsun'].forEach(function (m, s) { harf(c, m, 58 + s * 43, 39, function () { var q = n(t, .1 + s * .28, .5 + s * .28); return [s === 1 ? KANDIL : ACIK, 0, Math.max(.01, ge(q))]; }); }); } },
    yolda: { ad: 'Yoldayım', e: '🚗',
      ciz: function (c, t) { var z = Math.sin(t * 22) * 1.1, i; for (i = 0; i < 9; i++) top(c, 200 - ((rs(i) * 200 + t * 14) % 210), 18 + rs(i + 8) * 40, 1.3, ACIK, .6); c.fillStyle = '#0C4A3A'; c.beginPath(); c.moveTo(0, 122); for (i = 0; i <= 20; i++) c.lineTo(i * 10, 92 - 10 * Math.sin((i * 10 + t * 40) / 26)); c.lineTo(200, 122); c.fill(); c.fillStyle = '#17392E'; c.fillRect(0, 118, 200, 16); c.fillStyle = KANDIL; for (i = 0; i < 6; i++) c.fillRect((((i * 40 - t * 150) % 240) + 240) % 240 - 30, 125, 20, 2.6);
        c.save(); c.translate(100 + 3 * Math.sin(t * 1.5), 92 + z); c.fillStyle = YESIL; c.beginPath(); c.moveTo(-52, 24); c.lineTo(-52, 6); c.quadraticCurveTo(-50, -2, -34, -4); c.lineTo(-22, -24); c.lineTo(18, -24); c.lineTo(34, -4); c.quadraticCurveTo(54, -2, 54, 10); c.lineTo(54, 24); c.closePath(); c.fill(); c.fillStyle = '#CFF3E4'; c.beginPath(); c.moveTo(-24, -4); c.lineTo(-17, -18); c.lineTo(-3, -18); c.lineTo(-3, -4); c.fill(); c.beginPath(); c.moveTo(3, -4); c.lineTo(3, -18); c.lineTo(15, -18); c.lineTo(25, -4); c.fill(); top(c, 51, 8, 4, '#FFE2AE'); c.fillStyle = 'rgba(255,226,174,.28)'; c.beginPath(); c.moveTo(54, 5); c.lineTo(110, -4); c.lineTo(110, 26); c.lineTo(54, 12); c.fill();
        [-29, 31].forEach(function (x) { top(c, x, 25 - z, 12, '#0A1512'); top(c, x, 25 - z, 5.5, ACIK); c.strokeStyle = '#0A1512'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 5 * Math.cos(t * 12), 25 - z + 5 * Math.sin(t * 12)); c.lineTo(x - 5 * Math.cos(t * 12), 25 - z - 5 * Math.sin(t * 12)); c.stroke(); }); c.restore(); yz(c, 'Yoldayım', 100, 162, 33); } },
    koyun: { ad: 'Meee', e: '🐑',
      ciz: function (c, t) { var m = t > .15 && t < 1.15 ? .55 + .45 * Math.sin(t * 53) : 0, zp = Math.abs(Math.sin(t * P / .8)), ez = 1 - .1 * Math.max(0, 1 - zp * 4); c.fillStyle = '#0F5A45'; c.beginPath(); c.ellipse(100, 148, 120, 26, 0, 0, 2 * P); c.fill(); c.fillStyle = 'rgba(2,12,9,.4)'; c.beginPath(); c.ellipse(108, 140, 46 - zp * 8, 6, 0, 0, 2 * P); c.fill(); c.save(); c.translate(108, 118 - zp * 18); c.scale(.8 / ez, .8 * ez); c.translate(0, -30); c.strokeStyle = '#2B2622'; c.lineWidth = 9; c.lineCap = 'round'; [[-34, -6], [-14, 2], [16, -2], [36, 6]].forEach(function (q) { c.beginPath(); c.moveTo(q[0], 30); c.lineTo(q[0] + q[1] * zp, 54); c.stroke(); });
        [[-40, 4, 24], [-22, -16, 26], [4, -22, 27], [30, -12, 25], [42, 8, 23], [20, 22, 26], [-10, 26, 27], [-34, 20, 23], [0, 2, 36]].forEach(function (q) { top(c, q[0], q[1], q[2], '#F6F1E6'); }); c.translate(-58, -10); c.rotate(-.08 + m * .12); c.fillStyle = '#2B2622'; [[0, 0, 19, 24, .25], [20, -10, 13, 6, .5 + zp * .6], [-16, -13, 11, 5, -.6 - zp * .5]].forEach(function (q) { c.beginPath(); c.ellipse(q[0], q[1], q[2], q[3], q[4], 0, 2 * P); c.fill(); }); top(c, 4, -22, 12, '#F6F1E6'); top(c, -6, -20, 10, '#F6F1E6'); [-7, 7].forEach(function (x) { top(c, x, -3, 5, '#fff'); top(c, x - 1, -3, 2.4, '#111'); }); c.fillStyle = '#D8737F'; c.beginPath(); c.ellipse(-2, 13, 6, 1.5 + 7 * m, 0, 0, 2 * P); c.fill(); c.restore(); harf(c, 'Meee', 174, 32, function (i) { return [KANDIL, m * 3 * Math.sin(t * 40 + i), 1 + .12 * m]; }); } }
  };
  E.CIKARTMA = CIK;
  // Yalnız kendi çıkartmalarımız: 'constructor' gibi bir ad nesnenin hazır özelliğine denk gelip çizimi çökertirdi
  function cikVar(k) { return Object.prototype.hasOwnProperty.call(CIK, k); }
  var oynayan = new Set(), donuyor = false;
  function kare(o, t) {
    var c = o.c.getContext('2d'), w = Math.round((o.c.clientWidth || 150) * Math.min(2, devicePixelRatio || 1)); if (o.c.width !== w) o.c.width = o.c.height = w;
    c.setTransform(w / 200, 0, 0, w / 200, 0, 0); c.clearRect(0, 0, 200, 200); c.globalAlpha = 1; c.save(); c.beginPath(); if (c.roundRect) c.roundRect(3, 3, 194, 194, 40); else c.rect(3, 3, 194, 194); c.fillStyle = KOYU; c.fill(); c.clip(); CIK[o.k].ciz(c, t); c.restore();
  }
  function dondur(z) {
    donuyor = false;
    oynayan.forEach(function (o) {
      if (!o.c.isConnected) { oynayan.delete(o); return; }
      if (!o.bas) o.bas = z; var t = (z - o.bas) / 1000;
      if (t > o.sure) { kare(o, 2.4); oynayan.delete(o); return; }
      kare(o, t % 3.2);
    });
    if (oynayan.size && !donuyor) { donuyor = true; requestAnimationFrame(dondur); }
  }
  function oynat(o, sure) { if (az.matches) { kare(o, 2.4); return; } o.bas = 0; o.sure = sure || 6.4; oynayan.add(o); if (!donuyor) { donuyor = true; requestAnimationFrame(dondur); } }
  var goz = window.IntersectionObserver && new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting && x.target._o) oynat(x.target._o); }); });
  E.cikartma = function (k) { var c = document.createElement('canvas'), o = { c: c, k: k }; c.className = 'cik-tuval'; c._o = o; setTimeout(function () { if (goz) goz.observe(c); else oynat(o); }, 0); return c; };

  // ---------- dosyalar ----------
  var bellek = new Map();
  E.dosyaAl = E.dosyaAl || function (yol) { return E.sb.storage.from('sohbet').download(yol).then(function (r) { if (r.error) throw r.error; return r.data; }); };
  function bellekSil(yol) { var p = bellek.get(yol); bellek.delete(yol); if (p) p.then(function (u) { URL.revokeObjectURL(u); }, function () {}); }
  function bellekKoy(yol, p) { bellek.set(yol, p); if (bellek.size > 40) bellekSil(bellek.keys().next().value); return p; }
  function dosya(yol) {
    if (/^(blob:|data:|https:\/\/static\.klipy\.com\/)/.test(yol)) return Promise.resolve(yol);
    return bellek.get(yol) || bellekKoy(yol, E.dosyaAl(yol).then(function (b) { return URL.createObjectURL(b); }, function (h) { bellek.delete(yol); throw h; }));
  }
  function sesli(v, ac) {
    if (ac) E.$$('video.sg').forEach(function (x) { if (x !== v && !x.muted) sesli(x, false); });
    v.muted = !ac; if (ac) { v.currentTime = 0; v.play().catch(function () {}); }
    v.parentNode.classList.toggle('acik', ac); var i = E.$('.sg-ses', v.parentNode); if (i) i.innerHTML = ikon(ac ? 'volume-high' : 'volume-off');
  }
  var vgoz = window.IntersectionObserver && new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) x.target.play().catch(function () {}); else { x.target.pause(); if (!x.target.muted) sesli(x.target, false); } }); }, { threshold: .4 });
  // Ekran dışındaki fotoğraf ve GIF inmez; yaklaşınca iner (mobil veri)
  var iner = window.IntersectionObserver && new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { iner.unobserve(x.target); x.target._indir(); } }); }, { rootMargin: '700px' });
  // Ek: {t:'cikartma',k} | {t:'foto'|'gif'|'sesgif', y:yol, g:en, u:boy}
  E.ekEl = function (ek) {
    var d = document.createElement('div'), kap = document.createElement('div');
    if (ek.t === 'cikartma') {
      if (!cikVar(ek.k)) return null;
      d.className = 'ek cik'; d.setAttribute('role', 'button'); d.setAttribute('aria-label', CIK[ek.k].ad + ', çıkartma'); var c = E.cikartma(ek.k); d.appendChild(c);
      d.onclick = function () { oynat(c._o, 3.2); }; d._cal = d.onclick; return d;
    }
    if (!/^(foto|gif|sesgif)$/.test(ek.t) || !ek.y) return null;
    var foto = ek.t === 'foto', g = Math.max(1, +ek.g || 1), u = Math.max(1, +ek.u || 1), o = Math.max(.6, Math.min(1.9, g / u));
    d.className = 'ek gif' + (foto ? ' foto' : ''); d.style.aspectRatio = o; d.style.width = Math.round(o >= 1 ? 250 : 250 * Math.max(.72, o)) + 'px'; kap.className = 'cark'; d.appendChild(kap);
    d._indir = function () {
      dosya(ek.y).then(function (url) {
        kap.remove();
        if (ek.t !== 'sesgif') {
          var r = new Image(); r.decoding = 'async'; r.alt = foto ? 'Fotoğraf' : 'GIF'; r.onerror = yok; r.src = url; d.appendChild(r);
          if (foto) { d.setAttribute('role', 'button'); d.setAttribute('aria-label', 'Fotoğraf, büyüt'); d.onclick = function () { E.resimAc(url, d); }; }
          return;
        }
        var v = document.createElement('video'); v.className = 'sg'; v.src = url; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; d.appendChild(v);
        d.insertAdjacentHTML('beforeend', '<span class="sg-ses">' + ikon('volume-off') + '</span>'); d.setAttribute('role', 'button'); d.setAttribute('aria-label', 'Sesli GIF, sesi aç ya da kapat');
        d.onclick = function () { sesli(v, v.muted); }; if (vgoz) vgoz.observe(v); else v.play().catch(function () {});
      }).catch(yok);
    };
    function yok() { d.replaceChildren(kap); kap.className = 'ek-yok'; kap.textContent = (foto ? 'Fotoğraf' : 'GIF') + ' yüklenemedi, dokun'; d.onclick = function (o) { o.stopPropagation(); d.replaceWith(E.ekEl(ek) || d); }; }
    if (iner) iner.observe(d); else d._indir();
    return d;
  };
  E.resimAc = function (url, kaynak) {
    var p = E.katmanAc('<button class="izle-x" data-is="katman-kapat" aria-label="Kapat">' + ikon('close') + '</button><img alt="Fotoğraf" src="' + esc(url) + '">', 'izle'); E.fotograf(p, kaynak, function () {});
  };
  // Balonun içi: ek, varsa fotoğrafın altındaki yazı, yoksa düz metin
  E.balonIci = function (b, m, ek, isim) {
    if (m.yanit) b.appendChild(E.yanitEl(m.yanit, isim));
    if (!ek) { E.metinKoy(b, m.icerik); return; } b.appendChild(ek);
    if (altYazi(m)) { var y = document.createElement('div'); y.className = 'ek-yazi'; E.metinKoy(y, m.icerik); b.appendChild(y); }
  };
  function altYazi(m) { return m.ek && m.ek.t === 'foto' && m.icerik !== E.FOTO_YAZI; }
  E.altYazi = altYazi;
  E.emojiler = function () { return EMOJI.map(function (k) { return [k[1], k[2].split(' ').filter(destek)]; }); };
  E.gifKaydet = function (ek) { var k = (E.yerel('gifler') || []).filter(function (x) { return x.y !== ek.y; }); k.unshift({ t: ek.t, y: ek.y, g: ek.g, u: ek.u }); E.yerel('gifler', k.slice(0, 40)); E.dokun('basari'); };
  E.metinKoy = function (el, m) {           // bağlantılar tıklanır; geri kalan düz yazıdır
    String(m).split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])/).forEach(function (p, i) {
      if (i % 2) { var a = document.createElement('a'); a.href = p; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = p; el.appendChild(a); } else if (p) el.appendChild(document.createTextNode(p));
    });
  };
  function gifHazirla(f) {                  // klavyeden yapıştırılan GIF -> {dosya, ek}
    if (!/^image\/(gif|webp)$/.test(f.type)) return Promise.reject(new Error('Yalnız GIF yapıştırılabilir.'));
    if (f.size > E.GIF_MB * 1048576) return Promise.reject(new Error('GIF çok büyük. En fazla ' + E.GIF_MB + ' MB olabilir.'));
    return new Promise(function (tamam, hata) {
      var u = URL.createObjectURL(f), o = new Image(); o.onerror = function () { URL.revokeObjectURL(u); hata(new Error('Bu GIF açılamadı.')); };
      o.onload = function () { tamam({ dosya: f, ek: { t: 'gif', y: u, g: o.naturalWidth, u: o.naturalHeight } }); }; o.src = u;
    });
  }
  // Seçilen fotoğraflar önce tam ekranda görünür; altına yazı eklenir, sonra gider. gonder(metin, ek, dosya)
  E.fotoGonder = function (secilen, gonder) {
    var l = [], i = 0, kap = E.katmanAc('<div class="fg-ust"><button data-is="katman-kapat" aria-label="Vazgeç">' + ikon('close') + '</button><span></span><button class="fg-sil" aria-label="Bu fotoğrafı çıkar">' + ikon('delete-outline') + '</button></div>' +
      '<div class="fg-orta"><div class="cark"></div></div><div class="fg-kuc"></div><div class="fg-alt"><textarea rows="1" maxlength="1000" placeholder="Yazı ekle"></textarea><button class="fg-gon" aria-label="Gönder" disabled>' + ikon('send') + '</button></div>', 'fg');
    var alan = E.$('textarea', kap), gon = E.$('.fg-gon', kap), orta = E.$('.fg-orta', kap), kuc = E.$('.fg-kuc', kap), kapali = false, hazir = false;
    kap.parentNode._kapaninca = function () { kapali = true; l.forEach(function (x) { if (!x.gitti) URL.revokeObjectURL(x.u); }); };
    function ciz() {
      if (kapali) return; if (!l.length) { E.katmanKapat(); return; } i = Math.min(i, l.length - 1);
      var r = E.$('img', orta); if (!r) { r = new Image(); r.alt = 'Seçilen fotoğraf'; orta.replaceChildren(r); } r.src = l[i].u;
      E.$('.fg-ust span', kap).textContent = l.length > 1 ? (i + 1) + ' / ' + l.length : ''; kuc.hidden = l.length < 2;
      kuc.innerHTML = l.map(function (x, n) { return '<button data-n="' + n + '" aria-label="' + (n + 1) + '. fotoğraf"' + (n === i ? ' class="on"' : '') + '><img alt="" src="' + x.u + '"></button>'; }).join(''); gon.disabled = !hazir;   // hepsi hazırlanmadan gönderilirse kalanlar kaybolurdu
    }
    secilen.reduce(function (z, f) {
      return z.then(function () { return kapali ? null : E.fotoHazirla(f).then(function (d) { if (!kapali) { l.push({ d: d, u: URL.createObjectURL(d.blob) }); ciz(); } }, function (h) { E.tost(h.message, 'kotu'); }); });
    }, Promise.resolve()).then(function () { hazir = true; if (kapali) return; if (l.length) ciz(); else E.katmanimiKapat(kap); });
    kuc.onclick = function (o) { var b = o.target.closest('[data-n]'); if (b) { i = +b.dataset.n; ciz(); } };
    E.$('.fg-sil', kap).onclick = function () { if (l[i]) URL.revokeObjectURL(l.splice(i, 1)[0].u); ciz(); };
    alan.oninput = function () { alan.style.height = 'auto'; alan.style.height = Math.min(120, alan.scrollHeight) + 'px'; };
    gon.onmousedown = function (o) { o.preventDefault(); };
    gon.onclick = function () {
      if (gon.disabled || !l.length) return; gon.disabled = true; var yazi = alan.value.trim();
      l.forEach(function (x, n) { x.gitti = true; gonder(n === l.length - 1 && yazi || E.FOTO_YAZI, { t: 'foto', y: x.u, g: x.d.g, u: x.d.y }, x.d.blob); }); E.katmanKapat();
    };
  };
  // GIF araması: anahtar sunucuda (gif-ara işlevi). -> {l:[{t,y,k,g,u}], devam, kapali}
  E.gifAra = E.gifAra || function (tur, q, sayfa) { return E.sb.functions.invoke('gif-ara', { body: { tur: tur, q: q, sayfa: sayfa } }).then(function (r) { if (r.error || !r.data || r.data.hata) throw r.error || new Error('gif_ara'); return r.data; }); };
  // Bekleyen eki yükler; m.ek gerçek yola döner. ayni(): hesap değiştiyse hata fırlatır
  function ekYukle(m, ben, ayni, ilerle) {
    if (!m.dosya) return Promise.resolve();
    if (m.dosya.size > E.GIF_MB * 1048576) return Promise.reject(new Error('Dosya çok büyük. En fazla ' + E.GIF_MB + ' MB olabilir.'));
    var tur = m.dosya.type || 'image/gif', uz = { 'image/jpeg': 'jpg', 'image/webp': 'webp' }[tur] || 'gif';
    var yol = ben + '/' + m.hedef + '/' + E.anahtar().replace(/-/g, '') + '.' + uz;
    return E.yukle(m.dosya, yol, tur, ilerle, 'sohbet').then(function () { ayni(); bellekKoy(yol, Promise.resolve(m.ek.y)); m.ek = Object.assign({}, m.ek, { y: yol }); m.dosya = null; });
  }
  E.anahtar = function () { return window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); }); };
  E.ekMetni = function (ek) { return ek.t === 'cikartma' ? cikVar(ek.k) ? CIK[ek.k].e + ' ' + CIK[ek.k].ad : 'Çıkartma' : ek.t === 'foto' ? E.FOTO_YAZI : ek.t === 'gif' ? '🎞️ GIF' : '🔊 Sesli GIF'; };

  // ---------- gönderim kuyruğu ----------
  // Sayfadan bağımsızdır: sohbet kapansa da mesaj sırayla gider. Uygulama kapanırsa gitmeyen yazı ve çıkartmalar açılışta yeniden denenir.
  // Öge: { hedef: '<kişi>' | 'oda-<oda>', icerik, ek, dosya, an (anahtar), olusturma, bekle, hata }. Sayfalar 'durum', 'onay' ve 'yuzde' olaylarını dinler.
  var bekleyen = [], zincir = {}, dinleyen = new Set(), nesil = 0, kuySira = 0;
  function duyur(q, olay, veri) { dinleyen.forEach(function (d) { if (d.hedef === q.hedef) d.f(q, olay, veri); }); }
  function kuySakla() { E.yerel('bekleyen', bekleyen.filter(function (q) { return !q.dosya && !q.kesin; }).map(function (q) { return { hedef: q.hedef, icerik: q.icerik, ek: q.ek, an: q.an, olusturma: q.olusturma, yanit: q.yanit }; })); }
  function kimlik() { return E.oturum && E.oturum.user && E.oturum.user.id; }
  E.kuyruk = {
    yeni: function (hedef, icerik, ek, dosya, yanit) {
      var q = { hedef: hedef, icerik: icerik, ek: ek || null, dosya: dosya || null, an: E.anahtar(), yanit: yanit || null, olusturma: new Date().toISOString(), bekle: true, no: 9e15 + ++kuySira };
      bekleyen.push(q); kuySakla(); return q;
    },
    gonder: function (q) {
      var ben = kimlik(), n0 = nesil, oda = q.hedef.indexOf('oda-') === 0;
      function ayni() { if (n0 !== nesil || !ben || kimlik() !== ben) throw new Error('hesap_degisti'); }
      q.hata = false; q.bekle = true; duyur(q, 'durum');
      zincir[q.hedef] = (zincir[q.hedef] || Promise.resolve()).then(function () {
        if (!q.bekle) return;                   // yanıtı kaybolan mesaj bu arada sunucudan geldi
        ayni();
        return ekYukle(q, ben, ayni, function (y) { duyur(q, 'yuzde', y); }).then(function () {
          ayni(); if (!q.bekle) return;
          var g = { p_icerik: q.icerik, p_ek: q.ek, p_anahtar: q.an }; if (q.yanit) g.p_yanit = q.yanit.id; g[oda ? 'p_oda' : 'p_alici'] = oda ? q.hedef.slice(4) : q.hedef;
          return E.rpc(oda ? 'oda_mesaj_gonder' : 'mesaj_gonder', g)
            .then(function (y) { ayni(); if (!y || typeof y.id !== 'number') throw new Error('baglanti'); E.kuyruk.bitti(q, y); });   // boş yanıt: anahtarı aynı kaldığı için güvenle yeniden denenir
        });
      }).catch(function (h) {
        if (n0 !== nesil || !q.bekle) return;
        q.bekle = false; q.hata = true; q.kesin = !/fetch|network|zaman|timeout|load failed|baglanti/i.test(h && h.message || ''); kuySakla(); duyur(q, 'durum', h || {});
      });
    },
    bitti: function (q, y) { if (q.tamam) return; q.tamam = true; q.bekle = q.hata = false; bekleyen = bekleyen.filter(function (x) { return x !== q; }); kuySakla(); duyur(q, 'onay', y); },
    sil: function (q) { q.bekle = false; q.tamam = true; bekleyen = bekleyen.filter(function (x) { return x !== q; }); kuySakla(); if (q.dosya) URL.revokeObjectURL(q.ek.y); },
    hedefin: function (hedef) { return bekleyen.filter(function (q) { return q.hedef === hedef; }); },
    dinle: function (hedef, f) { var d = { hedef: hedef, f: f }; dinleyen.add(d); return function () { dinleyen.delete(d); }; },
    dene: function () { bekleyen.forEach(function (q) { if (q.hata && !q.kesin && Date.now() - Date.parse(q.olusturma) < 864e5) E.kuyruk.gonder(q); }); },
    ac: function () {                         // meclise girince: önceki açılıştan kalanlar
      if (bekleyen.length) return;
      bekleyen = (E.yerel('bekleyen') || []).map(function (q) { return Object.assign({ hata: true, no: 9e15 + ++kuySira }, q); }); E.kuyruk.dene();
    },
    temizle: function () { nesil++; bekleyen.forEach(function (q) { if (q.dosya) URL.revokeObjectURL(q.ek.y); }); bekleyen = []; zincir = {}; Array.from(bellek.keys()).forEach(bellekSil); }
  };
  addEventListener('online', function () { E.kuyruk.dene(); });

  // ---------- iki sohbet sayfasının ortak parçaları ----------
  // Kuyruktaki öge için sayfanın kendi balon kaydı
  E.bekleyenBalon = function (q) { return { id: Symbol(), no: q.no, tur: 'mesaj', benden: true, kisi: E.ben, icerik: q.icerik, ek: q.ek, yanit: q.yanit, olusturma: q.olusturma, bekle: q.bekle, hata: q.hata, an: q.an, q: q }; };
  E.sirala = function (kap, l) {             // düğümleri sırala; yerinde duranlara (oynayan GIF) dokunma
    var var_ = new Set(l); Array.from(kap.childNodes).forEach(function (x) { if (!var_.has(x)) x.remove(); });
    var y = kap.firstChild; l.forEach(function (x) { if (x === y) y = y.nextSibling; else kap.insertBefore(x, y); });
  };
  E.gunSatiri = function (g) { var e = document.createElement('div'); e.className = 'gun'; e.textContent = g; return e; };
  E.balonSinifi = function (m, ek) { return (m.yanit ? ' yntl' : '') + (ek ? ' ekli' + (m.ek.t === 'cikartma' ? ' ciklr' : altYazi(m) ? ' yazili' : '') : !m.istisare && !m.yanit && yalnizEmoji(m.icerik) ? ' iri' : ''); };
  E.balonDurum = function (b, m, okundu) {   // okundu: birebirde true/false, odada tanımsız
    b.classList.toggle('bekleyen', !!m.bekle); b.classList.toggle('basarisiz', !!m.hata);
    b.lastElementChild.innerHTML = m.hata ? 'Gönderilemedi, dokun ve tekrar dene' : (m.duzenlendi ? '<i class="dzn">düzenlendi</i>' : '') + esc(E.saat(m.olusturma)) + (m.benden && (m.bekle || okundu !== undefined) ? '<i class="tik' + (okundu ? ' ok' : '') + '">' + ikon(m.bekle ? 'clock-outline' : okundu ? 'check-all' : 'check') + '</i>' : '');
  };
  E.sohbetKaydir = function (el, ic, eskiler) {
    var d = E.$('.sb-in', el), s = E.$('b', d), n = 0, son = 0, icBoy = 0;
    function fark() { return ic.scrollHeight - ic.scrollTop - ic.clientHeight; }
    function yeni(k) { n += k; s.textContent = Math.min(99, n); s.hidden = !n; d.hidden = !n && fark() < 260; son = fark(); }
    function alt(yumusak) {
      if (E.menuAcik) { E.menuAcik.alt = function () { alt(true); }; return; }          // mesaj menüsü açıkken konuşma yerinden oynamaz; kapanınca iner
      if (yumusak && fark() > ic.clientHeight * 2) ic.scrollTop = ic.scrollHeight - ic.clientHeight * 2;   // uzun yolun yalnız sonu kayar
      ic.scrollTo({ top: ic.scrollHeight, behavior: yumusak && !az.matches ? 'smooth' : 'auto' }); n = son = 0; s.hidden = true; if (!yumusak) d.hidden = true;
    }
    d.onclick = function () { alt(true); };
    ic.addEventListener('scroll', function () { if (icBoy && ic.clientHeight !== icBoy) return; son = fark(); if (son < 90) n = 0; s.hidden = !n; d.hidden = !n && fark() < 260; if (ic.scrollTop < 320) eskiler(); }, { passive: true });
    // Klavye, panel ya da büyüyen yazı alanı yeri daraltınca konuşma alttan sabit kalır
    if (window.ResizeObserver) new ResizeObserver(function () { if (!ic.isConnected) return; icBoy = ic.clientHeight; ic.scrollTop = ic.scrollHeight - icBoy - son; }).observe(ic);
    return { dipte: function () { return fark() < 90; }, alt: alt, yeni: yeni };
  };

  // ---------- yazı alanı ve panel ----------
  // s: { yer, ekler (html), gonder(metin, ek, dosya), yaz(b), taslak }
  E.yazAlani = function (kok, s) {
    kok.className = 'sb-kok';
    kok.innerHTML = '<button class="sb-in" aria-label="En son mesaja in" hidden>' + ikon('chevron-down') + '<b hidden></b></button><div class="sb-mod" hidden></div><div class="yaz sb"><textarea rows="1" maxlength="2000" placeholder="' + esc(s.yer) + '"></textarea><button class="sb-gon" aria-label="Gönder" disabled>' + ikon('send') + '</button><button class="sb-emo" aria-label="Emoji, çıkartma ve GIF">' + ikon('emoticon-outline') + '</button><span class="sb-sag">' + (s.ekler || '') + '<button class="sb-gif" aria-label="GIF gönder">' + ikon('file-gif-box') + '</button><button class="sb-fot" aria-label="Fotoğraf gönder">' + ikon('image-outline') + '</button></span></div><div class="sb-panel" hidden></div>';
    var yaz = E.$('.yaz', kok), gifD = E.$('.sb-gif', kok), alan = E.$('textarea', kok), emo = E.$('.sb-emo', kok), dgm = E.$('.sb-gon', kok), panel = E.$('.sb-panel', kok), sekme = 'emoji', kurulu = false, pn = 0, gecis = 0, boy0 = innerHeight, en0 = innerWidth, sonOdak = 0, son0 = innerHeight, kilit = false, gifDur = null, mod = null, modEl = E.$('.sb-mod', kok);
    function gonder() { if (!kilit) return s.gonder.apply(null, arguments); }
    function tazele() { yaz.dataset.yazi = alan.value; dgm.disabled = kilit || !alan.value.trim(); yaz.classList.toggle('dolu', !!alan.value); if (s.yaz) s.yaz(!dgm.disabled); }
    yaz.style.setProperty('--sag', E.$$('.sb-sag button', yaz).length); yaz.classList.toggle('uc', !!s.ekler);
    E.$('.sb-fot', yaz).onclick = function () { E.dosyalarSec('image/*', true).then(function (l) { l = l.filter(function (f) { return /^image\//.test(f.type); }); if (l.length > 10) E.tost('Bir seferde en fazla 10 fotoğraf gider.'); if (l.length) { if (!panel.hidden) kapat(); E.fotoGonder(l.slice(0, 10), gonder); } }); };
    alan.addEventListener('input', tazele);
    // Yazı alanının üstündeki şerit: yanıtlanan mesaj ya da düzenlenen kendi mesajın
    function modKapat() { var e = mod; if (!e) return; mod = null; modEl.hidden = true; modEl.replaceChildren(); yaz.classList.remove('duzen'); if (e.tur === 'duzen') { alan.value = e.onceki; tazele(); } }
    function modAc(tur, m, ad, is) {
      modKapat(); mod = { tur: tur, m: m, is: is, onceki: alan.value }; modEl.hidden = false; yaz.classList.toggle('duzen', tur === 'duzen');
      modEl.innerHTML = ikon(tur === 'duzen' ? 'pencil-outline' : 'yanitla') + '<div><b>' + esc(ad) + '</b><span>' + esc(m.icerik) + '</span></div><button aria-label="Vazgeç">' + ikon('close') + '</button>';
      E.$('button', modEl).onmousedown = function (o) { o.preventDefault(); }; E.$('button', modEl).onclick = modKapat;
      if (tur === 'duzen') { alan.value = m.icerik; tazele(); } alan.focus({ preventScroll: true }); alan.selectionStart = alan.selectionEnd = alan.value.length;
    }
    dgm.onmousedown = function (o) { o.preventDefault(); };
    dgm.onclick = function () { var m = alan.value.trim(), e = mod; if (!m) return; if (e && e.tur === 'duzen') { modKapat(); if (m !== e.m.icerik) e.is(m); return; } alan.value = ''; tazele(); if (s.taslak) E.yerel('taslak/' + s.taslak, null); gonder(m); };
    alan.addEventListener('paste', function (o) { var f = o.clipboardData && o.clipboardData.files[0]; if (f && /^image\/(gif|webp)/.test(f.type)) { o.preventDefault(); sec(f); } });
    function ac(t) {
      if (document.activeElement !== alan && Date.now() - sonOdak > 900 && panel.hidden) boy0 = innerHeight;   // klavye kapalı: pencerenin gerçek boyu
      boy0 = Math.max(boy0, innerHeight); var k = klavyeBoyu(), s2 = t || (sekme === 'gif' ? 'emoji' : sekme), ilk = panel.hidden;
      clearTimeout(gecis); gecis = 0;
      if (!kurulu) { kurulu = true; sekme = s2; panelKur(); } else if (s2 !== sekme || s2 === 'gif' && ilk) { sekme = s2; ciz(); }
      pn = Math.round(Math.max(240, Math.min(boy0 * .56, k > 150 ? k : yerel('klavye') || 292)));
      kok.style.setProperty('--pn', pn + 'px'); panel.hidden = false; panel.classList.remove('buyuk'); alan.blur(); isaret(); ayarla();
      if (ilk && !k && !az.matches && panel.animate) panel.animate([{ transform: 'translateY(48px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)' });
      E.panelDur = function () { return !panel.hidden && kok.isConnected && !kok.closest('[inert]') && !!(panel.classList.contains('buyuk') || E.$('.arar', panel)); };
      E.panelKapat = function () { if (panel.hidden || !kok.isConnected) { E.panelKapat = E.panelDur = null; return false; } kapat(); return true; };
    }
    function kapat() {
      clearTimeout(gecis); gecis = 0; panel.hidden = true; panel.classList.remove('buyuk'); E.panelKapat = E.panelDur = null; isaret();
      if (gifDur) gifDur();
      if (kurulu && sekme === 'gif') E.$('.pn-ic', panel).replaceChildren();   // arkada GIF oynamasın
    }
    function isaret() {
      var a = !panel.hidden && !gecis, g = a && sekme === 'gif';
      emo.innerHTML = ikon(a && !g ? 'keyboard-outline' : 'emoticon-outline'); emo.classList.toggle('acik', a && !g); emo.setAttribute('aria-label', a && !g ? 'Klavyeye dön' : 'Emoji, çıkartma ve GIF');
      gifD.innerHTML = ikon(g ? 'keyboard-outline' : 'file-gif-box'); gifD.classList.toggle('acik', g); gifD.setAttribute('aria-label', g ? 'Klavyeye dön' : 'GIF gönder');
    }
    // Klavye açık ya da kapanıyorken panel yalnız ondan artan yeri kaplar: yazı alanı ve konuşma yerinden oynamaz
    function klavyeBoyu() { return Math.max(0, boy0 - innerHeight); }
    function ayarla() {
      if (panel.hidden) return; var k = klavyeBoyu(), o = document.activeElement;
      if (panel.contains(o) && o.matches('input')) panel.style.height = Math.min(k > 80 ? innerHeight * .56 : innerHeight * .7, 460) + 'px';
      else panel.style.height = panel.classList.contains('buyuk') && !k ? '' : Math.max(0, pn - k) + 'px';
      if (gecis && k >= pn - 8) kapat();
    }
    function klavyeye() {                     // panelden klavyeye: klavye gelene kadar yeri tut
      if (panel.hidden) return; clearTimeout(gecis); panel.classList.remove('buyuk');
      gecis = setTimeout(function () { gecis = 0; if (!panel.hidden) kapat(); }, 600); isaret(); ayarla();
    }
    function dugme(t) { return function () { if (!panel.hidden && !gecis && (t === 'gif') === (sekme === 'gif')) alan.focus({ preventScroll: true }); else ac(t); }; }
    emo.onclick = dugme(''); gifD.onclick = dugme('gif');
    alan.addEventListener('focus', klavyeye); alan.addEventListener('blur', function () { sonOdak = Date.now(); });
    function koy(m) {                         // klavyeyi açmadan imlecin yerine ekler
      var a = alan.selectionStart == null ? alan.value.length : alan.selectionStart, b = alan.selectionEnd == null ? a : alan.selectionEnd;
      if (alan.value.length + m.length > 2000) return; alan.value = alan.value.slice(0, a) + m + alan.value.slice(b); alan.selectionStart = alan.selectionEnd = a + m.length; tazele();
    }
    function sil() { var a = alan.selectionStart || 0, on = alan.value.slice(0, a), p = parcala(on); if (!p.length) return; var k = on.slice(0, on.length - p[p.length - 1].length); alan.value = k + alan.value.slice(a); alan.selectionStart = alan.selectionEnd = k.length; tazele(); }
    function sec(f) { gifHazirla(f).then(function (d) { if (!panel.hidden) kapat(); gonder(E.ekMetni(d.ek), d.ek, d.dosya); }).catch(function (h) { E.tost(h.message, 'kotu'); }); }
    function panelKur() {
      panel.innerHTML = '<div class="pn-ic"></div><div class="pn-alt"><button data-s="emoji" aria-label="Emoji">' + ikon('emoticon-outline') + '</button><button data-s="cik" aria-label="Çıkartma">' + ikon('sticker-emoji') + '</button><button data-s="gif" aria-label="GIF">' + ikon('file-gif-box') + '</button><button class="pn-sil" aria-label="Sil">' + ikon('backspace-outline') + '</button></div>';
      E.$('.pn-sil', panel).onclick = sil;
      E.$('.pn-alt', panel).addEventListener('click', function (o) { var b = o.target.closest('[data-s]'); if (!b) return; sekme = b.dataset.s; panel.classList.remove('buyuk'); ciz(); isaret(); ayarla(); });
      ciz();
    }
    function ciz() {
      if (gifDur) gifDur();
      var ic = E.$('.pn-ic', panel); E.$$('.pn-alt [data-s]', panel).forEach(function (b) { b.classList.toggle('acik', b.dataset.s === sekme); b.setAttribute('aria-pressed', String(b.dataset.s === sekme)); }); panel.classList.toggle('gifli', sekme === 'gif'); E.$('.pn-sil', panel).style.visibility = sekme === 'emoji' ? '' : 'hidden'; ic.scrollTop = 0; ic.className = 'pn-ic ' + sekme; ic.onscroll = null;
      if (sekme === 'gif') { ic.onclick = null; gifKur(ic); }
      else if (sekme === 'emoji') {
        var son = yerel('son_emoji') || [];
        ic.innerHTML = '<div class="em-ust">' + EMOJI.map(function (k, i) { return '<button data-k="' + i + '" aria-label="' + k[1] + '">' + ikon(k[0]) + '</button>'; }).join('') + '</div><div class="em-l">' +
          (son.length ? '<h4>Son kullandıkların</h4><div>' + son.map(function (e) { return '<button>' + e + '</button>'; }).join('') + '</div>' : '') +
          EMOJI.map(function (k, i) { return '<h4 data-b="' + i + '">' + k[1] + '</h4><div>' + k[2].split(' ').filter(destek).map(function (e) { return '<button>' + e + '</button>'; }).join('') + '</div>'; }).join('') + '</div>';
        ic.onclick = function (o) {
          var b = o.target.closest('button'); if (!b) return;
          if (b.dataset.k) { var l = E.$('.em-l', ic), h = E.$('[data-b="' + b.dataset.k + '"]', ic); l.scrollTo({ top: h.offsetTop - l.offsetTop, behavior: az.matches ? 'auto' : 'smooth' }); return; }
          var e = b.textContent; koy(e); E.dokun('hafif'); yerel('son_emoji', [e].concat((yerel('son_emoji') || []).filter(function (x) { return x !== e; })).slice(0, 24));
        };
      } else if (sekme === 'cik') {
        ic.innerHTML = ''; ic.onclick = null;
        Object.keys(CIK).forEach(function (k) { var b = document.createElement('button'); b.setAttribute('aria-label', CIK[k].ad); b.appendChild(E.cikartma(k)); b.onclick = function () { gonder(E.ekMetni({ t: 'cikartma', k: k }), { t: 'cikartma', k: k }); }; ic.appendChild(b); });
      }
    }
    // GIF'ler klavyenin yerinde durur: konu başlıkları ve üç sütun; ok ile büyür, büyüteçle arar
    var KONU = [['gif', '', 'Hepsi'], ['sesgif', '', 'Sesli'], ['kayit', '', 'Kaydettiklerim'], ['gif', 'cuma', 'Cuma'], ['gif', 'tebrik', 'Tebrik'], ['gif', 'teşekkür', 'Teşekkür'], ['gif', 'gülme', 'Gülme'], ['gif', 'günaydın', 'Günaydın'], ['gif', 'iyi geceler', 'İyi geceler'], ['gif', 'çay', 'Çay']];
    function gifKur(ic) {
      ic.classList.remove('arar');
      ic.innerHTML = '<div class="gf-ust"><button class="gf-bul" aria-label="GIF ara">' + ikon('magnify') + '</button><div class="gf-tur" role="tablist">' + KONU.map(function (x, i) { return '<button role="tab" data-n="' + i + '" data-t="' + x[0] + '">' + x[2] + '</button>'; }).join('') + '</div>' +
        '<label class="gf-ara"><input type="search" enterkeyhint="search" autocomplete="off" maxlength="60" aria-label="GIF ara" placeholder="KLIPY\'de GIF ara"></label><button class="gf-vaz" aria-label="Aramayı kapat">' + ikon('close') + '</button><button class="gf-boy" aria-label="Büyüt">' + ikon('chevron-down') + '</button></div>' +
        '<div class="gf-ic"><div class="gf-l"><div></div><div></div><div></div></div><p class="gf-not" hidden></p></div>';
      gifPaneli(ic);
    }
    function gifPaneli(kok2) {
      var no = 0, sayfa = 1, devam = false, mesgul = false, z, konu = 0, gifSoz = '', gifTur = 'gif', ic = E.$('.gf-ic', kok2);
      var g = E.$('input', kok2), sut = E.$$('.gf-l>div', ic), not = E.$('.gf-not', ic), boy = [0, 0, 0];
      function bitir() { if (panel.contains(document.activeElement)) document.activeElement.blur(); E.dokun('hafif'); }
      var vizle = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) Promise.resolve(x.target.play()).catch(function () { /* dokununca gönderilir */ }); else x.target.pause(); }); }, { root: ic });
      gifDur = function () { clearTimeout(z); no++; vizle.disconnect(); gifDur = null; };
      function yaz2(m, tekrar) { not.hidden = !m; not.textContent = m || ''; if (tekrar) { var b = document.createElement('button'); b.textContent = 'Tekrar dene'; b.onclick = function () { ara(true); }; not.appendChild(b); } }
      function kart(ek) {
        var b = document.createElement('button'), o = Math.max(.6, Math.min(2, (ek.g || 1) / (ek.u || 1))), n = boy.indexOf(Math.min.apply(0, boy)); boy[n] += 1 / o;
        b.className = 'gf'; b.style.aspectRatio = o; b.setAttribute('aria-label', (ek.t === 'sesgif' ? 'Sesli GIF' : 'GIF') + (ek.ad ? ', ' + ek.ad : '') + ', gönder');
        if (ek.k) { var r = new Image(); r.loading = 'lazy'; r.decoding = 'async'; r.alt = ''; r.src = ek.k; b.appendChild(r); }
        else {
          var e;
          if (ek.t === 'sesgif') { e = document.createElement('video'); e.muted = e.loop = e.playsInline = true; e.preload = 'none'; e.src = ek.y; vizle.observe(e); }   // yalnız ekrandaki oynar
          else e = E.ekEl({ t: 'gif', y: ek.y, g: ek.g, u: ek.u });
          e.style.width = '100%'; b.appendChild(e);
        }
        if (ek.t === 'sesgif') b.insertAdjacentHTML('beforeend', '<i>' + ikon('volume-high') + '</i>');
        b.onclick = function (o2) {
          o2.stopPropagation(); var temiz = { t: ek.t, y: ek.y, g: ek.g, u: ek.u };
          if (/^https:|^data:/.test(ek.y)) { bitir(); gonder(E.ekMetni(temiz), temiz); return; }
          dosya(ek.y).then(function (u) { return fetch(u); }).then(function (r2) { return r2.blob(); }).then(function (bl) { bitir(); gonder(E.ekMetni(temiz), Object.assign(temiz, { y: URL.createObjectURL(bl) }), bl); }).catch(function () { E.tost('GIF bulunamadı.', 'kotu'); });
        };
        sut[n].appendChild(b);
      }
      function ara(bastan) {
        if (!bastan && (mesgul || !devam)) return; var n = ++no; if (bastan) { sayfa = 1; devam = false; boy = [0, 0, 0]; ic.scrollTop = 0; gifTur = KONU[konu][0]; }
        E.$$('.gf-tur button', kok2).forEach(function (b, i) { b.classList.toggle('acik', i === konu); b.setAttribute('aria-selected', i === konu); }); yaz2('');
        if (gifTur === 'kayit') { var kay = E.yerel('gifler') || []; sut.forEach(function (x) { x.innerHTML = ''; }); kay.forEach(function (x) { kart({ t: x.t, y: x.y, g: x.g, u: x.u }); }); if (!kay.length) yaz2('Gelen bir GIF\'e basılı tutup kaydet, burada biriksin.'); return; }
        if (bastan) sut.forEach(function (x, i) { x.innerHTML = '<span></span><span></span><span></span>'; x.className = i === 1 ? 'b' : ''; });
        mesgul = true;
        E.gifAra(gifTur, KONU[konu][1] || gifSoz, sayfa).then(function (d) {
          if (n !== no || !ic.isConnected) return; mesgul = false; if (bastan) sut.forEach(function (x) { x.innerHTML = ''; });
          (d.l || []).forEach(kart); devam = !!d.devam; sayfa++; if (d.kapali) yaz2('GIF araması yakında açılacak.'); else if (bastan && !(d.l || []).length) yaz2('Sonuç yok. Başka bir kelime dene.');
          else if (devam && ic.scrollHeight <= ic.clientHeight + 200) ara();
        }, function () { if (n !== no || !ic.isConnected) return; mesgul = false; if (bastan) sut.forEach(function (x) { x.innerHTML = ''; }); yaz2('GIF\'ler yüklenemedi. ', true); });
      }
      function soyle() { clearTimeout(z); gifSoz = g.value.trim(); if (KONU[konu][1] || gifTur === 'kayit') konu = 0; ara(true); }
      g.oninput = function () { clearTimeout(z); z = setTimeout(soyle, 350); };
      g.onkeydown = function (o) { if (o.key === 'Enter') { soyle(); g.blur(); } };
      g.onfocus = ayarla; g.onblur = function () { if (!g.value.trim()) kok2.classList.remove('arar'); setTimeout(ayarla, 0); };
      E.$('.gf-bul', kok2).onclick = function () { kok2.classList.add('arar'); g.focus({ preventScroll: true }); };
      E.$('.gf-vaz', kok2).onclick = function () { g.value = ''; g.blur(); kok2.classList.remove('arar'); if (gifSoz) soyle(); };
      var bb = E.$('.gf-boy', kok2); bb.onclick = function () { panel.classList.add('kayar'); setTimeout(function () { panel.classList.remove('kayar'); }, 220); var b = panel.classList.toggle('buyuk'); bb.setAttribute('aria-label', b ? 'Küçült' : 'Büyüt'); if (g === document.activeElement) g.blur(); ayarla(); };
      E.$('.gf-tur', kok2).onclick = function (o) {
        var b = o.target.closest('[data-n]'); if (!b) return;
        clearTimeout(z); konu = +b.dataset.n; if (KONU[konu][1] || KONU[konu][0] === 'kayit') g.value = gifSoz = '';
        ara(true); if (b.scrollIntoView) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: az.matches ? 'auto' : 'smooth' });
      };
      ic.onscroll = function () { if (gifTur !== 'kayit' && ic.scrollHeight - ic.scrollTop - ic.clientHeight < 400) ara(); };
      ara(true);
    }
    function olc() {
      if (!kok.isConnected) { removeEventListener('resize', olc); return; }
      // Pencere, yazı alanı seçili değilken kısaldıysa ya da eni değiştiyse bu klavye değildir (bölünmüş ekran, döndürme)
      var o = document.activeElement, yazar = o && o.matches && o.matches('input,textarea') || Date.now() - sonOdak < 900;
      if (innerWidth !== en0 || !yazar && innerHeight < son0) boy0 = innerHeight; if (innerWidth !== en0) pn = Math.min(pn, Math.round(innerHeight * .5)); en0 = innerWidth; son0 = innerHeight;
      boy0 = Math.max(boy0, innerHeight); var k = klavyeBoyu();
      if (document.activeElement === alan && k > 150) yerel('klavye', k);
      ayarla();
    }
    addEventListener('resize', olc);
    if (s.taslak) { var t = E.yerel('taslak/' + s.taslak); if (t) { alan.value = t; } } tazele();
    return { alan: alan, dgm: dgm, kapat: kapat, yanitla: function (m, ad) { modAc('yanit', m, ad); }, duzenle: function (m, is) { modAc('duzen', m, 'Mesajı düzenle', is); }, silindi: function (id) { if (mod && mod.m.id === id) modKapat(); },
      yaz: function (m) { if (kilit) return; alan.value = m; tazele(); alan.dispatchEvent(new Event('input')); alan.focus({ preventScroll: true }); alan.selectionStart = alan.selectionEnd = m.length; },
      yanitAl: function () { var y = mod && mod.tur === 'yanit' ? mod.m : null; if (y) modKapat(); return y; }, kilitle: function () { modKapat(); kilit = true; alan.blur(); if (!panel.hidden) kapat(); alan.disabled = true; E.$$('button', yaz).forEach(function (b) { b.disabled = true; }); }, birak: function () { modKapat(); if (s.taslak && E.oturum) E.yerel('taslak/' + s.taslak, alan.value.trim() ? alan.value : null); if (!panel.hidden) kapat(); removeEventListener('resize', olc); } };
  };
  // Android 13 ve sonrası kopyalamayı kendisi haber verir; ikinci bir haber çıkarma.
  E.kopyala = function (t) {
    function haber() { E.tost('Kopyalandı.'); }
    try { if (window.Android && Android.kopyala) { if (!Android.kopyala(t)) haber(); return; } } catch (e) { /* aşağıdan dene */ }
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(haber, function () { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); var oldu = false; try { oldu = document.execCommand('copy'); } catch (e) { /* izin yok */ } a.remove(); if (oldu) haber(); else E.tost('Kopyalanamadı.', 'kotu'); });
  };
  // Silinen balon uygulamanın noktalarına ayrılıp söner, komşuları yerine kayar. degistir(): asıl kaldırma işi
  function noktala(b, r, k, sayfa, kart) {
    var P = 34, o = Math.min(2, devicePixelRatio || 1), t = document.createElement('canvas'), c = t.getContext('2d'), en = r.width, boy = Math.min(r.height, 460), z = getComputedStyle(b), renk = z.backgroundColor, l = [], bas, x, y;
    if (kart || /, 0\)$|transparent/.test(renk)) renk = z.getPropertyValue('--vurgu').trim();
    t.className = 'dagil'; t.width = (en + P * 2) * o; t.height = (boy + P * 2) * o; t.style.cssText = 'left:' + (r.left - k.left - P) + 'px;top:' + (r.top - k.top - P) + 'px;width:' + (en + P * 2) + 'px;height:' + (boy + P * 2) + 'px';
    var ad = kart ? Math.max(10, Math.sqrt(en * boy / 300)) : Math.max(7, Math.sqrt(en * boy / 420)), ben = kart || b.classList.contains('ben'); c.scale(o, o); if (kart && sayfa.id === 'kabuk') sayfa.insertBefore(t, E.$('#yuzen-kok')); else sayfa.appendChild(t);
    for (y = ad / 2; y < boy; y += ad) for (x = ad / 2; x < en; x += ad) l.push([x + P, y + P, (ben ? x : en - x) / en * 140 + rs(l.length) * 50, (rs(l.length + 7) - .5) * 28, -8 - rs(l.length + 3) * 26, l.length % 9 === 4]);
    requestAnimationFrame(function ciz(s) {
      bas = bas || s; var g = s - bas; c.clearRect(0, 0, en + P * 2, boy + P * 2);
      l.forEach(function (n) {
        var q = Math.max(0, (g - n[2]) / 330), e = 1 - (1 - q) * (1 - q); if (q >= 1) return;
        c.globalAlpha = 1 - q * q; c.fillStyle = n[5] ? KANDIL : renk; c.beginPath(); c.arc(n[0] + n[3] * e, n[1] + n[4] * e, ad * .36 * (1 - .7 * q), 0, 6.3); c.fill();
      });
      if (g < 540 && t.isConnected) requestAnimationFrame(ciz); else t.remove();
    });
  }
  E.balonDagit = function (b, degistir) { dagit(b, b.closest('.oda-m') || b, b.closest('.sayfa'), degistir); };
  // Silinen kelam da mesaj gibi dağılır, altındakiler yerine kayar
  E.kelamDagit = function (id, kok, degistir) {
    var b = kok && E.$$('[data-kelam="' + id + '"]', kok).filter(function (x) { return !x.closest('.sakli-akis'); })[0];
    if (b) dagit(b, b, kok, degistir, true); else degistir();
  };
  function dagit(b, oge, sayfa, degistir, kart) {
    var r = b.getBoundingClientRect(), k = sayfa && sayfa.getBoundingClientRect();
    if (az.matches || !b.animate || !sayfa || document.hidden || r.bottom < k.top || r.top > k.bottom) { degistir(); return; }
    noktala(b, r, k, sayfa, kart); oge.style.pointerEvents = 'none';
    b.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 160, fill: 'forwards', easing: 'ease-out' });
    setTimeout(function () {
      var yer = oge.parentNode ? Array.from(oge.parentNode.children).map(function (x) { return [x, x.getBoundingClientRect().top]; }).filter(function (x) { return x[0] !== oge && x[1] > k.top - 300 && x[1] < k.bottom + 900; }) : [];
      degistir();
      yer = yer.filter(function (x) { return x[0].isConnected; }).map(function (x) { return [x[0], x[1] - x[0].getBoundingClientRect().top]; });
      yer.forEach(function (x) { if (Math.abs(x[1]) > 1) x[0].animate([{ transform: 'translateY(' + x[1] + 'px)' }, { transform: 'none' }], { duration: kart ? 320 : 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); });
    }, 190);
  }
  // Sunucudan silme. s: {on: '' | 'oda_', kaldir(m), geri(m), sur(m)}
  E.mesajSil = function (m, herkes, s) {
    if (herkes) {
      m.bekle = true; s.sur(m);
      E.rpc(s.on + 'mesaj_sil', { p_id: m.id }).then(function () {
        E.dokun('sil'); s.kaldir(m); if (m.ek && m.ek.y && !/^https:/.test(m.ek.y)) { try { E.sb.storage.from('sohbet').remove([m.ek.y]); } catch (e) { /* dosya sonra temizlenir */ } }
      }).catch(function (h) { m.bekle = false; s.sur(m); E.tost(E.hataMetni(h), 'kotu'); });
      return;
    }
    E.dokun('sil'); s.kaldir(m);
    E.rpc(s.on + 'mesaj_gizle', { p_id: m.id, p_gizle: true }).then(function () {
      E.tost('Silindi', 'sil', { ad: 'Geri al', is: function () { E.rpc(s.on + 'mesaj_gizle', { p_id: m.id, p_gizle: false }).then(function () { s.geri(m); }).catch(function (h) { E.tost(E.hataMetni(h), 'kotu'); }); } });
    }).catch(function (h) { s.geri(m); E.tost(E.hataMetni(h), 'kotu'); });
  };
  // Karşı taraf gönderimi geri aldı: açık sohbette varsa kalkar
  E.mesajGuncel = function (id) { E.yigin.forEach(function (t) { if (t.mesajGuncel) t.mesajGuncel(id); }); };
  E.mesajGitti = function (id) { E.yigin.forEach(function (t) { if (t.mesajGitti) t.mesajGitti(id); }); };
  // f(öge, nokta): parmak 300 ms yerinde durunca. Aynı uzun basmayı Android da haber verir (contextmenu), üstelik kimi telefonda bizden önce;
  // hangisi önce gelirse gelsin bir dokunuş yalnız bir kez açar.
  E.basiliTut = function (kap, f) {
    var z, x, y, dokunus = 0, acilan = -1, basili = false;
    function birak() { clearTimeout(z); z = null; }
    // WebView uzun basınca yazı alanının odağını alır; klavye kapanıp mesaj parmağın altından kaymasın
    function tutOdak(o) { if (basili && !E.odakBirak && !o.relatedTarget && o.target.matches('textarea') && o.target.isConnected) o.target.focus({ preventScroll: true }); }
    function tut(b) { birak(); if (acilan === dokunus || E.kaydiriyor) return; acilan = dokunus; kap._tuttu = Date.now(); if (!E.katmanlar.length && b.isConnected) f(b, { x: x, y: y, parmak: basili }); }
    kap.addEventListener('touchstart', function (o) {
      birak(); if (o.touches.length > 1) return;
      dokunus++; basili = true; var b = o.target.closest('.balon'); if (!b) return; document.addEventListener('focusout', tutOdak, true);
      x = o.touches[0].clientX; y = o.touches[0].clientY; z = setTimeout(tut, 300, b);
    }, { passive: true });
    kap.addEventListener('touchmove', function (o) { if (z && Math.hypot(o.touches[0].clientX - x, o.touches[0].clientY - y) > 9) { birak(); document.removeEventListener('focusout', tutOdak, true); } }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (a) { kap.addEventListener(a, function () { birak(); basili = false; document.removeEventListener('focusout', tutOdak, true); if (a === 'touchend' && acilan === dokunus) kap._tuttu = Date.now(); }, { passive: true }); });
    kap.addEventListener('contextmenu', function (o) { var b = o.target.closest('.balon'); if (!b) return; o.preventDefault(); if (!basili) { dokunus++; x = o.clientX; y = o.clientY; } tut(b); });
    kap.addEventListener('click', function (o) { if (Date.now() - (kap._tuttu || 0) < 500) { o.stopPropagation(); o.preventDefault(); } }, true);
  };

  // ---------- birebir sohbet ----------
  E.sohbetSayfa = function (kisi) {
    kisi = Object.assign({}, E.tani('id', kisi.id), kisi);
    var yazan, yazi, hesap = E.veri, mesajlar = [], zaman = null, kapandi = false, ag, birakDinle;
    function bas(k) { return E.avatar(k) + '<span class="kes">' + esc(k.isim || 'Yoldaş') + '<small>' + (k.kunye ? '@' + esc(k.kunye) : '') + '</small></span>'; }
    var tanim = {
      ad: 'sohbet', kisiId: kisi.id, kisiAd: function () { return String(kisi.isim || 'Yoldaş').split(' ')[0]; },
      html: E.sayfaBasligi('<button class="ad" data-is="yoldas" data-kunye="' + esc(kisi.kunye || '') + '">' + bas(kisi) + '</button>', '<button class="ikb" data-is="sohbet-menu" aria-label="Seçenekler">' + ikon('dots-vertical') + '</button>') + '<div class="ic sb-ic"><div class="yukleniyor"><div class="cark"></div></div></div><div></div>',
      kur: function (el) {
        var ic = E.$('.ic', el), kap = document.createElement('div'), satir = new Map(), silinen = new Set(), kay, eskiBitti = false, eskiAl = false, alindi = false, yz = null, suren = null, yine = false, ozellik = false, canli = new Set(), nesil = 0, temizlendi = false;
        kap.className = 'balonlar';
        yazan = E.yaziyorKanal(kisi.id);
        yazi = E.yazAlani(el.lastElementChild, { yer: 'Kelamını nakşet...', yaz: function (b) { if (yazan) yazan(b); }, taslak: kisi.id, gonder: yolla });
        kay = E.sohbetKaydir(el, ic, eskiler);
        function durum(m) {
          var b = satir.get(m.id); if (!b) return; E.balonDurum(b, m, !!m.okundu);
          b.setAttribute('aria-label', (m.benden ? 'Sen: ' : '') + m.icerik + (m.benden && m.okundu ? ', okundu' : ''));
        }
        function yap(m) {
          var b = document.createElement('div'), ek = m.ek && E.ekEl(m.ek);
          b.className = 'balon ' + (m.benden ? 'ben' : 'onlar') + E.balonSinifi(m, ek);
          E.balonIci(b, m, ek, kisi.isim);
          b.appendChild(document.createElement('small')); b._m = m; satir.set(m.id, b); durum(m); E.balonIfade(b, m, true); return b;
        }
        function koy(m) {                    // yeni satır; sırasını duzenle() verir
          if (silinen.has(m.id)) return null; var v = satir.get(m.id); if (v) { if (m.okundu && !v._m.okundu) { v._m.okundu = true; durum(v._m); } isle(v._m, m); return null; }
          mesajlar.push(m); return yap(m);
        }
        // Düzenlenen yazı ya da değişen ifade: yalnız o baloncuk yenilenir
        function kur2(v) {
          var b = satir.get(v.id); if (!b) return; var dip = kay.dipte(), c = yap(v); ['ard', 'uc'].forEach(function (x) { c.classList.toggle(x, b.classList.contains(x)); }); if (b.parentNode) b.replaceWith(c); if (dip) kay.alt(true);
        }
        function isle(v, y) { var n = satir.has(v.id) && E.mesajIsle(v, y); if (n === 'metin') kur2(v); else if (n) ciz(v); }
        function ciz(m) { if (kapandi) return; var b = satir.get(m.id), dip = kay.dipte(); if (b) { E.balonIfade(b, m); if (dip) kay.alt(true); sakla(); } }
        tanim.mesajGuncel = function (id) {
          var v = !kapandi && satir.get(id); if (!v || !ozellik) return;
          E.rpc('mesaj_al', { p_id: id }).then(function (y) { if (!kapandi && y && satir.has(id)) { isle(satir.get(id)._m, y); sakla(); } }, function () { /* yoklama getirir */ });
        };
        function duzenle() {
          // Yolda olan mesaj hep sondadır: telefonun saati geriyse ya da öndeki yeni onaylandıysa araya girmesin
          function an(m) { return m.bekle && typeof m.id !== 'number' ? 9e15 : Date.parse(m.olusturma); }
          mesajlar.sort(function (a, b) { return an(a) - an(b) || (a.no || a.id) - (b.no || b.id); });
          var l = [], gun = '', on = null;
          mesajlar.forEach(function (m, i) {
            var b = satir.get(m.id), g = E.gunAdi(m.olusturma), s2 = mesajlar[i + 1], yakin = function (x, y) { return x && y && x.benden === y.benden && Math.abs(Date.parse(y.olusturma) - Date.parse(x.olusturma)) < 180000 && E.gunAdi(x.olusturma) === E.gunAdi(y.olusturma); };
            if (g !== gun) l.push(E.gunSatiri(gun = g)); l.push(b);
            b.classList.toggle('ard', yakin(on, m)); b.classList.toggle('uc', !yakin(m, s2)); on = m;
          });
          if (yz) l.push(yz);
          E.sirala(kap, l);
          if (mesajlar.length || yz) { if (!kap.parentNode) ic.replaceChildren(kap); } else if (temizlendi) ic.innerHTML = '<div class="bos-not">' + ikon('message-text-outline') + 'Sohbet temiz. İlk sözü sen söyle.</div>'; else if (!E.$('.sb-selam', ic)) { ic.innerHTML = '<div class="sb-selam"><p>' + esc(String(kisi.isim || 'Yoldaş').split(' ')[0]) + ' ile ilk mesajın</p>' + ['Selamün aleyküm', 'Hayırlı günler', 'Kelamını okudum, eline sağlık'].map(function (x) { return '<button>' + x + '</button>'; }).join('') + '</div>'; ic.firstChild.onclick = function (o) { var b = o.target.closest('button'); if (b) { E.dokun('hafif'); yazi.yaz(b.textContent); } }; }
        }
        // Yeni gelenler: yazıyor balonu varsa ilk gelen mesaj onun içinden büyür
        function gelis(yeni) {
          var ilk = yz && yeni.filter(function (b) { return !b._m.benden; })[0], r = ilk && yz.getBoundingClientRect();
          if (ilk) { yz.remove(); yz = null; }
          duzenle();
          yeni.forEach(function (b) { if (b === ilk) E.balonBuyu(b, r); else E.balonHareket(b, b._m.benden); });
        }
        tanim.yaziyor = function (acik) {
          if (kapandi || acik === !!yz || acik && !alindi) return;
          if (!acik) { var y = yz; yz = null; y.classList.add('git'); setTimeout(function () { y.remove(); if (!kapandi && !mesajlar.length) duzenle(); }, 160); return; }
          var dip = kay.dipte(); yz = document.createElement('div'); yz.className = 'yz-b'; yz.setAttribute('role', 'status');
          yz.setAttribute('aria-label', (kisi.isim || 'Yoldaş') + ' yazıyor'); yz.innerHTML = '<i></i><i></i><i></i>';
          kap.appendChild(yz); if (!kap.parentNode) ic.replaceChildren(kap); if (dip) kay.alt(true);
        };
        // Canlı haberdeki düz yazı sunucuya sorulmadan anında görünür; yukle() ardından okundu bilgisini işler
        tanim.gel = function (r) {
          if (kapandi || !alindi || !r || r.gonderen !== kisi.id || typeof r.id !== 'number' || r.ek || !r.icerik || !r.olusturma) return;
          var dip = kay.dipte(), b = koy({ id: r.id, icerik: r.icerik, olusturma: r.olusturma, ek: null, benden: false, okundu: true }); if (!b) return; canli.add(r.id);
          gelis([b]); if (dip) kay.alt(true); else kay.yeni(1);
        };
        function sakla() { if (hesap === E.veri) E.yerel('oda/' + kisi.id, mesajlar.filter(function (m) { return typeof m.id === 'number'; }).slice(-30)); }
        function cikar(m) { var b = satir.get(m.id); if (b) b.remove(); satir.delete(m.id); mesajlar = mesajlar.filter(function (x) { return x !== m; }); }
        function eskiler() {
          var ilk = mesajlar.filter(function (m) { return typeof m.id === 'number'; })[0];
          if (!alindi || eskiBitti || eskiAl || !ilk || kapandi) return; eskiAl = true; var bu = nesil;
          E.rpc('sohbet_getir', { p_kisi: kisi.id, p_once: ilk.id, p_limit: 50 }).then(function (d) {
            if (kapandi || hesap !== E.veri || bu !== nesil) return; var l = (d && d.mesajlar) || [], y = ic.scrollHeight - ic.scrollTop; if (l.length < 50) eskiBitti = true;
            l = l.filter(function (m) { return m.id < ilk.id; }); l.forEach(koy); if (l.length) { duzenle(); ic.scrollTop = ic.scrollHeight - y; }
          }).catch(function () { /* yukarı kaydırınca yeniden denenir */ }).then(function () { eskiAl = false; });
        }
        // İstekler üst üste binmez: süren varken gelen çağrı, o bitince yeni bir sorgu başlatır
        function yukle(ilk) {
          if (suren) { yine = true; return suren; }
          suren = getir(ilk).then(function () { suren = null; if (yine && !kapandi) { yine = false; return yukle(false); } });
          return suren;
        }
        function getir(ilk) {
          var anlik = new Set(mesajlar.filter(function (m) { return typeof m.id === 'number'; }).map(function (m) { return m.id; }));
          return E.rpcTek('sohbet_getir', { p_kisi: kisi.id }).then(function (d) {
            if (kapandi || hesap !== E.veri) return;
            if (!d || d.engel && (d.engel.ben === 'engel' || d.engel.o)) { E.yerel('oda/' + kisi.id, null); mesajlar = []; satir.clear(); canli.clear(); yz = null; alindi = false; nesil++; kap.replaceChildren(); ic.replaceChildren(); yazi.kilitle(); return; }
            ozellik = !!d.ozellik;
            if (d.kisi) { kisi = d.kisi; var ad = E.$('.ust .ad', el), im = JSON.stringify(kisi); if (ad && ad._k !== im) { ad._k = im; ad.dataset.kunye = kisi.kunye; ad.innerHTML = bas(kisi); } }
            var dip = kay.dipte(), l = d.mesajlar || [], gelen = new Set(l.map(function (m) { return m.id; })), enk = l.length ? l[0].id : Infinity, yeni = [];
            // Sunucudan silinen balon kalkar; istekten sonra onaylanan yerel balon ve daha eski geçmiş korunur.
            // Son 50 mesaj elimizdekilere değmiyorsa arada boşluk vardır: eskiyi bırak, yukarı kaydırınca sırayla gelsin.
            var kopuk = l.length >= 50 && anlik.size && !l.some(function (m) { return anlik.has(m.id) && !canli.has(m.id); }); canli.clear(); if (kopuk) { eskiBitti = false; nesil++; }
            mesajlar.slice().forEach(function (m) { if (anlik.has(m.id) && !gelen.has(m.id) && (kopuk || m.id >= enk || !l.length)) cikar(m); });
            l.forEach(function (m) {
              var p = m.benden && !satir.has(m.id) && mesajlar.filter(function (x) { return typeof x.id !== 'number' && (m.anahtar ? x.an === m.anahtar : x.bekle && x.icerik === m.icerik); })[0];
              if (p) { if (m.anahtar) E.kuyruk.bitti(p.q, m); return; }
              var b = koy(m); if (b && !ilk) yeni.push(b);
            });
            if (l.length < 50) eskiBitti = true; alindi = true; gelis(yeni); E.okunduSay('sohbet', kisi.id);
            if (dip || ilk && !kayit) kay.alt(!ilk); else if (yeni.length) kay.yeni(yeni.filter(function (b) { return !b._m.benden; }).length);
            sakla(); if (ic.scrollHeight <= ic.clientHeight + 320) eskiler();
          }).catch(function (h) {
            if (kapandi || hesap !== E.veri) return;
            if (/engel|izin|sohbet_yok/.test(h.message || '')) { E.yerel('oda/' + kisi.id, null); ic.replaceChildren(); }
            if (ilk && !mesajlar.length) ic.innerHTML = '<div class="bos-not">' + ikon('wifi-off') + esc(E.hataMetni(h)) + '</div>';
          });
        }
        tanim.yenile = function () { return yukle(false); };
        function onayla(m, y) {              // yerel balon sunucudaki kimliğini alır
          if (kapandi || hesap !== E.veri || typeof m.id === 'number') return; var b = satir.get(m.id); satir.delete(m.id);
          if (satir.has(y.id)) { mesajlar = mesajlar.filter(function (x) { return x !== m; }); b.remove(); sakla(); return; }
          Object.assign(m, y, { bekle: false, hata: false, no: 0, q: null }); satir.set(m.id, b); durum(m); sakla();
        }
        function yolla(metin, ek, dosya) {
          if (hesap !== E.veri || !E.oturum) { if (dosya) URL.revokeObjectURL(ek.y); return; }   // fotoğraf hazırlanırken hesap değişti
          var y = yazi.yanitAl(), q = E.kuyruk.yeni(kisi.id, metin, ek, dosya, y && E.yanitOzet(y, kisi.isim));
          if (!kapandi) { var b = koy(E.bekleyenBalon(q)); duzenle(); E.balonHareket(b, true); kay.alt(); }
          E.kuyruk.gonder(q);
        }
        birakDinle = E.kuyruk.dinle(kisi.id, function (q, olay, veri) {
          var m = mesajlar.filter(function (x) { return x.q === q; })[0]; if (!m || kapandi) return;
          if (olay === 'onay') { onayla(m, veri); return; }
          if (olay === 'yuzde') { satir.get(m.id).style.setProperty('--y', veri + '%'); return; }
          m.bekle = q.bekle; m.hata = q.hata; durum(m); if (veri && q.kesin) E.tost(E.hataMetni(veri), 'kotu');
        });
        kap.addEventListener('click', function (o) { var b = o.target.closest('.basarisiz'); if (b && b._m.hata) E.kuyruk.gonder(b._m.q); });
        function kaldir(m) { var b = satir.get(m.id); if (!b) return; yazi.silindi(m.id); silinen.add(m.id); satir.delete(m.id); mesajlar = mesajlar.filter(function (x) { return x !== m; }); E.balonDagit(b, function () { b.remove(); duzenle(); sakla(); }); }
        tanim.kimlikler = function () { return new Set(mesajlar.filter(function (m) { return typeof m.id === 'number'; }).map(function (m) { return m.id; })); };
        tanim.bosalt = function (kimler) {        // benden silindi: gönderilmeyi bekleyenler ve yeni gelen kalır
          if (kapandi) return; var l = mesajlar.filter(function (m) { return kimler.has(m.id); }); temizlendi = eskiBitti = true; nesil++;
          E.balonlariUcur(ic, function () { if (kapandi) return; l.forEach(function (m) { yazi.silindi(m.id); silinen.add(m.id); cikar(m); }); duzenle(); kay.alt(); sakla(); yukle(false); });
        };
        tanim.mesajGitti = function (id) { var m = mesajlar.filter(function (x) { return x.id === id; })[0]; if (m) kaldir(m); };
        var is = {
          ic: ic, on: '', hedef: kisi.id, ciz: ciz, ozellik: function () { return ozellik; }, bul: function (id) { return satir.get(id); }, menu: function (b) { var r = b.getBoundingClientRect(); E.mesajMenu(b, is, { x: r.left, y: r.top }); },
          sil: function (m, herkes) { E.mesajSil(m, herkes, { on: '', kaldir: kaldir, sur: durum, geri: function (m) { if (kapandi) return; m.bekle = false; silinen.delete(m.id); var b = koy(m); duzenle(); if (b) E.balonHareket(b, m.benden); sakla(); } }); },
          vazgec: function (m) { cikar(m); duzenle(); },
          sikayet: function (m) { E.sikayet({ kisi: kisi, metin: m.icerik, hedef: { p_mesaj: m.id }, baslik: 'Mesajı' }); },
          yanitla: function (m) { yazi.yanitla(m, m.benden ? 'Kendi mesajın' : kisi.isim || 'Yoldaş'); },
          duzenle: function (m) { yazi.duzenle(m, function (y) { E.mesajDuzenle(m, y, is); }); },
          yenile: function (m) { if (!kapandi) { kur2(m); sakla(); } }
        };
        E.basiliTut(kap, function (b, n) { E.mesajMenu(b, is, n); }); E.balonDokun(kap, is);
        ag = function () { if (!kapandi) yukle(false); }; addEventListener('online', ag);
        var hazir = E.veri.hazirSohbet, kayit = hazir && hazir.id === kisi.id ? hazir.l : E.yerel('oda/' + kisi.id); E.veri.hazirSohbet = null;
        if (kayit) kayit.forEach(koy); E.kuyruk.hedefin(kisi.id).forEach(function (q) { koy(E.bekleyenBalon(q)); });
        if (mesajlar.length) { duzenle(); kay.alt(); }
        yukle(true);
        function yokla() { if (kapandi) return; clearTimeout(zaman); zaman = setTimeout(function () { if (!document.hidden) yukle(false); yokla(); }, E.canli ? 45000 : 7000); }
        tanim.yokla = yokla; yokla();
      },
      kapaninca: function () {
        kapandi = true; if (birakDinle) birakDinle(); if (yazan) yazan(false, true); if (yazi) yazi.birak(); clearTimeout(zaman); removeEventListener('online', ag); E.$$('video.sg').forEach(function (v) { v.muted = true; });
        E.gecisSonra(function () { if (!E.oturum || hesap !== E.veri) return; E.sohbetleriYukle(); E.beniYenile(); });
      }
    };
    E.sayfaAc(tanim);
  };
})(window.E);
