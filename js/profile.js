/* The energy of DMF as the N(CH3)2 group is turned about the C-N bond (<canvas id="cProf">). The height of the
   barrier is the measured Gibbs energy of activation; the shape of the curve between the planar and the twisted
   geometry is schematic. The structure of the molecule is drawn at the two minima and at the maximum; one methyl
   group is shaded, so that it can be seen that the two planar structures differ in the positions of the methyl groups.
   data-mode="plain":   the curve alone;
   data-mode="barrier": with an energy scale and the height of the barrier. */
(function () {
'use strict';
const { $, COL, FAM, FONT, fixed, Plot, arrow, DG_DMF } = NMR;
const cv = $('cProf'), mode = cv.dataset.mode || 'plain';
const P = new Plot(cv, { l: mode === 'plain' ? 22 : 84, r: 20, t: 12, b: 60 });
const G = DG_DMF / 1000, RAD = Math.PI / 180;
const X0 = -40, X1 = mode === 'plain' ? 220 : 262, N = 240, Y0 = -10;
const th = i => -34 + 248 * i / N, E = t => G * Math.pow(Math.sin(t * RAD), 2);
// size of one structure in units of its scale: half width and half height about its centre, and the offset of the
// carbonyl carbon from that centre
const HW = 92, HH = 64, CX = -48;

// the structural formula, centred at (x, y) in canvas coordinates. twisted: the N(CH3)2 group is turned by 90 degrees,
// so that one methyl group is in front of the plane of the drawing (wedge) and one behind it (hashed bond).
// mark: +1 the shaded methyl group is drawn at the top (site A), -1 at the bottom (site B).
function molecule(g, x, y, s, twisted, mark) {
  const at = (u, v) => [x + (CX + u) * s, y + v * s];
  const C = at(0, 0), O = at(-34.5, -52.9), H = at(-34.5, 52.9), Nn = at(62.1, 0);
  const M = twisted ? [at(116, -30), at(116, 30)] : [at(117.6, -52.9), at(117.6, 52.9)];
  const seg = (p, q, gp, gq, off) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy * (off || 0) * s, ny = ux * (off || 0) * s;
    return [p[0] + ux * gp * s + nx, p[1] + uy * gp * s + ny, q[0] - ux * gq * s + nx, q[1] - uy * gq * s + ny, -uy, ux];
  };
  const line = a => { g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); };
  g.save();
  g.fillStyle = '#fff'; g.fillRect(x - HW * s, y - HH * s, 2 * HW * s, 2 * HH * s);          // clears the grid behind the structure
  const top = mark > 0 ? 0 : 1;                                                            // index of the shaded group
  g.fillStyle = COL.mark; g.beginPath(); g.arc(M[top][0], M[top][1], 26 * s, 0, 2 * Math.PI); g.fill();
  g.strokeStyle = COL.ink; g.fillStyle = COL.ink; g.lineWidth = Math.max(1.3, 2.3 * s); g.lineCap = 'round';
  g.beginPath();
  line(seg(C, O, 0, 15, 3.4)); line(seg(C, O, 0, 15, -3.4)); line(seg(C, H, 0, 13)); line(seg(C, Nn, 0, 15));
  if (!twisted) { line(seg(Nn, M[0], 15, 25)); line(seg(Nn, M[1], 15, 25)); }
  g.stroke();
  if (twisted) {
    // the shaded group is in front (wedge), the other behind (hashed)
    const front = seg(Nn, M[top], 15, 25), back = seg(Nn, M[1 - top], 15, 25), w = 5.2 * s;
    g.beginPath(); g.moveTo(front[0], front[1]); g.lineTo(front[2] + front[4] * w, front[3] + front[5] * w);
    g.lineTo(front[2] - front[4] * w, front[3] - front[5] * w); g.closePath(); g.fill();
    g.lineWidth = Math.max(1.1, 1.7 * s); g.lineCap = 'butt'; g.beginPath();
    for (let i = 1; i <= 6; i++) {
      const f = i / 6, px = back[0] + (back[2] - back[0]) * f, py = back[1] + (back[3] - back[1]) * f, h = w * f;
      g.moveTo(px + back[4] * h, py + back[5] * h); g.lineTo(px - back[4] * h, py - back[5] * h);
    }
    g.stroke();
  }
  const fs = 22 * s, label = (p, t, bold) => { g.font = (bold ? '700 ' : '') + fs.toFixed(1) + 'px ' + FAM; g.fillText(t, p[0], p[1]); };
  g.fillStyle = COL.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  label(O, 'O'); label(H, 'H'); label(Nn, 'N');
  for (let i = 0; i < 2; i++) {
    const bold = i === top;
    g.font = (bold ? '700 ' : '') + fs.toFixed(1) + 'px ' + FAM;
    const w1 = g.measureText('CH').width;
    g.font = (bold ? '700 ' : '') + (0.7 * fs).toFixed(1) + 'px ' + FAM;
    const w2 = g.measureText('3').width, x0 = M[i][0] - (w1 + w2) / 2;
    g.textAlign = 'left'; g.fillText('3', x0 + w1, M[i][1] + 0.26 * fs);
    g.font = (bold ? '700 ' : '') + fs.toFixed(1) + 'px ' + FAM; g.fillText('CH', x0, M[i][1]);
    g.textAlign = 'center';
  }
  g.restore();
}

function draw() {
  const g = P.g;
  // the scale of the structures follows the width of the plot; the energy scale leaves room for one structure above the maximum
  const s = Math.min(0.74, P.pw / 900), q = Math.min(0.6, (2 * HH * s + 16) / P.ph), Y1 = (G - q * Y0) / (1 - q);
  P.scale(X0, X1, Y0, Y1);
  const xT = [{ v: 0, label: 'planar' }, { v: 90, label: 'twisted by 90°' }, { v: 180, label: 'planar' }];
  if (mode === 'plain') P.axes('', '', { noY: true, noGridX: true, xTicks: xT });
  else P.axes('', 'Gibbs energy (kJ mol⁻¹)', { noGridX: true, xTicks: xT, yTicks: [0, 25, 50, 75, 100].map(v => ({ v, label: String(v) })) });
  if (mode !== 'plain') {
    P.line(2, i => 90 + i * (X1 - 90), () => G, COL.ink2, 1.3, [5, 4]);
    P.line(2, i => 180 + i * (X1 - 180), () => 0, COL.ink2, 1.3, [5, 4]);
  }
  P.line(N + 1, th, i => E(th(i)), COL.A, 3.2);
  // the structures: in the two minima just above the curve, and above the maximum
  const perDeg = P.pw / (X1 - X0), corner = Math.min(89, HW * s / perDeg + 9);
  const yWell = P.Y(E(corner)) - 6 - HH * s;
  molecule(g, P.X(0), yWell, s, false, +1);
  molecule(g, P.X(180), yWell, s, false, -1);
  molecule(g, P.X(90), P.Y(G) - 9 - HH * s, s, true, +1);
  if (mode !== 'plain') {
    const x = P.X(X1 - 16), ym = (P.Y(0) + P.Y(G)) / 2;
    arrow(g, x, ym, x, P.Y(G) + 2, COL.ink, 1.8); arrow(g, x, ym, x, P.Y(0) - 2, COL.ink, 1.8);
    g.font = 'italic ' + FONT; g.fillStyle = COL.ink; g.textAlign = 'right'; g.textBaseline = 'bottom';
    const rest = '‡ = ' + fixed(G, 1) + ' kJ mol⁻¹', xr = P.X(X1) - 2, yb = P.Y(G) - 7;
    g.font = FONT; const wr = g.measureText(rest).width; g.fillText(rest, xr, yb);
    g.font = 'italic ' + FONT; const wg = g.measureText('G').width; g.fillText('G', xr - wr, yb);
    g.font = FONT; g.fillText('Δ', xr - wr - wg, yb);
  }
  P.present();
}
P.onDraw = draw;
draw();
})();
