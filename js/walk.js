/* The difference d between the lengths of two successive stays, one in site A and one in site B, for a mean residence
   time of 1 ms (<canvas id="cDiff">): how often each value occurs among 20 000 simulated pairs of stays, on top of the
   distribution exp(-|d|/tau) / (2 tau) that follows from the first-order rate law. The button #bNew draws new stays. */
(function () {
'use strict';
const { $, COL, fixed, mulberry32, Plot } = NMR;
const TAU = 1, NPAIR = 20000, DMAX = 5, NB = 50;          // times in ms
const P = new Plot('cDiff', { l: 22, r: 20, t: 14, b: 60 });
const st = { seed: 1 };
let h = null, mean = 0, msq = 0;

function simulate() {
  const rng = mulberry32(st.seed), stay = () => -TAU * Math.log(1 - rng());
  h = new Float64Array(NB); mean = 0; msq = 0;
  for (let i = 0; i < NPAIR; i++) {
    const d = stay() - stay(); mean += d; msq += d * d;
    const b = Math.floor((d + DMAX) / (2 * DMAX) * NB); if (b >= 0 && b < NB) h[b] += 1;
  }
  mean /= NPAIR; msq /= NPAIR;
  for (let b = 0; b < NB; b++) h[b] /= NPAIR * (2 * DMAX / NB);      // probability per millisecond
}
function draw() {
  const top = 0.5 / TAU;
  P.scale(-DMAX, DMAX, -0.02 * top, 1.14 * top);
  P.axes('difference d between the two stays (ms)', '', { noY: true });
  P.line(801, i => -DMAX + 2 * DMAX * i / 800, i => Math.exp(-Math.abs(-DMAX + 2 * DMAX * i / 800) / TAU) / (2 * TAU), COL.band, 7);
  const w = 2 * DMAX / NB;                                          // the simulated pairs as a line of steps
  P.line(2 * NB, i => -DMAX + w * Math.floor((i + 1) / 2), i => h[Math.floor(i / 2)], COL.A, 2.2);
  P.onPresent = c => {
    const x = P.hoverX();
    if (x !== null) {
      const b = Math.max(0, Math.min(NB - 1, Math.floor((x + DMAX) / w))), lo = -DMAX + b * w;
      P.vline(c, lo + w / 2, COL.ink2);
      P.tag(c, fixed(lo, 1) + ' to ' + fixed(lo + w, 1) + ' ms: ' + fixed(100 * h[b] * w, 1) + '% of the pairs');
    }
  };
  P.present();
  $('rDiff').innerHTML = NPAIR + ' pairs of stays: the mean of <i>d</i> is ' + fixed(Math.abs(mean) < 0.005 ? 0 : mean, 2) +
    ' ms, and the mean of <i>d</i><sup>2</sup> is ' + fixed(msq, 2) + ' ms<sup>2</sup>. The value 2τ<sup>2</sup> is ' + fixed(2 * TAU * TAU, 2) + ' ms<sup>2</sup>.';
}
$('bNew').addEventListener('click', () => { st.seed += 1; simulate(); draw(); });
P.onDraw = draw;
simulate(); draw();
})();
