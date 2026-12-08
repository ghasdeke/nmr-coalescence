/* The two methyl signals of DMF as lines on the ppm scale (<canvas id="cPpm">) and, if the page has
   <canvas id="cHz">, on a frequency scale in hertz for a spectrometer chosen with the buttons #segMHz. */
(function () {
'use strict';
const { $, COL, FONT, fixed, Plot, arrow, segmented, DMF_PPM } = NMR;
const Pp = new Plot('cPpm', { l: 20, r: 22, t: 40, b: 60 });
const Ph = $('cHz') ? new Plot('cHz', { l: 20, r: 22, t: 40, b: 60 }) : null;
let mhz = 60;

function panel(P, half, span, ticks, xl, title, label) {
  const g = P.g;
  P.scale(-span, span, 0, 1.3);
  P.axes(xl, '', { noY: true, noGridX: true, xTicks: ticks.map(v => ({ v, label: String(v).replace('-', '−') })) });
  g.font = FONT; g.fillStyle = COL.ink; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(title, P.m.l, 6);
  for (const s of [-1, 1]) P.line(2, () => s * half, i => i, COL.A, 3.6);
  const y = P.Y(1.14), x1 = P.X(-half), x2 = P.X(half), xm = (x1 + x2) / 2;
  if (x2 - x1 > 52) { arrow(g, xm, y, x1 + 2, y, COL.ink, 1.5); arrow(g, xm, y, x2 - 2, y, COL.ink, 1.5); }
  g.fillStyle = COL.ink; g.textBaseline = 'middle';
  if (x2 - x1 > 150) { g.textAlign = 'center'; g.fillStyle = '#fff'; const w = g.measureText(label).width + 14; g.fillRect(xm - w / 2, y - 12, w, 24); g.fillStyle = COL.ink; g.fillText(label, xm, y); }
  else { g.textAlign = 'left'; g.fillText(label, x2 + 10, y); }
  P.present();
}
function draw() {
  panel(Pp, DMF_PPM / 2, 0.4, [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3], 'chemical shift relative to the midpoint (ppm)', 'on the ppm scale', fixed(DMF_PPM, 3) + ' ppm');
  if (!Ph) return;
  const dnu = DMF_PPM * mhz;
  panel(Ph, dnu / 2, 60, [-50, -25, 0, 25, 50], 'frequency relative to the midpoint (Hz)', 'in hertz, at ' + mhz + ' MHz', fixed(dnu, 1) + ' Hz');
  $('rShift').innerHTML = 'Δν = ' + fixed(DMF_PPM, 3) + ' × 10<sup>−6</sup> × ' + mhz + ' × 10<sup>6</sup> Hz = ' + fixed(dnu, 1) + ' Hz';
}
if (Ph) { segmented('segMHz', v => { mhz = Number(v); draw(); }); Ph.onDraw = draw; }
Pp.onDraw = draw;
draw();
})();
