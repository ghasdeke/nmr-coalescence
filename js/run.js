/* The program of the page, carried out in the browser: N nuclei are advanced together in small time steps
   (rule 1: precession; rule 2: exchange with the probability k*dt). The signal (<canvas id="cRunS">) and its
   spectrum (<canvas id="cRunF">) are compared with the exact solution of the model. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, fixed, params, exactSignal, exactSpectrum, mulberry32, Plot, segmented } = NMR;
const DNU = 10, N = 4000, DT = 0.0002, NT = 5000, TSHOW = 0.6, FMAX = 15, NF = 300;
const PS = new Plot('cRunS', { l: 70, r: 20, t: 12, b: 60 }), PF = new Plot('cRunF', { l: 22, r: 20, t: 12, b: 60 });
const st = { k: 22, seed: 1 };
let s = null, spec = null, rms = 0, p = null;

function run() {
  const rng = mulberry32(st.seed), site = new Int8Array(N), phi = new Float64Array(N);
  for (let i = 0; i < N; i++) site[i] = rng() < 0.5 ? 1 : -1;
  const step = PI * DNU * DT, pk = st.k * DT;
  s = new Float64Array(NT);
  for (let j = 0; j < NT; j++) {
    let acc = 0;
    for (let i = 0; i < N; i++) {
      acc += Math.cos(phi[i]);                 // the signal is the average of cos(phi)
      phi[i] += site[i] * step;                // rule 1: precession at +dnu/2 or -dnu/2
      if (rng() < pk) site[i] = -site[i];      // rule 2: exchange with the probability k*dt; the phase is left as it is
    }
    s[j] = acc / N;
  }
  p = params(st.k, DNU, 0);
  let sq = 0; for (let j = 0; j < NT; j++) { const d = s[j] - exactSignal(j * DT, p); sq += d * d; }
  rms = Math.sqrt(sq / NT);
  spec = new Float64Array(NF + 1);
  for (let m = 0; m <= NF; m++) {
    const w = TWO_PI * (-FMAX + 2 * FMAX * m / NF) * DT; let acc = 0.5 * s[0];
    for (let j = 1; j < NT; j++) acc += s[j] * Math.cos(w * j);
    spec[m] = acc * DT;
  }
}
function draw() {
  if (!s) return;
  const nShow = Math.round(TSHOW / DT);
  PS.scale(0, TSHOW, -1.1, 1.1);
  PS.axes('time (s)', 'signal s', { yTicks: [-1, 0, 1].map(v => ({ v, label: String(v).replace('-', '−') })) });
  PS.line(601, i => TSHOW * i / 600, i => exactSignal(TSHOW * i / 600, p), COL.band, 7);
  PS.line(nShow / 4, i => 4 * i * DT, i => s[4 * i], COL.A, 2.2);
  PS.present();
  let top = 0; for (let m = 0; m <= 600; m++) top = Math.max(top, exactSpectrum(-FMAX + 2 * FMAX * m / 600, p));
  PF.scale(-FMAX, FMAX, -0.08, 1.2);
  PF.axes('frequency relative to the midpoint (Hz)', '', { noY: true });
  PF.line(601, i => -FMAX + 2 * FMAX * i / 600, i => exactSpectrum(-FMAX + 2 * FMAX * i / 600, p) / top, COL.band, 7);
  PF.line(NF + 1, i => -FMAX + 2 * FMAX * i / NF, i => spec[i] / top, COL.A, 2.2);
  PF.present();
  $('rRun').textContent = N + ' nuclei: the simulated signal differs from the exact one by ' + fixed(rms, 3) + ' (root mean square).';
}
function start() {
  $('rRun').textContent = 'Running …'; $('bRun').disabled = true;
  setTimeout(() => { run(); draw(); $('bRun').disabled = false; }, 30);
}
segmented('segK', v => { st.k = Number(v); start(); });
$('bRun').addEventListener('click', () => { st.seed += 1; start(); });
PS.onDraw = draw; PF.onDraw = draw;
start();
})();
