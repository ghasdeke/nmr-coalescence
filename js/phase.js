/* The contributions of the two sites, without exchange (<canvas id="cCirc">), for a separation of 10 Hz.
   data-avg on the canvas: the average of the two contributions is drawn as a third arrow, with its component along x.
   <canvas id="cSig"> on the page: the signal cos(pi dnu t) is plotted beside the circle (implies the average).
   Buttons #segFrame on the page: the view can be switched between the laboratory, where both contributions also
   share a fast common rotation (shown here at 75 revolutions per second instead of sixty million), and the rotating frame. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, FONT, FAM, FS, fixed, Plot, arrow, fitCanvas, segmented, nextFrame } = NMR;
const DNU = 10, TMAX = 0.4, COMMON = 75;       // Hz, s, revolutions per second
const cv = $('cCirc');
const P = $('cSig') ? new Plot('cSig', { l: 54, r: 18, t: 14, b: 60 }) : null;
const AVG = !!P || 'avg' in cv.dataset, FRAME = !!$('segFrame');
const st = { t: Number(cv.dataset.t || 25) / 1000, playing: false, last: 0, lab: FRAME };

function drawCircle() {
  const { c, W, H } = fitCanvas(cv);
  const cx = W / 2, cy = H / 2, rad = Math.min(W, H) / 2 - 40, phi = PI * DNU * st.t, base = st.lab ? TWO_PI * COMMON * st.t : 0;
  const tip = (a, r) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.strokeStyle = COL.axis; c.lineWidth = 1.3; c.beginPath();
  c.moveTo(cx - rad - 14, cy + 0.5); c.lineTo(cx + rad + 14, cy + 0.5); c.moveTo(cx + 0.5, cy - rad - 14); c.lineTo(cx + 0.5, cy + rad + 14); c.stroke();
  c.beginPath(); c.arc(cx, cy, rad, 0, TWO_PI); c.stroke();
  c.font = 'italic ' + FONT; c.fillStyle = COL.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('x', cx + rad + 22, cy);
  c.textAlign = 'center'; c.fillText('y', cx, cy - rad - 26);
  const a = tip(base + phi, rad), b = tip(base - phi, rad);
  if (AVG && Math.abs(Math.sin(phi)) > 0.03) {             // the components along x of the two contributions
    c.save(); c.strokeStyle = COL.ink2; c.setLineDash([5, 4]); c.lineWidth = 1.3; c.beginPath();
    c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.restore();
  }
  arrow(c, cx, cy, a[0], a[1], COL.A, 3.6);
  arrow(c, cx, cy, b[0], b[1], COL.B, 3.6);
  if (AVG) arrow(c, cx, cy, cx + rad * Math.cos(phi), cy, COL.ink, 4.6);          // the average of the two contributions
  // letters beside the tips of the arrows, a little ahead of A and behind B so that they never coincide
  c.font = '700 ' + (FS + 2) + 'px ' + FAM; c.fillStyle = COL.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  const la = tip(base + phi + 0.13, rad + 19), lb = tip(base - phi - 0.13, rad + 19);
  c.fillText('A', la[0], la[1]); c.fillText('B', lb[0], lb[1]);
}

function drawSignal() {
  P.scale(0, TMAX * 1000, -1.15, 1.15);
  P.axes('time after the pulse (ms)', 'signal s', { yTicks: [-1, 0, 1].map(v => ({ v, label: String(v).replace('-', '−') })),
    xTicks: [0, 100, 200, 300, 400].map(v => ({ v, label: String(v) })) });
  P.line(401, i => i, i => Math.cos(PI * DNU * i / 1000), COL.ink, 3.2);
  P.onPresent = c => {
    P.vline(c, st.t * 1000, 'rgba(25,25,25,0.35)');
    P.marker(c, st.t * 1000, Math.cos(PI * DNU * st.t), 7, COL.ink);
    const x = P.hoverX();
    if (x !== null) { P.vline(c, x, COL.ink2); P.tag(c, fixed(x, 0) + ' ms   s = ' + fixed(Math.cos(PI * DNU * x / 1000), 2)); }
  };
  P.present();
}

function update() {
  const deg = 180 * DNU * st.t, s = Math.cos(PI * DNU * st.t);
  $('vTime').textContent = fixed(st.t * 1000, 0) + ' ms';
  let txt;
  if (st.lab) txt = 'Seen from the laboratory: A has made ' + fixed((COMMON + DNU / 2) * st.t, 2) + ' revolutions, B ' + fixed((COMMON - DNU / 2) * st.t, 2) + '.';
  else if (deg < 0.5) txt = 'Just after the pulse both contributions point along x.';
  else txt = 'A has turned through +' + fixed(deg, 0) + '°, B through −' + fixed(deg, 0) + '°.';
  if (AVG) txt += ' Signal s = ' + fixed(Math.abs(s) < 0.005 ? 0 : s, 2) + '.';
  $('rPh').textContent = txt;
  drawCircle(); if (P) P.present();
}
function setTime(t, fromSlider) {
  st.t = Math.max(0, Math.min(TMAX, t));
  if (!fromSlider) $('sTime').value = Math.round(st.t * 1000);
  if (segTime) segTime.select(Math.round(st.t * 1000));
  update();
}
function stop() { st.playing = false; $('bPlay').textContent = 'Play'; }
function frame(now) {
  if (!st.playing) return;
  const dt = Math.min(0.25, (now - st.last) / 1000); st.last = now;
  let t = st.t + dt / 50;                                  // fifty times slower than in reality
  if (t >= TMAX) { t = TMAX; stop(); }
  setTime(t);
  if (st.playing) nextFrame(frame);
}

const segTime = $('segTime') ? segmented('segTime', v => { stop(); setTime(Number(v) / 1000); }) : null;
if (FRAME) segmented('segFrame', v => { st.lab = v === 'lab'; update(); });
$('sTime').addEventListener('input', e => { stop(); setTime(Number(e.target.value) / 1000, true); });
$('bPlay').addEventListener('click', () => {
  st.playing = !st.playing; $('bPlay').textContent = st.playing ? 'Pause' : 'Play';
  if (st.playing) { if (st.t >= TMAX) st.t = 0; st.last = performance.now(); nextFrame(frame); }
});

if (P) P.onDraw = () => { drawSignal(); drawCircle(); };
if (window.ResizeObserver) new ResizeObserver(drawCircle).observe(cv);
if (P) drawSignal();
$('sTime').value = Math.round(st.t * 1000);
update();
})();
