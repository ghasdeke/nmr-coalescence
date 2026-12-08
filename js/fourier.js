/* How a spectrum is obtained from a signal.
   The signal exp(-t/T2) cos(2 pi f0 t), f0 = 5 Hz, is multiplied by a test oscillation cos(2 pi f t); the integral of
   the product over time is the height of the spectrum at the frequency f. The integral is evaluated numerically, as a
   sum in steps of 0.5 ms, and compared with the analytic result.
   NMR.fourierDemo: the signal with the test oscillation and their product (canvases cFA, cFB), or the integrals for all
                    test frequencies tried so far (canvas cFC), whichever the page contains.
   NMR.lineDemo:    the line of a signal that decays with T2, with its width at half height (canvas cLine). */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, sig, fixed, decaySpectrum, decaySum, Plot, segmented, nextFrame } = NMR;
const F0 = 5;                                             // frequency of the signal (Hz)
const minus = s => String(s).replace('-', '−');
const POS = 'rgba(18, 68, 184, 0.34)', NEG = 'rgba(168, 15, 24, 0.38)';     // areas above and below the axis

NMR.fourierDemo = function (opt) {
  const TSHOW = 3, FMAX = 10, NF = 200;                   // time shown (s), largest test frequency (Hz), steps of the slider
  const st = { f: opt.f || 3, T2: opt.T2 || 0.5, showCurve: !!opt.curve, sweeping: false };
  const PA = $('cFA') ? new Plot('cFA', { l: 52, r: 18, t: 10, b: 36 }) : null, PB = $('cFB') ? new Plot('cFB', { l: 52, r: 18, t: 10, b: 60 }) : null,
        PC = $('cFC') ? new Plot('cFC', { l: 90, r: 20, t: 14, b: 60 }) : null;
  let visited = new Map();                                // slider position -> integral
  const NT = 1500, tt = i => TSHOW * i / NT;
  const signal = t => Math.exp(-t / st.T2) * Math.cos(TWO_PI * F0 * t);
  const sumAt = f => decaySum(f, F0, st.T2, 0.0005, Math.max(TSHOW, 12 * st.T2));
  function visit(i) { if (!visited.has(i)) visited.set(i, sumAt(i * FMAX / NF)); return visited.get(i); }

  function drawTime() {
    const yT = [-1, 0, 1].map(v => ({ v, label: minus(v) }));
    PA.scale(0, TSHOW, -1.15, 1.15); PA.axes('', '', { yTicks: yT });
    PA.line(NT + 1, tt, i => Math.cos(TWO_PI * st.f * tt(i)), COL.ref, 1.6);
    PA.line(NT + 1, tt, i => signal(tt(i)), COL.A, 3);
    PA.present();
    PB.scale(0, TSHOW, -1.15, 1.15); PB.axes('time (s)', '', { yTicks: yT });
    const prod = i => signal(tt(i)) * Math.cos(TWO_PI * st.f * tt(i));
    PB.area(NT + 1, tt, i => Math.max(0, prod(i)), 0, POS);          // what lies above the axis adds to the integral,
    PB.area(NT + 1, tt, i => Math.min(0, prod(i)), 0, NEG);          // what lies below it is subtracted
    PB.line(NT + 1, tt, prod, COL.ink, 1.8);
    PB.present();
  }
  function drawSpec() {
    const top = decaySpectrum(F0, F0, st.T2);
    PC.scale(-FMAX, FMAX, -0.08 * top, 1.16 * top);
    const t = NMR.ticks(0, 1.16 * top, 4);
    PC.axes('test frequency f (Hz)', 'integral (s)', { yTicks: t.vals.map(v => ({ v, label: NMR.fmtTick(v, t.step) })),
      xTicks: [-10, -5, 0, 5, 10].map(v => ({ v, label: minus(v) })) });
    if (st.showCurve) PC.line(801, i => -FMAX + 2 * FMAX * i / 800, i => decaySpectrum(-FMAX + 2 * FMAX * i / 800, F0, st.T2), COL.band, 6);
    const pts = Array.from(visited.entries());
    PC.dots(pts.length, i => pts[i][0] * FMAX / NF, i => pts[i][1], 3, COL.A);
    PC.dots(pts.length, i => -pts[i][0] * FMAX / NF, i => pts[i][1], 3, COL.A);
    if (opt.labels) { PC.text('+Δν/2', F0 + 0.5, 1.02 * top, 'left', COL.ink); PC.text('−Δν/2', -F0 - 0.5, 1.02 * top, 'right', COL.ink); }
    PC.onPresent = c => {
      const v = visit(Math.round(st.f * NF / FMAX));
      if (!opt.labels) PC.vline(c, st.f, 'rgba(25,25,25,0.35)');
      if (!opt.labels) { PC.marker(c, st.f, v, 7, COL.A); PC.marker(c, -st.f, v, 6, '#fff', COL.A); }
      const f = PC.hoverX();
      if (f !== null) { PC.vline(c, f, COL.ink2); PC.tag(c, 'f = ' + minus(fixed(f, 2)) + ' Hz   exact integral ' + sig(decaySpectrum(f, F0, st.T2), 2) + ' s'); }
    };
    PC.present();
  }
  function readout() {
    const v = visit(Math.round(st.f * NF / FMAX)), ex = decaySpectrum(st.f, F0, st.T2), top = decaySpectrum(F0, F0, st.T2);
    if ($('vF')) $('vF').textContent = fixed(st.f, 2) + ' Hz';
    if (!$('rF')) return;
    const pct = fixed(100 * v / top, 1) + '% of its value at 5 Hz';
    let txt;
    if (opt.withT2) txt = 'T₂ = ' + st.T2 + ' s: within T₂ the phase difference reaches ' + sig(TWO_PI * Math.abs(st.f - F0) * st.T2, 2) +
                          ' rad. Integral at ' + fixed(st.f, 2) + ' Hz: ' + pct + '.';
    else if (PC) txt = 'Test frequency ' + fixed(st.f, 2) + ' Hz: integral ' + fixed(v, 4) + ' s, evaluated numerically (exact: ' + fixed(ex, 4) + ' s).';
    else txt = 'Test frequency ' + fixed(st.f, 2) + ' Hz: the integral is ' + pct + '.';
    $('rF').textContent = txt;
  }
  function draw() { visit(Math.round(st.f * NF / FMAX)); if (PA) drawTime(); if (PC) drawSpec(); readout(); }
  function setF(f, fromSlider) {
    st.f = Math.max(0, Math.min(FMAX, Math.round(f * NF / FMAX) * FMAX / NF));
    if (!fromSlider && $('sF')) $('sF').value = Math.round(st.f * NF / FMAX);
    if (segF) segF.select(st.f);
    draw();
  }
  function sweep() {
    if (st.sweeping) { st.sweeping = false; return; }
    st.sweeping = true; $('bSweep').textContent = 'Stop';
    const t0 = performance.now(), dur = 9000; let last = -1;
    (function step(now) {
      if (!st.sweeping) { $('bSweep').textContent = 'Try all test frequencies in turn'; return; }
      const u = Math.min(1, (now - t0) / dur), i = Math.round(u * NF);
      for (let j = last + 1; j <= i; j++) visit(j);
      last = i; setF(i * FMAX / NF);
      if (u >= 1) { st.sweeping = false; st.showCurve = true; draw(); $('bSweep').textContent = 'Try all test frequencies in turn'; return; }
      nextFrame(step);
    })(t0);
  }

  const segF = $('segF') ? segmented('segF', v => { st.sweeping = false; setF(Number(v)); }) : null;
  if ($('sF')) $('sF').addEventListener('input', e => { st.sweeping = false; setF(Number(e.target.value) * FMAX / NF, true); });
  if ($('bSweep')) $('bSweep').addEventListener('click', sweep);
  if (opt.withT2) segmented('segT2', v => { st.T2 = Number(v); visited = new Map(); draw(); });
  for (const P of [PA, PB, PC]) if (P) P.onDraw = draw;
  if ($('sF')) $('sF').value = Math.round(st.f * NF / FMAX);
  if (opt.curve) for (let i = 0; i <= NF; i++) visit(i);
  draw();
};

NMR.lineDemo = function () {
  const st = { T2: 1 }, F1 = 3, F2 = 7, NP = 81;
  const P = new Plot('cLine', { l: 22, r: 24, t: 16, b: 60 });
  const S = f => decaySpectrum(f, F0, st.T2);
  function halfPoint(far) {                               // frequency between 5 Hz and `far` at which the line has half its height
    let a = F0, b = far; const half = S(F0) / 2;
    for (let i = 0; i < 60; i++) { const m = 0.5 * (a + b); if (S(m) > half) a = m; else b = m; }
    return 0.5 * (a + b);
  }
  function draw() {
    const top = S(F0), lo = halfPoint(F0 - 4.9), hi = halfPoint(F0 + 4.9), width = hi - lo;
    P.scale(F1, F2, -0.05, 1.15);
    P.axes('frequency (Hz)', '', { noY: true });
    P.line(801, i => F1 + (F2 - F1) * i / 800, i => S(F1 + (F2 - F1) * i / 800) / top, COL.band, 6);
    let dev = 0; const fs = [], ys = [];
    for (let i = 0; i < NP; i++) {
      const f = F1 + (F2 - F1) * i / (NP - 1), y = decaySum(f, F0, st.T2, 0.0005, Math.max(3, 12 * st.T2));
      fs.push(f); ys.push(y / top); dev = Math.max(dev, Math.abs(y - S(f)) / top);
    }
    P.dots(NP, i => fs[i], i => ys[i], 3.4, COL.A);
    // the width at half height
    const g = P.g, y = Math.round(P.Y(0.5)) + 0.5, x1 = P.X(lo), x2 = P.X(hi);
    g.save(); g.strokeStyle = COL.ink; g.lineWidth = 1.5; g.beginPath();
    g.moveTo(x1, y); g.lineTo(x2, y); g.moveTo(x1, y - 6); g.lineTo(x1, y + 6); g.moveTo(x2, y - 6); g.lineTo(x2, y + 6); g.stroke(); g.restore();
    P.text('width at half height: ' + fixed(width, 2) + ' Hz', F2 - 0.06, 1.06, 'right', COL.ink);
    P.onPresent = c => {
      const f = P.hoverX();
      if (f !== null) { P.vline(c, f, COL.ink2); P.tag(c, fixed(f, 2) + ' Hz   height ' + fixed(S(f) / top, 2)); }
    };
    P.present();
    $('rLine').textContent = 'T₂ = ' + st.T2 + ' s: the line is ' + fixed(width, 3) + ' Hz wide at half height; 1/(πT₂) = ' + fixed(1 / (PI * st.T2), 3) + ' Hz.';
  }
  segmented('segT2', v => { st.T2 = Number(v); draw(); });
  P.onDraw = draw;
  draw();
};
})();
