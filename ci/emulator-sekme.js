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
  await bekle(12000); for (let i = 0; i < 4; i++) { try { await baglan(); await js('1'); break; } catch (_) { try { ws.close(); } catch (e) { /* kapalı */ } sh('adb shell am force-stop ' + P + '; adb shell am start -W -n ' + P + '/.MainActivity'); await bekle(8000); } }
  await adim('açılış, Şûra', async () => ({ ek: await kosul("window.E&&document.querySelector('#acilis').hidden&&document.querySelectorAll('#sura-liste .kelam').length>0", 40000) }));
  await bekle(1500); oran = await js('devicePixelRatio'); ust = +(sh('adb shell dumpsys window displays').match(/statusBars[^\n]*?frame=\[0,0\]\[\d+,(\d+)\]/) || [0, 0])[1] || 0;
  if (!ust) { const h = +sh('adb shell wm size').match(/x(\d+)/)[1]; ust = Math.max(0, Math.round((h - (await js('innerHeight')) * oran) * .55)); }
  console.log('oran', oran, 'üst', ust, 'pencere', await js('[innerWidth,innerHeight]'), await js('navigator.userAgent')); foto('01-sura');


  const HAL = "JSON.stringify([E.ekran,document.visibilityState,innerWidth,Math.round(performance.now()),document.querySelector('#alt .aktif').textContent])";
  for (const [no, sira] of [['a', ['suffe', 'sura', 'suffe', 'mesajlar', 'sura', 'suffe']], ['b', ['sura', 'suffe', 'profil', 'suffe', 'sura']]]) for (let i = 0; i < sira.length; i++) await adim('dokun ' + no + i + ' ' + sira[i], async () => {
    await dokun('#alt [data-ekran=' + sira[i] + ']'); await bekle(700); foto('d-' + no + i + '-1-' + sira[i]); const h = await js(HAL); await bekle(1500); foto('d-' + no + i + '-2-' + sira[i]); return JSON.parse(h); });
  await adim('komutla', async () => { await js("E.git('sura');1"); await bekle(1500); foto('d-k1-sura'); await js("E.git('suffe');1"); await bekle(1500); foto('d-k2-suffe'); await bekle(3000); foto('d-k3-suffe'); return await js(HAL); });
  await adim('kitap', async () => { await js("E.kitapSayfa(1);1"); await bekle(2500); foto('d-kitap'); return await js('E.yigin.length'); });
  await adim('kitap dokunuşla', async () => { await js("handleBack()"); await bekle(1500); await dokun('.kt-raf .kt-k'); await bekle(2000); foto('d-kitap2'); return await js('E.yigin.length'); });
  await adim('JS hatası yok', async () => { const l = await js('window._hata'); if (l && l.length) throw new Error(l.join(' | ')); });
  console.log('kötü', kotu); process.exit(0);
})().catch((e) => { console.log('DURDU', e.message); process.exit(0); });
