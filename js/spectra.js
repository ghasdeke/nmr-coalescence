/* Small spectra without controls: every <canvas data-spec> shows two exchanging signals, either at the temperature
   data-t (degrees Celsius, rate constant of DMF from the Eyring equation) or for the rate constant data-k (1/s).
   Without further settings these are the two methyl signals of DMF at 60 MHz (9.1 Hz apart, natural line width 0.3 Hz).
   data-dnu: separation in Hz; data-w0: natural line width in Hz; data-span: half of the range shown in Hz;
   data-tick: the labelled frequencies are -tick, 0 and +tick. Each spectrum is drawn to the same height. */
(function () {
'use strict';
const { COL, params, exactSpectrum, lineInfo, kEyring, Plot, DMF_DNU_60 } = NMR;
const N = 1400;
for (const cv of document.querySelectorAll('canvas[data-spec]')) {
  const d = cv.dataset;
  const DNU = d.dnu ? Number(d.dnu) : DMF_DNU_60, W0 = d.w0 !== undefined ? Number(d.w0) : 0.3;
  const SPAN = Number(d.span || 11), TICK = Number(d.tick || 5);
  const f = i => -SPAN + 2 * SPAN * i / N;
  const P = new Plot(cv, { l: 12, r: 14, t: 8, b: 36 });
  const k = d.k ? Number(d.k) : kEyring(Number(d.t));
  const p = params(k, DNU, W0), y = [];
  let mx = exactSpectrum(lineInfo(p).fm, p);
  for (let i = 0; i <= N; i++) { y.push(exactSpectrum(f(i), p)); mx = Math.max(mx, y[i]); }
  const draw = () => {
    P.scale(-SPAN, SPAN, -0.04, 1.14);
    P.axes('', '', { noY: true, noGridX: true, xTicks: [{ v: -TICK, label: '−' + TICK }, { v: 0, label: '0' }, { v: TICK, label: TICK + ' Hz' }] });
    P.vdash(-DNU / 2, COL.axis, 0, 1.1); P.vdash(DNU / 2, COL.axis, 0, 1.1);
    P.line(N + 1, f, i => y[i] / mx, COL.A, 2.8);
    P.present();
  };
  P.onDraw = draw;
  draw();
}
})();
