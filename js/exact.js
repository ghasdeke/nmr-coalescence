/* How the exact solution of the model is obtained, for a separation of 10 Hz. A page has one of
   <canvas id="cSites">: a(t) and b(t), the sums of the contributions of the nuclei in site A and in site B divided by
                         the number of nuclei, as arrows (blue and red), and their sum, the signal (black). The sums
                         are taken over 20 000 simulated nuclei. Slider #sTime, buttons #segK;
   <canvas id="cAB">:    the x and the y component of a(t) against time: from the simulated nuclei, on top of the
                         solution of the two equations for a and b, which is obtained numerically (Runge-Kutta);
   <canvas id="cSol">:   the signal according to the solution of the equation of the damped oscillation; slider #sK;
   <canvas id="cRates">: the rate constants with which the signal decays and the angular frequency of its oscillation
                         as functions of the rate constant of the exchange; slider #sK. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, FONT, FAM, FS, sig, fixed, params, exactSignal, ensemble, Plot, arrow, fitCanvas, segmented } = NMR;
const DNU = 10, A = PI * DNU;
const pm = (v, d) => fixed(Math.abs(v) < 0.5 * Math.pow(10, -d) ? 0 : v, d);

// ---------------------------------------------------------------- sums over the nuclei in the two sites
if ($('cSites') || $('cAB')) {
  const TMAX = 0.3, NS = 300, N = 20000;
  const st = { k: 22.2, j: 50, seed: 1 };
  let E = null, R = null;
  const PA = $('cAB') ? new Plot('cAB', { l: 70, r: 20, t: 14, b: 60 }) : null;

  // the two equations da/dt = (i a0 - k) a + k b and db/dt = (-i a0 - k) b + k a, integrated in steps of TMAX/(4 NS)
  function integrate(k) {
    const h = TMAX / NS / 4, y = [0.5, 0, 0.5, 0], ar = [0.5], ai = [0];
    const f = v => [-A * v[1] - k * v[0] + k * v[2], A * v[0] - k * v[1] + k * v[3], A * v[3] - k * v[2] + k * v[0], -A * v[2] - k * v[3] + k * v[1]];
    for (let j = 1; j <= NS; j++) {
      for (let q = 0; q < 4; q++) {
        const k1 = f(y), k2 = f(y.map((v, i) => v + 0.5 * h * k1[i])), k3 = f(y.map((v, i) => v + 0.5 * h * k2[i])), k4 = f(y.map((v, i) => v + h * k3[i]));
        for (let i = 0; i < 4; i++) y[i] += h * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6;
      }
      ar.push(y[0]); ai.push(y[1]);
    }
    return { ar, ai };
  }
  function drawSites() {
    const cv = $('cSites'); if (!cv) return;
    const { c, W, H } = fitCanvas(cv);
    const cx = W / 2, cy = H / 2, rad = Math.min(W, H) / 2 - 36, j = st.j;
    const a = [E.aRe[j], E.aIm[j]], b = [E.bRe[j], E.bIm[j]], s = [a[0] + b[0], a[1] + b[1]];
    const pt = v => [cx + rad * v[0], cy - rad * v[1]];
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    c.strokeStyle = COL.axis; c.lineWidth = 1.3; c.beginPath();
    c.moveTo(cx - rad - 12, cy + 0.5); c.lineTo(cx + rad + 12, cy + 0.5); c.moveTo(cx + 0.5, cy - rad - 12); c.lineTo(cx + 0.5, cy + rad + 12); c.stroke();
    c.beginPath(); c.arc(cx, cy, rad, 0, TWO_PI); c.stroke();
    c.font = 'italic ' + FONT; c.fillStyle = COL.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('x', cx + rad + 18, cy);
    c.textAlign = 'center'; c.fillText('y', cx, cy - rad - 22);
    const pa = pt(a), pb = pt(b), ps = pt(s);
    c.save(); c.strokeStyle = COL.ink2; c.setLineDash([5, 4]); c.lineWidth = 1.3; c.beginPath();
    c.moveTo(pa[0], pa[1]); c.lineTo(ps[0], ps[1]); c.lineTo(pb[0], pb[1]); c.stroke(); c.restore();
    arrow(c, cx, cy, ps[0], ps[1], COL.ink, 4.6);
    arrow(c, cx, cy, pa[0], pa[1], COL.A, 3.6);
    arrow(c, cx, cy, pb[0], pb[1], COL.B, 3.6);
    c.font = 'italic 700 ' + (FS + 2) + 'px ' + FAM; c.textAlign = 'center'; c.textBaseline = 'middle';
    const off = (v, d) => { const l = Math.hypot(v[0], v[1]) || 1; return [cx + rad * v[0] + d * v[0] / l, cy - rad * v[1] - d * v[1] / l]; };
    const la = off(a, 17), lb = off(b, 17);
    c.fillStyle = COL.A; c.fillText('a', la[0], la[1]); c.fillStyle = COL.B; c.fillText('b', lb[0], lb[1]);
    c.fillStyle = COL.ink; c.fillText('s', ps[0] + (s[0] >= 0 ? 16 : -16), ps[1] + 17);
    const z = v => pm(v[0], 2) + (v[1] < -0.005 ? ' − ' : ' + ') + fixed(Math.abs(v[1]), 2) + 'i';
    $('vTime').textContent = fixed(st.j * TMAX / NS * 1000, 0) + ' ms';
    $('rSites').innerHTML = 'After ' + fixed(st.j * TMAX / NS * 1000, 0) + ' ms: <i>a</i> = ' + z(a) + ', <i>b</i> = ' + z(b) + ', and the signal is <i>s</i> = ' + pm(s[0], 2) + '.';
  }
  function drawAB() {
    if (!PA) return;
    PA.scale(0, TMAX * 1000, -0.56, 0.56);
    PA.axes('time (ms)', 'components of a', { yTicks: [-0.5, 0, 0.5].map(v => ({ v, label: String(v).replace('-', '−') })) });
    PA.line(NS + 1, i => i * TMAX / NS * 1000, i => R.ar[i], COL.band, 7);
    PA.line(NS + 1, i => i * TMAX / NS * 1000, i => R.ai[i], COL.band, 7);
    PA.line(NS + 1, i => i * TMAX / NS * 1000, i => E.aRe[i], COL.A, 2.2);
    PA.line(NS + 1, i => i * TMAX / NS * 1000, i => E.aIm[i], COL.B, 2.2);
    PA.onPresent = c => {
      const x = PA.hoverX();
      if (x !== null) {
        const j = Math.max(0, Math.min(NS, Math.round(x / 1000 / TMAX * NS)));
        PA.vline(c, j * TMAX / NS * 1000, COL.ink2);
        PA.tag(c, fixed(j * TMAX / NS * 1000, 0) + ' ms   x: ' + pm(E.aRe[j], 2) + ' (' + pm(R.ar[j], 2) + ')   y: ' + pm(E.aIm[j], 2) + ' (' + pm(R.ai[j], 2) + ')');
      }
    };
    PA.present();
    let sq = 0; for (let j = 0; j <= NS; j++) sq += (E.aRe[j] - R.ar[j]) ** 2 + (E.aIm[j] - R.ai[j]) ** 2;
    $('rAB').innerHTML = '<i>k</i> = ' + sig(st.k, 3) + ' s<sup>−1</sup>: the sums over ' + N + ' simulated nuclei differ from the solution of the two equations by ' +
      fixed(Math.sqrt(sq / (2 * NS + 2)), 3) + ' (root mean square).';
  }
  function run() { E = ensemble(st.k, DNU, TMAX, NS, N, 0, st.seed); R = integrate(st.k); drawSites(); drawAB(); }
  segmented('segK', v => { st.k = Number(v); run(); });
  if ($('sTime')) {
    $('sTime').min = 0; $('sTime').max = NS; $('sTime').step = 1; $('sTime').value = st.j;
    $('sTime').addEventListener('input', e => { st.j = Number(e.target.value); drawSites(); });
  }
  if ($('bNew')) $('bNew').addEventListener('click', () => { st.seed += 1; run(); });
  if (PA) PA.onDraw = drawAB;
  if ($('cSites') && window.ResizeObserver) new ResizeObserver(() => { if (E) drawSites(); }).observe($('cSites'));
  run();
}

// ---------------------------------------------------------------- the solution: a damped oscillation
if ($('cSol') || $('cRates')) {
  const cv = $('cSol') || $('cRates'), KMIN = Number(cv.dataset.kmin || 1), KMAX = Number(cv.dataset.kmax || 200);
  const LOG = !!$('cSol');
  const st = { k: Number(cv.dataset.k || 10) };
  const P = new Plot(cv, { l: 70, r: 22, t: 14, b: 60 });
  const TSHOW = 0.6;
  const kFromSlider = v => LOG ? Number((KMIN * Math.pow(KMAX / KMIN, v / 1000)).toPrecision(3)) : Number((KMIN + (KMAX - KMIN) * v / 1000).toPrecision(3));
  const sliderFromK = k => Math.round(1000 * (LOG ? Math.log(k / KMIN) / Math.log(KMAX / KMIN) : (k - KMIN) / (KMAX - KMIN)));

  function sentence(k) {
    const kt = '<i>k</i> = ' + sig(k, 3) + ' s<sup>−1</sup>: ';
    if (k < A) {
      const Om = Math.sqrt(A * A - k * k);
      return kt + 'the signal oscillates at Ω/2π = ' + fixed(Om / TWO_PI, 2) + ' Hz (without exchange: 5 Hz), and its amplitude decays with the rate constant ' + sig(k, 3) + ' s<sup>−1</sup>.';
    }
    const Om = Math.sqrt(k * k - A * A);
    return kt + 'the signal does not oscillate. It is the sum of two exponentials with the rate constants ' + sig(A * A / (k + Om), 3) + ' and ' + sig(k + Om, 3) + ' s<sup>−1</sup>.';
  }
  function drawSol() {
    const k = st.k, p = params(k, DNU, 0);
    P.scale(0, TSHOW, -1.15, 1.15);
    P.axes('time (s)', 'signal s', { yTicks: [-1, 0, 1].map(v => ({ v, label: String(v).replace('-', '−') })) });
    P.line(601, i => TSHOW * i / 600, i => Math.cos(A * TSHOW * i / 600), COL.other, 1.3);
    if (k < A) for (const s of [1, -1]) P.line(201, i => TSHOW * i / 200, i => s * Math.exp(-k * TSHOW * i / 200), COL.ink, 1.5, [6, 4]);
    P.line(601, i => TSHOW * i / 600, i => exactSignal(TSHOW * i / 600, p), COL.A, 3);
    P.onPresent = c => {
      const x = P.hoverX();
      if (x !== null) { P.vline(c, x, COL.ink2); P.tag(c, fixed(x * 1000, 0) + ' ms   s = ' + pm(exactSignal(x, p), 2)); }
    };
    P.present();
  }
  function drawRates() {
    const g = P.g;
    P.scale(0, KMAX, 0, 130);
    P.axes('rate constant k of the exchange (s⁻¹)', 'per second');
    P.vdash(A / Math.SQRT2, COL.ink2); P.vdash(A, COL.ink2);
    g.font = FONT; g.fillStyle = COL.ink; g.textBaseline = 'top';
    g.textAlign = 'right'; g.fillText('maxima merge', P.X(A / Math.SQRT2) - 7, P.m.t + 2);
    g.textAlign = 'left'; g.fillText('oscillation stops', P.X(A) + 7, P.m.t + 2);
    const n = 400, kk = i => A + (KMAX - A) * i / n;
    P.line(n + 1, i => 12 + (KMAX - 12) * i / n, i => A * A / (2 * (12 + (KMAX - 12) * i / n)), COL.ink, 1.5, [6, 4]);
    P.line(n + 1, i => A * Math.sin(0.5 * PI * i / n), i => A * Math.cos(0.5 * PI * i / n), COL.B, 2.6);           // Omega, a quarter of a circle
    P.line(2, i => i * A, i => i * A, COL.A, 3);
    P.line(n + 1, kk, i => kk(i) + Math.sqrt(kk(i) * kk(i) - A * A), COL.A, 3);
    P.line(n + 1, kk, i => A * A / (kk(i) + Math.sqrt(kk(i) * kk(i) - A * A)), COL.A, 3);
    P.onPresent = c => {
      const k = st.k; P.vline(c, k, 'rgba(25,25,25,0.35)');
      if (k < A) { P.marker(c, k, k, 6.5, COL.A); P.marker(c, k, Math.sqrt(A * A - k * k), 6.5, COL.B); }
      else { const Om = Math.sqrt(k * k - A * A); P.marker(c, k, A * A / (k + Om), 6.5, COL.A); if (k + Om <= 130) P.marker(c, k, k + Om, 6.5, COL.A); }
    };
    P.present();
  }
  function draw() {
    if (LOG) drawSol(); else drawRates();
    $('vK').innerHTML = sig(st.k, 3) + ' s<sup>−1</sup>';
    $('rSol').innerHTML = sentence(st.k);
  }
  const segK = $('segK') ? segmented('segK', v => { st.k = Number(v); $('sK').value = sliderFromK(st.k); draw(); }) : null;
  $('sK').min = 0; $('sK').max = 1000; $('sK').step = 1; $('sK').value = sliderFromK(st.k);
  $('sK').addEventListener('input', e => { st.k = kFromSlider(Number(e.target.value)); if (segK) segK.select(st.k); draw(); });
  P.onDraw = draw;
  draw();
}
})();
