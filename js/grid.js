/* What a rate constant means for single molecules (<canvas id="cGrid">): a thousand methyl groups are followed in
   steps of one millisecond. With k = 1 per second each group changes sites with the probability 0.001 in every step. */
(function () {
'use strict';
const { $, COL, fixed, mulberry32, fitCanvas, nextFrame } = NMR;
const COLS = 40, ROWS = 25, N = COLS * ROWS, K = 1, DT = 0.001;
const st = { ms: 0, total: 0, now: [], changed: new Uint8Array(N), rng: mulberry32(7), playing: false, last: 0 };

function step() {
  st.now = [];
  for (let i = 0; i < N; i++) if (st.rng() < K * DT) { st.now.push(i); st.changed[i] = 1; }
  st.ms++; st.total += st.now.length;
}
function draw() {
  const { c, W, H } = fitCanvas($('cGrid'));
  const dx = W / COLS, dy = H / ROWS, r = Math.max(2.2, Math.min(dx, dy) * 0.22), fresh = new Set(st.now);
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < N; i++) {
    const x = (i % COLS + 0.5) * dx, y = (Math.floor(i / COLS) + 0.5) * dy, f = fresh.has(i);
    c.beginPath(); c.arc(x, y, f ? r * 2.6 : st.changed[i] ? r * 1.25 : r, 0, 2 * Math.PI);
    c.fillStyle = f ? COL.B : st.changed[i] ? COL.ink : '#a6a6a6'; c.fill();
  }
  const n = st.now.length;
  $('rGrid').textContent = st.ms === 0 ? 'A thousand methyl groups. None has changed sites yet.'
    : 'Millisecond ' + st.ms + ': ' + (n === 0 ? 'no group changes' : n === 1 ? 'one group changes' : n + ' groups change') + ' sites. So far ' +
      st.total + ' changes in ' + st.ms + ' ms; ' + fixed(N * K * DT * st.ms, 0) + ' are expected on average.';
}
function stop() { st.playing = false; $('bRun').textContent = 'Run'; }
function frame(now) {
  if (!st.playing) return;
  if (now - st.last >= 110) { st.last = now; step(); draw(); if (st.ms >= 400) stop(); }
  if (st.playing) nextFrame(frame);
}
$('bStep').addEventListener('click', () => { stop(); step(); draw(); });
$('bRun').addEventListener('click', () => {
  st.playing = !st.playing; $('bRun').textContent = st.playing ? 'Pause' : 'Run';
  if (st.playing) { st.last = 0; nextFrame(frame); }
});
$('bReset').addEventListener('click', () => { stop(); st.ms = 0; st.total = 0; st.now = []; st.changed = new Uint8Array(N); draw(); });
if (window.ResizeObserver) new ResizeObserver(draw).observe($('cGrid'));
draw();
})();
