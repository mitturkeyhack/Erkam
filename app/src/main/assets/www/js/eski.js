// ERKAM — çok eski Android System WebView uygulamayı bozuk gösterir ya da hiç açamaz: sebebini söyler, güncelletir.
// Eski sürümlerin de çalıştırabilmesi için bilerek eski söz dizimiyle yazıldı; ilk yüklenen betik budur.
(function () {
  if (window.CSS && CSS.supports && CSS.supports('selector(:has(a))')) return;
  function goster() {
    var d = document.createElement('div');
    d.setAttribute('style', 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:99999;background:#071513;color:#EAF4F0;font-family:sans-serif;text-align:center;overflow:auto');
    d.innerHTML = '<div style="max-width:340px;margin:22vh auto 0;padding:0 26px;box-sizing:border-box">' +
      '<div style="font-size:22px;font-weight:700;margin-bottom:12px">Telefonunun bir parçası eskimiş</div>' +
      '<div style="font-size:16px;line-height:1.55;color:#B4C9C2;margin-bottom:26px">ERKAM\'ın düzgün açılması için Play Store\'dan “Android System WebView” uygulamasını güncelle, sonra ERKAM\'ı yeniden aç.</div>' +
      '<a href="market://details?id=com.google.android.webview" style="display:block;padding:16px;border-radius:16px;background:#2BC493;color:#071513;font-size:17px;font-weight:700;text-decoration:none">Güncelle</a>' +
      '<div id="eski-gec" style="padding:18px;font-size:15px;color:#B4C9C2">Yine de devam et</div></div>';
    document.body.appendChild(d);
    document.getElementById('eski-gec').onclick = function () { document.body.removeChild(d); };
  }
  if (document.body) goster(); else document.addEventListener('DOMContentLoaded', goster);
})();
