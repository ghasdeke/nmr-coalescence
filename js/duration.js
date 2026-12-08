/* A signal at 5 Hz that dies away with the time constant T (<canvas id="cDur">), and the line it gives
   (<canvas id="cDurLine">). The slider #sObs sets T on a logarithmic scale from 20 ms to 2 s. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, sig, fmtTime, Plot } = NMR;
const F0 = 5, TM = 2, N = 1200, FA = 0, FB = 10, NF = 600;
const PA = new Plot('cDur', { l: 54, r: 20, t: 10, b: 58 }), PB = new Plot('cDurLine', { l: 54, r: 20, t: 16, b: 60 });
const fromSlider = v => Number(Math.pow(10, -1.7 + v / 1000).toPrecision(2));     // 0.02 ... 2 s
const t = i => TM * i / N, f = i => FA + (FB - FA) * i / NF;

function draw() {
  const T = fromSlider(Number($('sObs').value)), width = 1 / (PI * T);
  PA.scale(0, TM, -1.2, 1.2);
  PA.axes('time (s)', '', { yTicks: [-1, 0, 1].map(v => ({ v, label: String(v).replace('-', '−') })) });
  PA.line(N + 1, t, i => Math.exp(-t(i) / T), COL.ref, 1.5);
  PA.line(N + 1, t, i => -Math.exp(-t(i) / T), COL.ref, 1.5);
  PA.line(N + 1, t, i => Math.cos(TWO_PI * F0 * t(i)) * Math.exp(-t(i) / T), COL.A, 3);
  PA.present();

  // the line of this signal: a Lorentzian, drawn to the same height for every T
  PB.scale(FA, FB, -0.05, 1.3);
  PB.axes('frequency (Hz)', '', { noY: true });
  PB.line(NF + 1, f, i => 1 / (1 + Math.pow(TWO_PI * T * (f(i) - F0), 2)), COL.A, 3);
  const g = PB.g, y = Math.round(PB.Y(0.5)) + 0.5;
  const x1 = PB.X(Math.max(FA, F0 - width / 2)), x2 = PB.X(Math.min(FB, F0 + width / 2));
  g.save(); g.strokeStyle = COL.ink; g.lineWidth = 1.5; g.beginPath();
  g.moveTo(x1, y); g.lineTo(x2, y);
  if (width < FB - FA) { g.moveTo(x1, y - 6); g.lineTo(x1, y + 6); g.moveTo(x2, y - 6); g.lineTo(x2, y + 6); }
  g.stroke(); g.restore();
  PB.text('width at half height: ' + sig(width, 2) + ' Hz', FB - 0.1, 1.18, 'right', COL.ink);
  PB.present();

  $('vObs').textContent = fmtTime(T, 2);
  $('rDur').textContent = 'Line width 1/(πT) = ' + sig(width, 2) + ' Hz. Frequencies closer than about 1/(2πT) = ' + sig(width / 2, 2) +
    ' Hz cannot be told apart.';
}
$('sObs').addEventListener('input', draw);
PA.onDraw = draw; PB.onDraw = draw;
draw();
})();
