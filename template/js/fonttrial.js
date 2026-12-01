/* Font trial: lets the user judge title fonts on the real slides instead of in a list.
   Active only with ?fonts in the address (index.html?fonts#/title). Press F to cycle through the candidates;
   a small label names the current one. List the candidates in <script> window.FONT_TRIAL = [...] </script>
   before this file, each { name, family, src, weight, size } (size: the h2 size that fits that face).
   Remove the script tag once the user has chosen, and set the font in deck.css. */
(function () {
  if (!/[?&]fonts\b/.test(location.search) || !window.FONT_TRIAL) return;
  var list = window.FONT_TRIAL, i = 0;
  var css = list.map(function (f) {
    return f.src ? '@font-face{font-family:"' + f.family + '";src:url("' + f.src + '");font-weight:' + (f.weight || 400) + ';font-display:block}' : '';
  }).join('');
  var st = document.createElement('style'); document.head.appendChild(st);
  var tag = document.createElement('div');
  tag.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:60;padding:8px 14px;border-radius:18px;' +
    'background:var(--accent);color:var(--bg);font:600 14px/1 var(--sans)';
  document.body.appendChild(tag);
  function apply() {
    var f = list[i];
    st.textContent = css + ':root{--hand:"' + f.family + '",sans-serif}' +
      'h1,h2,.sec-name,.k3 .nh,#cap .flow .fb b{font-weight:' + (f.weight || 400) + '}' + (f.size ? 'h2{font-size:' + f.size + 'px}' : '');
    tag.textContent = 'Police ' + (i + 1) + '/' + list.length + ' : ' + f.name + '   (F pour changer)';
  }
  document.addEventListener('keyup', function (e) { if (e.key === 'f' || e.key === 'F') { i = (i + 1) % list.length; apply(); } });
  window.__fontTrial = function (k) { i = k % list.length; apply(); };
  apply();
})();
