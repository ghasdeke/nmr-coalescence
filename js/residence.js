/* Residence times. A page has one of three plots:
   <canvas id="cBars" data-rows="8" data-tmax="6" data-k="1">: a few methyl groups followed for some time
        (data-share: the readout gives the share of the time that each group spends in site A, taken over two seconds);
   <canvas id="cSurv">: the fraction of 20 000 groups that has not yet left its site, against exp(-kt);
   <canvas id="cHist">: the lengths of 10 000 stays. */
(function () {
'use strict';
const { $, COL, fixed, mulberry32, trajectory, Plot, segmented } = NMR;
const bars = $('cBars'), surv = $('cSurv'), hist = $('cHist');
const st = { k: Number((bars && bars.dataset.k) || 1), seed: 21 };

// ---------------------------------------------------------------- a few groups followed in time
function setupBars() {
  const ROWS = Number(bars.dataset.rows || 8), TMAX = Number(bars.dataset.tmax || 6), share = 'share' in bars.dataset;
  const TSIM = share ? Math.max(TMAX, 2) : TMAX, U = TMAX < 1 ? 1000 : 1;
  const P = new Plot(bars, { l: ROWS > 3 ? 68 : 22, r: 20, t: 10, b: 60 });
  let groups = [];
  const simulate = () => { const rng = mulberry32(st.seed); groups = []; for (let i = 0; i < ROWS; i++) groups.push(trajectory(st.k, TSIM, rng)); };
  function draw() {
    const g = P.g;
    P.scale(0, TMAX * U, 0.4, ROWS + 0.6);
    const yT = []; for (let r = 1; r <= ROWS; r++) yT.push({ v: ROWS + 1 - r, label: String(r) });
    P.axes(U === 1000 ? 'time (ms)' : 'time (s)', ROWS > 3 ? 'methyl group' : '', { yTicks: yT, noGridY: true, noY: ROWS <= 3 });
    const h = Math.min(30, P.ph / ROWS * 0.6);
    g.save(); P.clip(g);
    groups.forEach((tr, row) => {
      const edges = [0].concat(tr.t.filter(t => t < TMAX), [TMAX]), yc = P.Y(ROWS - row);
      for (let i = 0; i < edges.length - 1; i++) {
        const x1 = P.X(edges[i] * U), x2 = P.X(edges[i + 1] * U), site = tr.s0 * (i % 2 ? -1 : 1), w = x2 - x1;
        g.fillStyle = site > 0 ? COL.A : COL.B;
        if (w > 3) g.fillRect(x1 + 1, yc - h / 2, w - 2, h); else g.fillRect(x1, yc - h / 2, Math.max(0.5, w), h);
      }
    });
    g.restore();
    P.present();
    if (share) {
      const parts = groups.map(tr => {                    // share of the time TSIM that the group spends in site A
        const edges = [0].concat(tr.t, [TSIM]); let a = 0;
        for (let i = 0; i < edges.length - 1; i++) if (tr.s0 * (i % 2 ? -1 : 1) > 0) a += edges[i + 1] - edges[i];
        return fixed(100 * a / TSIM, 0) + '%';
      });
      $('rRes').textContent = 'Share of the time spent in site A, taken over ' + TSIM + ' seconds: ' + parts.join(', ') + '.';
    } else {
      let n = 0; for (const tr of groups) n += tr.t.length;
      $('rRes').textContent = 'These ' + ROWS + ' groups change sites ' + n + ' times in ' + TMAX + ' seconds; ' + fixed(ROWS * st.k * TMAX, 0) + ' would be expected on average.';
    }
  }
  return { P, simulate, draw };
}

// ---------------------------------------------------------------- the fraction that has not yet left
function setupSurv() {
  const NSIM = 20000, TMAX = 6;
  const P = new Plot(surv, { l: 84, r: 20, t: 14, b: 60 });
  let simT = [], simF = [], fracTau = 0;
  function simulate() {
    const rng = mulberry32(st.seed), first = new Float64Array(NSIM), tau = 1 / st.k;
    for (let i = 0; i < NSIM; i++) first[i] = -Math.log(1 - rng()) / st.k;
    const left = t => { let n = 0; for (let i = 0; i < NSIM; i++) if (first[i] > t) n++; return n; };
    simT = []; simF = [];
    for (let j = 0; j <= 24; j++) { const t = j * 0.25; simT.push(t); simF.push(left(t) / NSIM); }
    fracTau = left(tau) / NSIM;
  }
  function draw() {
    const k = st.k, tau = 1 / k;
    P.scale(0, TMAX, 0, 1.05);
    P.axes('time (s)', 'fraction still in the site', { yTicks: [0, 0.5, 1].map(v => ({ v, label: String(v) })) });
    P.line(241, i => TMAX * i / 240, i => Math.exp(-k * TMAX * i / 240), COL.A, 3);
    if (tau < TMAX) {
      P.vdash(tau, COL.ink2, 0, Math.exp(-1));
      P.text('after the time 1/k: 37%', tau + 0.14, Math.exp(-1) + 0.07, 'left', COL.ink);
    }
    P.dots(simT.length, i => simT[i], i => simF[i], 4, COL.ink);
    P.onPresent = c => {
      const t = P.hoverX();
      if (t !== null) { P.vline(c, t, COL.ink2); P.tag(c, 't = ' + fixed(t, 2) + ' s   exact fraction ' + fixed(Math.exp(-k * t), 3)); }
    };
    P.present();
    $('rRes').innerHTML = 'After the time 1/<i>k</i>, ' + fixed(100 * fracTau, 1) + '% of the 20 000 groups are still in their site (e<sup>−1</sup> = 36.8%).';
  }
  return { P, simulate, draw };
}

// ---------------------------------------------------------------- the lengths of many stays
function setupHist() {
  const NST = 10000, BW = 0.25, NB = 20, k = 1;
  const P = new Plot(hist, { l: 84, r: 20, t: 14, b: 60 });
  let counts = [], mean = 0, shorter = 0, longer3 = 0;
  function simulate() {
    const rng = mulberry32(st.seed); counts = new Array(NB).fill(0); let sum = 0, a = 0, b = 0;
    for (let i = 0; i < NST; i++) {
      const t = -Math.log(1 - rng()) / k; sum += t;
      if (t < 1 / k) a++; if (t > 3 / k) b++;
      const j = Math.floor(t / BW); if (j < NB) counts[j]++;
    }
    mean = sum / NST; shorter = a / NST; longer3 = b / NST;
  }
  function draw() {
    const g = P.g, top = NST * BW * k * 1.08;
    P.scale(0, NB * BW, 0, top);
    P.axes('length of the stay (s)', 'number of stays');
    g.save(); P.clip(g);
    for (let j = 0; j < NB; j++) {
      g.fillStyle = COL.A;
      const x1 = P.X(j * BW), x2 = P.X((j + 1) * BW), y = P.Y(counts[j]);
      g.fillRect(x1 + 1, y, x2 - x1 - 2, P.Y(0) - y);
    }
    g.restore();
    P.line(201, i => NB * BW * i / 200, i => NST * BW * k * Math.exp(-k * NB * BW * i / 200), COL.ink, 2.2);
    P.vdash(1 / k, COL.ink, 0, top * 0.93);
    P.text('mean, τ = 1/k', 1 / k + 0.1, top * 0.9, 'left', COL.ink);
    P.present();
    $('rRes').textContent = 'Of these 10 000 stays, ' + fixed(100 * shorter, 1) + '% are shorter than τ and ' + fixed(100 * longer3, 1) +
      '% are longer than 3τ. Their mean is ' + fixed(mean, 3) + ' s.';
  }
  return { P, simulate, draw };
}

const fig = bars ? setupBars() : surv ? setupSurv() : setupHist();
if ($('segK')) segmented('segK', v => { st.k = Number(v); fig.simulate(); fig.draw(); });
if ($('bNew')) $('bNew').addEventListener('click', () => { st.seed += 1; fig.simulate(); fig.draw(); });
fig.P.onDraw = fig.draw;
fig.simulate(); fig.draw();
})();
