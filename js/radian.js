/* Two oscillations whose frequencies differ a little (<canvas id="cTwo">), and the difference between their
   phases as it grows with time (<canvas id="cDiff">). The slider #sD sets the difference in frequency. */
(function () {
'use strict';
const { $, TWO_PI, COL, fixed, sig, Plot } = NMR;
const F0 = 5, TM = 1, N = 1000;
const PA = new Plot('cTwo', { l: 76, r: 20, t: 10, b: 36 }), PB = new Plot('cDiff', { l: 76, r: 20, t: 12, b: 60 });
let d = Number($('sD').value);
const t = i => TM * i / N;

function draw() {
  PA.scale(0, TM, -1.2, 1.2);
  PA.axes('', '', { yTicks: [-1, 0, 1].map(v => ({ v, label: String(v).replace('-', '−') })) });
  PA.line(N + 1, t, i => Math.cos(TWO_PI * (F0 + d) * t(i)), COL.B, 2.4);
  PA.line(N + 1, t, i => Math.cos(TWO_PI * F0 * t(i)), COL.A, 3);
  PA.present();
  const t1 = 1 / (TWO_PI * d);
  PB.scale(0, TM, 0, 6.6);
  PB.axes('time (s)', 'phase difference (rad)', { yTicks: [0, 1, 2, 3, 4, 5, 6].map(v => ({ v, label: String(v) })) });
  PB.line(2, i => i * TM, () => 1, COL.ink2, 1.3, [5, 4]);
  PB.line(2, i => i * TM, i => TWO_PI * d * i * TM, COL.ink, 2.8);
  if (t1 < TM) {
    PB.vdash(t1, COL.ink2, 0, 1);
    PB.dots(1, () => t1, () => 1, 6, COL.ink);
    PB.text('one radian after ' + fixed(t1, 2) + ' s', t1 + 0.03, 0.45, 'left', COL.ink);
  }
  PB.present();
  $('vD').textContent = fixed(d, 1) + ' Hz';
  $('rRad').textContent = 'Frequencies ' + F0 + ' Hz and ' + fixed(F0 + d, 1) + ' Hz: the phases are one radian apart after ' +
    (t1 < 1 ? fixed(t1, 2) + ' s.' : sig(t1, 2) + ' s, longer than the second shown here.');
}
$('sD').addEventListener('input', e => { d = Number(e.target.value); draw(); });
PA.onDraw = draw; PB.onDraw = draw;
draw();
})();
