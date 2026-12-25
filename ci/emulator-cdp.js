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
  await adim('eski üye tanıtımı ve filmi görür', async () => {
    await js("Object.keys(localStorage).filter(k=>/tanitim/.test(k)).forEach(k=>localStorage.removeItem(k));localStorage.setItem('dene_tanitim','1');setTimeout(()=>location.reload(),50);1"); await bekle(2500); try { ws.close(); } catch (_) { /* kapalı */ } await baglan();
    await kosul("document.querySelector('.emn .tn-ileri')", 30000); await bekle(900); foto('13-tanitim'); for (let i = 0; i < 4; i++) { await dokun('.tn-ileri'); await bekle(1100); }
    await kosul("document.querySelector('.ter.kod')", 8000); const T = `(()=>{const t=document.querySelector('canvas.isik'),x=t&&t.getContext('2d');let dolu=-1;try{const v=x.getImageData(0,0,t.width,t.height).data;dolu=0;for(let i=3;i<v.length;i+=40)if(v[i])dolu++}catch(e){dolu=String(e)}return JSON.stringify({w:t&&t.width,h:t&&t.height,kayip:x&&x.isContextLost&&x.isContextLost(),dolu,hata:_hata,kap:t&&t.parentNode.className,muzik:[E.sesHazirla(E.ahitSesi).currentTime,E.sesHazirla(E.ahitSesi).paused,E.sesHazirla(E.ahitSesi)._calan]})})()`;
    console.log('   film', await js(T)); await bekle(1500); foto('14-film-kod'); console.log('   film', await js(T)); await bekle(2500); foto('15-film-mahya'); console.log('   film', await js(T)); await bekle(1500); foto('15b-film'); const t = await kosul("!document.querySelector('.isik')&&!document.querySelector('.emn')&&document.querySelectorAll('#sura-liste .kelam').length>0", 25000); await bekle(500); foto('16-film-sonu'); console.log('   hatalar', await js('JSON.stringify(_hata)')); return { t, muzik: await js("E.sesHazirla(E.ahitSesi).error&&E.sesHazirla(E.ahitSesi).error.code"), isaret: await js("localStorage.getItem('erkam_tanitim_ben')") };
  });
  await adim('ikinci açılışta tanıtım yok', async () => { await js('setTimeout(()=>location.reload(),50);1'); await bekle(2500); try { ws.close(); } catch (_) { /* kapalı */ } await baglan(); await kosul("document.querySelector('#acilis').hidden&&document.querySelectorAll('#sura-liste .kelam').length>0", 30000); await bekle(1500); if (await js("!!document.querySelector('.emn')")) throw new Error('yine açıldı'); });
  await adim('kopyala panoya yazar', () => js("Android.kopyala('deneme')"));
  await adim('titreşim çağrıları', () => js("['tik','hafif','orta','ac','kapa','basari','hata'].map(t=>{Android.dokun(t);return t}).length"));
  await adim('Suffe rafı', async () => { await js("E.git('suffe')"); await kosul("document.querySelectorAll('.kt-raf').length>4"); await bekle(2500); foto('08-suffe'); sh('adb shell input swipe 500 1700 500 700 700'); await bekle(1500); foto('09-suffe-alt'); return js("getComputedStyle(document.querySelector('.kt-tahta')).height"); });
  await adim('Gayemiz çizimleri', async () => { await js("E.git('gayemiz')"); await bekle(3000); foto('10-gayemiz'); });
  await adim('Neşret açılışı', async () => { await js("E.git('sura')"); await bekle(900); const s = await js("new Promise(c=>{const t=performance.now();E.is.nesret();const n=document.querySelector('.nesir');Promise.all(n.getAnimations({subtree:true}).map(a=>a.finished)).then(()=>c(Math.round(performance.now()-t)))})"); foto('11-nesret'); await js('E.katmanKapat()'); await bekle(500); return { ms: s }; });
  await adim('aşağı çekince sessiz tazelenir', async () => { await js("ORNEK.kelam();document.querySelector('#govde').scrollTop=0;1"); await bekle(400); sh('adb shell input swipe 540 700 540 1500 600'); await kosul("document.querySelector('#sura-liste .kelam').textContent.includes('modemin yönetim')", 8000); return js("document.querySelector('#govde').style.transform"); });
  await adim('koyu tema', async () => { await js("E.git('suffe');E.tercih('fecr','0');E.temaUygula();1"); await bekle(900); foto('12-koyu'); await js("E.tercih('fecr','1');E.temaUygula();1"); });
  for (let i = 0; i < 5 && await js('E.yigin.length'); i++) { await js('E.sayfaKapat()'); await bekle(900); }
  await js("E.git('sura')"); await bekle(900);
  await adim('sohbet açılır', async () => { await js("E.git('mesajlar')"); await bekle(900); foto('02-mesajlar'); await dokun('.sohbet-satir'); await kosul("document.querySelectorAll('.balonlar .balon').length>10"); await bekle(700); await js(IZLE); });
  let kl;
  await adim('klavye açılır, yazı alanı üstünde kalır', async () => { const b = await js('innerHeight'); await dokun('.yaz.sb textarea'); await kosul('innerHeight<' + (b - 120), 12000); await bekle(700); kl = await js("document.querySelector('.yaz.sb').getBoundingClientRect().top"); foto('03-klavye'); return { once: b, simdi: await js('innerHeight'), yaz: kl }; });
  await adim('GIF klavyenin yerine gelir, sohbet kaymaz', async () => { await js('_izle(1500)'); await dokun('.sb-gif'); await bekle(1900); foto('04-gif'); const o = await ozet(); o.panel = await js("document.querySelector('.sb-panel').getBoundingClientRect().height"); if (o.enAz < kl - 24 || o.enCok > kl + 24) throw new Error('kaydı ' + JSON.stringify(o) + ' beklenen ' + kl); return o; });
  await adim('klavyeye dönüş, sohbet kaymaz', async () => { await js('_izle(1500)'); await dokun('.sb-gif'); await bekle(2000); foto('05-klavyeye'); const o = await ozet(); o.panel = await js("document.querySelector('.sb-panel').hidden"); if (!o.panel || o.enAz < kl - 24 || o.enCok > kl + 24) throw new Error('kaydı ' + JSON.stringify(o) + ' beklenen ' + kl); return o; });
  await adim('GIF arama klavyeyle', async () => { await dokun('.sb-gif'); await bekle(1200); await dokun('.gf-bul'); await bekle(1500); sh('adb shell input text cuma'); await bekle(1500); foto('06-arama'); await kosul("document.querySelectorAll('.pn-ic .gf').length===1"); return js('[innerHeight,document.querySelector(".sb-panel").getBoundingClientRect().height]'); });
  await adim('GIF gönderilir', async () => { const n = await js("document.querySelectorAll('.balon').length"); await dokun('.pn-ic .gf'); await kosul("document.querySelectorAll('.balon').length>" + n); });
  await adim('geri tuşu sırayla kapatır', async () => { for (let i = 0; i < 3 && await js("!document.querySelector('.sb-panel').hidden"); i++) { sh('adb shell input keyevent 4'); await bekle(900); } if (!await js('E.yigin.length')) throw new Error('sohbet de kapandı'); });
  await adim('yazıyor balonu mesaja dönüşür', async () => { await js('E.yaziyor(E.yigin[0].kisiId,true)'); await bekle(500); foto('07-yaziyor'); await js("E.yigin[0].gel({id:990001,gonderen:E.yigin[0].kisiId,icerik:'Emülatörden selam yoldaş.',olusturma:new Date().toISOString(),ek:null})"); await bekle(500); return js("[!document.querySelector('.yz-b'),[...document.querySelectorAll('.balon')].pop().textContent.slice(0,30)]"); });
  await adim('JS hatası yok', async () => { const l = await js('window._hata'); if (l.length) throw new Error(l.join(' | ')); });
  console.log('kötü', kotu); process.exit(0);
})().catch((e) => { console.log('DURDU', e.message); process.exit(0); });
