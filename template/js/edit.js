/* EDIT THE DECK IN THE PAGE, without a prompt: press E, or the "Modifier" / "Edit" button.
     left: the slides (click, drag to reorder); middle: the slide itself; right: the chosen element, the style of the whole deck, the notes
     a click selects, another click types; drag to move (it snaps to the other elements); handles resize; Delete, Ctrl+D, Ctrl+Z, Ctrl+S
     fonts: a file (button, or dropped on the page) or one installed on this computer; pictures: a file, a drop, or Ctrl+V
   Saving writes the same page again, whole: index.html in its folder, or the single file. Nothing leaves the computer.
   How it stays clean: js/versions.js keeps a copy of the slides as they were written (Deck.src). Every change is made twice, on the slide that is
   shown and on that copy, and only the copy is saved: no trace of the camera, the reveals or MathJax. Load after presenter.js. */
(function () {
  'use strict';
  if (!window.Deck || !Deck.src || Deck.PRINT || Deck.VIEW || Deck.CHECK) return;
  var fr = (document.documentElement.lang || 'en').slice(0, 2) === 'fr', T = function (f, e) { return fr ? f : e; };
  var all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); }, html = document.documentElement;
  var on = false, sel = null, typing = null, before = '', shown = '', loose = true, undo = [], redo = [];          // what is being done
  var dirty = false, kept = true, file = null, wrote = null;                                                       // what is saved: kept = the draft fits in the browser, wrote = the text last written
  var P = null, TOP = null, STRIP = null, box = null, halo = null, guides = null, tab = 'el', rest = 'el', open = '', fresher = null;      // the screen
  var UI = '#deck-edit, #deck-top, #deck-strip, #deck-toast, #deck-turn';
  var tag = function (n, a, kids) { var e = document.createElement(n); Object.keys(a || {}).forEach(function (k) { if (a[k] == null || a[k] === false) return; k === 'text' ? e.textContent = a[k] : k.slice(0, 2) === 'on' ? e.addEventListener(k.slice(2), a[k]) : e.setAttribute(k, a[k] === true ? '' : a[k]); }); (kids || []).forEach(function (k) { if (k) e.append(k); }); return e; };
  var slide = function () { return document.querySelector('#flides .step.active'); }, tone = function () { return slide().getAttribute('data-tone') === 'dark' ? 'dark' : 'root'; }, wide = function () { return slide().offsetWidth > 1200; };

  /* ---------- the shown slide and its clean copy ---------- */
  var src = function (e) { return Deck.pair.get(e); }, back = new WeakMap();
  function pair(a, b) { Deck.pair.set(a, b); back.set(b, a); for (var i = 0; i < b.children.length && i < a.children.length; i++) if (a.children[i].tagName === b.children[i].tagName) pair(a.children[i], b.children[i]); }
  (function () { var w = document.createTreeWalker(document.getElementById('flides'), 1), n = w.currentNode; do { var s = src(n); if (s) back.set(s, n); } while ((n = w.nextNode())); })();
  var where = function (s) { var p = []; while (s !== Deck.src) { p.unshift([].indexOf.call(s.parentNode.children, s)); s = s.parentNode; } return p; };
  var find = function (p) { return p.reduce(function (n, i) { return n.children[i]; }, Deck.src); };
  function maths(e) { if (/\\\(|\\\[/.test(e.textContent) && window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([e]).catch(function () {}); }

  /* ---------- one change = a record that can be played both ways ---------- */
  var DO = {
    html: function (c, v) { var s = find(c.at), l = back.get(s); s.innerHTML = v; l.innerHTML = v; pair(l, s); all('.slide_step', l).forEach(function (x) { x.classList.add('slide_step_visible'); }); maths(l); if (l.matches('.cover h1') && Deck.fitCover) Deck.fitCover(l); },
    style: function (c, v) { var s = find(c.at), l = back.get(s); Object.keys(v).forEach(function (k) { s.style.setProperty(k, v[k]); l.style.setProperty(k, v[k]); }); if (!s.getAttribute('style')) s.removeAttribute('style'); if ('font-size' in v && l.matches('.cover h1') && Deck.fitCover) Deck.fitCover(l); },
    attr: function (c, v) { var s = find(c.at), l = back.get(s); [s, l].forEach(function (e) { v === null ? e.removeAttribute(c.name) : e.setAttribute(c.name, v); }); if (c.name === 'data-words' && window.Scenes) Scenes.words(l); },
    node: function (c, v) {                                   // v: the element's HTML, or null when it is not there
      var up = find(c.up), lup = back.get(up); if (v === null) { var g = up.children[c.i]; back.get(g) && back.get(g).remove(); g.remove(); if (sel && !sel.isConnected) pick(null); return; }
      var t = document.createElement('template'); t.innerHTML = v; var s = t.content.firstElementChild, l = document.importNode(s, true), next = up.children[c.i]; up.insertBefore(s, next || null); lup.insertBefore(l, next && back.get(next) || null); pair(l, s); maths(l); pick(l); },
    look: function (c, v) { var L = Deck.look[c.tone]; v === '' || v == null ? delete L[c.name] : L[c.name] = v; Deck.drawLook(); if (window.Scenes) Scenes.repaint(); fresh(true); },
    face: function (c, v) { Deck.look.faces = v; Deck.drawLook(); fresh(true); },
    notes: function (c, v) { var s = Deck.src.querySelector('#' + CSS.escape(c.id)), n = s.querySelector('aside.notes'); if (!n) { n = document.createElement('aside'); n.className = 'notes'; s.append('    ', n, '\n'); } n.innerHTML = v; Deck.notes[c.id] = v; if (Deck.notesChanged) Deck.notesChanged(); }
  };
  function change(kind, c, a, b) { if (JSON.stringify(a) === JSON.stringify(b)) return; c.kind = kind; c.a = a; c.b = b; var last = undo[undo.length - 1]; if (last && c.merge && last.merge === c.merge && Date.now() - last.t < 1500) { last.b = b; last.t = Date.now(); } else { c.t = Date.now(); undo.push(c); } redo = []; DO[kind](c, b); touched(); }
  function step(from, to, k) { stop(); var c = from.pop(); if (!c) { if (k === 'a') restore(); return; } DO[c.kind](c, c[k]); to.push(c); touched(); }
  function touched() { dirty = true; clearTimeout(touched.t); touched.t = setTimeout(function () { kept = Deck.keep(); top(); }, 400); fresh(); draw(); }
  function style(e, v) { var s = src(e), a = {}; Object.keys(v).forEach(function (k) { a[k] = s.style.getPropertyValue(k); }); change('style', { at: where(s), merge: 'style' + where(s) + Object.keys(v) }, a, v); }

  /* ---------- choosing with the mouse ---------- */
  var PIC = 'img, video, canvas.scene, svg';
  var hasText = function (e) { return [].some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); }) || e.querySelector(':scope > mjx-container'); };
  function under(x, y) {
    var list = document.elementsFromPoint(x, y), i, e, r;
    for (i = 0; i < list.length; i++) {
      e = list[i].closest('mjx-container') ? list[i].closest('mjx-container').parentNode : list[i]; if (!e.closest('#flides .step.active') || e.matches('.step')) continue;
      while (!hasText(e) && e.parentNode && getComputedStyle(e).display === 'inline') e = e.parentNode;
      if (hasText(e)) { while (/^inline$/.test(getComputedStyle(e).display) && !e.parentNode.matches('.step')) e = e.parentNode; if (!src(e)) continue; r = document.createRange(); r.selectNodeContents(e); if (e === sel || [].some.call(r.getClientRects(), function (q) { return x >= q.left - 8 && x <= q.right + 8 && y >= q.top - 4 && y <= q.bottom + 4; })) return e; }
    }
    for (i = 0; i < list.length; i++) { e = list[i].closest && list[i].closest(PIC); if (e && e.closest('.step.active') && src(e)) return e; }
    return null;
  }
  var mover = function (e) { while (e && !e.matches('.step')) { if (getComputedStyle(e).position === 'absolute') return e; e = e.parentNode; } return null; };
  function pick(e) { if (typing && e !== typing) stop(); if (e !== sel) open = ''; sel = e; tab = e ? 'el' : rest; draw(); }
  // Enter types a "\n", seen while typing only: it is saved as <br>. The line ends of the page's own code are not line breaks, so they are closed up first.
  var flat = function (h) { return h.replace(/(<br\s*\/?>)\s*\n\s*/g, '$1').replace(/^\s*\n\s*|\s*\n\s*$/g, '').replace(/\s*\n\s*/g, ' '); };
  function type(e) {
    if (typing === e || !hasText(e) || !src(e)) return; stop(); typing = e; before = src(e).innerHTML; loose = !/^pre/.test(getComputedStyle(e).whiteSpace); var h = loose ? flat(before) : before; if (e.innerHTML !== h) { e.innerHTML = h; pair(e, src(e)); } shown = tidy(h);
    e.setAttribute('contenteditable', 'plaintext-only'); e.focus({ preventScroll: true }); draw();
  }
  function tidy(h) { var t = document.createElement('template'); t.innerHTML = h; all('*', t.content).forEach(function (x) { x.classList.remove('slide_step_visible', 'slide_step_hidden'); if (!x.getAttribute('class')) x.removeAttribute('class'); x.removeAttribute('contenteditable'); }); return t.innerHTML.replace(/\n+$/, '').replace(/&nbsp;(?=\S)(?![:;!?»%])/g, ' '); }
  function stop() { if (P && P.contains(document.activeElement)) document.activeElement.blur(); if (!typing) return; var e = typing; typing = null; e.removeAttribute('contenteditable'); var now = tidy(e.innerHTML), v = loose ? now.replace(/\n/g, '<br>') : now;
    if (now !== shown && v !== before) return change('html', { at: where(src(e)) }, before, v);
    if (e.innerHTML !== before) { e.innerHTML = before; pair(e, src(e)); all('.slide_step', e).forEach(function (x) { x.classList.add('slide_step_visible'); }); } maths(e); draw(); }

  var drag = null, hover = null;
  function down(e) {
    if (!on || !e.target.closest || e.target.closest(UI)) return; var h = e.target.getAttribute('data-handle');
    if (h) { drag = { size: h, e: sel, x: e.clientX, w: sel.offsetWidth, h: sel.offsetHeight }; e.preventDefault(); e.stopPropagation(); return; }
    var hit = under(e.clientX, e.clientY); if (typing && hit === typing) { e.stopPropagation(); return; } e.stopPropagation(); e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); var was = sel; pick(hit); if (!hit) return;
    var m = mover(hit); drag = { m: m, x: e.clientX, y: e.clientY, again: was === hit, hit: hit, left: m && m.offsetLeft, top: m && m.offsetTop, width: m && m.offsetWidth };
  }
  var scale = function () { var s = slide(); return s.getBoundingClientRect().width / s.offsetWidth; };
  function move(e) {
    if (!drag) { hover = on && !typing && !(e.target.closest && e.target.closest(UI)) ? under(e.clientX, e.clientY) : null; if (on) document.body.style.cursor = hover ? mover(hover) ? 'move' : 'pointer' : ''; return; }
    var k = scale(), dx = (e.clientX - drag.x) / k, dy = (e.clientY - drag.y) / k; hover = null;
    if (drag.size) { var w = Math.max(48, Math.round((drag.w + dx) / 8) * 8), v = { width: w + 'px', 'max-width': 'none' }; if (drag.size === 'corner' && src(drag.e).style.height) v.height = Math.round(drag.h * w / drag.w) + 'px'; style(drag.e, v); return; }
    if (!drag.m || !drag.did && Math.abs(dx) + Math.abs(dy) < 6) return; drag.did = true; place(drag.m, drag.left + dx, drag.top + dy, drag.width, e.altKey);
  }
  /* it sticks to the centre of the slide and to the edges of its neighbours (Alt: free), otherwise to a grid of 8 */
  function snap(m, at, size, axis, free) {
    var up = m.offsetParent, h = axis === 'x', full = h ? up.offsetWidth : up.offsetHeight, near = null, reach = 6 / scale(); if (free) return { at: Math.round(at) };
    var lines = [full / 2].concat.apply([full / 2], all('*', up).filter(function (e) { return e !== m && e.offsetParent === up && !m.contains(e) && !e.contains(m) && e.offsetWidth && getComputedStyle(e).position === 'absolute' && !e.matches('.fil, .notes'); }).map(function (e) { var a = h ? e.offsetLeft : e.offsetTop, b = h ? e.offsetWidth : e.offsetHeight; return b > full * .9 ? [a] : [a, a + b / 2, a + b]; }));
    lines.forEach(function (l) { [0, size / 2, size].forEach(function (part) { var d = l - at - part; if (Math.abs(d) <= reach && (!near || Math.abs(d) < Math.abs(near.d))) near = { d: d, line: l }; }); });
    var mid = full / 2 - at - size / 2; if (Math.abs(mid) <= reach) near = { d: mid, line: full / 2 };                    // the middle of the slide wins over a neighbour
    return near ? { at: Math.round(at + near.d), line: near.line } : { at: Math.round(at / 8) * 8 };
  }
  function place(m, x, y, w, free) {
    if (!src(m)) return; var a = snap(m, x, w, 'x', free), b = snap(m, y, m.offsetHeight, 'y', free), r = m.offsetParent.getBoundingClientRect(), k = scale();
    guides.replaceChildren(a.line == null ? '' : tag('i', { style: 'left:' + (r.left + a.line * k) + 'px;top:' + r.top + 'px;width:1px;height:' + r.height + 'px' }), b.line == null ? '' : tag('i', { style: 'top:' + (r.top + b.line * k) + 'px;left:' + r.left + 'px;height:1px;width:' + r.width + 'px' }));
    style(m, { left: a.at + 'px', top: b.at + 'px', right: 'auto', bottom: 'auto', width: w + 'px' });
  }
  function up(e) { if (guides) guides.replaceChildren(); if (!drag) return; var d = drag; drag = null; if (d.hit && !d.did && d.again) { type(d.hit); caret(e); } }
  function caret(e) { var r = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY), s = getSelection(); if (r && typing && typing.contains(r.startContainer)) { s.removeAllRanges(); s.addRange(r); } }
  function part(css, name) {                                  // the words selected while typing, not the whole text
    var s = getSelection(); if (!typing || !s.rangeCount || s.isCollapsed || !typing.contains(s.anchorNode) || !typing.contains(s.focusNode)) return false;
    var r = s.getRangeAt(0), w = document.createElement(name); if (css) w.setAttribute('style', css); w.append(r.extractContents()); r.insertNode(w); s.selectAllChildren(w); return true;
  }

  /* ---------- keys: while editing, none of them moves the talk ---------- */
  function key(e) {
    var field = e.target.closest && e.target.closest('input, textarea, select, #deck-edit [contenteditable]'), k = e.key.toLowerCase(), down = e.type === 'keydown', cmd = e.ctrlKey || e.metaKey;
    if (!on) { if (!field && !down && k === 'e' && !cmd && !e.altKey) { e.stopImmediatePropagation(); enter(); } return; }
    e.stopImmediatePropagation(); if (cmd && k === 's') { e.preventDefault(); if (down) { stop(); save(); } return; } if (!down) return;
    if (typing) { if (k === 'escape') stop(); else if (k === 'enter') { e.preventDefault(); document.execCommand('insertLineBreak'); } else if (cmd && (k === 'b' || k === 'i')) { e.preventDefault(); part('', k); } return; }
    if (field) { if (k === 'escape') e.target.blur(); return; }
    if (cmd && (k === 'z' || k === 'y')) { e.preventDefault(); k === 'y' || e.shiftKey ? step(redo, undo, 'b') : step(undo, redo, 'a'); return; }
    if (cmd && k === 'd') { e.preventDefault(); if (sel) twin(); return; }
    if (cmd && k === 'b' && sel && hasText(sel)) { e.preventDefault(); return bold(); }
    if (cmd) return; if (e.target.closest && e.target.closest('button') && (k === 'enter' || k === ' ')) return;
    if (k === 'escape') return sel ? pick(null) : leave(); if (k === 'pagedown' || k === 'pageup') { e.preventDefault(); return go(k === 'pagedown' ? 1 : -1); } if (!sel) { if (/^arrow/.test(k)) { e.preventDefault(); go(k === 'arrowright' || k === 'arrowdown' ? 1 : -1); } return; }
    if (k === 'enter' || k === 'f2') { e.preventDefault(); type(sel); } else if (k === 'delete' || k === 'backspace') { e.preventDefault(); remove(); }
    else if (/^arrow/.test(k)) { e.preventDefault(); var m = mover(sel), n = e.shiftKey ? 1 : 8; if (m) style(m, { left: m.offsetLeft + (k === 'arrowright' ? n : k === 'arrowleft' ? -n : 0) + 'px', top: m.offsetTop + (k === 'arrowdown' ? n : k === 'arrowup' ? -n : 0) + 'px', right: 'auto', bottom: 'auto', width: m.offsetWidth + 'px' }); }
  }
  function remove() { var s = src(sel), up = s.parentNode; change('node', { up: where(up), i: [].indexOf.call(up.children, s) }, s.outerHTML, null); }
  function add(h) { stop(); var s = src(slide()); change('node', { up: where(s), i: s.children.length }, null, h); }
  function twin() { stop(); var s = src(sel), c = s.cloneNode(true); [c].concat(all('[id]', c)).forEach(function (x) { x.removeAttribute('id'); }); if (getComputedStyle(sel).position === 'absolute') { c.style.left = sel.offsetLeft + 32 + 'px'; c.style.top = sel.offsetTop + 32 + 'px'; c.style.right = c.style.bottom = 'auto'; } change('node', { up: where(s.parentNode), i: [].indexOf.call(s.parentNode.children, s) + 1 }, null, c.outerHTML); }
  function addText() { var w = wide(); add('<p class="at" style="position: absolute; left: ' + (w ? 480 : 240) + 'px; top: ' + (w ? 400 : 280) + 'px; width: ' + (w ? 640 : 420) + 'px; font-size: ' + (w ? 36 : 24) + 'px">' + T('Nouveau texte', 'New text') + '</p>'); type(sel); document.execCommand('selectAll'); }
  function addPicture(u, x, y) { var w = wide(); add('<img class="at" alt="" style="position: absolute; left: ' + (x == null ? w ? 480 : 240 : x) + 'px; top: ' + (y == null ? w ? 240 : 160 : y) + 'px; width: ' + (w ? 640 : 420) + 'px" src="' + u + '">'); }

  /* ---------- slides: written in the copy, then the page starts again from it ---------- */
  var flow = function () { return all('.step', Deck.src).filter(Deck.isMain); }, extra = function () { return all('#flides .step').filter(function (s) { return s.getAttribute('data-fixed') === '1' && !s.classList.contains('section'); }); };
  function slides(what, id, to) {                             // what: new, copy, delete, move (to = its new place, counted without it)
    stop(); var s = Deck.src.querySelector('#' + CSS.escape(id || slide().id)), F = flow(), i = F.indexOf(s), goal = s.id; if (i < 0) return toast(T('Cette diapo est une annexe : ses textes se changent ici, sa place se change dans le fichier.', 'This slide is an annex: its texts can be changed here, its place only in the file.'));
    if (what === 'delete' && F.length < 2 || what === 'move' && to === i) return;
    var past = JSON.parse(sessionStorage.getItem('deck-before') || '[]'), kept0 = Deck.src; past.push({ at: slide().id, pack: Deck.pack() });
    for (;;) { try { sessionStorage.setItem('deck-before', JSON.stringify(past.slice(-8))); break; } catch (e) { past.shift(); if (!past.length) { sessionStorage.removeItem('deck-before'); break; } } }
    Deck.src = kept0.cloneNode(true); F = flow(); s = F[i];                                 // on a copy: if the draft does not fit, nothing has changed
    var name = function (b) { var n = 2; while (Deck.src.querySelector('#' + CSS.escape(b + '-' + n))) n++; return b + '-' + n; };
    if (what === 'delete') { goal = (F[i + 1] || F[i - 1]).id; s.remove(); }
    if (what === 'copy' || what === 'new') {
      var c = s.cloneNode(true); c.id = goal = name(what === 'new' ? T('diapo', 'slide') : s.id); all('[id]', c).forEach(function (x) { x.removeAttribute('id'); }); c.setAttribute('data-y', +(s.getAttribute('data-y') || 0) + 60 * F.length + 1200); c.removeAttribute('data-starter');
      if (what === 'new') { ['data-job', 'data-yes'].forEach(function (a) { c.removeAttribute(a); }); c.className = 'step core'; c.innerHTML = '\n    <div class="txt wide"><h2>' + T('Titre de la diapo', 'Slide title') + '</h2></div>\n    <aside class="notes"></aside>\n'; } s.after('\n\n', c);
    }
    if (what === 'move') {                                    // the places on the canvas stay, the slides change place
      var spot = F.map(function (x) { return ['data-x', 'data-y'].map(function (a) { return x.getAttribute(a); }); }), others = F.filter(function (x) { return x !== s; }), next = others[to];
      next ? next.before(s, '\n\n') : others[others.length - 1].after('\n\n', s);
      flow().forEach(function (x, n) { ['data-x', 'data-y'].forEach(function (a, k) { spot[n][k] === null ? x.removeAttribute(a) : x.setAttribute(a, spot[n][k]); }); });
    }
    if (Deck.keep()) return resume(goal); Deck.src = kept0; past.pop(); sessionStorage.setItem('deck-before', JSON.stringify(past));
    toast(T('Trop d’images ou de polices pour le brouillon du navigateur : enregistre d’abord (Ctrl+S), puis recommence.', 'Too many pictures or fonts for the browser’s draft: save first (Ctrl+S), then try again.'));
  }
  function resume(id) { dirty = false; sessionStorage.setItem('deck-resume', '1'); sessionStorage.setItem('deck-editing', JSON.stringify({ tab: rest, scroll: STRIP ? STRIP.scrollTop : 0 })); location.hash = '#/' + id; location.reload(); }
  function restore() { var past = JSON.parse(sessionStorage.getItem('deck-before') || '[]'), last = past.pop(); if (!last) return; try { localStorage.setItem(Deck.draftKey, last.pack); } catch (e) { return toast(T('Impossible de revenir en arrière : enregistre d’abord.', 'Cannot go back: save first.')); } sessionStorage.setItem('deck-before', JSON.stringify(past)); resume(last.at); }
  function show(id) { stop(); pick(null); window.__deckShow(id, 99); finished(); draw(); marks(true); }
  function go(d) { var F = all('#flides .step').filter(Deck.isMain).concat(extra()), n = F[F.indexOf(slide()) + d]; if (n) show(n.id); }

  /* ---------- saving ---------- the first time, Chrome and Edge ask which file; the choice is remembered for the next days */
  var shelf = function (mode, f) { return new Promise(function (ok) { try { var q = indexedDB.open('deck-files', 1); q.onupgradeneeded = function () { q.result.createObjectStore('f'); }; q.onerror = function () { ok(null); }; q.onsuccess = function () { try { var r = f(q.result.transaction('f', mode).objectStore('f')); r.onsuccess = function () { ok(r.result || null); }; r.onerror = function () { ok(null); }; } catch (e) { ok(null); } }; } catch (e) { ok(null); } }); };
  var page = function () { return decodeURIComponent(location.pathname.split('/').pop() || 'index.html') || 'index.html'; };
  async function sameFile(h) {                              // never write over another file, or over changes made elsewhere since this page was opened
    var old = await (await h.getFile()).text(); if (!old || old === wrote) return true;
    if (!/id="flides"/.test(old)) return confirm(T('« ' + h.name + ' » n’est pas un deck. L’écraser quand même ?', '“' + h.name + '” is not a slide deck. Overwrite it anyway?'));
    return Deck.sameAs(old) || confirm(T('« ' + h.name + ' » n’est pas identique à ce que cette page a ouvert : un autre deck, ou modifié depuis. Le remplacer ?', '“' + h.name + '” differs from what this page opened: another deck, or changed since. Replace it?'));
  }
  async function save(w0) {                                  // w0: the presenter window, when the button pressed is there
    var away = w0 && w0.showSaveFilePicker; w0 = away ? w0 : window; var text = Deck.build(), name = page(), again = false;
    try {
      if (window.showSaveFilePicker) {
        if (!file) { var h = await shelf('readonly', function (s) { return s.get(location.pathname); }); if (h && h.queryPermission) try { if (await h.queryPermission({ mode: 'readwrite' }) === 'granted' || !away && await h.requestPermission({ mode: 'readwrite' }) === 'granted') { await h.getFile(); file = h; } } catch (e) { file = null; } }
        if (!file) { toast(T('Choisis le fichier du deck : ', 'Choose the deck’s own file: ') + name, true); file = await w0.showSaveFilePicker({ id: 'deck', suggestedName: name, types: [{ description: 'HTML', accept: { 'text/html': ['.html'] } }] }); }
        if (file.getFile && !await sameFile(file)) { file = null; return toast(T('Pas enregistré.', 'Not saved.')); }
        var w = await file.createWritable(); await w.write(text); await w.close(); wrote = text; if (file.name === name) Deck.hold(); shelf('readwrite', function (s) { return s.put(file, location.pathname); }); toast(T('Enregistré dans ', 'Saved in ') + file.name);
      } else { again = true; var a = tag('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/html' })), download: name }); html.append(a); a.click(); a.remove(); toast(T('Téléchargé : mets ce fichier à la place de l’ancien ' + name + '.', 'Downloaded: put this file in place of the old ' + name + '.')); }
    } catch (e) { if (e.name === 'AbortError') return toast(T('Pas enregistré.', 'Not saved.')); file = null; return toast(T('Pas enregistré : ', 'Not saved: ') + e.message); }
    dirty = false; kept = true; clearTimeout(touched.t); if (!again) localStorage.removeItem(Deck.draftKey); top();
  }
  var quietly = function (e) { e.stopPropagation(); };      // the deck listens to clicks too
  function toast(m, stay, act) { var t = document.getElementById('deck-toast') || tag('div', { id: 'deck-toast', role: 'status', onclick: quietly }); t.replaceChildren(tag('span', { text: m })); (act || []).forEach(function (a) { t.append(tag('button', { type: 'button', text: a[0], onclick: function () { t.remove(); a[1](); } })); }); html.append(t); clearTimeout(toast.t); if (!stay) toast.t = setTimeout(function () { t.remove(); }, act ? 9000 : 4500); }
  Deck.toast = toast; Deck.save = save;
  Deck.setNotes = function (id, h) { change('notes', { id: id, merge: 'notes' + id }, Deck.notes[id] || '', tidy(h).replace(/\n/g, '<br>')); };

  /* ---------- pictures ---------- */
  var read = function (f) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsDataURL(f); }); };
  function take(accept, many, then) { var i = tag('input', { type: 'file', accept: accept, multiple: many }); i.addEventListener('change', function () { if (i.files.length) then([].slice.call(i.files)); }); i.click(); }
  async function picture(f) {                                // kept inside the page, reduced to 2400 px when it is heavy
    var u = await read(f); if (f.size < 6e5 || /svg|gif/.test(f.type)) return u;
    var m = new Image(); m.src = u; await m.decode(); var k = Math.min(1, 2400 / m.width), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); return c.toDataURL('image/webp', .88);
  }
  var unread = function () { toast(T('Cette image ne peut pas être lue.', 'This picture cannot be read.')); };
  function replace(img, u) { change('attr', { at: where(src(img)), name: 'src' }, src(img).getAttribute('src'), u); }

  /* ---------- fonts: from a file or from this computer, kept inside the page ---------- */
  var FONT = /\.(ttf|otf|woff2?|ttc)$/i, WORDS = [[/thin|hairline/i, 100], [/(extra|ultra) ?-?light/i, 200], [/light/i, 300], [/medium/i, 500], [/(semi|demi) ?-?bold/i, 600], [/(extra|ultra) ?-?bold/i, 800], [/bold/i, 700], [/black|heavy/i, 900]];
  var weightOf = function (s) { var w = WORDS.find(function (x) { return x[0].test(s); }); return w ? w[1] : 400; }, clean = function (s) { return s.replace(/["'\\;{}<>@]/g, ' ').replace(/\s+/g, ' ').trim(); };
  function describe(buf, name) {                             // family, weight and slant written in a .ttf or .otf; the file name for the compressed ones
    var base = name.replace(/\.\w+$/, ''), out = { family: clean(base.replace(/[-_ ]*(thin|hairline|(extra|ultra)?-?light|regular|roman|book|medium|(semi|demi|extra|ultra)?-?bold|black|heavy|italic|oblique)/gi, '').replace(/[-_]+/g, ' ')) || clean(base), full: clean(base.replace(/[-_]+/g, ' ')), weight: weightOf(base), style: /italic|oblique/i.test(base) ? 'italic' : 'normal' }, v = new DataView(buf), k = v.getUint32(0);
    if (k === 0x74746366) throw Error(T('une collection .ttc ne marche pas dans une page ; il faut un .ttf ou un .otf', 'a .ttc collection does not work in a page; use a .ttf or .otf')); if (k !== 0x00010000 && k !== 0x4F54544F && k !== 0x74727565) return out;
    var tab = {}, i, n = v.getUint16(4); for (i = 0; i < n; i++) { var p = 12 + i * 16; tab[String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3))] = v.getUint32(p + 8); }
    if (tab.name) { var o = tab.name, str = o + v.getUint16(o + 4), ids = {}; for (i = 0; i < v.getUint16(o + 2); i++) { var r = o + 6 + i * 12, id = v.getUint16(r + 6), pf = v.getUint16(r); if (pf !== 3 && pf !== 0 || ids[id] && v.getUint16(r + 4) !== 0x409) continue; for (var s = '', q = 0; q < v.getUint16(r + 8); q += 2) s += String.fromCharCode(v.getUint16(str + v.getUint16(r + 10) + q)); ids[id] = s; } out.family = clean(ids[16] || ids[1] || out.family); out.full = clean(ids[4] || out.full); }
    if (tab['OS/2']) { out.weight = v.getUint16(tab['OS/2'] + 4) || out.weight; out.closed = (v.getUint16(tab['OS/2'] + 8) & 15) === 2; if (v.getUint16(tab['OS/2'] + 62) & 1) out.style = 'italic'; }
    if (tab.fvar) { var f = tab.fvar, a = f + v.getUint16(f + 4); for (i = 0; i < v.getUint16(f + 8); i++, a += v.getUint16(f + 10)) if (v.getUint32(a) === 0x77676874) out.weight = Math.round(v.getInt32(a + 4) / 65536) + ' ' + Math.round(v.getInt32(a + 12) / 65536); }
    return out;
  }
  async function loadFonts(files, role) {                    // one file keeps its full name ("Lato Bold"); several files of a family become its weights
    var got = [], bad = [];
    for (var f of files) try {
      var buf = await f.arrayBuffer(), d = describe(buf, f.name); await new FontFace('deck-try', buf).load(); if (f.size > 25e5) toast(T('Police lourde : ', 'Heavy font: ') + (f.size / 1e6).toFixed(1).replace('.', fr ? ',' : '.') + T(' Mo de plus dans le fichier.', ' MB more in the file.'));
      d.uri = (await read(new Blob([buf]))).replace(/^data:[^;,]*/, 'data:font/' + (/woff/i.test(f.name) ? f.name.split('.').pop().toLowerCase() : 'ttf')); got.push(d);
    } catch (e) { bad.push(f.name + (e.message && e.name === 'Error' ? ' (' + e.message + ')' : '')); }
    if (bad.length) toast(T('Police illisible : ', 'Unreadable font: ') + bad.join(', '), false); if (!got.length) return;
    var alone = got.length === 1, names = [], mine = Deck.look.faces.map(function (f) { return f.name; }), other = families().filter(function (n) { return mine.indexOf(n) < 0; });
    // a name the deck already has gets a 2: otherwise the browser would keep showing the old one
    var faces = got.map(function (d) { var n = alone ? d.full : d.family; if (other.indexOf(n) >= 0) n += ' 2'; if (names.indexOf(n) < 0) names.push(n); var f = { name: n, uri: d.uri }; if (!alone || / /.test(d.weight)) f.weight = String(d.weight); if (!alone && d.style === 'italic') f.style = 'italic'; return f; });
    var id = function (f) { return [f.name, f.weight || '', f.style || ''].join('|'); }, fresh = faces.map(id);
    change('face', {}, Deck.look.faces, Deck.look.faces.filter(function (x) { return fresh.indexOf(id(x)) < 0; }).concat(faces)); await Promise.all(names.map(function (n) { return document.fonts.load('40px "' + n + '"'); }));
    var closed = got.some(function (d) { return d.closed; }); if (closed) toast(T('Cette police se déclare interdite d’intégration : vérifie sa licence avant d’envoyer le deck.', 'This font declares that it must not be embedded: check its licence before sending the deck.'));
    if (role) use(role, names[0]); else { added = names[0]; tab = rest = 'look'; } open = ''; draw();
  }
  var added = '', fontFile = function (role) { take('.ttf,.otf,.woff,.woff2', true, function (f) { loadFonts(f, role); }); };
  var here = null;                                           // the families installed on this computer, once allowed
  async function installed() { try { here = {}; (await window.queryLocalFonts()).forEach(function (f) { (here[f.family] = here[f.family] || []).push(f); }); if (!Object.keys(here).length) throw 0; } catch (e) { here = null; toast(T('Le navigateur n’a pas donné accès aux polices de l’ordinateur. Charge un fichier de police à la place.', 'The browser did not give access to this computer’s fonts. Load a font file instead.')); } draw(); }
  async function fromHere(family, role) {
    var L = here[family], by = function (r) { return L.find(function (f) { return r.test(f.style); }); }, some = [by(/^(regular|normal|book|roman)$/i) || L[0], by(/^bold$/i), by(/^(italic|oblique)$/i)].filter(function (f, i, a) { return f && a.indexOf(f) === i; });
    try { loadFonts(await Promise.all(some.map(async function (f) { var b = await f.blob(); return new File([b], f.postscriptName + '.ttf'); })), role); } catch (e) { toast(T('Cette police ne peut pas être lue.', 'This font cannot be read.')); }
  }
  function lacks(name) {                                     // letters of the deck this font does not draw: they would silently come from another font
    var c = document.createElement('canvas').getContext('2d'), t = all('.step', Deck.src).map(function (s) { var x = s.cloneNode(true); all('.notes', x).forEach(function (n) { n.remove(); }); return x.textContent; }).join('').replace(/\\[(\[][\s\S]*?\\[)\]]/g, ''), size = function (ch, other) { c.font = '80px "' + name + '", ' + other; return c.measureText(ch).width; };
    return Array.from(new Set(t + t.toUpperCase())).filter(function (ch) { return /[\p{L}\p{N}]/u.test(ch) && size(ch, 'serif') !== size(ch, 'monospace'); }).slice(0, 12);
  }
  function use(role, name) { var v = name ? '"' + name + '", sans-serif' : ''; if (role === 'one') { if (sel) style(sel, { 'font-family': v }); } else { change('look', { tone: 'root', name: role }, Deck.look.root[role] || '', v); document.fonts.load('40px "' + name + '"').then(function () { if (window.Scenes) Scenes.repaint(); all('.cover h1').forEach(function (h) { if (Deck.fitCover) Deck.fitCover(h); }); fresh(true); }); } var no = lacks(name); if (name && no.length) toast(T('« ' + name + ' » ne dessine pas : ', '“' + name + '” does not draw: ') + no.join(' ') + T('. Ces lettres viendront d’une autre police.', '. These letters will come from another font.')); }
  function drop(name) { change('face', {}, Deck.look.faces, Deck.look.faces.filter(function (f) { return f.name !== name; })); ['--hand', '--sans'].forEach(function (r) { if (first(Deck.look.root[r] || '') === name) change('look', { tone: 'root', name: r }, Deck.look.root[r], ''); }); }
  var first = function (v) { return v.split(',')[0].replace(/["']/g, '').trim(); };
  var families = function () { var n = []; document.fonts.forEach(function (f) { var x = f.family.replace(/["']/g, ''); if (n.indexOf(x) < 0 && !/^MJX|^MathJax|^deck-try/.test(x)) n.push(x); }); return n.sort(); };

  /* files dropped on the page, pictures pasted */
  function files(list, x, y) {
    list = [].slice.call(list); var f = list.filter(function (q) { return FONT.test(q.name); }), p = list.filter(function (q) { return /^image\//.test(q.type); }); if (f.length) loadFonts(f);
    if (p.length) picture(p[0]).then(function (u) { var hit = x == null ? null : under(x, y); if (hit && hit.tagName === 'IMG') return replace(hit, u); var r = slide().getBoundingClientRect(), k = scale(), at = function (v) { return Math.max(0, Math.round(v / 8) * 8); }; x == null ? addPicture(u) : addPicture(u, at((x - r.left) / k - 160), at((y - r.top) / k - 120)); }, unread);
    if (!f.length && !p.length) toast(T('Ici, on dépose une image ou une police (.ttf, .otf, .woff2).', 'Drop a picture or a font here (.ttf, .otf, .woff2).'));
  }

  /* ---------- the slides on the left: small copies of the real ones, each in its own shadow so that nothing leaks ---------- */
  var sheet = null, seen = null;
  function small(live, wrap) {
    var c = live.cloneNode(true), k = 128 / live.offsetWidth, from = all('canvas, video', live), body = getComputedStyle(document.body);
    all('canvas, video', c).forEach(function (e, i) { var o = from[i], w = o.width || o.videoWidth, h = o.height || o.videoHeight; if (o.tagName === 'VIDEO' && (o.readyState < 2 || !w)) { var u = o.getAttribute('src') || o.dataset.src; if (!u) return; var v = tag('video', { 'class': e.className, style: e.getAttribute('style') || '', preload: 'metadata', src: u }); v.muted = true; v.addEventListener('loadedmetadata', function () { v.currentTime = Math.max(0, v.duration - .05); }); e.replaceWith(v); return; } if (!w || !h) return; var d = tag('canvas', { 'class': e.className, style: e.getAttribute('style') || '' }); d.width = 320; d.height = Math.round(320 * h / w); try { d.getContext('2d').drawImage(o, 0, 0, d.width, d.height); } catch (x) { return; } d.style.aspectRatio = w + '/' + h; e.replaceWith(d); });
    all('.slide_step', c).forEach(function (e) { e.classList.add('slide_step_visible'); }); all('[contenteditable]', c).forEach(function (e) { e.removeAttribute('contenteditable'); }); c.classList.add('active');
    c.style.cssText = 'position:absolute!important;left:0;top:0;margin:0;opacity:1!important;visibility:visible!important;transform-origin:0 0;transform:scale(' + k + ')!important';
    if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(all('style:not([data-tool]):not(#deck-edit-look)').map(function (s) { return s.textContent; }).join('\n')); }
    var root = wrap.shadowRoot || wrap.attachShadow({ mode: 'open' }), math = document.getElementById('MJX-SVG-global-cache'); root.adoptedStyleSheets = [sheet];
    var style = tag('style', { text: '#flides{position:absolute!important;inset:0;overflow:hidden;transform:none!important;background:var(--bg)}*{transition:none!important;animation:none!important}*{pointer-events:none!important}.fil,.notes{display:none!important}' }), dark = live.getAttribute('data-tone') === 'dark';
    var inner = tag('div', { id: 'flides', 'class': dark ? 'dark' : '', style: 'color:' + body.color + ';font-family:' + body.fontFamily.replace(/"/g, "'") + ';font-weight:' + body.fontWeight + ';line-height:' + body.lineHeight }); inner.append(c);
    var look = document.getElementById('deck-edit-look'); root.replaceChildren.apply(root, all('link[rel=stylesheet]').map(function (l) { return l.cloneNode(); }).concat([look ? tag('style', { text: look.textContent.replace(/@font-face[^}]*}/g, '') }) : '', style, math ? math.closest('svg').cloneNode(true) : '', inner]));
  }
  function strip() {
    var y = STRIP.scrollTop, F = all('#flides .step').filter(Deck.isMain), row = function (s, label, fixed) {
      var pic = tag('span', { 'class': 'pic' }), e = tag('div', { 'class': 'th', 'data-id': s.id, 'data-fixed': fixed, role: 'button', tabindex: 0, 'aria-label': label, onkeydown: function (q) { if (q.key === 'Enter') show(s.id); } }, [tag('b', { text: label }), pic]); pic.style.height = 128 * s.offsetHeight / s.offsetWidth + 'px';
      if (!fixed) e.append(tag('span', { 'class': 'do' }, [icon('copy', function () { slides('copy', s.id); }, T('Copier cette diapo', 'Copy this slide')), icon('bin', function () { slides('delete', s.id); }, T('Supprimer cette diapo (Ctrl+Z la remet)', 'Delete this slide (Ctrl+Z brings it back)'))])); seen.observe(e); return e;
    };
    if (seen) seen.disconnect(); seen = new IntersectionObserver(function (L) { L.forEach(function (x) { if (x.isIntersecting && !x.target.done) { x.target.done = true; small(document.getElementById(x.target.dataset.id), x.target.querySelector('.pic')); } }); }, { root: STRIP, rootMargin: '300px' });
    var X = extra(); STRIP.replaceChildren.apply(STRIP, F.map(function (s, i) { return row(s, String(i + 1)); }).concat([tag('button', { type: 'button', 'class': 'new', text: T('+ Nouvelle diapo', '+ New slide'), title: T('Après la diapo affichée', 'After the slide shown'), onclick: function () { slides('new'); } })], X.length ? [tag('h3', { text: T('Annexes', 'Annexes') })] : [], X.map(function (s) { return row(s, '·', true); })));
    STRIP.scrollTop = y; marks(true);
  }
  function marks(follow) { if (!STRIP) return; all('.th', STRIP).forEach(function (e) { var me = e.dataset.id === slide().id; e.classList.toggle('on', me); if (me && follow) { var r = e.getBoundingClientRect(), s = STRIP.getBoundingClientRect(); if (r.top < s.top + 8 || r.bottom > s.bottom - 8) e.scrollIntoView({ block: 'center' }); } }); }
  function fresh(every) { fresh.every = fresh.every || every === true; clearTimeout(fresher); fresher = setTimeout(function () { if (!on || !STRIP) return; all('.th', STRIP).forEach(function (e) { if (e.done && (fresh.every || e.dataset.id === slide().id)) { e.done = false; seen.unobserve(e); seen.observe(e); } }); fresh.every = false; }, 350); }
  var lift = null;
  function grab(e) { var t = e.target.closest('.th'); if (e.button || !t || e.target.closest('button')) return; e.preventDefault(); lift = { t: t, y: e.clientY, id: t.dataset.id }; STRIP.setPointerCapture(e.pointerId); }
  function carry(e) {
    if (!lift || lift.t.dataset.fixed != null || !lift.did && Math.abs(e.clientY - lift.y) < 6) return; lift.did = true; lift.t.classList.add('moving'); var R = STRIP.getBoundingClientRect(); if (e.clientY < R.top + 40) STRIP.scrollTop -= 16; if (e.clientY > R.bottom - 40) STRIP.scrollTop += 16;
    var L = all('.th:not([data-fixed])', STRIP).filter(function (x) { return x !== lift.t; }), k = L.findIndex(function (x) { var r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; }); lift.to = k < 0 ? L.length : k; all('.into, .after', STRIP).forEach(function (x) { x.classList.remove('into', 'after'); }); k < 0 ? L[L.length - 1].classList.add('after') : L[k].classList.add('into');
  }
  function letGo() { if (!lift) return; var d = lift; lift = null; d.t.classList.remove('moving'); all('.into, .after', STRIP).forEach(function (x) { x.classList.remove('into', 'after'); }); d.did ? slides('move', d.id, d.to) : show(d.id); }

  /* ---------- the panel ---------- */
  var hex = function (c) { var x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; return x.fillStyle; }, lum = function (h) { return [1, 3, 5].reduce(function (n, i, k) { var v = parseInt(h.substr(i, 2), 16) / 255; return n + [.2126, .7152, .0722][k] * (v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); }, 0); };
  var ratio = function (a, b) { var x = lum(hex(a)), y = lum(hex(b)); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  var ROLE = [['--title', T('Titres', 'Titles')], ['--text', T('Texte', 'Text')], ['--accent', T('Principale', 'Main')], ['--hi', T('À regarder', 'Highlight')], ['--muted', T('Discret', 'Quiet')], ['--bg', T('Fond', 'Background')]];
  var SIZE = [16, 18, 20, 22, 24, 28, 32, 36, 40, 44, 52, 60, 72, 84, 96, 112, 132, 152, 176, 200, 240];
  var ICON = { undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-4', redo: 'm15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h4', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', left: 'M4 6h16M4 12h10M4 18h13', centre: 'M4 6h16M7 12h10M5 18h14', right: 'M4 6h16M10 12h10M7 18h13' };
  var button = function (t, f, title, cls, more) { return tag('button', Object.assign({ type: 'button', text: t, title: title || null, 'aria-label': title && t.length < 3 ? title : null, 'class': cls || null, onmousedown: function (e) { e.preventDefault(); }, onclick: f }, more)); };
  var icon = function (n, f, title, more) { var b = button('', f, title, 'ic', more), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[n]); s.append(p); b.append(s); b.setAttribute('aria-label', title); return b; };
  var row = function (label, e) { return tag('label', { 'class': 'r' }, [tag('span', { text: label }), e]); }, group = function (label, kids) { return tag('section', {}, (label ? [tag('h3', { text: label })] : []).concat(kids)); }, line = function (kids) { return tag('div', { 'class': 'b' }, kids); }, hint = function (t) { return tag('p', { 'class': 'hint', text: t }); }, warn = function (t) { return tag('p', { 'class': 'warn', text: t }); };

  function fontRow(label, role, now) {                       // the name in its own letters; a click opens the list, each font in its own letters
    var is = open === role, b = button(now || T('Celle du deck', 'As the deck'), function () { open = is ? '' : role; draw(); }, null, 'pickfont', { 'aria-expanded': String(is) }); if (now) b.style.fontFamily = '"' + now + '"'; var out = [tag('div', { 'class': 'r' }, [tag('span', { text: label }), b])]; if (!is) return out;
    var item = function (n, f, on) { var x = button(n, f, null, on ? 'on' : ''); x.style.fontFamily = '"' + n + '", system-ui'; return x; }, list = tag('div', { 'class': 'fonts' }, families().map(function (n) { return item(n, function () { open = ''; use(role, n); draw(); }, n === now); }));
    if (role === 'one') list.prepend(button(T('Celle du deck', 'As the deck'), function () { open = ''; use(role, ''); draw(); }, null, now ? '' : 'on')); out.push(list, line([button(T('Charger un fichier…', 'Load a file…'), function () { fontFile(role); }), 'queryLocalFonts' in window && !here ? button(T('Polices de l’ordinateur…', 'Fonts on this computer…'), installed) : null]));
    if (here) { var box = tag('div', { 'class': 'fonts' }), fill = function (q) { box.replaceChildren.apply(box, Object.keys(here).sort().filter(function (n) { return n.toLowerCase().indexOf(q.toLowerCase()) >= 0; }).slice(0, 60).map(function (n) { return item(n, function () { fromHere(n, role); }); })); }; out.push(tag('input', { type: 'text', 'data-k': 'find', placeholder: T('Chercher sur cet ordinateur', 'Search this computer'), 'aria-label': T('Chercher une police sur cet ordinateur', 'Search a font on this computer'), oninput: function (e) { fill(e.target.value); } }), box); fill(''); }
    return out;
  }
  function bold() { if (!part('', 'b')) style(sel, { 'font-weight': +getComputedStyle(sel).fontWeight >= 600 ? '400' : '700' }); }
  function element() {
    if (!sel) return [group('', [tag('div', { 'class': 'how' }, [T('<b>Un clic</b> choisit un texte ou une image', '<b>One click</b> chooses a text or a picture'), T('<b>Un deuxième clic</b> : tu écris', '<b>A second click</b>: you type'), T('<b>Glisser</b> déplace, les poignées bleues redimensionnent', '<b>Drag</b> to move, the blue handles resize'), T('<b>Déposer</b> une image ou une police sur la page l’ajoute', '<b>Drop</b> a picture or a font on the page to add it')].map(function (h) { var l = tag('p'); l.innerHTML = h; return l; })), tag('table', { 'class': 'keys' }, [['Ctrl+Z', T('annuler', 'undo')], ['Ctrl+D', T('dupliquer', 'duplicate')], [T('Suppr', 'Del'), T('supprimer', 'delete')], ['Ctrl+B', T('gras', 'bold')], ['Ctrl+V', T('coller une image', 'paste a picture')], ['Ctrl+S', T('enregistrer', 'save')], [T('Échap', 'Esc'), T('quitter', 'leave')]].map(function (k) { return tag('tr', {}, [tag('th', { text: k[0] }), tag('td', { text: k[1] })]); }))])];
    var cs = getComputedStyle(sel), now = Math.round(parseFloat(cs.fontSize)), out = [];
    if (hasText(sel)) {
      var bump = function (d) { var n = d > 0 ? SIZE.find(function (x) { return x > now; }) : SIZE.slice().reverse().find(function (x) { return x < now; }); if (n) style(sel, { 'font-size': n + 'px' }); }, num = tag('input', { type: 'number', min: 12, max: 400, value: now, 'data-k': 'size', 'aria-label': T('Taille', 'Size'), onchange: function () { style(sel, { 'font-size': Math.max(12, Math.min(400, +num.value || now)) + 'px' }); } });
      if (!typing) out.push(line([button(T('Écrire', 'Type'), function () { type(sel); }, null, 'wide')])); out = out.concat(fontRow(T('Police', 'Font'), 'one', src(sel).style.fontFamily ? first(cs.fontFamily) : ''));
      var al = cs.textAlign, side = function (n, v, t) { return icon(n, function () { style(sel, { 'text-align': v }); }, t, { 'aria-pressed': String(al === v || v === 'left' && al === 'start') }); };
      out.push(row(T('Taille', 'Size'), tag('span', { 'class': 'join' }, [button('−', function () { bump(-1); }, T('Plus petit', 'Smaller')), num, button('+', function () { bump(1); }, T('Plus grand', 'Larger'))])));
      out.push(line([button(T('G', 'B'), bold, T('Gras (Ctrl+B)', 'Bold (Ctrl+B)'), 'ic strong', { 'aria-pressed': String(+cs.fontWeight >= 600) }), button('I', function () { if (!part('', 'i')) style(sel, { 'font-style': cs.fontStyle === 'italic' ? 'normal' : 'italic' }); }, T('Italique (Ctrl+I)', 'Italic (Ctrl+I)'), 'ic it', { 'aria-pressed': String(cs.fontStyle === 'italic') }), side('left', 'left', T('À gauche', 'Left')), side('centre', 'center', T('Au centre', 'Centre')), side('right', 'right', T('À droite', 'Right'))]));
      var paint = function (c) { if (!part('color: ' + c, 'span')) style(sel, { color: c }); }, any = tag('input', { type: 'color', value: hex(cs.color).slice(0, 7), title: T('Une autre couleur', 'Another colour'), 'aria-label': T('Une autre couleur', 'Another colour'), onchange: function () { paint(any.value); draw(true); } });
      out.push(tag('div', { 'class': 'c' }, ROLE.slice(0, 5).filter(function (r, i, a) { var v = function (x) { return hex(getComputedStyle(slide()).getPropertyValue(x[0]).trim()); }; return a.findIndex(function (x) { return v(x) === v(r); }) === i; }).map(function (r) { var v = getComputedStyle(slide()).getPropertyValue(r[0]).trim(), b = button('', function () { paint('var(' + r[0] + ')'); }, T('Couleur : ', 'Colour: ') + r[1], '', { 'aria-pressed': String(hex(v) === hex(cs.color)) }); b.setAttribute('aria-label', r[1]); b.style.background = v; return b; }).concat(any)));
      if (now < (wide() ? 22 : 16)) out.push(warn(T('Trop petit pour être lu du fond de la salle.', 'Too small to be read from the back.')));
      var a = sel.getBoundingClientRect(), s = slide().getBoundingClientRect(); if (a.left < s.left - 1 || a.right > s.right + 1 || a.top < s.top - 1 || a.bottom > s.bottom + 1 || sel.scrollWidth > sel.offsetWidth + 2) out.push(warn(T('Le texte sort de la diapo ou de son cadre.', 'The text leaves the slide or its box.')));
    }
    if (sel.tagName === 'IMG') { var alt = tag('input', { type: 'text', 'data-k': 'alt', value: sel.getAttribute('alt') || '', placeholder: T('Ce que montre l’image', 'What the picture shows'), 'aria-label': T('Description de l’image', 'Description of the picture'), onchange: function () { change('attr', { at: where(src(sel)), name: 'alt' }, src(sel).getAttribute('alt'), alt.value); } }); out.push(line([button(T('Remplacer l’image…', 'Replace the picture…'), function () { var me = sel; take('image/*', false, function (f) { picture(f[0]).then(function (u) { replace(me, u); }, unread); }); }, null, 'wide')]), tag('label', { 'class': 'lab', text: T('Description, pour qui ne la voit pas', 'Description, for those who cannot see it') }), alt); }
    if (sel.matches('canvas.scene') && window.Scenes) { var W = Scenes.wordsOf(sel), names = Object.keys(W); out.push(tag('label', { 'class': 'lab', text: names.length ? T('Les mots de ce dessin', 'The words of this drawing') : T('Ce dessin n’a pas de mots à changer ici.', 'This drawing has no words to change here.') })); names.forEach(function (n) { var i = tag('input', { type: 'text', value: W[n], 'data-k': 'w-' + n, 'aria-label': n, onchange: function () { var now = Object.assign({}, JSON.parse(src(sel).getAttribute('data-words') || '{}')); now[n] = i.value; change('attr', { at: where(src(sel)), name: 'data-words' }, src(sel).getAttribute('data-words'), JSON.stringify(now)); } }); out.push(i); }); }
    if (sel.tagName === 'VIDEO') out.push(hint(T('Ce film vient de Manim : il se change dans le dossier art/.', 'This clip comes from Manim: change it in the art/ folder.')));
    out.push(line([sel.matches('canvas.scene') ? null : button(T('Dupliquer', 'Duplicate'), twin, 'Ctrl+D'), button(T('Supprimer', 'Delete'), remove, T('Touche Suppr', 'Del key'), 'red')])); return [group('', out)];
  }
  function look() {
    var t = tone(), cs = getComputedStyle(slide()), pal = Deck.look[t], mine = Deck.look.faces.map(function (f) { return f.name; }).filter(function (n, i, a) { return a.indexOf(n) === i; }), out = [];
    if (added && mine.indexOf(added) >= 0) { var no = lacks(added), sample = tag('p', { 'class': 'sample', text: (slide().querySelector('h1, h2') || { textContent: 'Aa Éé 123' }).textContent.trim().slice(0, 48) || 'Aa Éé 123' }); sample.style.fontFamily = '"' + added + '"'; var put = function (r) { return function () { use(r, added); added = ''; draw(); }; }; out.push(tag('div', { 'class': 'card' }, [tag('strong', { text: T('« ' + added + ' » est chargée', '“' + added + '” is loaded') }), sample, no.length ? warn(T('Lettres absentes : ', 'Missing letters: ') + no.join(' ')) : null, tag('p', { text: T('L’utiliser pour :', 'Use it for:') }), line([button(T('les titres', 'the titles'), put('--hand')), button(T('le texte', 'the text'), put('--sans')), sel && hasText(sel) ? button(T('l’élément choisi', 'the chosen element'), put('one')) : null, button(T('plus tard', 'later'), function () { added = ''; draw(); })])])); }
    out = out.concat(fontRow(T('Titres', 'Titles'), '--hand', first(cs.getPropertyValue('--hand'))), fontRow(T('Texte', 'Text'), '--sans', first(cs.getPropertyValue('--sans'))));
    out.push(line([button(T('Charger une police…', 'Load a font…'), function () { fontFile(); }, T('Un ou plusieurs fichiers .ttf, .otf, .woff, .woff2', 'One or several .ttf, .otf, .woff, .woff2 files'), 'wide main2')]), hint(T('Ou dépose le fichier sur la page. Choisis plusieurs fichiers d’une famille pour avoir son gras et son italique. La police est gardée dans le deck : il s’ouvre pareil partout.', 'Or drop the file on the page. Choose several files of a family to get its bold and italic. The font is kept in the deck: it looks the same everywhere.')));
    mine.forEach(function (n) { out.push(tag('div', { 'class': 'r' }, [tag('span', { text: n + T(' (ajoutée)', ' (added)') }), button(T('Retirer', 'Remove'), function () { drop(n); })])); });
    var colours = ROLE.map(function (r) { var v = hex(cs.getPropertyValue(r[0]).trim() || '#000'), k = ratio(v, cs.getPropertyValue('--bg').trim()), low = r[0] !== '--bg' && k < 4.5, c = tag('input', { type: 'color', value: v, 'aria-label': r[1], oninput: function () { change('look', { tone: t, name: r[0], merge: t + r[0] }, pal[r[0]] || '', c.value); }, onchange: function () { draw(true); } }); return tag('label', { 'class': 'r' + (low ? ' low' : '') }, [tag('span', { text: r[1] }), tag('small', { text: r[0] === '--bg' ? '' : low ? T('peu lisible', 'hard to read') : k.toFixed(1).replace('.', fr ? ',' : '.') + ' : 1' }), c]); });
    return [group(T('Polices de tout le deck', 'Fonts of the whole deck'), out), group(t === 'dark' ? T('Couleurs des diapos sombres', 'Colours of the dark slides') : T('Couleurs de tout le deck', 'Colours of the whole deck'), colours.concat(hint(T('Le nombre est le contraste avec le fond : 4,5 au moins pour un texte.', 'The number is the contrast with the background: at least 4.5 for text.'))))];
  }
  function notes() {
    var s = slide(), presses = all('.slide_step', s).length, n = tag('div', { 'class': 'notes', contenteditable: 'plaintext-only', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Notes', oninput: tell, onblur: function () { var v = tidy(n.innerHTML); if (v !== was) { was = v; Deck.setNotes(s.id, v); } } }), was, info = tag('p', { 'class': 'hint' }); n.innerHTML = (Deck.notes[s.id] || '').replace(/\s*\n\s*/g, ' '); was = tidy(n.innerHTML);
    function tell() { var d = n.cloneNode(true); all('.ask', d).forEach(function (e) { e.remove(); }); var t = d.textContent, w = (t.replace(/\[cli(c|ck)\]/gi, '').match(/[\p{L}\p{N}]+/gu) || []).length, c = (t.match(/\[cli(c|ck)\]/gi) || []).length; info.className = c === presses ? 'hint' : 'warn'; info.textContent = w + T(' mots, environ ', ' words, about ') + Math.round(w / Deck.WPM * 60) + ' s. ' + (c === presses ? '' : T('Cette diapo attend ' + presses + ' pression(s), les notes en marquent ' + c + '.', 'This slide waits for ' + presses + ' press(es), the notes mark ' + c + '.')); } tell();
    return [group(T('Ce que tu dis sur cette diapo', 'What you say on this slide'), [n, info, line([button(T('+ [clic]', '+ [click]'), function () { n.focus(); document.execCommand('insertText', false, T(' [clic] ', ' [click] ')); }, T('Marque l’endroit où tu appuies pour avancer', 'Marks where you press to move on')), Deck.openNotes ? button(T('Vue du présentateur', 'Presenter view'), function () { n.blur(); Deck.openNotes(); }) : null]), hint(T('Jamais projeté. Pendant l’exposé, la touche S ouvre ces notes sur ton écran.', 'Never projected. During the talk, S opens these notes on your screen.'))])];
  }
  function askPicture() { take('image/*', false, function (f) { picture(f[0]).then(function (u) { addPicture(u); }, unread); }); }
  function top() {
    if (!TOP) return; var state = !dirty ? T('Tout est enregistré', 'All saved') : kept ? T('Pas encore dans le fichier', 'Not in the file yet') : T('Trop lourd pour le brouillon : enregistre', 'Too heavy for the draft: save now');
    TOP.replaceChildren(icon('undo', function () { step(undo, redo, 'a'); }, T('Annuler (Ctrl+Z)', 'Undo (Ctrl+Z)'), { disabled: !undo.length && !JSON.parse(sessionStorage.getItem('deck-before') || '[]').length }), icon('redo', function () { step(redo, undo, 'b'); }, T('Rétablir (Ctrl+Y)', 'Redo (Ctrl+Y)'), { disabled: !redo.length }), tag('i', { 'class': 'sep' }), button(T('+ Texte', '+ Text'), addText), button(T('+ Image', '+ Picture'), askPicture), button(T('+ Police', '+ Font'), function () { fontFile(); }, T('Charger une police', 'Load a font')), tag('span', { 'class': 'state' + (dirty ? kept ? ' wait' : ' bad' : ''), role: 'status', text: state }), button(T('Enregistrer', 'Save'), function () { stop(); save(); }, 'Ctrl+S', 'main', { disabled: !dirty }), button(T('Terminer', 'Done'), leave, T('Revenir à la présentation (Échap)', 'Back to the talk (Esc)')));
  }
  function draw(now) { cancelAnimationFrame(draw.f); draw.f = requestAnimationFrame(function () { render(now === true); }); }
  function render(now) {
    var a = document.activeElement; if (!on || !now && a && a.matches('#deck-edit input[type=color], #deck-edit .notes')) return; var y = P.scrollTop, k = a && P.contains(a) && a.getAttribute('data-k'), at = k && a.type === 'text' ? a.selectionStart : null, name = !sel ? T('Élément', 'Element') : hasText(sel) ? T('Texte', 'Text') : sel.tagName === 'IMG' ? 'Image' : sel.matches('canvas.scene') ? T('Dessin', 'Drawing') : T('Élément', 'Element');
    var tabs = tag('div', { 'class': 'tabs', role: 'tablist' }, [['el', name], ['look', 'Style'], ['notes', 'Notes']].map(function (x) { return button(x[1], function () { tab = rest = x[0]; open = ''; P.scrollTop = 0; draw(); }, null, null, { role: 'tab', 'aria-selected': String(tab === x[0]) }); }));
    P.replaceChildren.apply(P, [tabs].concat(tab === 'look' ? look() : tab === 'notes' ? notes() : element())); P.scrollTop = y; if (k) { var f = P.querySelector('[data-k="' + CSS.escape(k) + '"]'); if (f) { f.focus(); if (at != null) f.setSelectionRange(at, at); } } top();
  }
  function around(b, e) { var show = e && e.isConnected; b.hidden = !show; if (!show) return; var r = e.getBoundingClientRect(); b.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px'; }
  function frame() { if (!on) return; around(box, sel); box.className = typing ? 'typing' : sel && sel.matches && sel.matches('img') ? 'pic' : ''; around(halo, hover && hover !== sel ? hover : null); requestAnimationFrame(frame); }

  var CSS_ = `
html.editing { background: #DDE1E7; overflow: hidden; }
html.editing > body { position: absolute; left: 0; top: 0; width: 100vw; height: 100vh; min-height: 0; overflow: hidden; transform-origin: 0 0; transform: translate(var(--ed-x), var(--ed-y)) scale(var(--ed-k)); background: var(--bg); }
html.editing :is(#deck-turn, #deck-bar, #deck-dots) { display: none !important; }
html.editing .step.active * { cursor: inherit; } html.editing [contenteditable] { cursor: text !important; outline: none; caret-color: currentColor; user-select: text; }
#deck-box, #deck-halo { position: fixed; z-index: 90; pointer-events: none; outline: 2px solid #1F5FD0; outline-offset: 4px; } #deck-halo { outline: 2px solid rgba(31, 95, 208, .45); } #deck-box.typing { outline-style: dashed; }
#deck-box i { position: absolute; background: #fff; border: 2px solid #1F5FD0; border-radius: 3px; pointer-events: auto; } #deck-box i[data-handle=side] { right: -12px; top: 50%; width: 12px; height: 32px; margin-top: -16px; cursor: ew-resize; } #deck-box i[data-handle=corner] { right: -12px; bottom: -12px; width: 14px; height: 14px; cursor: nwse-resize; display: none; } #deck-box.pic i[data-handle=corner] { display: block; } #deck-box.typing i { display: none; }
#deck-guides i { position: fixed; z-index: 91; background: #E0218A; pointer-events: none; }
#deck-top, #deck-strip, #deck-edit { position: fixed; z-index: 100; box-sizing: border-box; background: #fff; color: #1B1D21; font: 400 15px/1.4 system-ui, sans-serif; text-align: left; cursor: default; }
:is(#deck-top, #deck-strip, #deck-edit) * { box-sizing: border-box; font-family: inherit; letter-spacing: 0; text-transform: none; }
#deck-top { left: 0; right: 0; top: 0; height: 56px; display: flex; align-items: center; gap: 8px; padding: 0 16px; border-bottom: 1px solid #D0D5DC; }
#deck-top .sep { width: 1px; height: 24px; margin: 0 8px; background: #D0D5DC; } #deck-top .state { flex: 1; text-align: right; padding-right: 8px; color: #4C5461; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #deck-top .state.wait { color: #7A4B00; } #deck-top .state.bad { color: #B3261E; font-weight: 600; }
:is(#deck-top, #deck-strip, #deck-edit) button { min-height: 36px; padding: 4px 12px; border: 1px solid #B9BEC7; border-radius: 6px; background: #fff; color: #1B1D21; font-size: 15px; line-height: 1.3; cursor: pointer; white-space: nowrap; }
:is(#deck-top, #deck-strip, #deck-edit) button:hover:not(:disabled) { background: #EEF2F8; } :is(#deck-top, #deck-strip, #deck-edit) button:disabled { color: #8A919C; border-color: #DADEE4; cursor: default; }
:is(#deck-top, #deck-strip, #deck-edit) :is(button, input, .notes, .th):focus-visible { outline: 2px solid #1F5FD0; outline-offset: 1px; }
:is(#deck-top, #deck-strip, #deck-edit) button.main:not(:disabled) { background: #1F5FD0; border-color: #1F5FD0; color: #fff; } :is(#deck-top, #deck-strip, #deck-edit) button.main:hover:not(:disabled) { background: #174CA8; } #deck-edit button.main2 { border-color: #1F5FD0; color: #174CA8; font-weight: 600; } #deck-edit button.red { color: #B3261E; } #deck-edit button.wide { flex: 1; }
:is(#deck-top, #deck-strip, #deck-edit) button.ic { width: 36px; padding: 0; display: inline-grid; place-items: center; } .ic svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; } #deck-edit .strong { font-weight: 700; } #deck-edit .it { font-style: italic; }
#deck-edit button[aria-pressed=true] { background: #DCE8FB; border-color: #1F5FD0; }
#deck-strip { left: 0; top: 56px; bottom: 0; width: 184px; overflow: auto; padding: 8px 8px 24px; border-right: 1px solid #D0D5DC; user-select: none; touch-action: pan-y; }
#deck-strip .th { position: relative; display: flex; gap: 6px; padding: 6px; border-radius: 6px; cursor: pointer; } #deck-strip .th > b { flex: 0 0 22px; text-align: right; font-size: 13px; font-weight: 500; color: #4C5461; } #deck-strip .pic { position: relative; flex: 0 0 128px; overflow: hidden; border-radius: 3px; box-shadow: 0 0 0 1px #C5CAD2; background: #fff; pointer-events: none; isolation: isolate; } #deck-strip .th:hover { background: #EEF2F8; } #deck-strip .th.on { background: #DCE8FB; } #deck-strip .th.on .pic { box-shadow: 0 0 0 2px #1F5FD0; } #deck-strip .th.moving { opacity: .4; } #deck-strip .into::before, #deck-strip .after::after { content: ''; position: absolute; left: 28px; right: 4px; height: 4px; border-radius: 2px; background: #1F5FD0; } #deck-strip .into::before { top: -2px; } #deck-strip .after::after { bottom: -2px; }
#deck-strip .do { position: absolute; z-index: 1; right: 8px; bottom: 8px; display: none; gap: 4px; } #deck-strip .th:is(:hover, :focus-within) .do { display: flex; } #deck-strip .do button { min-height: 28px; width: 28px; } #deck-strip .do svg { width: 16px; height: 16px; } #deck-strip .new { width: 100%; margin: 8px 0; } #deck-strip h3 { margin: 16px 6px 4px; font-size: 14px; font-weight: 600; }
#deck-edit { right: 0; top: 56px; bottom: 0; width: 304px; overflow: auto; border-left: 1px solid #D0D5DC; }
#deck-edit .tabs { position: sticky; top: 0; z-index: 2; display: flex; background: #fff; border-bottom: 1px solid #D0D5DC; } #deck-edit .tabs button { flex: 1; min-height: 44px; border: 0; border-bottom: 3px solid transparent; border-radius: 0; color: #4C5461; } #deck-edit .tabs button[aria-selected=true] { border-bottom-color: #1F5FD0; color: #1B1D21; font-weight: 600; }
#deck-edit section { padding: 16px; border-bottom: 1px solid #E3E6EB; } #deck-edit h3 { margin: 0 0 12px; font-size: 15px; line-height: 1.4; font-weight: 600; color: #1B1D21; text-align: left; } #deck-edit .b, #deck-edit .c { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 12px; } #deck-edit section > :last-child { margin-bottom: 0; }
#deck-edit .c button { width: 32px; min-height: 32px; padding: 0; border-radius: 50%; } #deck-edit .c button[aria-pressed=true] { box-shadow: 0 0 0 2px #fff, 0 0 0 4px #1F5FD0; }
#deck-edit .r { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; } #deck-edit .r > span:first-child { flex: 1; min-width: 0; } #deck-edit .r small { font-size: 14px; color: #4C5461; } #deck-edit .r.low small, #deck-edit .warn { color: #B3261E; } #deck-edit .join { display: flex; gap: 4px; } #deck-edit .join button { width: 36px; padding: 0; }
#deck-edit .pickfont { flex: 0 0 176px; overflow: hidden; text-overflow: ellipsis; text-align: left; font-size: 18px; line-height: 1.2; } #deck-edit .fonts { max-height: 240px; overflow: auto; margin: 0 0 12px; border: 1px solid #D0D5DC; border-radius: 6px; } #deck-edit .fonts button { display: block; width: 100%; min-height: 40px; border: 0; border-radius: 0; text-align: left; font-size: 20px; overflow: hidden; text-overflow: ellipsis; } #deck-edit .fonts button.on { background: #DCE8FB; }
#deck-edit input { height: 36px; border: 1px solid #B9BEC7; border-radius: 6px; background: #fff; color: #1B1D21; font-size: 15px; padding: 0 8px; } #deck-edit input[type=number] { width: 68px; } #deck-edit input[type=text] { width: 100%; margin: 0 0 12px; } #deck-edit input[type=color] { width: 48px; padding: 3px; } #deck-edit .c input[type=color] { width: 32px; height: 32px; }
#deck-edit p, #deck-edit .lab { display: block; margin: 0 0 12px; font-size: 14px; line-height: 1.45; } #deck-edit .lab { margin-bottom: 6px; } #deck-edit .hint { color: #4C5461; } #deck-edit strong, #deck-edit b { font-weight: 600; }
#deck-edit .card { margin: 0 0 16px; padding: 12px; border-radius: 6px; background: #EEF4FE; } #deck-edit .card .b { margin: 0; } #deck-edit .sample { margin: 8px 0; font-size: 30px; line-height: 1.15; overflow-wrap: anywhere; } #deck-edit .how { margin: 0 0 16px; } #deck-edit .how p { margin: 0 0 8px; font-size: 15px; } #deck-edit .keys { font-size: 14px; border-collapse: collapse; } #deck-edit .keys :is(th, td) { padding: 4px 16px 4px 0; text-align: left; font-weight: 400; } #deck-edit .keys th { font-weight: 600; }
#deck-edit .notes { min-height: 200px; max-height: 46vh; overflow: auto; padding: 10px; border: 1px solid #B9BEC7; border-radius: 6px; font-size: 16px; line-height: 1.5; white-space: pre-wrap; margin: 0 0 8px; } #deck-edit .notes .ask { display: block; font-style: italic; color: #4C5461; }
#deck-drop { position: fixed; z-index: 105; inset: 0; display: grid; place-items: center; background: rgba(31, 95, 208, .16); border: 4px solid #1F5FD0; pointer-events: none; } #deck-drop span { padding: 16px 24px; border-radius: 6px; background: #fff; color: #1B1D21; font: 600 20px/1.4 system-ui, sans-serif; }
#deck-toast { position: fixed; z-index: 110; left: 208px; bottom: 24px; max-width: 560px; padding: 12px 16px; border-radius: 6px; background: #1B1D21; color: #fff; font: 16px/1.4 system-ui, sans-serif; } html:not(.editing) #deck-toast { left: 24px; } #deck-toast button { margin-left: 12px; min-height: 32px; padding: 4px 12px; border: 1px solid #fff; border-radius: 6px; background: none; color: #fff; font: inherit; cursor: pointer; }
@media print { #deck-edit, #deck-top, #deck-strip, #deck-box, #deck-toast { display: none; } }`;
  window.addEventListener('scroll', function (e) { var n = e.target === document ? document.scrollingElement : e.target; if (on && n && n.closest && !n.closest(UI) && (n.scrollTop || n.scrollLeft)) { n.scrollTop = 0; n.scrollLeft = 0; } }, true);      // typing must not make the browser scroll the canvas
  function fit() { var w = innerWidth - 184 - 304 - 48, h = innerHeight - 56 - 48, k = Math.max(.2, Math.min(w / innerWidth, h / innerHeight)); html.style.setProperty('--ed-k', k); html.style.setProperty('--ed-x', 184 + 24 + (w - k * innerWidth) / 2 + 'px'); html.style.setProperty('--ed-y', 56 + 24 + (h - k * innerHeight) / 2 + 'px'); }
  function finished() { if (window.Scenes) Scenes.list.forEach(function (L) { if (L.slide === slide()) L.start.fill(-Infinity); }); }      // while editing, a drawing is shown complete, it does not play again
  document.addEventListener('deck:arrive', function () { if (on) finished(); });
  function enter() {
    if (on) return; if (document.fullscreenElement) document.exitFullscreen();
    if (!P) {
      document.head.append(tag('style', { 'data-tool': '', text: CSS_ })); P = tag('aside', { id: 'deck-edit', 'aria-label': T('Réglages', 'Settings'), onclick: quietly }); TOP = tag('header', { id: 'deck-top', onclick: quietly }); STRIP = tag('nav', { id: 'deck-strip', 'aria-label': T('Diapos', 'Slides'), onclick: quietly, onpointerdown: grab, onpointermove: carry, onpointerup: letGo, onpointercancel: function () { lift = null; } });
      box = tag('div', { id: 'deck-box' }, [tag('i', { 'data-handle': 'side' }), tag('i', { 'data-handle': 'corner' })]); halo = tag('div', { id: 'deck-halo' }); guides = tag('div', { id: 'deck-guides' });
    }
    on = true; html.classList.add('editing'); html.append(halo, box, guides, STRIP, P, TOP); fit(); window.__deckShow(slide().id, 99); finished(); strip(); top(); draw(); frame();
  }
  function leave() { stop(); pick(null); on = false; hover = null; document.body.style.cursor = ''; html.classList.remove('editing'); [P, TOP, STRIP, box, halo, guides].forEach(function (e) { e.remove(); }); if (dirty) toast(T('Tes changements sont visibles ici, mais pas encore dans le fichier.', 'Your changes show here, but are not in the file yet.'), false, [[T('Enregistrer', 'Save'), function () { save(); }]]); window.__deckShow(slide().id, 0); if (undo.length && Deck.viewsChanged) Deck.viewsChanged(); }
  Deck.edit = enter;

  ['keydown', 'keyup'].forEach(function (n) { window.addEventListener(n, key, true); }); window.addEventListener('pointerdown', down, true); window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', up, true); window.addEventListener('resize', function () { if (on) fit(); });
  window.addEventListener('click', function (e) { if (on && !(e.target.closest && e.target.closest(UI))) { e.stopPropagation(); e.preventDefault(); } }, true);      // nor does a click move the talk on
  window.addEventListener('paste', function (e) { if (!on || typing || e.target.closest && e.target.closest('input, [contenteditable]')) return; var f = [].filter.call(e.clipboardData.files, function (q) { return /^image\//.test(q.type); }); if (f.length) { e.preventDefault(); files(f); } });
  var veil = null, unveil = function () { if (veil) veil.remove(); veil = null; };
  window.addEventListener('dragover', function (e) { if (!on || [].indexOf.call(e.dataTransfer.types, 'Files') < 0) return; e.preventDefault(); if (!veil) html.append(veil = tag('div', { id: 'deck-drop' }, [tag('span', { text: T('Dépose l’image ou la police', 'Drop the picture or the font') })])); clearTimeout(unveil.t); unveil.t = setTimeout(unveil, 400); });
  window.addEventListener('drop', function (e) { if (!on) return; e.preventDefault(); unveil(); if (e.dataTransfer.files.length) files(e.dataTransfer.files, e.clientX, e.clientY); });
  window.addEventListener('beforeunload', function (e) { stop(); if (dirty && !Deck.keep()) e.preventDefault(); });
  var turn = document.getElementById('deck-turn'); if (turn) turn.prepend(tag('button', { type: 'button', 'class': 'tool', text: T('Modifier', 'Edit'), title: T('Modifier les diapos (E)', 'Edit the slides (E)'), onclick: function (e) { e.stopPropagation(); enter(); } }));
  addEventListener('load', function () {
    var back_ = sessionStorage.getItem('deck-editing');
    if (back_) { sessionStorage.removeItem('deck-editing'); dirty = true; var u = back_[0] === '{' ? JSON.parse(back_) : {}; tab = rest = u.tab || 'el'; enter(); STRIP.scrollTop = u.scroll || 0; marks(true); }
    else { sessionStorage.removeItem('deck-before'); if (Deck.pending) toast(Deck.pending.same ? T('Des modifications n’ont pas été enregistrées.', 'Some changes were not saved.') : T('Des modifications n’ont pas été enregistrées, mais le fichier a changé depuis.', 'Some changes were not saved, but the file has changed since.'), true, [[T('Les reprendre', 'Take them back'), function () { sessionStorage.setItem('deck-resume', '1'); sessionStorage.setItem('deck-editing', '1'); location.reload(); }], [T('Les jeter', 'Discard'), function () { localStorage.removeItem(Deck.draftKey); }]]); }
  });
})();
