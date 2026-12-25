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


  const CUBUK = "[getComputedStyle(document.documentElement).getPropertyValue('--cubuk'),document.querySelector('#alt-serit').className,getComputedStyle(document.querySelector('#alt-serit')).backgroundColor,innerHeight].join(' ')";
  const KARE = `window._kare=(ms)=>new Promise(c=>{const l=[];let s=performance.now(),b=s;(function k(t){const n=performance.now();l.push(n-s);s=n;if(n-b<ms)requestAnimationFrame(k);else{l.shift();c({kare:l.length,enUzun:Math.round(Math.max(...l)),ort:+(l.reduce((a,b)=>a+b,0)/l.length).toFixed(1)})}})()});1`;
  await js(KARE);
  const konumla = async () => { ust = Math.round(await js('Android.cubukBoy?0:0')); const g = sh('adb shell dumpsys window displays').match(/statusBars[^\n]*?frame=\[0,0\]\[\d+,(\d+)\]/); if (g) ust = +g[1]; };
  await adim('hareketle gezinme aç', async () => { sh('adb shell cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.gestural'); await bekle(6000); await konumla(); const c = await js(CUBUK); foto('c1-sura'); if (!/^\s*[1-9]/.test(c)) throw new Error('çubuk 0: ' + c); return c; });
  await adim('menünün altı', async () => { await js("document.querySelector('#govde').scrollTop=520;1"); await bekle(700); foto('c2-kaydirilmis'); });
  for (const [no, sira] of [['ilk', ['suffe', 'mesajlar', 'profil', 'sura']], ['sonra', ['profil', 'suffe', 'mesajlar', 'sura', 'suffe', 'sura']]]) for (const e of sira) await adim('sekme ' + no + ' ' + e, async () => {
    const k = js('_kare(700)'); await dokun('#alt [data-ekran=' + e + ']'); const r = await k; await bekle(300); foto('s-' + no + '-' + e); if (await js('E.ekran') !== e) throw new Error('ekran ' + await js('E.ekran')); return r; });
  await adim('hızlı sekme', async () => { for (const e of ['suffe', 'profil', 'mesajlar', 'sura', 'mesajlar']) await dokun('#alt [data-ekran=' + e + ']'); await bekle(1200); const r = await js("[E.ekran,document.querySelectorAll('#govde').length,document.querySelectorAll('.giden').length,getComputedStyle(document.querySelector('#govde')).opacity]"); if (r.join() !== 'mesajlar,1,0,1') throw new Error(r.join()); return r; });
  await adim('sol menü', async () => { await dokun('.ust [data-is=cekmece]'); await bekle(900); foto('m-solmenu'); const c = await js(CUBUK); await js('handleBack();1'); await bekle(600); return c; });
  await adim('sohbet ve klavye', async () => { await dokun('#govde [data-is=sohbet-ac]'); for (let i = 0; i < 4; i++) { foto('k0-' + i); } await bekle(1500); foto('k1-sohbet'); const a = await js(CUBUK); await dokun('.sayfa .yaz textarea'); await bekle(2500); foto('k2-klavye'); const b = await js(CUBUK), y = await js("(()=>{const r=document.querySelector('.yaz-kap,.sayfa .yaz').getBoundingClientRect();return [Math.round(r.bottom),document.querySelector('#uyg').offsetHeight]})()"); await js("document.activeElement.blur();Android.klavyeKapat();1"); await bekle(1500); foto('k3-kapali'); return [a, b, y]; });
  for (const sure of [300, 400, 420, 500, 1000]) await adim('uzun basma, telefon ayarı ' + sure, async () => {
    sh('adb shell settings put secure long_press_timeout ' + sure); await bekle(700); const o = [];
    for (let i = 0; i < 3; i++) { const r = await js("(()=>{const l=[...document.querySelectorAll('.sayfa .balon.ben')].filter(b=>{const r=b.getBoundingClientRect();return r.top>90&&r.bottom<innerHeight-120}).pop().getBoundingClientRect();window._ac=0;if(!E._ka){E._ka=E.katmanAc;E.katmanAc=function(){_ac++;return E._ka.apply(E,arguments)}}return [l.x+18,l.y+14]})()"), x = Math.round(r[0] * oran), y = Math.round(r[1] * oran + ust);
      sh(`adb shell input swipe ${x} ${y} ${x} ${y} 1300`); await bekle(500); o.push(await js("_ac+'/'+E.katmanlar.length")); if (!i) foto('u-' + sure); await js('E.tumKatmanlariKapat();1'); await bekle(600); }
    if (o.some((x) => x !== '1/1')) throw new Error(o.join(' ')); return o; });
  sh('adb shell settings put secure long_press_timeout 500');
  await adim('benden sil', async () => { const r = await js("(()=>{const l=[...document.querySelectorAll('.sayfa .balon.ben')].filter(b=>{const r=b.getBoundingClientRect();return r.top>90&&r.bottom<innerHeight-120}).pop().getBoundingClientRect();return [l.x+18,l.y+14]})()"), x = Math.round(r[0] * oran), y = Math.round(r[1] * oran + ust); sh(`adb shell input swipe ${x} ${y} ${x} ${y} 900`); await bekle(700); await js("[...document.querySelectorAll('.ms-sec button')].find(b=>/Benden/.test(b.textContent)).setAttribute('data-dene','1');1"); await dokun('[data-dene]'); await bekle(900); foto('b-silindi'); return await js("document.querySelector('#tost').textContent"); });
  await adim('kelam sil', async () => { await js("E.tumSayfalariKapat();E.git('profil');(()=>{const r=E.rpc;E.rpc=(a,b)=>a==='kelam_sil'?Promise.resolve(true):r(a,b)})();1"); await bekle(1500); await dokun('#govde [data-is=kelam-menu]'); await bekle(800); const id = await js("document.querySelector('#katman [data-is=kelam-sil]').dataset.id"); await dokun('#katman [data-is=kelam-sil]'); await bekle(900); await js("[...document.querySelectorAll('#katman button')].find(b=>b.textContent.trim()==='Sil').setAttribute('data-dene2','1');1"); await dokun('[data-dene2]'); await bekle(1500); foto('b-kelam'); const n = await js(`document.querySelectorAll('#govde [data-kelam="${id}"]').length`); if (n) throw new Error('duruyor'); });
  await js("E.tumSayfalariKapat();1");
  for (let n = 1; n <= 6; n++) await adim('tanıtım ve film ' + n, async () => {
    const pid = sh('adb shell pidof ' + P).trim();
    await js("Object.keys(localStorage).filter(k=>/tanitim/.test(k)).forEach(k=>localStorage.removeItem(k));localStorage.setItem('dene_tanitim','1');setTimeout(()=>location.reload(),50);1"); await bekle(2500); try { ws.close(); } catch (_) { /* kapalı */ } await baglan();
    await kosul("document.querySelector('.emn .tn-ileri')", 30000); await bekle(700); for (let i = 0; i < 4; i++) { await dokun('.tn-ileri'); await bekle(900); }
    await kosul("document.querySelector('.ter.kod')", 9000); await kosul("!document.querySelector('.isik')&&!document.querySelector('.emn')&&document.querySelectorAll('#sura-liste .kelam').length>0", 30000);
    const y = sh('adb shell pidof ' + P).trim(); if (y !== pid) throw new Error('uygulama yeniden başladı ' + pid + ' → ' + y); return pid; });
  await adim('üç düğmeli gezinme', async () => { sh('adb shell cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.threebutton'); await bekle(6000); foto('z-uc'); try { ws.close(); } catch (_) { /* kapalı */ } await baglan(); await kosul("window.E&&!document.querySelector('#kabuk').hidden"); const c = await js(CUBUK); if (!/^\s*(0px)?\s/.test(c)) throw new Error('çubuk ' + c); return c; });
  await adim('JS hatası yok', async () => { const l = await js('window._hata'); if (l && l.length) throw new Error(l.join(' | ')); });
  console.log('kötü', kotu); process.exit(0);
})().catch((e) => { console.log('DURDU', e.message); process.exit(0); });
