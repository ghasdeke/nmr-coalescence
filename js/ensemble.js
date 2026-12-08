/* Many nuclei that follow the two rules of the model, for a separation of 10 Hz. A page has one or more of
   <canvas id="cEns">:  the phases of the first 300 nuclei at one time, as points on a circle (blue: the nucleus is in
                        site A at that time, red: in site B), and the average of all contributions as a black arrow.
                        data-open: nuclei that have exchanged at least once are drawn as open circles;
   <canvas id="cEnsS">: the signal, which is the average of cos(phi) over all nuclei, on top of a formula;
   <canvas id="cEnsM">: the mean square phase on top of the formula (pi dnu)^2 tau t;
   <canvas id="cEnsT">: for twelve nuclei, the time spent in site A minus the time spent in site B, against time.
   The first of these canvases carries the settings: data-k (rate constant, 1/s), data-tmax (s), data-n (number of
   nuclei), data-t (time shown at the start, s) and data-form, the formula that is drawn under the simulation:
   "slow": exp(-kt) cos(pi dnu t); "fast": exp(-(pi dnu)^2 tau t / 2); otherwise the exact solution of the model.
   Optional controls: slider #sTime, buttons #segTime (times in ms), #segK (rate constants), #bPlay, #bNew. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, FONT, sig, fixed, fmtTime, mulberry32, params, exactSignal, ensemble, Plot, arrow, fitCanvas,
        segmented, nextFrame } = NMR;
const cC = $('cEns'), cS = $('cEnsS'), cM = $('cEnsM'), cT = $('cEnsT');
const cfg = (cC || cS || cM || cT).dataset;
const DNU = 10, A = PI * DNU, NS = 400, M = NS + 1;
const TMAX = Number(cfg.tmax || 2), N = Number(cfg.n || 4000), NSHOW = cC ? 300 : cT ? 12 : 0, FORM = cfg.form || 'exact';
const OPEN = !!cC && 'open' in cC.dataset;
const TU = TMAX < 0.5 ? 1000 : 1, XL = TU === 1000 ? 'time (ms)' : 'time (s)';
const PS = cS ? new Plot(cS, cC ? { l: 54, r: 14, t: 14, b: 60 } : { l: 70, r: 20, t: 14, b: 60 }) : null;   // narrower beside the circle
const PM = cM ? new Plot(cM, { l: 78, r: 20, t: 14, b: 60 }) : null;
const PT = cT ? new Plot(cT, { l: 78, r: 20, t: 14, b: 60 }) : null;
const st = { k: Number(cfg.k || 1), j: Math.round(Number(cfg.t || 0) / TMAX * NS), seed: 1, playing: false, last: 0 };
let E = null, p = null;
const RJ = []; { const r = mulberry32(99); for (let i = 0; i < NSHOW; i++) RJ.push(0.80 + 0.20 * r()); }   // distance from the centre

const time = j => j * TMAX / NS;
const timeText = t => TU === 1000 ? fixed(t * 1000, 0) + ' ms' : fixed(t, 2) + ' s';
function formula(t) {
  if (FORM === 'slow') return Math.exp(-st.k * t) * Math.cos(A * t);
  if (FORM === 'fast') return Math.exp(-0.5 * A * A * t / st.k);
  return exactSignal(t, p);
}

function drawCircle() {
  if (!cC || !E) return;
  const { c, W, H } = fitCanvas(cC);
  const cx = W / 2, cy = H / 2, rad = Math.min(W, H) / 2 - 34, j = st.j, t = time(j);
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.strokeStyle = COL.axis; c.lineWidth = 1.3; c.beginPath();
  c.moveTo(cx - rad - 12, cy + 0.5); c.lineTo(cx + rad + 12, cy + 0.5); c.moveTo(cx + 0.5, cy - rad - 12); c.lineTo(cx + 0.5, cy + rad + 12); c.stroke();
  c.beginPath(); c.arc(cx, cy, rad, 0, TWO_PI); c.stroke();
  c.font = 'italic ' + FONT; c.fillStyle = COL.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('x', cx + rad + 18, cy);
  c.textAlign = 'center'; c.fillText('y', cx, cy - rad - 22);
  const r0 = W < 300 ? 2.6 : 3.3;
  for (const pass of [0, 1]) {                     // open circles first, so that the filled points lie on top
    for (let i = 0; i < NSHOW; i++) {
      const gone = OPEN && E.t1[i] <= t;
      if (gone !== (pass === 0)) continue;
      const ph = E.ph[i * M + j], r = rad * RJ[i], x = cx + r * Math.cos(ph), y = cy - r * Math.sin(ph);
      const col = E.si[i * M + j] > 0 ? COL.A : COL.B;
      c.beginPath(); c.arc(x, y, r0, 0, TWO_PI);
      if (gone) { c.fillStyle = '#fff'; c.fill(); c.strokeStyle = col; c.lineWidth = 1.4; c.stroke(); }
      else { c.fillStyle = col; c.fill(); }
    }
  }
  arrow(c, cx, cy, cx + rad * E.s[j], cy - rad * (E.aIm[j] + E.bIm[j]), COL.ink, 4.6);
}

function drawSignal() {
  if (!PS || !E) return;
  const lo = FORM === 'fast' ? -0.15 : -1.15;
  PS.scale(0, TMAX * TU, lo, 1.15);
  PS.axes(XL, 'signal s', { yTicks: (FORM === 'fast' ? [0, 0.5, 1] : [-1, 0, 1]).map(v => ({ v, label: String(v).replace('-', '−') })) });
  if (FORM === 'slow') for (const s of [1, -1]) PS.line(201, i => TMAX * TU * i / 200, i => s * Math.exp(-st.k * TMAX * i / 200), COL.ink, 1.5, [6, 4]);
  PS.line(801, i => TMAX * TU * i / 800, i => formula(TMAX * i / 800), COL.band, 7);
  PS.line(M, i => time(i) * TU, i => E.s[i], COL.A, 2.2);
  PS.onPresent = c => {
    if ($('sTime')) { PS.vline(c, time(st.j) * TU, 'rgba(25,25,25,0.35)'); PS.marker(c, time(st.j) * TU, E.s[st.j], 6.5, COL.A); }
    const x = PS.hoverX();
    if (x !== null) {
      const j = Math.max(0, Math.min(NS, Math.round(x / TU / TMAX * NS)));
      PS.vline(c, time(j) * TU, COL.ink2);
      PS.tag(c, timeText(time(j)) + '   simulation ' + fixed(E.s[j], 2) + '   formula ' + fixed(formula(time(j)), 2));
    }
  };
  PS.present();
}

function drawMsq() {
  if (!PM || !E) return;
  const slope = A * A / st.k;
  PM.scale(0, TMAX * TU, 0, slope * TMAX * 1.18);
  PM.axes(XL, 'mean square phase (rad²)');
  PM.line(2, i => i * TMAX * TU, i => slope * i * TMAX, COL.band, 7);
  PM.line(M, i => time(i) * TU, i => E.msq[i], COL.A, 2.2);
  PM.onPresent = c => {
    const x = PM.hoverX();
    if (x !== null) {
      const j = Math.max(0, Math.min(NS, Math.round(x / TU / TMAX * NS)));
      PM.vline(c, time(j) * TU, COL.ink2);
      PM.tag(c, timeText(time(j)) + '   simulation ' + fixed(E.msq[j], 2) + '   formula ' + fixed(slope * time(j), 2));
    }
  };
  PM.present();
}

function drawTraces() {
  if (!PT || !E) return;
  const tau = 1 / st.k, top = 3.2 * Math.sqrt(tau * TMAX) * 1000;          // in milliseconds
  PT.scale(0, TMAX * TU, -top, top);
  PT.axes(XL, 'time in A − time in B (ms)');
  for (const s of [1, -1]) PT.line(201, i => TMAX * TU * i / 200, i => s * 1000 * Math.sqrt(tau * TMAX * i / 200), COL.ink, 1.5, [6, 4]);
  for (let q = NSHOW - 1; q >= 0; q--) PT.line(M, i => time(i) * TU, i => 1000 * E.ph[q * M + i] / A, q ? COL.other : COL.A, q ? 1.3 : 2.6);
  PT.present();
}

function readout() {
  if (!E) return;
  const j = st.j, t = time(j), el = $('rEns');
  if ($('vTime')) $('vTime').textContent = timeText(t);
  if (cC && OPEN) {
    el.innerHTML = 'After ' + timeText(t) + ', ' + fixed(100 * E.surv[j], 0) + '% of the nuclei have not yet exchanged (e<sup>−<i>kt</i></sup> = ' +
      fixed(100 * Math.exp(-st.k * t), 0) + '%). The contributions of all the others add up to ' + fixed(E.s[j] - E.ss[j], 2) + '.';
  } else if (cC && FORM === 'fast') {
    const rms = Math.sqrt(E.msq[j]);
    el.textContent = 'After ' + timeText(t) + ' the phases are spread by ' + fixed(rms, 2) + ' rad (root mean square), which is ' +
      fixed(rms * 180 / PI, 0) + '°. Signal: ' + fixed(E.s[j], 2) + '.';
  } else if (cC) {
    el.textContent = 'After ' + timeText(t) + ' the signal of the ' + N + ' nuclei is ' + fixed(E.s[j], 2) +
      '; the exact solution gives ' + fixed(formula(t), 2) + '.';
  } else if (PT) {
    el.innerHTML = 'After ' + timeText(TMAX) + ' the root-mean-square value of <i>t</i><sub>A</sub> − <i>t</i><sub>B</sub> for the ' + N + ' nuclei is ' +
      fixed(1000 * Math.sqrt(E.msq[NS]) / A, 1) + ' ms; the square root of τ<i>t</i> is ' + fixed(1000 * Math.sqrt(TMAX / st.k), 1) + ' ms.';
  } else if (PM) {
    el.textContent = 'After ' + timeText(TMAX) + ' the mean square phase of the ' + N + ' nuclei is ' + fixed(E.msq[NS], 2) +
      ' rad²; the formula gives ' + fixed(A * A / st.k * TMAX, 2) + ' rad².';
  } else {
    let sq = 0; for (let i = 0; i < M; i++) { const d = E.s[i] - formula(time(i)); sq += d * d; }
    el.textContent = N + ' nuclei: the simulated signal differs from the formula by ' + fixed(Math.sqrt(sq / M), 3) + ' (root mean square).';
  }
}

function drawAll() { drawCircle(); drawSignal(); drawMsq(); drawTraces(); readout(); }
function simulate() {
  p = params(st.k, DNU, 0);
  const go = () => { E = ensemble(st.k, DNU, TMAX, NS, N, NSHOW, st.seed); drawAll(); };
  if (N * st.k * TMAX > 2e6) { $('rEns').textContent = 'Running …'; setTimeout(go, 30); } else go();
}
function setIndex(j, fromSlider) {
  st.j = Math.max(0, Math.min(NS, j));
  if (!fromSlider && $('sTime')) $('sTime').value = st.j;
  if (segTime) segTime.select(Math.round(time(st.j) * 1000));
  drawCircle(); if (PS) PS.present(); readout();
}
function stop() { st.playing = false; if ($('bPlay')) $('bPlay').textContent = 'Play'; }
function frame(now) {
  if (!st.playing) return;
  const dt = Math.min(0.25, (now - st.last) / 1000);
  const steps = Math.floor(dt * NS / 14);                  // the whole range in fourteen seconds
  if (steps >= 1) { st.last = now; let j = st.j + steps; if (j >= NS) { j = NS; stop(); } setIndex(j); }
  if (st.playing) nextFrame(frame);
}

const segTime = $('segTime') ? segmented('segTime', v => { stop(); setIndex(Math.round(Number(v) / 1000 / TMAX * NS)); }) : null;
if ($('sTime')) {
  $('sTime').min = 0; $('sTime').max = NS; $('sTime').step = 1; $('sTime').value = st.j;
  $('sTime').addEventListener('input', e => { stop(); setIndex(Number(e.target.value), true); });
}
if ($('segK')) segmented('segK', v => { stop(); st.k = Number(v); simulate(); });
if ($('bNew')) $('bNew').addEventListener('click', () => { stop(); st.seed += 1; simulate(); });
if ($('bPlay')) $('bPlay').addEventListener('click', () => {
  st.playing = !st.playing; $('bPlay').textContent = st.playing ? 'Pause' : 'Play';
  if (st.playing) { if (st.j >= NS) setIndex(0); st.last = performance.now(); nextFrame(frame); }
});
if (PS) PS.onDraw = drawSignal;
if (PM) PM.onDraw = drawMsq;
if (PT) PT.onDraw = drawTraces;
if (cC && window.ResizeObserver) new ResizeObserver(drawCircle).observe(cC);
simulate();
})();
