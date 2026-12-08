/* One precessing magnetization, seen along the magnetic field (<canvas id="cPrec">).
   With <canvas id="cVolt"> the coil is drawn on the x axis, and the voltage that the magnetization induces in it is
   plotted beside the circle (60 MHz, time in nanoseconds).
   With the slider #sPh the page is about the phase instead: the arrow precesses at 5 Hz, the slider sets the time in
   milliseconds, and the angle between the direction just after the pulse (grey arrow) and the present direction is marked. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, FONT, FAM, FS, fixed, Plot, arrow, fitCanvas, segmented, nextFrame } = NMR;
const slider = $('sPh'), NU = 5;                         // Hz, for the page about the phase
const NS_REV = 1e9 / 60e6, REVMAX = 6;                   // nanoseconds per revolution at 60 MHz; revolutions shown in the plot
const P = $('cVolt') ? new Plot('cVolt', { l: 20, r: 20, t: 36, b: 60 }) : null;
const st = { rev: slider ? NU * Number(slider.value) / 1000 : P ? 2.6 : 0.1, playing: false, last: 0 };

function drawCircle() {
  const { c, W, H } = fitCanvas($('cPrec'));
  const coil = P ? 54 : 0;                                // room for the coil at the right of the circle
  const rad = Math.min((W - coil) / 2, H / 2) - 40, cx = (W - coil) / 2, cy = H / 2, phi = TWO_PI * st.rev;
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.strokeStyle = COL.axis; c.lineWidth = 1.3; c.beginPath();
  c.moveTo(cx - rad - 14, cy + 0.5); c.lineTo(cx + rad + 14, cy + 0.5); c.moveTo(cx + 0.5, cy - rad - 14); c.lineTo(cx + 0.5, cy + rad + 14); c.stroke();
  c.beginPath(); c.arc(cx, cy, rad, 0, TWO_PI); c.stroke();
  c.font = 'italic ' + FONT; c.fillStyle = COL.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('x', cx + rad + 22, cy - (coil ? 16 : 0));
  c.textAlign = 'center'; c.fillText('y', cx, cy - rad - 26);
  if (coil) {                                             // the windings of the coil, whose axis lies along x
    const x0 = cx + rad + 40;
    c.strokeStyle = COL.ink; c.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(x0 + 9 * i, cy, 5, 24, 0, 0, TWO_PI); c.stroke(); }
    c.font = FONT; c.fillStyle = COL.ink; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText('coil', x0 + 18, cy + 32);
  }
  if (slider) arrow(c, cx, cy, cx + rad, cy, COL.ref, 3);     // the direction just after the pulse
  if (slider && st.rev > 0.002) {                        // the angle through which the arrow has turned
    const turns = Math.floor(st.rev), r0 = rad * 0.34;
    c.strokeStyle = COL.B; c.lineWidth = 2.8; c.beginPath();
    if (turns >= 1) c.arc(cx, cy, r0, 0, TWO_PI);
    c.stroke(); c.beginPath(); c.arc(cx, cy, r0 + (turns >= 1 ? 7 : 0), 0, -(phi - TWO_PI * turns), true); c.stroke();
    c.font = 'italic 700 ' + (FS + 3) + 'px ' + FAM; c.fillStyle = COL.B; c.textAlign = 'center'; c.textBaseline = 'middle';
    const mid = Math.min(phi, PI / 2.2) / 2; c.fillText('φ', cx + (r0 + 24) * Math.cos(mid), cy - (r0 + 24) * Math.sin(mid));
  }
  arrow(c, cx, cy, cx + rad * Math.cos(phi), cy - rad * Math.sin(phi), COL.A, 4);
}
function drawVolt() {
  const n = 600, t1 = st.rev * NS_REV;
  P.scale(0, REVMAX * NS_REV, -1.25, 1.25);
  P.axes('time (ns)', '', { noY: true });
  P.g.font = FONT; P.g.fillStyle = COL.ink; P.g.textAlign = 'left'; P.g.textBaseline = 'top'; P.g.fillText('voltage in the coil', P.m.l, 6);
  P.line(2, i => i * REVMAX * NS_REV, () => 0, COL.axis, 1);
  P.line(n + 1, i => t1 * i / n, i => Math.cos(TWO_PI * (t1 * i / n) / NS_REV), COL.A, 3);
  P.onPresent = c => P.marker(c, t1, Math.cos(TWO_PI * st.rev), 7, COL.A);
  P.present();
}
function update() {
  drawCircle(); if (P) drawVolt();
  if (slider) {
    const t = Number(slider.value), phi = TWO_PI * st.rev;
    $('vPh').textContent = t + ' ms';
    $('rPh').innerHTML = 'φ = 2π × ' + NU + ' Hz × ' + t + ' ms = ' + fixed(phi, 2) + ' rad, that is ' + fixed(360 * st.rev, 0) + '° or ' + fixed(st.rev, 2) + ' of a revolution.';
  } else if ($('rPrec')) $('rPrec').textContent = 'After ' + fixed(st.rev * NS_REV, 0) + ' ns: ' + fixed(st.rev, 1) + ' revolutions.';
}
function stop() { st.playing = false; $('bPlay').textContent = 'Play'; }
function frame(now) {
  if (!st.playing) return;
  const dt = Math.min(0.25, (now - st.last) / 1000); st.last = now;
  st.rev += dt / 1.6;                                      // one revolution in 1.6 s: about a hundred million times slower than at 60 MHz
  if (P && st.rev >= REVMAX) { st.rev = REVMAX; stop(); }
  update();
  if (st.playing) nextFrame(frame);
}
if (slider) {
  const seg = $('segPh') ? segmented('segPh', v => { slider.value = v; st.rev = NU * Number(v) / 1000; update(); }) : null;
  slider.addEventListener('input', () => { st.rev = NU * Number(slider.value) / 1000; if (seg) seg.select(slider.value); update(); });
} else {
  $('bPlay').addEventListener('click', () => {
    st.playing = !st.playing; $('bPlay').textContent = st.playing ? 'Pause' : 'Play';
    if (st.playing) { if (P && st.rev >= REVMAX) st.rev = 0; st.last = performance.now(); nextFrame(frame); }
  });
}
if (P) P.onDraw = update;
if (window.ResizeObserver) new ResizeObserver(drawCircle).observe($('cPrec'));
update();
})();
