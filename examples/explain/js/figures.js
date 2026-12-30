/* LIVE FIGURE: the average cost of one inspection as a function of the threshold. It computes the real formula, never a picture of it.
   healthy ~ N(3, 1), worn ~ N(6, 1) in mm/s; 5 % of the machines are worn; a needless stop costs 2 000 DH; the slider is the cost of a breakdown. */
(function () {
  'use strict';
  var box = document.getElementById('live-cost'); if (!box) return;
  var P = .05, STOP = 2000, M0 = 3, M1 = 6;
  function phi(z) { var t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989422804 * Math.exp(-z * z / 2), q = d * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - q : q; }
  function cost(t, c) { return (1 - P) * STOP * (1 - phi(t - M0)) + P * c * phi(t - M1); }
  function best(c) { return (M0 + M1) / 2 + Math.log((1 - P) * STOP / (P * c)) / (M1 - M0); }
  var fr = function (v, d) { return v.toLocaleString('fr-FR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  var W = 804, H = 300, L = 16, R = 560, B = 262, TOP = 2600, X = function (t) { return L + (t - 1) / 7 * (R - L); }, Y = function (v) { return B - v / TOP * 240; };
  box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><defs><clipPath id="cost-clip"><rect x="0" y="4" width="' + R + '" height="262"/></clipPath></defs>' +
    '<path class="ax" d="M' + L + ' ' + B + ' H' + R + '"/><text x="' + R + '" y="' + (B + 28) + '" text-anchor="end" class="q">seuil</text><text x="' + L + '" y="40" class="q">coût moyen</text>' +
    '<g clip-path="url(#cost-clip)"><path class="cu"/></g><path class="dr"/><circle class="pt" r="9"/>' +
    '<text x="608" y="96" class="q">seuil à choisir</text><text x="608" y="136" class="v t"></text><text x="608" y="196" class="q">coût par contrôle</text><text x="608" y="236" class="v c"></text></svg>' +
    '<div class="sl"><span>une panne coûte</span><input type="range" min="10000" max="200000" step="5000" value="40000" aria-label="coût d’une panne"><b></b></div>';
  var $ = function (s) { return box.querySelector(s); }, input = $('input');
  function draw() {
    var c = +input.value, t = best(c), d = ''; for (var x = 1; x <= 8.001; x += .05) d += (d ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(Math.min(cost(x, c), 9e3)).toFixed(1);
    $('.cu').setAttribute('d', d); $('.dr').setAttribute('d', 'M' + X(t) + ' ' + B + ' V' + Y(cost(t, c))); $('.pt').setAttribute('cx', X(t)); $('.pt').setAttribute('cy', Y(cost(t, c)));
    $('.t').textContent = fr(t, 1) + ' mm/s'; $('.c').textContent = fr(cost(t, c)) + ' DH'; $('.sl b').textContent = fr(c) + ' DH';
  }
  input.addEventListener('input', draw); draw(); window.__cost = { cost: cost, best: best };
})();
