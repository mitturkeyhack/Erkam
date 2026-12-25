// Gerçek WebView'e geliştirici köprüsünden bağlanır; dokunuş ve klavye adb ile gerçektir.
const { execSync } = require('child_process'), http = require('http'), fs = require('fs'), WS = require('ws');
const sh = (k) => execSync(k, { encoding: 'utf8' }), bekle = (n) => new Promise((c) => setTimeout(c, n)), P = 'com.mitturkeyhack.erkam';
const al = (u) => new Promise((c, r) => http.get(u, (y) => { let b = ''; y.on('data', (d) => b += d); y.on('end', () => c(JSON.parse(b))); }).on('error', r));
let ws, no = 0, bek = {}, oran = 1, ust = 0, kotu = 0, oldu = 0;
const cdp = (m, p) => new Promise((c, r) => { const i = ++no; bek[i] = [c, r]; ws.send(JSON.stringify({ id: i, method: m, params: p || {} })); setTimeout(() => { if (bek[i]) { delete bek[i]; r(new Error('zaman aşımı ' + m)); } }, 40000); });
const js = async (k) => { const r = await cdp('Runtime.evaluate', { expression: k, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(k.slice(0, 80) + ' → ' + (r.exceptionDetails.exception || {}).description); return r.result.value; };
async function baglan() {
  for (let i = 0; i < 40; i++) try {
    const pid = sh('adb shell pidof ' + P).trim(); sh('adb forward tcp:9333 localabstract:webview_devtools_remote_' + pid);
    const l = await al('http://127.0.0.1:9333/json'), s = l.find((x) => x.type === 'page'); if (!s) throw 0;
    ws = new WS(s.webSocketDebuggerUrl, { perMessageDeflate: false }); await new Promise((c, r) => { ws.on('open', c); ws.on('error', r); });
    ws.on('message', (d) => { const m = JSON.parse(d); if (bek[m.id]) { const [c, r] = bek[m.id]; delete bek[m.id]; m.error ? r(new Error(m.error.message)) : c(m.result); } }); return;
  } catch (e) { await bekle(1000); }
  throw new Error('WebView bulunamadı');
}
const foto = (a) => sh('adb exec-out screencap -p > ekran/' + a + '.png');
const kosul = async (k, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await js('!!(' + k + ')')) return Date.now() - t; await bekle(80); } throw new Error('beklenen olmadı: ' + k.slice(0, 90)); };
async function dokun(sec) { const r = await js(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sec)})].filter(x=>x.offsetParent)[0];if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); if (!r) throw new Error('yok: ' + sec); sh(`adb shell input tap ${Math.round(r[0] * oran)} ${Math.round(r[1] * oran + ust)}`); }
async function adim(ad, f) { if (oldu) return; try { const r = await f(); console.log('TAMAM ', ad, r === undefined ? '' : JSON.stringify(r)); } catch (e) { if (/zaman aşımı|not found/.test(e.message)) oldu = 1; kotu++; console.log('KÖTÜ  ', ad, String(e.message).slice(0, 300)); try { foto('hata-' + kotu); } catch (_) { /* boş */ } } }
const IZLE = `window._iz=[];window._izle=(ms)=>{const b=performance.now();_iz=[];(function k(){const y=document.querySelector('.yaz.sb');if(y)_iz.push(Math.round(y.getBoundingClientRect().top));if(performance.now()-b<ms)requestAnimationFrame(k)})()};1`;
const ozet = async () => { const l = await js('_iz'); return { kare: l.length, enAz: Math.min(...l), enCok: Math.max(...l), son: l[l.length - 1] }; };
(async () => {
  await bekle(12000); for (let i = 0; i < 4; i++) { await baglan(); try { await js('1'); break; } catch (_) { try { ws.close(); } catch (e) { /* kapalı */ } sh('adb shell am force-stop ' + P + '; adb shell am start -W -n ' + P + '/.MainActivity'); await bekle(8000); } }
  await adim('açılış, Şûra', async () => ({ ek: await kosul("window.E&&document.querySelector('#acilis').hidden&&document.querySelectorAll('#sura-liste .kelam').length>0", 40000) }));
  await bekle(1500); oran = await js('devicePixelRatio'); ust = +(sh('adb shell dumpsys window displays').match(/statusBars[^\n]*?frame=\[0,0\]\[\d+,(\d+)\]/) || [0, 0])[1] || 0;
  if (!ust) { const h = +sh('adb shell wm size').match(/x(\d+)/)[1]; ust = Math.max(0, Math.round((h - (await js('innerHeight')) * oran) * .55)); }
  console.log('oran', oran, 'üst', ust, 'pencere', await js('[innerWidth,innerHeight]'), await js('navigator.userAgent')); foto('01-sura');

  await js(`window._tr=(ms)=>{const b=performance.now(),l=[];window._l=l;let s='';['touchstart','touchend','touchcancel'].forEach(e=>{if(!window['_'+e]){window['_'+e]=1;addEventListener(e,()=>window._l&&_l.push([Math.round(performance.now()-window._b),e]),{capture:true,passive:true})}});window._b=b;const hb=window._hb||(window._hb=window.handleBack);window.handleBack=()=>{_l.push([Math.round(performance.now()-window._b),'GERİ']);return hb()};(function k(){const y=[...document.querySelectorAll('#sayfalar>.sayfa')].pop(),a=document.querySelector('#kabuk'),r=[y?Math.round(y.getBoundingClientRect().left):'-',Math.round(a.getBoundingClientRect().left),innerHeight].join(',');if(r!==s){s=r;l.push([Math.round(performance.now()-b),r])}if(performance.now()-b<ms)requestAnimationFrame(k)})();return 1};1`);
  const ac = async () => { for (let i = 0; i < 6 && await js('E.yigin.length+E.katmanlar.length'); i++) { await js('handleBack()'); await bekle(800); } await js("E.ekran!=='mesajlar'&&E.git('mesajlar')"); await bekle(900); await dokun('.sohbet-satir'); await kosul("document.querySelectorAll('.balonlar .balon,.balon').length>2"); await bekle(1200); };
  const iz = async (ad, once, hareket, ms = 1900) => adim(ad, async () => { await ac(); if (once) await once(); await js('_tr(' + ms + ')'); await bekle(60); hareket.call ? await hareket() : sh(hareket); await bekle(ms + 300); console.log('   ', await js('JSON.stringify(_l)')); foto('g-' + ad.replace(/[^a-z0-9]+/gi, '-')); return { acikSayfa: await js('E.yigin.length') }; });
  const kl = async () => { const b = await js('innerHeight'); await dokun('.yaz.sb textarea'); await kosul('innerHeight<' + (b - 120), 12000); await bekle(700); };
  await iz('ok dugmesi', null, () => dokun('.sayfa .ust [data-is=geri]'));
  await iz('ok dugmesi klavyeyle', kl, () => dokun('.sayfa .ust [data-is=geri]'));
  await iz('ok dugmesi GIF paneliyle', async () => { await dokun('.sb-gif'); await bekle(900); }, () => dokun('.sayfa .ust [data-is=geri]'));
  sh('adb shell cmd overlay enable com.android.internal.systemui.navbar.gestural'); await bekle(4000);
  await iz('kenardan', null, 'adb shell input swipe 3 1000 620 1010 260');
  await iz('kenardan yavas', null, 'adb shell input swipe 3 1000 700 1010 900', 2600);
  await iz('kenardan klavyeyle', kl, 'adb shell input swipe 3 700 620 710 260');
  await iz('kenardan GIF paneliyle', async () => { await dokun('.sb-gif'); await bekle(900); }, 'adb shell input swipe 3 700 620 710 260');
  await iz('sagdan', null, 'adb shell input swipe 1077 1000 460 1010 260');
  await iz('vazgec', null, async () => { const m = (t, x) => sh('adb shell input motionevent ' + t + ' ' + x + ' 1000'); m('DOWN', 3); for (const x of [60, 180, 320, 420]) m('MOVE', x); await bekle(400); foto('g-izler'); for (const x of [300, 120, 20, 4]) m('MOVE', x); m('UP', 4); }, 4500);
  await iz('sistem geri klavyeyle', kl, 'adb shell input keyevent 4');
  await adim('Neşret klavyeyle geri', async () => { for (let i = 0; i < 4 && await js('E.yigin.length+E.katmanlar.length'); i++) { await js('handleBack()'); await bekle(700); } await js("E.git('sura');E.is.nesret();1"); await bekle(1200); await dokun('.nesir textarea'); await bekle(1800); foto('g-nesret-klavye'); const r = [await js('innerHeight')]; sh('adb shell input keyevent 4'); await bekle(1300); r.push(await js('[innerHeight,E.katmanlar.length]')); sh('adb shell input keyevent 4'); await bekle(1000); r.push(await js('E.katmanlar.length')); return r; });
  await adim('çubuk renkleri', async () => { await js("E.git('suffe');setTimeout(()=>E.kitapSayfa(1),900);1"); await bekle(3500); foto('c-kitap'); await js("handleBack();setTimeout(()=>E.is.bildirimler(),900);1"); await bekle(2500); foto('c-perde'); await js("handleBack();setTimeout(()=>E.is['tanitim-izle'](),700);1"); await bekle(5000); foto('c-tanitim'); await dokun('.tn-ileri'); await bekle(1500); foto('c-tanitim2'); for (let i = 0; i < 4 && await js("!!document.querySelector('.emn')"); i++) { await js('handleBack()'); await bekle(900); } });
  const TAB = async (ad, boy) => { sh('adb shell wm size ' + boy + '; adb shell wm density 320'); await bekle(4000); for (const [n, k] of [['sura', "E.git('sura')"], ['menu', 'E.cekmeceAc()'], ['suffe', "E.git('suffe')"], ['sohbet', "E.sohbetSayfa({id:'u2'})"], ['profil', "E.git('profil')"], ['yoldas', "E.yoldasSayfa('mertkaya')"]]) { for (let i = 0; i < 6 && await js("E.yigin.length+E.katmanlar.length+(document.querySelector('#cekmece-kok').firstChild?1:0)"); i++) { await js('handleBack()'); await bekle(700); } await js(k + ';1'); await bekle(1600); foto(ad + '-' + n); } };
  await adim('tablet dik', async () => { await js('window._ayni=1'); await TAB('t1', '1600x2560'); return { yenidenBasladi: !(await js('window._ayni')), pencere: await js('[innerWidth,innerHeight]') }; }); await adim('tablet yatay', () => TAB('t2', '2560x1600'));
  sh('adb shell wm size reset; adb shell wm density reset');
  await adim('JS hatası yok', async () => { const l = await js('window._hata'); if (l && l.length) throw new Error(l.join(' | ')); });
  console.log('kötü', kotu); process.exit(0);
})().catch((e) => { console.log('DURDU', e.message); process.exit(0); });
