/* The two rules of the model for one nucleus, in the rotating frame (separation 10 Hz, rate constant 3 per second).
   <canvas id="cRule">:   the contribution of the nucleus as an arrow; blue while its methyl group is in site A, orange in site B.
   <canvas id="cRuleTr">: the phase of the same nucleus against time.
   A page has one of the two or both. The slider #sTime sets the time; #bPlay runs it eight times slower than in reality. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, FONT, fixed, mulberry32, trajectory, traceFromJumps, phaseAt, Plot, arrow, fitCanvas, nextFrame } = NMR;
const DNU = 10, A = PI * DNU, TMAX = 2, K = 3, SLOW = 8;
const circ = $('cRule'), P = $('cRuleTr') ? new Plot('cRuleTr', { l: 76, r: 20, t: 40, b: 60 }) : null;
const st = { t: Number((circ || $('cRuleTr')).dataset.t || 0), seed: 3, playing: false, last: 0 };
let tr, trace, ymax;

// a nucleus that exchanges a handful of times in the two seconds, and not at the very beginning
function simulate() {
  for (;;) {
    tr = trajectory(K, TMAX, mulberry32(st.seed));
    if (tr.t.length >= 4 && tr.t.length <= 8 && tr.t[0] > 0.15) break;
    st.seed += 1;
  }
  trace = traceFromJumps(tr, A, TMAX);
  ymax = 1.2; for (const v of trace.ph) ymax = Math.max(ymax, Math.abs(v) / TWO_PI + 0.4);
}
const jumps = t => tr.t.filter(x => x <= t).length;
const site = t => tr.s0 * (jumps(t) % 2 ? -1 : 1);

function drawCircle() {
  const { c, W, H } = fitCanvas(circ);
  const cx = W / 2, cy = H / 2, rad = Math.min(W, H) / 2 - 40, phi = phaseAt(tr, A, st.t), s = site(st.t), col = s > 0 ? COL.A : COL.B;
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.strokeStyle = COL.axis; c.lineWidth = 1.3; c.beginPath();
  c.moveTo(cx - rad - 14, cy + 0.5); c.lineTo(cx + rad + 14, cy + 0.5); c.moveTo(cx + 0.5, cy - rad - 14); c.lineTo(cx + 0.5, cy + rad + 14); c.stroke();
  c.beginPath(); c.arc(cx, cy, rad, 0, TWO_PI); c.stroke();
  c.font = 'italic ' + FONT; c.fillStyle = COL.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('x', cx + rad + 22, cy);
  c.textAlign = 'center'; c.fillText('y', cx, cy - rad - 26);
  // where the tip of the arrow has been during the last tenth of a second
  c.strokeStyle = col; c.globalAlpha = 0.3; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath();
  for (let j = 0; j <= 16; j++) {
    const a = phaseAt(tr, A, Math.max(0, st.t - 0.1 * j / 16)), x = cx + rad * Math.cos(a), y = cy - rad * Math.sin(a);
    if (j) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.stroke(); c.globalAlpha = 1;
  arrow(c, cx, cy, cx + rad * Math.cos(phi), cy - rad * Math.sin(phi), col, 4);
}

function drawTrace() {
  const g = P.g;
  P.scale(0, TMAX, -ymax, ymax);
  P.axes('time (s)', 'phase (revolutions)');
  g.save(); P.clip(g); g.lineWidth = 3.4; g.lineJoin = 'round'; g.lineCap = 'round';
  for (let i = 0; i < trace.ts.length - 1; i++) {
    const t0 = trace.ts[i], t1 = Math.min(trace.ts[i + 1], st.t);
    if (t1 <= t0) break;
    const p0 = trace.ph[i], p1 = p0 + trace.ss[i] * A * (t1 - t0);
    g.strokeStyle = trace.ss[i] > 0 ? COL.A : COL.B; g.beginPath();
    g.moveTo(P.X(t0), P.Y(p0 / TWO_PI)); g.lineTo(P.X(t1), P.Y(p1 / TWO_PI)); g.stroke();
  }
  g.restore();
  for (let i = 0; i < trace.ts.length - 1; i++) {          // strip: the site of the nucleus
    const t0 = trace.ts[i], t1 = Math.min(trace.ts[i + 1], st.t);
    if (t1 <= t0) break;
    g.fillStyle = trace.ss[i] > 0 ? COL.A : COL.B; g.fillRect(P.X(t0), 10, Math.max(0.6, P.X(t1) - P.X(t0)), 16);
  }
  P.onPresent = c => { if (st.t < TMAX) P.marker(c, st.t, phaseAt(tr, A, st.t) / TWO_PI, 6.5, site(st.t) > 0 ? COL.A : COL.B); };
  P.present();
}

function update() {
  const s = site(st.t), n = jumps(st.t);
  $('vTime').textContent = fixed(st.t, 2) + ' s';
  $('rRule').textContent = 'In site ' + (s > 0 ? 'A, turning anticlockwise' : 'B, turning clockwise') + '. ' +
    (n === 0 ? 'No exchange so far.' : n === 1 ? 'One exchange so far.' : n + ' exchanges so far.');
  if (circ) drawCircle();
  if (P) drawTrace();
}
function setTime(t, fromSlider) {
  st.t = Math.max(0, Math.min(TMAX, t));
  if (!fromSlider) $('sTime').value = Math.round(st.t * 1000);
  update();
}
function stop() { st.playing = false; $('bPlay').textContent = 'Play'; }
function frame(now) {
  if (!st.playing) return;
  const dt = Math.min(0.25, (now - st.last) / 1000); st.last = now;
  let t = st.t + dt / SLOW;
  if (t >= TMAX) { t = TMAX; stop(); }
  setTime(t);
  if (st.playing) nextFrame(frame);
}
$('sTime').addEventListener('input', e => { stop(); setTime(Number(e.target.value) / 1000, true); });
$('bPlay').addEventListener('click', () => {
  st.playing = !st.playing; $('bPlay').textContent = st.playing ? 'Pause' : 'Play';
  if (st.playing) { if (st.t >= TMAX) st.t = 0; st.last = performance.now(); nextFrame(frame); }
});
$('bNew').addEventListener('click', () => { stop(); st.seed += 1; simulate(); setTime(circ ? 0 : TMAX); });
if (P) P.onDraw = update;
if (circ && window.ResizeObserver) new ResizeObserver(() => { if (tr) drawCircle(); }).observe(circ);
simulate();
$('sTime').value = Math.round(st.t * 1000);
update();
})();
