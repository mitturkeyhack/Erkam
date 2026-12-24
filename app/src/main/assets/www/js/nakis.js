// Künyeye göre örgünün sıklığı, yönü ve yıldızların iç dolgusu değişir.
(function (E) {
  'use strict';
  E.nakis = function (kunye) {
    var n = 17;
    for (var c of String(kunye)) n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0;
    var ad = 'orgu' + n, boy = 66 + n % 34;
    var yildiz = 'M0 -36 11 -26 25 -25 26 -11 36 0 26 11 25 25 11 26 0 36 -11 26 -25 25 -26 11 -36 0 -26 -11 -25 -25 -11 -26Z';
    return '<svg class="nakis" width="100%" height="100%" aria-hidden="true"><defs><pattern id="' + ad +
      '" patternUnits="userSpaceOnUse" width="' + boy + '" height="' + boy + '" viewBox="0 0 72 72" patternTransform="rotate(' + (n % 5 * 11.25) + ')">' +
      '<g transform="translate(36 36)" stroke="currentColor" fill="none"><path d="' + yildiz +
      '" opacity=".45"/><path d="M-36 -15L-15 -36M15 -36L36 -15M36 15L15 36M-15 36L-36 15M-25 -25L25 -25 25 25 -25 25Z M0 -35L35 0 0 35 -35 0Z" opacity=".24"/>' +
      '<path d="' + yildiz + '" transform="scale(' + (.36 + (n % 19) / 70) + ')" fill="currentColor" fill-opacity=".09" opacity=".6"/></g></pattern></defs>' +
      '<rect width="100%" height="100%" fill="url(#' + ad + ')"/></svg>';
  };
})(window.E);
