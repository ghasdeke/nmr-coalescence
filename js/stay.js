/* The phase of one nucleus against time, for a separation of 10 Hz (<canvas id="cStay" data-k data-tmax data-ymax>).
   The line is blue while the nucleus is in site A and red while it is in site B; the dashed lines are the phases of
   nuclei that never exchange. data-unit="rad": phase in radians instead of revolutions.
   Three kinds of figure:
   - without a slider: a nucleus with random stays (rate constant data-k); the button #bNew takes another one;
   - with the slider #sT1: a nucleus that starts in site A and exchanges once, at the time set with the slider. The
     angle by which it then differs from the nuclei in site B is marked;
   - with the slider #sTB: a nucleus that leaves site A after 80 ms and returns after a stay in site B whose length
     (in ms) is set with the slider. The angle by which it is then behind the nuclei that stayed in site A is marked. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, FONT, FAM, FS, sig, fixed, fmtTime, mulberry32, trajectory, traceFromJumps, phaseAt, Plot, arrow } = NMR;
const cv = $('cStay'), DNU = 10, A = PI * DNU;
const K = Number(cv.dataset.k || 1), TMAX = Number(cv.dataset.tmax || 3), RAD = cv.dataset.unit === 'rad';
const YMAX = Number(cv.dataset.ymax || (RAD ? 0.6 : DNU / 2 * TMAX));
const ONCE = !!$('sT1'), BACK = !!$('sTB'), T0 = 0.08;
const U = RAD ? 1 : TWO_PI;                         // the phase is plotted in radians or in revolutions
const TU = TMAX < 0.5 ? 1000 : 1;                   // the time in ms or in s
const P = new Plot(cv, { l: 80, r: 20, t: 40, b: 60 });
const st = { seed: Number(cv.dataset.seed || 3), t1: ONCE ? Number($('sT1').value) / 100 : 0, tb: BACK ? Number($('sTB').value) / 1000 : 0 };
let tr = null;

function newNucleus() {
  if (ONCE) { tr = { s0: 1, t: [st.t1] }; return; }
  if (BACK) { tr = { s0: 1, t: [T0, T0 + st.tb] }; return; }
  tr = trajectory(K, TMAX, mulberry32(st.seed)); tr.s0 = 1;          // the nucleus starts in site A
}

// the angle 2 pi dnu t with a subscript on the t, written to the left of the point (x, y) or to its right
function label(g, sub, x, y, align) {
  const main = '2πΔν t', small = Math.round(FS * 0.72) + 'px ' + FAM;
  g.fillStyle = COL.ink; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = FONT; const w1 = g.measureText(main).width; g.font = small; const w2 = g.measureText(sub).width;
  const x0 = align === 'left' ? x : x - w1 - w2 - 1;
  g.font = FONT; g.fillText(main, x0, y); g.font = small; g.fillText(sub, x0 + w1 + 1, y + FS * 0.3); g.font = FONT;
}

function draw() {
  const g = P.g, T = traceFromJumps(tr, A, TMAX);
  P.scale(0, TMAX * TU, -YMAX, YMAX);
  P.axes(TU === 1000 ? 'time (ms)' : 'time (s)', RAD ? 'phase (rad)' : 'phase (revolutions)');
  for (const s of [1, -1]) P.line(2, i => i * TMAX * TU, i => s * A * i * TMAX / U, COL.ink, 1.5, [6, 4]);
  g.save(); P.clip(g); g.lineWidth = 3.4; g.lineJoin = 'round'; g.lineCap = 'round';
  for (const s of [1, -1]) {
    g.strokeStyle = s > 0 ? COL.A : COL.B; g.beginPath();
    for (let i = 0; i < T.ts.length - 1; i++) if (T.ss[i] === s) { g.moveTo(P.X(T.ts[i] * TU), P.Y(T.ph[i] / U)); g.lineTo(P.X(T.ts[i + 1] * TU), P.Y(T.ph[i + 1] / U)); }
    g.stroke();
  }
  g.restore();
  for (let i = 0; i < T.ts.length - 1; i++) {            // strip above the plot: the site of the nucleus
    const x1 = P.X(T.ts[i] * TU), x2 = P.X(T.ts[i + 1] * TU);
    g.fillStyle = T.ss[i] > 0 ? COL.A : COL.B; g.fillRect(x1, 10, Math.max(0.6, x2 - x1), 16);
  }
  if (ONCE && st.t1 < TMAX - 0.05) {                     // the angle between the nucleus and the nuclei in site B
    const tm = Math.min(TMAX - 0.04, Math.max(st.t1 + 0.12, 0.86 * TMAX));
    const yN = phaseAt(tr, A, tm) / U, yB = -A * tm / U, x = P.X(tm * TU);
    if (Math.abs(P.Y(yN) - P.Y(yB)) > 26) {
      const ym = (P.Y(yN) + P.Y(yB)) / 2;
      arrow(g, x, ym, x, P.Y(yN) + 4, COL.ink, 1.5); arrow(g, x, ym, x, P.Y(yB) - 4, COL.ink, 1.5);
      label(g, '1', x - 9, ym);
    }
  }
  if (BACK) {                                            // the angle between the nucleus and the nuclei that stayed in site A
    const tm = Math.min(TMAX - 0.012, T0 + st.tb + 0.035);
    const yN = phaseAt(tr, A, tm) / U, yA = A * tm / U, x = P.X(tm * TU);
    if (Math.abs(P.Y(yN) - P.Y(yA)) > 26) {
      const ym = (P.Y(yN) + P.Y(yA)) / 2;
      arrow(g, x, ym, x, P.Y(yA) + 4, COL.ink, 1.5); arrow(g, x, ym, x, P.Y(yN) - 4, COL.ink, 1.5);
      label(g, 'B', x + 9, ym, 'left');
    }
  }
  P.onPresent = c => {
    const x = P.hoverX();
    if (x !== null) {
      const t = x / TU, ph = phaseAt(tr, A, t); P.vline(c, x, COL.ink2);
      P.tag(c, 't = ' + fmtTime(t) + '   phase ' + (RAD ? fixed(ph, 2) + ' rad' : fixed(ph / TWO_PI, 2) + ' rev'));
    }
  };
  P.present();

  if (ONCE) {
    const off = 2 * A * st.t1;
    $('vT1').textContent = fixed(st.t1, 2) + ' s';
    $('rStay').innerHTML = 'Exchange at <i>t</i><sub>1</sub> = ' + fixed(st.t1, 2) + ' s: the phase then differs from that of the nuclei in site B by ' +
      '2πΔν<i>t</i><sub>1</sub> = ' + sig(off, 3) + ' rad, which is ' + sig(off / TWO_PI, 3) + ' revolutions.';
  } else if (BACK) {
    const off = 2 * A * st.tb;
    $('vTB').textContent = fixed(st.tb * 1000, 0) + ' ms';
    $('rStay').innerHTML = 'After a stay of ' + fixed(st.tb * 1000, 0) + ' ms in site B the nucleus is behind the nuclei that stayed in site A by ' +
      '2πΔν<i>t</i><sub>B</sub> = ' + sig(off, 2) + ' rad (' + sig(off * 180 / PI, 2) + '°).';
  } else {
    const n = tr.t.length, per = A / K;
    $('rStay').textContent = 'In the ' + fmtTime(TMAX) + ' shown the nucleus exchanges ' + (n === 1 ? 'once' : n + ' times') +
      '. A stay of average length (' + fmtTime(1 / K) + ') changes its phase by ' +
      (per >= TWO_PI ? sig(per / TWO_PI, 2) + ' revolutions.' : sig(per, 2) + ' rad (' + sig(per * 180 / PI, 2) + '°).');
  }
}

if (ONCE) $('sT1').addEventListener('input', e => { st.t1 = Number(e.target.value) / 100; newNucleus(); draw(); });
if (BACK) $('sTB').addEventListener('input', e => { st.tb = Number(e.target.value) / 1000; newNucleus(); draw(); });
if ($('bNew')) $('bNew').addEventListener('click', () => { st.seed += 1; newNucleus(); draw(); });
P.onDraw = draw;
newNucleus(); draw();
})();
