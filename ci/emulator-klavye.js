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
  await js("(document.querySelector('#eski-gec')||{click(){}}).click();1"); await bekle(1500);
  await adim('açılış, Şûra', async () => ({ ek: await kosul("window.E&&document.querySelector('#acilis').hidden&&document.querySelectorAll('#sura-liste .kelam').length>0", 40000) }));
  await bekle(1500); oran = await js('devicePixelRatio'); ust = +(sh('adb shell dumpsys window displays').match(/statusBars[^\n]*?frame=\[0,0\]\[\d+,(\d+)\]/) || [0, 0])[1] || 0;
  if (!ust) { const h = +sh('adb shell wm size').match(/x(\d+)/)[1]; ust = Math.max(0, Math.round((h - (await js('innerHeight')) * oran) * .55)); }
  { const h = +sh('adb shell wm size').match(/x(\d+)/)[1], f = Math.round(h - (await js('innerHeight')) * oran), c = Math.round((await js("parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cubuk'))||0")) * oran); if (c && ust < f - 20) ust = f; }
  console.log('oran', oran, 'üst', ust, 'pencere', await js('[innerWidth,innerHeight]'), await js('navigator.userAgent')); foto('01-sura');

  const api = +sh('adb shell getprop ro.build.version.sdk'); console.log('Android API', api);
  const dur = () => js("[innerHeight,E.yigin.length,E.katmanlar.length,document.activeElement?document.activeElement.tagName:'',Math.round((document.querySelector('#sayfalar>.sayfa')||document.body).getBoundingClientRect().left)]");
  const kapat = async () => { for (let i = 0; i < 6 && await js('E.yigin.length+E.katmanlar.length'); i++) { await js('handleBack()'); await bekle(800); } };
  const kare = `window._kare=(ms)=>{window._k=[];let o=performance.now(),b=o;(function k(){const t=performance.now();_k.push(Math.round(t-o));o=t;if(t-b<ms)requestAnimationFrame(k)})();return 1};1`; await js(kare);
  const sohbet = async () => { await kapat(); await js("E.ekran!=='mesajlar'&&E.git('mesajlar')"); await bekle(900); await dokun('#govde [data-is=sohbet-ac]'); await kosul("document.querySelectorAll('.balon').length>2"); await bekle(1000); };
  const oda = async () => { await kapat(); await js("E.odaSayfa('o1',E.veri.odalar&&E.veri.odalar[0]);1"); await kosul("document.querySelector('.sayfa[data-sayfa=oda] textarea')"); await bekle(1500); };
  const klavye = async (sec) => { const b = await js('innerHeight'); await dokun(sec || '.sayfa .yaz textarea'); await kosul('innerHeight<' + (b - 120), 12000); await bekle(700); return b; };
  // İlk geri yalnız klavyeyi kapatır (sayfa yerinden oynamaz), ikincisi sayfayı
  const iki = async (ad, ac, geri, sec) => adim(ad, async () => {
    await ac(); const b = await klavye(sec), n = await js('E.yigin.length'); foto('k-' + ad.replace(/[^a-z0-9]+/gi, '-') + '-1');
    await js('_kare(1300)'); await geri(); await bekle(1500); const a = await dur(), k1 = await js('Math.max(..._k)'); foto('k-' + ad.replace(/[^a-z0-9]+/gi, '-') + '-2');
    if (a[1] !== n || a[0] < b - 60 || a[4] !== 0) throw new Error('ilk geri: ' + JSON.stringify({ once: b, n, a }));
    await js('_kare(1300)'); await geri(); await bekle(1500); const c = await dur(), k2 = await js('Math.max(..._k)');
    if (c[1] !== n - 1) throw new Error('ikinci geri: ' + JSON.stringify(c)); return { enUzunKare: [k1, k2] };
  });
  const tus = () => sh('adb shell input keyevent 4');
  const kenar = async () => { const [g, y] = sh('adb shell wm size').match(/(\d+)x(\d+)/).slice(1).map(Number); sh(`adb shell input swipe 3 ${Math.round(y * .33)} ${Math.round(g * .6)} ${Math.round(y * .335)} 260`); };
  await iki('ilk sohbet, tuş', sohbet, tus);
  await iki('ikinci sohbet, tuş', sohbet, tus);
  await iki('oda, tuş', oda, tus);
  // --- mesaj menüsü (gerçek dokunuş)
  const G = "[...document.querySelectorAll('.sayfa .balon')].filter(b=>{const r=b.getBoundingClientRect();return r.top>80&&r.bottom<innerHeight-70})";
  const yer = async (k) => { const r = await js(`(()=>{const r=(${k}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); return [Math.round(r[0] * oran), Math.round(r[1] * oran + ust)]; };
  const uzunBas = async (k, ms = 700) => { const [x, y] = await yer(k); sh(`adb shell input swipe ${x} ${y} ${x} ${y} ${ms}`); await bekle(500); return [x, y]; };
  const kutu = "(()=>{const l=[...document.querySelectorAll('.mm-t,.mm-l')].map(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}),t=[...document.querySelectorAll('.mm-t button span')].map(e=>{const g=document.createRange();g.selectNodeContents(e);const q=g.getBoundingClientRect(),r=e.parentNode.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1&&q.top>=r.top-1&&q.bottom<=r.bottom+1});return l.length===2&&l.every(Boolean)&&t.length>=6&&t.every(Boolean)})()";
  await adim('menü: basılı tut', async () => { await sohbet(); await js(`window._mb=${G}.filter(b=>!b._m.ek&&!b._m.benden).pop();window._my=_mb.getBoundingClientRect().top;1`); await uzunBas('_mb'); foto('m-menu'); if (!await js(kutu)) throw new Error('kutular'); if (await js('Math.abs(_mb.getBoundingClientRect().top-_my)') > 1) throw new Error('baloncuk oynadı'); return await js("document.querySelector('.mm-l').textContent"); });
  await adim('menü: geri tuşu kapatır', async () => { tus(); await bekle(700); const a = await dur(); if (a[2] || a[1] !== 1) throw new Error(JSON.stringify(a)); });
  for (const ms of [360, 420, 480, 540]) await adim('menü: erken bırakma ' + ms, async () => { await uzunBas('_mb', ms); const k = await js('E.katmanlar.length'), i = await js("!!_mb.querySelector('.if')"); await js('E.tumKatmanlariKapat();1'); await bekle(500); if (k !== 1 || i) throw new Error(k + ' ' + i); });
  await adim('menü: kaydırıp bırakınca ifade', async () => { const [x, y] = await yer('_mb'); sh(`adb shell input motionevent DOWN ${x} ${y}`); await kosul("document.querySelector('.mm-t')", 4000); await bekle(400); const [a, b] = await yer("document.querySelector('.mm-t button:nth-child(3)')"); for (let i = 1; i < 5; i++) sh(`adb shell input motionevent MOVE ${Math.round(x + (a - x) * i / 4)} ${Math.round(y + (b - y) * i / 4)}`); await bekle(300); foto('m-kaydir'); sh(`adb shell input motionevent UP ${a} ${b}`); await bekle(900); foto('m-hap');
    const h = await js("(_mb.querySelector('.if')||{}).textContent"); if (h !== '😂') throw new Error('ifade ' + h); return await js("(()=>{const h=_mb.querySelector('.if'),r=h.getBoundingClientRect(),g=document.createRange();g.selectNodeContents(h.firstChild);const q=g.getBoundingClientRect(),l=[...document.querySelectorAll('.sayfa .balon')],n=l[l.indexOf(_mb)+1],o={ic:q.top>=r.top-1&&q.bottom<=r.bottom+1&&q.left>=r.left&&q.right<=r.right,komsu:!n||r.bottom<n.getBoundingClientRect().top};if(!o.ic||!o.komsu)throw new Error(JSON.stringify(o));return o})()"); });
  await adim('menü: açılma hızı', async () => { const l = []; for (let i = 0; i < 5; i++) { l.push(await js("(()=>{const r=_mb.getBoundingClientRect(),o={x:r.x+20,y:r.y+15},t=performance.now();E.tumKatmanlariKapat();_mb.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:o.x,clientY:o.y}));document.querySelector('.mm-l').offsetHeight;return Math.round(performance.now()-t)})()")); await bekle(300); await js('E.tumKatmanlariKapat();1'); await bekle(300); } return l; });
  await adim('menü: klavye açıkken', async () => { await klavye(); await js(`window._mb=${G}.filter(b=>!b._m.ek).pop();1`); const b = await js('innerHeight'); await js("window._lg=[];window._lt=performance.now();['touchstart','touchend','touchcancel','pointercancel','mousedown','contextmenu','focusout','focusin','blur','resize','click'].forEach(a=>window.addEventListener(a,e=>_lg.push(Math.round(performance.now()-_lt)+a+':'+((e.target&&(e.target.className||e.target.tagName))||'win')+(a==='focusout'?String(new Error().stack).split('\\n').slice(2,5).join('|'):'')+' '+innerHeight),true));1"); await uzunBas('_mb'); console.log('iz', JSON.stringify(await js('_lg')), await js('document.activeElement.tagName')); foto('m-klavye'); const s = await js(kutu), h = await js('innerHeight'); if (!s || Math.abs(h - b) > 30) throw new Error(s + ' ' + b + ' ' + h); tus(); await bekle(900); const g = await dur(); if (g[2] || Math.abs(g[0] - b) > 30) throw new Error('geri: ' + JSON.stringify(g)); await uzunBas('_mb', 360); await js("[...document.querySelectorAll('.mm-l button')].find(b=>/Yanıtla/.test(b.textContent)).setAttribute('data-dene','1');1"); await dokun('[data-dene]'); await bekle(700); sh('adb shell input text yanit'); await bekle(500); foto('m-yanit'); await dokun('.sb-gon'); await bekle(1200); foto('m-alinti'); if (!await js("[...document.querySelectorAll('.balon.ben')].some(b=>b.querySelector('.yn')&&/yanit/.test(b.textContent))")) throw new Error('alıntı yok'); });
  await adim('menü: ilet ve bütün ifadeler', async () => { await kapat(); await sohbet(); await js(`window._mb=${G}.filter(b=>!b._m.ek).pop();1`); await uzunBas('_mb'); await js("[...document.querySelectorAll('.mm-l button')].find(b=>/İlet/.test(b.textContent)).setAttribute('data-dene','1');1"); await dokun('[data-dene]'); await bekle(1300); foto('m-ilet'); tus(); await bekle(900); await uzunBas('_mb'); await dokun('[data-arti]'); await bekle(1200); foto('m-hepsi'); tus(); await bekle(900); const a = await dur(); if (a[2]) throw new Error(JSON.stringify(a)); });
  await adim('klavyesiz tek geri', async () => { await sohbet(); tus(); await bekle(1200); const a = await dur(); if (a[1]) throw new Error(JSON.stringify(a)); });
  await adim('üstteki ok klavyeyle tek dokunuş', async () => { await sohbet(); await klavye(); await dokun('.sayfa .ust [data-is=geri]'); await bekle(1500); const a = await dur(); if (a[1]) throw new Error(JSON.stringify(a)); });
  await adim('hızlı iki geri', async () => { await sohbet(); await klavye(); sh('adb shell "input keyevent 4; input keyevent 4"'); await bekle(1800); const a = await dur(); if (a[1]) throw new Error(JSON.stringify(a)); });
  await js("(()=>{const r=E.rpc,d=[{id:1,kategori:'siber',baslik:'Güçlü şifre nasıl oluşturulur?',ozet:'Tek bir cümleyle hatırlanan, kırılması zor şifreler.',icerik:'## Uzunluk önce gelir\\nDört rastgele kelime yeter.',sure_dk:10,yayinda:true}];E.rpc=function(a){return a==='yonetim_dersler'?Promise.resolve(d):r.apply(this,arguments)}})();1");
  await adim('profil', async () => { await kapat(); await js("E.git('profil');1"); await bekle(1500); foto('y-profil'); });
  await iki('künye, tuş', async () => { await kapat(); await js("E.git('profil');1"); await bekle(900); await dokun('.pr-duz'); await bekle(1200); foto('y-kunye'); }, tus, '#k-bio');
  await adim('fotoğraf paneli', async () => { await js("E.git('profil');1"); await bekle(700); await dokun('.pr-duz'); await bekle(1000); await dokun('.kn-foto'); await bekle(900); foto('y-foto'); const v = await js("!!document.querySelector('.sc')"); tus(); await bekle(1000); const a = await dur(); if (v && (a[2] || !a[1])) throw new Error(JSON.stringify(a)); return { panel: v }; });
  const ders = async () => { await kapat(); await js("E.yonetimSayfa('suffe');1"); await bekle(1500); await dokun('[data-d=yeni]'); await bekle(1200); };
  await iki('ders, tuş', async () => { await ders(); foto('y-ders'); }, tus, '#d-icerik');
  await adim('ders yazma', async () => { await ders(); await dokun('.dz-kat'); await bekle(900); foto('y-kategori'); await dokun('[data-sc=adap]'); await bekle(900); await klavye('#d-icerik'); await dokun('[data-alt]'); sh('adb shell input text merhaba'); await bekle(1200); foto('y-ders-yaz'); const v = await js("[document.querySelector('#d-icerik').value,document.activeElement.id,document.querySelector('.dz-arac').getBoundingClientRect().bottom<=innerHeight+1,innerHeight]"); if (!/^## \S/.test(v[0]) || v[1] !== 'd-icerik' || !v[2]) throw new Error(JSON.stringify(v)); return v; });
  if (api >= 29) {
    sh('adb shell cmd overlay enable com.android.internal.systemui.navbar.gestural'); await bekle(5000);
    if (api < 33) { try { ws.close(); } catch (e) { /* kapalı */ } sh('adb shell am force-stop ' + P + '; adb shell am start -W -n ' + P + '/.MainActivity'); await bekle(8000); await baglan(); await js("(document.querySelector('#eski-gec')||{click(){}}).click();1"); await kosul("window.E&&document.querySelectorAll('#sura-liste .kelam').length>0", 40000); await js(kare); await bekle(1500); }

    await iki('sohbet, kenardan', sohbet, kenar); await iki('oda, kenardan', oda, kenar);
  }
  await adim('JS hatası yok', async () => { const l = await js('window._hata'); if (l && l.length) throw new Error(l.join(' | ')); });
  console.log('kötü', kotu); process.exit(0);
})().catch((e) => { console.log('DURDU', e.message); process.exit(0); });
