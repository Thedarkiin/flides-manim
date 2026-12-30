/* F: full screen. The pointer hides after 2.5 s without moving. Load after nav.js. */
(function () {
  'use strict';
  addEventListener('keyup', e => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return; if (e.key === 'f' || e.key === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => 0); });
  let calm = 0; const wake = () => { document.body.classList.remove('asleep'); clearTimeout(calm); calm = setTimeout(() => document.body.classList.add('asleep'), 2500); }; addEventListener('pointermove', wake); wake();
})();
