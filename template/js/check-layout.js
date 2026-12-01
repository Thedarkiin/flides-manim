/* Layout checker. Open the deck with ?check in the address (index.html?check#/title).
   For every slide it reports, in the console and with a red outline:
     - elements that stick out of the 900 x 620 frame (computed from layout, so the 3D camera does not distort it);
     - boxes whose content overflows them (text running past a border);
     - text sitting closer than 8 px to the border of a framed .note;
     - positioned blocks of a slide that overlap each other (add data-overlap-ok to a block meant to sit on another);
     - characters the slide's own font cannot draw, so the browser silently falls back to another font
       (typically French accents in a hand-written display font: fix with tools/fix_accents.py).
   It reveals every slide_step first, so hidden reveals are checked too.
   window.__layout holds the results; window.__layout.ok is true when nothing is wrong. */
(function () {
  if (!/[?&]check\b/.test(location.search)) return;
  function offsetIn(el, step) {               // position of el inside its slide, ignoring CSS transforms
    var x = 0, y = 0, n = el;
    while (n && n !== step) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return n === step ? { x: x, y: y } : null;
  }
  function name(el) { return el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : '') + (el.id ? '#' + el.id : ''); }
  function contentHeight(el) {                // the height its content really takes (a .txt may be given no height)
    var r = el.offsetHeight, kids = el.querySelectorAll('*');
    for (var i = 0; i < kids.length; i++) { var k = kids[i]; if (!k.offsetParent) continue; var b = k.offsetTop + k.offsetHeight; if (k.offsetParent === el && b > r) r = b; }
    return r;
  }
  function run() {
    var problems = [];
    document.querySelectorAll('#flides .step').forEach(function (step) {
      if (step.classList.contains('section') || /^overview/.test(step.id)) return;
      step.querySelectorAll('.slide_step').forEach(function (s) { s.classList.add('slide_step_visible'); });
      var W = step.clientWidth, H = step.clientHeight;
      step.querySelectorAll('*').forEach(function (el) {
        if (el.closest('mjx-container') && el.tagName !== 'MJX-CONTAINER') return;
        if (el.classList.contains('flides-slide-number')) return;
        var r = el.getBoundingClientRect(); if (!r.width && !r.height) return;
        if (getComputedStyle(el).display === 'inline' && el.getClientRects().length > 1) return;   // wrapped inline text: one box per line, checked by the text-line test below
        var o = offsetIn(el, step); if (!o) return;
        var w = el.offsetWidth, h = el.offsetHeight, why = null;
        if (o.x < -1 || o.y < -1 || o.x + w > W + 1 || o.y + h > H + 1) why = 'outside the 900x620 frame';
        else if (/^(DIV|P|LI|SECTION)$/.test(el.tagName) && el.textContent.trim()) {
          // a box overflows if its natural height (auto) is larger than the height it is given
          var h0 = el.offsetHeight, sh = el.style.height, smh = el.style.maxHeight;
          el.style.height = 'auto'; el.style.maxHeight = 'none';
          var hn = el.offsetHeight; el.style.height = sh; el.style.maxHeight = smh;
          if (hn > h0 + 2) why = 'content overflows its box';
        }
        else if (el.children.length === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 1) why = 'text wider than its box';
        var box = el.closest('.note');
        if (!why && box && box !== el && el.textContent.trim() && el.children.length === 0) {
          var b = box.getBoundingClientRect(), t = el.getBoundingClientRect(), k = b.width / box.offsetWidth || 1;
          if ((t.left - b.left) / k < 8 || (b.right - t.right) / k < 8 || (t.top - b.top) / k < 8 || (b.bottom - t.bottom) / k < 8)
            why = 'text closer than 8px to its box border';
        }
        if (why) { el.classList.add('layout-bad'); problems.push({ slide: step.id, element: el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ').join('.') : ''), problem: why, text: el.textContent.trim().slice(0, 50) }); }
      });
    });
    // text whose rendered lines stick out of the box that holds it
    document.querySelectorAll('#flides .step').forEach(function (step) {
      if (step.classList.contains('section') || /^overview/.test(step.id)) return;
      step.querySelectorAll('h1, h2, h3, p, li, button, .nh, .fb, .q').forEach(function (el) {
        if (!el.getClientRects().length || el.closest('svg')) return;
        var box = el.getBoundingClientRect(), k = box.width / el.offsetWidth || 1, rg = document.createRange(), worst = 0;
        rg.selectNodeContents(el);
        [].forEach.call(rg.getClientRects(), function (r) { if (r.width) worst = Math.max(worst, (r.right - box.right) / k, (box.left - r.left) / k); });
        if (worst > 2) { el.classList.add('layout-bad'); problems.push({ slide: step.id, element: name(el), problem: 'text sticks out of its box by ' + Math.round(worst) + 'px', text: el.textContent.trim().slice(0, 50) }); }
      });
    });
    // positioned blocks that overlap: top-level absolute children of each slide
    document.querySelectorAll('#flides .step').forEach(function (step) {
      if (step.classList.contains('section') || /^overview/.test(step.id)) return;
      var blocks = [].filter.call(step.querySelectorAll('*'), function (el) {
        if (getComputedStyle(el).position !== 'absolute' || el.closest('svg') || el.hasAttribute('data-overlap-ok')) return false;
        if (el.classList.contains('art') || el.classList.contains('flides-slide-number')) return false;
        var p = el.parentElement;
        while (p && p !== step) { if (getComputedStyle(p).position === 'absolute') return false; p = p.parentElement; }
        return el.offsetWidth > 0 && el.offsetHeight > 0;
      }).map(function (el) { var o = offsetIn(el, step); return { el: el, x: o.x, y: o.y, w: el.offsetWidth, h: contentHeight(el) }; });
      for (var i = 0; i < blocks.length; i++) for (var j = i + 1; j < blocks.length; j++) {
        var a = blocks[i], c = blocks[j];
        if (a.x + 2 < c.x + c.w && c.x + 2 < a.x + a.w && a.y + 2 < c.y + c.h && c.y + 2 < a.y + a.h) {
          a.el.classList.add('layout-bad'); c.el.classList.add('layout-bad');
          problems.push({ slide: step.id, element: name(a.el) + ' / ' + name(c.el), problem: 'blocks overlap', text: (a.el.textContent.trim() || '').slice(0, 30) + ' / ' + (c.el.textContent.trim() || '').slice(0, 30) });
        }
      }
    });
    // characters missing from the font they are set in (width test against two different fallbacks)
    var cv = document.createElement('canvas').getContext('2d'), seen = {};
    function width(font, ch) { cv.font = font; return cv.measureText(ch).width; }
    document.querySelectorAll('#flides .step *').forEach(function (el) {
      if (el.closest('mjx-container') || el.closest('svg') && el.tagName !== 'text') return;
      if (!el.getClientRects().length || el.classList.contains('flides-slide-number')) return;   // not rendered
      var own = [].filter.call(el.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.textContent; }).join('');
      if (!own.trim()) return;
      var cs = getComputedStyle(el), fam = cs.fontFamily.split(',')[0].trim();
      if (/^(serif|sans-serif|monospace|cursive|system-ui)$/.test(fam)) return;
      var base = cs.fontStyle + ' ' + cs.fontWeight + ' 40px ';
      Array.from(new Set(own.replace(/[\s\u00AD\u200B-\u200D\u2060\uFEFF]/g, ''))).forEach(function (ch) {
        var key = fam + ch; if (seen[key] !== undefined) { if (seen[key]) seen[key].push(el); return; }
        var miss = width(base + fam + ', monospace', ch) === width(base + 'monospace', ch) && width(base + fam + ', serif', ch) === width(base + 'serif', ch);
        seen[key] = miss ? [el] : false;
        if (miss) { el.classList.add('layout-bad'); problems.push({ slide: (el.closest('.step') || {}).id, element: name(el), problem: 'glyph missing in ' + fam + ': ' + ch, text: own.trim().slice(0, 50) }); }
      });
    });
    window.__layout = { ok: problems.length === 0, problems: problems };
    if (problems.length) { console.warn('LAYOUT: ' + problems.length + ' problem(s)'); console.table(problems); }
    else console.log('LAYOUT: ok, nothing outside its frame or box');
    screenCheck();
  }

  /* The frame against the real screen, at the current window size. For every slide: the frame keeps a margin from
     the window's edges (2% of the width, 3% of the height), it ends above the bar, and no other slide is visible
     at all inside the window. Results in window.__screen; rerun the check at each window size the
     talk may be shown at (laptop, 1280x720 projector, 1920x1080). */
  function screenCheck() {
    if (typeof flides !== 'function') return;
    var api = flides(), steps = [].slice.call(document.querySelectorAll('#flides .step')).filter(function (s) {
      return !s.classList.contains('section') && !/^overview/.test(s.id);
    });
    var out = [], k = 0, W = innerWidth, H = innerHeight;
    function next() {
      if (k >= steps.length) {
        window.__screen = { ok: out.length === 0, size: W + 'x' + H, problems: out };
        if (out.length) { console.warn('SCREEN ' + W + 'x' + H + ': ' + out.length + ' problem(s)'); console.table(out); }
        else console.log('SCREEN ' + W + 'x' + H + ': ok');
        return;
      }
      var s = steps[k++]; api.goto(s, 0);
      requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(function () {
        var r = s.getBoundingClientRect(), bar = document.getElementById('deck-bar'), mx = W * 0.02, my = H * 0.03;
        var barTop = bar ? bar.getBoundingClientRect().top : H;
        if (r.left < mx || r.right > W - mx || r.top < my) out.push({ slide: s.id, problem: 'frame too close to the window edge', rect: [r.left, r.top, r.right, r.bottom].map(Math.round).join(',') });
        if (r.bottom > barTop - 4) out.push({ slide: s.id, problem: 'frame runs under the bar', rect: Math.round(r.bottom) + ' > ' + Math.round(barTop) });
        document.querySelectorAll('#flides .step').forEach(function (o) {
          if (o === s || /^overview/.test(o.id)) return;
          var q = o.getBoundingClientRect(), op = +getComputedStyle(o).opacity;
          if (op > 0.02 && q.right > 0 && q.left < W && q.bottom > 0 && q.top < H)
            out.push({ slide: s.id, problem: 'neighbour visible on screen: ' + (o.id || 'step') + ' (opacity ' + op + ')', rect: '' });
        });
        next();
      }, 450); }); });   // after the 300 ms opacity transitions have finished
    }
    next();
  }
  window.addEventListener('load', function () {
    var ready = (window.MathJax && MathJax.startup && MathJax.startup.promise) || Promise.resolve();
    ready.then(function () { (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(run, 300); }); });
  });
})();
