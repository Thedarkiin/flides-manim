/* VERSIONS OF THE SAME DECK, from the address. Load right after the slides, before every other script.
     index.html           the full talk
     index.html?short     only the title and the slides marked class="step core" (backups stay reachable)
     index.html?print     one page per slide, everything revealed, scenes and clips on their last picture: print it to PDF
     index.html?check     the checks (js/check-layout.js); open check.html to run them at every screen size
   Also takes the speaker notes out of the slides: <aside class="notes">…</aside>, shown by js/presenter.js. */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search), all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var Deck = window.Deck = { SHORT: q.has('short'), PRINT: q.has('print'), CHECK: q.has('check'), problems: [], notes: {} };
  Deck.isMain = function (s) { return s.getAttribute('data-fixed') !== '1' && s.id !== 'overview'; };
  Deck.hasShort = !!document.querySelector('.step.core');
  Deck.VIEW = q.has('view');                                                    // ?view: this page is a small screen inside the presenter window (js/presenter.js)

  /* ---------- the page as it was written, before any script touches it: what js/edit.js changes and saves ---------- */
  var html = document.documentElement, attrs = function (e) { return [].map.call(e.attributes, function (a) { return ' ' + a.name + '="' + a.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"'; }).join(''); }, node = function (n) { return n.nodeType === 8 ? '<' + '!--' + n.data + '-->' : n.nodeType === 3 ? n.data : n.outerHTML; };
  var root = document.getElementById('flides'), me = document.currentScript, top = [].map.call(document.childNodes, function (n) { return n.nodeType === 8 ? node(n) + '\n' : ''; }).join(''), head = document.head.innerHTML, open = ['<html' + attrs(html) + '>', '<body' + attrs(document.body) + '>'], gap = document.head.previousSibling, first = [];
  for (var c = document.body.firstChild; c && c !== me; c = c.nextSibling) first.push(c === root ? null : node(c));
  /* long pictures and fonts are left out of the draft kept by the browser when the file already holds them */
  var hash = function (s) { for (var h = 7, i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + s.length; }, held = {}, thin = function (s) { return s.replace(/data:[\w/+.-]+;base64,[\w+/=]{2000,}/g, function (u) { var k = hash(u); return held[k] ? '@@' + k + '@@' : u; }); }, full = function (s) { return s.replace(/@@(\w+)@@/g, function (x, k) { return held[k] || x; }); };
  (document.head.innerHTML + root.outerHTML).replace(/data:[\w/+.-]+;base64,[\w+/=]{2000,}/g, function (u) { held[hash(u)] = u; return u; });
  var LOOK = document.getElementById('deck-edit-look'); Deck.look = LOOK ? JSON.parse(LOOK.getAttribute('data-look')) : { root: {}, dark: {} }; Deck.look.faces = LOOK ? [].map.call(LOOK.sheet.cssRules, function (r) { return r.type === 5 && { name: r.style.getPropertyValue('font-family').replace(/["']/g, ''), uri: (/url\("?([^")]+)/.exec(r.style.getPropertyValue('src')) || [])[1], weight: r.style.getPropertyValue('font-weight'), style: r.style.getPropertyValue('font-style') }; }).filter(Boolean) : [];
  Deck.lookCss = function () { var L = Deck.look, vars = function (o) { return Object.keys(o).map(function (k) { return k + ': ' + o[k] + ';'; }).join(' '); }; return L.faces.map(function (f) { return '@font-face { font-family: "' + f.name + '"; ' + (f.weight ? 'font-weight: ' + f.weight + '; ' : '') + (f.style ? 'font-style: ' + f.style + '; ' : '') + 'font-display: block; src: url("' + f.uri + '"); }\n'; }).join('') + (Object.keys(L.root).length ? ':root { ' + vars(L.root) + ' }\n' : '') + (Object.keys(L.dark).length ? '.dark, .step[data-tone="dark"] { ' + vars(L.dark) + ' }\n' : ''); };
  Deck.drawLook = function () { var s = document.getElementById('deck-edit-look'); if (!s) { s = document.createElement('style'); s.id = 'deck-edit-look'; } s.textContent = Deck.lookCss(); document.head.append(s); };
  Deck.draftKey = 'deck-draft:' + location.pathname; var base = hash(root.outerHTML + (LOOK ? LOOK.textContent : ''));
  Deck.pack = function () { return JSON.stringify({ base: base, slides: thin(Deck.src.innerHTML), look: { root: Deck.look.root, dark: Deck.look.dark, faces: Deck.look.faces.map(function (f) { return Object.assign({}, f, { uri: thin(f.uri) }); }) } }); };
  Deck.hold = function () { (Deck.src.outerHTML + Deck.lookCss()).replace(/data:[\w/+.-]+;base64,[\w+/=]{2000,}/g, function (u) { held[hash(u)] = u; return u; }); };       // called once the file holds them too
  Deck.sameAs = function (text) { var d = new DOMParser().parseFromString(text, 'text/html'), r = d.getElementById('flides'), l = d.getElementById('deck-edit-look'); return !!r && hash(r.outerHTML + (l ? l.textContent : '')) === base; };      // is this file the page as it was opened?
  Deck.keep = function () { try { localStorage.setItem(Deck.draftKey, Deck.pack()); return true; } catch (e) { return false; } };
  try {
    var draft = Deck.PRINT || Deck.VIEW && !q.has('draft') || Deck.CHECK ? null : JSON.parse(localStorage.getItem(Deck.draftKey));
    if (draft && (Deck.VIEW || sessionStorage.getItem('deck-resume'))) { root.innerHTML = full(draft.slides); Deck.look = draft.look; Deck.look.faces.forEach(function (f) { f.uri = full(f.uri); }); Deck.drawLook(); }
    else if (draft) Deck.pending = { same: draft.base === base };
    if (!Deck.VIEW) sessionStorage.removeItem('deck-resume');
  } catch (e) { console.warn('draft not read:', e.message); }
  Deck.src = root.cloneNode(true); Deck.pair = new WeakMap();
  (function walk(a, b) { Deck.pair.set(a, b); for (var i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); })(root, Deck.src);
  Deck.build = function () {
    var h = document.createElement('template'), L = Deck.look, some = L.faces.length || Object.keys(L.root).length || Object.keys(L.dark).length, inner = head.replace(/\s*<style id="deck-edit-look"[\s\S]*?<\/style>/, '');
    if (some) inner = inner.replace(/\s*$/, '') + '\n    <style id="deck-edit-look" data-look="' + JSON.stringify({ root: L.root, dark: L.dark }).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '">\n' + Deck.lookCss() + '</style>\n';
    for (var last = [], n = me; n; n = n.nextSibling) if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.tagName)) last.push(node(n));        // what the scripts added to the page is not kept
    return '<!doctype html>\n' + top + open[0] + '\n<head>' + inner + '</head>\n' + open[1] + first.map(function (x) { return x === null ? Deck.src.outerHTML : x; }).join('') + last.join('').replace(/\s+$/, '') + '\n</body>\n</html>\n';
  };

  if (Deck.SHORT) {
    if (!Deck.hasShort) Deck.problems.push({ slide: '(deck)', element: '?short', problem: 'no slide is marked class="step core": the short version does not exist', text: '' });
    else {
      all('#flides .step').filter(function (s) { return Deck.isMain(s) && s.id !== 'title' && !s.classList.contains('core'); }).forEach(function (s) { s.remove(); });
      all('#flides .part').forEach(function (p) { if (!all('.step', p).some(Deck.isMain)) p.remove(); });
    }
  }
  all('#flides aside.notes').forEach(function (n) { var s = n.closest('.step'); if (s) Deck.notes[s.id] = n.innerHTML.trim(); n.remove(); });
  if (Deck.PRINT) document.documentElement.classList.add('printing');
  /* the cover title takes the largest size that fits, whatever its length: on the lines the author chose, then on as many as needed */
  Deck.fitCover = function (h) {
      var s = h.closest('.step'), own = Deck.pair.get(h); if (!s || s.clientWidth < 1200 || own && own.style.fontSize) return; h.style.fontSize = ''; if (getComputedStyle(h).fontSize !== '176px') return;      // css/deck.css gave this title its own size
      var most = s.clientWidth - 192, low = s.clientHeight - 96, sizes = [176, 152, 132, 112, 96, 84];
      for (var k = 0; k < sizes.length * 2; k++) { h.style.fontSize = sizes[k % sizes.length] + 'px'; h.style.whiteSpace = k < 4 ? 'nowrap' : ''; if (k >= 4 && k < sizes.length) continue; if (h.scrollWidth <= most && h.offsetTop + h.offsetHeight <= low) break; }
  };
  document.fonts.ready.then(function () { all('.cover h1').forEach(Deck.fitCover); });

  /* ---------- one page per slide ---------- */
  Deck.print = function () {
    all('.slide_step').forEach(function (e) { e.classList.add('slide_step_visible'); });
    all('.step').filter(Deck.isMain).forEach(function (s) { s.dispatchEvent(new CustomEvent('flides:stepenter', { bubbles: true })); });       // lets a live figure draw itself
    var clips = all('video').map(function (v) {
      return new Promise(function (done) {
        var late = setTimeout(function () { console.error('clip not printed:', v.dataset.src || v.src); done(); }, 8000);
        v.muted = true; v.preload = 'auto'; if (!v.getAttribute('src') && v.dataset.src) v.src = v.dataset.src; else v.load();
        v.addEventListener('loadedmetadata', function () { v.currentTime = Math.max(0, v.duration - .05); }, { once: true });
        v.addEventListener('seeked', function () { var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); c.className = v.className; c.style.cssText = v.style.cssText + (v.classList.contains('led') ? ';opacity:1' : ';width:100%;height:100%;display:block'); v.replaceWith(c); clearTimeout(late); done(); }, { once: true });
      });
    });
    var maths = new Promise(function (r) { addEventListener('load', function () { r(window.MathJax && MathJax.startup && MathJax.startup.promise); }); if (document.readyState === 'complete') r(window.MathJax && MathJax.startup && MathJax.startup.promise); });
    return Promise.all(clips.concat([maths, document.fonts.ready, window.Scenes ? Scenes.finish() : 0])).then(function () { document.documentElement.classList.add('print-ready'); window.__printReady = true; console.log('PRINT: ready, ' + all('.step').filter(Deck.isMain).length + ' pages'); });
  };
})();
