/* Layout checker. Open the deck with ?check in the address (index.html?check#/title).
   For every slide it reports, in the console and with a red outline:
     - elements that stick out of the 900 x 620 frame (computed from layout, so the 3D camera does not distort it);
     - boxes whose content overflows them (text running past a border);
     - text sitting closer than 8 px to the border of a framed .note;
     - positioned blocks of a slide that overlap each other (add data-overlap-ok to a block meant to sit on another);
     - text smaller than 16 px in the frame (21 px on a 1920 x 1080 screen);
     - missing images and clips, files taken from the internet, ids used twice, long dashes, slides without a title;
     - speaker notes: as many [clic] marks as key presses, once one slide has notes;
     - drawn scenes, beat by beat (js/scene.js): size and overlap of their words, times, empty pictures;
     - characters the slide's own font cannot draw, so the browser silently falls back to another font
       (typically French accents in a hand-written display font: fix with tools/fix_accents.py).
   It reveals every slide_step first, so hidden reveals are checked too.
   check.html runs all this at the four usual screen sizes at once. window.__layout holds the results; window.__layout.ok is true when nothing is wrong. */
(function () {
  if (!/[?&]check\b/.test(location.search)) return;
  var fast = document.createElement('style'); fast.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }'; document.head.appendChild(fast);   // measure final states, without waiting for fades
  function tellParent(what) { if (parent !== window) parent.postMessage({ deckCheck: what, layout: window.__layout, screen: window.__screen, info: window.__info }, '*'); }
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
        if (W > 1200 && h > 0 && (el.parentElement === step || el.parentElement.className === 'in') && !/shot|led|scene/.test(el.className) && el.textContent.trim() && !el.hasAttribute('data-bleed') && (o.x < 90 || o.y < 40 || o.x + w > W - 90 || o.y + h > H - 26)) why = 'closer to the edge than the margin';
        else if (o.x < -1 || o.y < -1 || o.x + w > W + 1 || o.y + h > H + 1) why = 'outside the frame';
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
    // text too small to be read from the back of the room
    document.querySelectorAll('#flides .step *').forEach(function (el) {
      if (el.closest('mjx-container') || el.classList.contains('flides-slide-number') || !el.getClientRects().length) return;
      var own = [].filter.call(el.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.textContent; }).join('').trim(); if (!own) return;
      var size = parseFloat(getComputedStyle(el).fontSize), svg = el.closest('svg'), step = el.closest('.step');
      if (svg && el.getScreenCTM) { var m = el.getScreenCTM(), f = step.getBoundingClientRect().width / step.offsetWidth; size *= Math.hypot(m.a, m.b) / f; }
      var least = step.clientWidth > 1200 ? 22 : 16; if (size < least - .1 && !/^(sub|sup)$/i.test(el.tagName)) { el.classList.add('layout-bad'); problems.push({ slide: step.id, element: name(el), problem: 'text too small: ' + size.toFixed(1) + 'px (' + least + ' at least)', text: own.slice(0, 50) }); }
      if (/\u2014/.test(own)) problems.push({ slide: step.id, element: name(el), problem: 'long dash', text: own.slice(0, 50) });
    });
    // too full: one idea per slide. Words outside the title and the figure, and number of visuals
    document.querySelectorAll('#flides .step').forEach(function (step) {
      if (step.classList.contains('section') || /^overview/.test(step.id)) return;
      var c = step.cloneNode(true); c.querySelectorAll('h1, h2, .kicker, .src, .hint, svg, canvas, .live, .shot, mjx-container, pre, script, style').forEach(function (e) { e.remove(); });
      var n = (c.textContent.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%-]*/gu) || []).length, most = step.getAttribute('data-fixed') === '1' ? 60 : 30, t = step.querySelector('h1, h2');
      var see = step.querySelectorAll('.scene, .fig, .live, .bars, .cards, .flow, .eq, .deriv, .gantt, table, .numbers.large').length + (step.querySelector('.led') && !step.querySelector('.scene') ? 1 : 0);
      if (n > most && !step.querySelector('.srcs')) problems.push({ slide: step.id, element: 'slide', problem: 'too full: ' + n + ' words (' + most + ' at most); say the rest, or cut the slide in two', text: '' });
      if (see > 1) problems.push({ slide: step.id, element: 'slide', problem: see + ' visuals on one slide: keep one', text: '' });
      if (t && !step.classList.contains('cover') && t.textContent.trim().split(/\s+/).length > 12) problems.push({ slide: step.id, element: 'title', problem: 'title too long (12 words at most, 9 is better; an official title goes on the cover)', text: t.textContent.trim().slice(0, 50) });
    });
    // files, ids, titles, notes, scenes
    var ids = {}, D = window.Deck || { problems: [], notes: {} };
    document.querySelectorAll('[id]').forEach(function (e) { if (e.closest('svg defs, mjx-container')) return; if (ids[e.id]) problems.push({ slide: (e.closest('.step') || {}).id, element: name(e), problem: 'id used twice: ' + e.id, text: '' }); ids[e.id] = 1; });
    document.querySelectorAll('#flides img').forEach(function (e) { if (e.complete && !e.naturalWidth) problems.push({ slide: (e.closest('.step') || {}).id, element: name(e), problem: 'image missing: ' + e.getAttribute('src'), text: '' }); });
    document.querySelectorAll('img[src], video[data-src], video[src], source[src], script[src], link[href]').forEach(function (e) { var u = e.getAttribute('src') || e.getAttribute('data-src') || e.getAttribute('href'); if (/^(https?:)?\/\//.test(u)) problems.push({ slide: (e.closest('.step') || {}).id || '(page)', element: name(e), problem: 'taken from the internet: ' + u, text: 'copy it into the deck' }); });
    var main = [].filter.call(document.querySelectorAll('#flides .step'), function (s) { return s.getAttribute('data-fixed') !== '1' && s.id !== 'overview'; }), withNotes = Object.keys(D.notes).length > 0;
    problems = problems.concat(D.problems);
    main.forEach(function (s) {
      if (!s.querySelector('h1, h2, h3') && !s.hasAttribute('data-no-title')) problems.push({ slide: s.id, element: 'slide', problem: 'no title', text: '' });
      if (!withNotes || !D.parts) return;
      var clicks = s.querySelectorAll('.slide_step').length, marks = D.parts(s.id).length - 1;
      if (!D.notes[s.id]) problems.push({ slide: s.id, element: 'notes', problem: 'no speaker notes', text: '' });
      else if (marks !== clicks) problems.push({ slide: s.id, element: 'notes', problem: marks + ' [clic] in the notes, ' + clicks + ' key presses on the slide', text: '' });
    });
    document.querySelectorAll('#flides [data-starter]').forEach(function (s) { problems.push({ slide: s.id, element: 'slide', problem: 'still the empty starter: write it, then remove data-starter', text: '' }); });
    /* advice, not errors: a case may have good reasons to do otherwise. <div id="flides" data-without="difference, objection"> silences what was left out on purpose */
    var advice = [], seen = 0, plain = function (s) { return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); };
    main.forEach(function (s) {                                                      // reference/content.md: how much is on the slides, and nothing read aloud from them
      var c = s.cloneNode(true); c.querySelectorAll('mjx-container, script, style, .notes').forEach(function (e) { e.remove(); }); var n = (c.textContent.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%-]*/gu) || []).length; seen += n; if (n > 40 && !s.querySelector('.srcs')) advice.push({ slide: s.id, advice: n + ' words in all: more than one can read while listening', text: '' });
      var d = document.createElement('div'); d.innerHTML = D.notes[s.id] || ''; var said = ' ' + plain(d.textContent) + ' ';
      s.querySelectorAll('p, li, h1, h2, h3, h4, td').forEach(function (e) { var t = plain(e.textContent); if (!e.closest('.cover, blockquote, .quote, .punch') && t.split(' ').length > 7 && said.indexOf(' ' + t + ' ') >= 0) advice.push({ slide: s.id, advice: 'the notes read this line aloud, word for word: say it differently', text: e.textContent.trim().slice(0, 60) }); });
    });
    var without = (document.getElementById('flides').getAttribute('data-without') || '').split(/[ ,]+/);
    /* the argument: <div id="flides" data-goal="persuade"> (reference/persuasion.md) or data-goal="defend" (reference/defense.md) */
    var ladder = [], goal = document.getElementById('flides').getAttribute('data-goal') || '';
    var GOALS = {
      persuade: { jobs: /^(title|hook|stake|how|proof|objection|difference|ask|other)$/, last: ['ask', 'the deck must end on its one ask'],
        need: [['stake', 'the size of the problem is never shown'], ['how', 'the mechanism is never shown'], ['objection', 'the first objection is never answered'], ['difference', 'nothing compares with what they do today']] },
      defend: { jobs: /^(title|question|gap|done|idea|how|result|doubt|limit|contribution|other)$/, last: ['contribution', 'the last slide must be the contributions: it stays on screen during the questions'],
        need: [['question', 'the question is never asked'], ['gap', 'the work is not situated: what was missing before it?'], ['done', 'no slide says what was done'], ['result', 'no result'], ['doubt', 'no other explanation is examined: what else could give these results?'], ['limit', 'no limit is stated']] }
    }, G = GOALS[goal];
    if (goal && !G) problems.push({ slide: '(deck)', element: 'argument', problem: 'data-goal must be persuade or defend', text: goal });
    if (G && !D.SHORT) {
      var jobs = main.map(function (s) { return s.getAttribute('data-job') || ''; }), arg = function (id, m, x) { advice.push({ slide: id, advice: m, text: x || '' }); }, last = main[main.length - 1];
      main.forEach(function (s, i) {
        if (!G.jobs.test(jobs[i])) arg(s.id, 'data-job is missing or unknown: what does this slide do?', jobs[i]);
        var y = (s.getAttribute('data-yes') || '').trim(); if (y) ladder.push(y); else if (!/^(title|other)$/.test(jobs[i])) arg(s.id, 'data-yes is missing: what does the audience accept after this slide?');
      });
      G.need.forEach(function (q) { if (jobs.indexOf(q[0]) < 0 && without.indexOf(q[0]) < 0) arg('(deck)', q[1]); });
      if (without.indexOf(G.last[0]) < 0 && (jobs.filter(function (j) { return j === G.last[0]; }).length !== 1 || jobs[jobs.length - 1] !== G.last[0])) arg(last.id, G.last[1]);
      if (goal === 'persuade' && without.indexOf('hook') < 0 && jobs.slice(0, 2).indexOf('hook') < 0) arg(main[0].id, 'no hook in the first two slides');
      if (goal === 'defend' && D.words) ['question', 'done'].forEach(function (j) {                  // said within the first five minutes, at the pace of the notes
        var k = jobs.indexOf(j); if (k < 0) return; var min = main.slice(0, k + 1).reduce(function (n, s) { return n + D.words(s.id); }, 0) / D.WPM; if (min > 5) arg(main[k].id, 'comes too late: the room must know it within 5 minutes', min.toFixed(1) + ' min'); });
      var hex = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().match(/^#(..)(..)(..)$/), rgb = hex ? hex.slice(1).map(function (h) { return parseInt(h, 16); }) : [];
      if (goal === 'defend' && hex && Math.min.apply(0, rgb) > 160 && Math.max.apply(0, rgb) - Math.min.apply(0, rgb) > 11) arg('(deck)', 'the background is tinted: in front of a jury, near-white paper and the colour kept for the thing to look at', hex[0]);
      if (main.length > 6 && D.minutes && (main.length - 1) / D.minutes() > 2.4) arg('(deck)', 'less than 25 seconds a slide: remove slides, or move them to the annexes', main.length + ' slides, ' + D.minutes().toFixed(1) + ' min');
      if (document.querySelectorAll('[data-analogy]').length > 1) arg('(deck)', 'more than one analogy: keep the strongest');
      var COUNT = /^(deux|trois|quatre|cinq|six|sept|two|three|four|five|six|seven|\d+) \S+( \S+)?(, (deux|trois|quatre|two|three|four|\d+) .*)?$/i, NEXT = /^(et |and )?(maintenant|ensuite|apr[eè]s|la suite|now|next|what('|’)?s next|what now)( .{0,3})?$/i;
      var LABEL = /^(le |la |les |notre |nos |the |our )?(probl[eè]mes?|probl[eé]matique|problems?|solutions?|contexte|context|introduction|m[eé]thodologie|methodology|m[eé]thodes?|r[eé]sultats?|results?|discussion|conclusions?|merci|thank you|questions ?\??|douleurs?|pains?|objections?|diff[eé]renciation|avantages?|benefits?|pourquoi nous|why us|preuves? sociales?|social proof|call to action|proposition de valeur|value proposition)( .{0,3})?$/i, HOLLOW = /r[eé]volutionnaire|revolutionary|innovants?|innovative|game.?changer|de pointe|cutting.?edge|next.?gen|world.?class|leader (du|de|in)|incontournable|disrupti|best.in.class|100 ?% (garanti|s[uû]r)/i;
      main.forEach(function (s) {
        var h = s.querySelector('h1, h2'), w = goal === 'persuade' && (s.textContent.match(HOLLOW) || [])[0], x = h ? h.textContent.trim().replace(/\s+/g, ' ') : ''; if (LABEL.test(x) || COUNT.test(x) || NEXT.test(x)) arg(s.id, 'the title is a label: write the claim', x); else if (/\?$/.test(x) && !/^(title|question|hook)$/.test(s.getAttribute('data-job') || '')) arg(s.id, 'the title only asks: write the answer', x);
        if (w) arg(s.id, 'a word that proves nothing: replace it with the fact', w);
      });
    }
    var sc = window.Scenes ? Scenes.check() : { problems: [], info: [] }; problems = problems.concat(sc.problems);
    window.__info = { slides: main.length, words: main.length ? Math.round(seen / main.length) : 0, scenes: sc.info, minutes: withNotes && D.minutes ? +D.minutes().toFixed(1) : null, short: !!D.hasShort, ladder: ladder, advice: advice };
    Promise.all([].map.call(document.querySelectorAll('video.anim'), function (v) { return new Promise(function (ok) { var u = v.dataset.src || v.getAttribute('src'), t = document.createElement('video'), bad = function () { problems.push({ slide: (v.closest('.step') || {}).id, element: 'video', problem: 'clip missing or unreadable: ' + u, text: '' }); ok(); }, late = setTimeout(bad, 6000); t.onloadedmetadata = function () { clearTimeout(late); ok(); }; t.onerror = function () { clearTimeout(late); bad(); }; t.preload = 'metadata'; t.src = u; }); }).concat(window.Clips ? Clips.check().then(function (b) { problems = problems.concat(b); window.__info.clips = Clips.list.map(function (L) { return { clip: L.v.dataset.src, stops: L.stops, cut: L.cut }; }); }) : [])).then(function () { finish(problems); });
  }
  function finish(problems) {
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
        tellParent('done'); return;
      }
      var s = steps[k++]; api.goto(s, 0);
      setTimeout(function () {
        var full = s.clientWidth > 1200, r = s.getBoundingClientRect(), bar = document.getElementById('deck-bar'), mx = W * 0.02, my = H * 0.03;
        var barTop = bar ? bar.getBoundingClientRect().top : H;
        if (full ? r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1 : r.left < mx || r.right > W - mx || r.top < my) out.push({ slide: s.id, problem: 'frame too close to the window edge', rect: [r.left, r.top, r.right, r.bottom].map(Math.round).join(',') });
        if (!full && r.bottom > barTop - 4) out.push({ slide: s.id, problem: 'frame runs under the bar', rect: Math.round(r.bottom) + ' > ' + Math.round(barTop) });
        document.querySelectorAll('#flides .step').forEach(function (o) {
          if (o === s || /^overview/.test(o.id)) return;
          var q = o.getBoundingClientRect(), op = +getComputedStyle(o).opacity;
          if (op > 0.02 && q.right > 0 && q.left < W && q.bottom > 0 && q.top < H)
            out.push({ slide: s.id, problem: 'neighbour visible on screen: ' + (o.id || 'step') + ' (opacity ' + op + ')', rect: '' });
        });
        next();
      }, 40);
    }
    next();
  }
  window.addEventListener('load', function () {
    var ready = (window.MathJax && MathJax.startup && MathJax.startup.promise) || Promise.resolve();
    ready.then(function () { (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { (window.Scenes ? Scenes.ready : Promise.resolve()).then(function () { setTimeout(function () { try { run(); } catch (e) { window.__layout = { ok: false, problems: [{ slide: '(check)', element: '', problem: 'the check itself failed: ' + e.message, text: '' }] }; tellParent('done'); throw e; } }, 300); }); }); });
  });
})();
