/* The two rules of the model, shown for single nuclei: phase against time for ten nuclei, one of them coloured by its site. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, sig, fixed, fmtTime, mulberry32, trajectory, traceFromJumps, phaseAt, Plot, segmented } = NMR;
const DNU = 10, A = PI * DNU, TWHOLE = 2, NNUC = 10;
const st = { k: 1, view: 'whole', seed: 5 };
const P = new Plot('cTr', { l: 80, r: 20, t: 40, b: 60 });
let traj = [];

function simulate() { const rng = mulberry32(st.seed); traj = []; for (let i = 0; i < NNUC; i++) traj.push(trajectory(st.k, TWHOLE, rng)); }

function draw() {
  const k = st.k, tau = 1 / k, g = P.g;
  const tEnd = st.view === 'zoom' ? Math.min(TWHOLE, 12 * tau) : TWHOLE;
  const unit = tEnd < 0.5 ? 1000 : 1, xl = unit === 1000 ? 'time (ms)' : 'time (s)';
  const tr = traj.map(t => traceFromJumps(t, A, tEnd));
  let ym = 10.5;
  if (st.view === 'zoom') { ym = 0.02; for (const T of tr) for (const v of T.ph) ym = Math.max(ym, Math.abs(v) / TWO_PI); ym *= 1.2; }
  P.scale(0, tEnd * unit, -ym, ym);
  P.axes(xl, 'phase (revolutions)');
  for (const s of [1, -1]) P.line(2, i => i * tEnd * unit, i => s * DNU / 2 * i * tEnd, COL.ink, 1.5, [6, 4]);
  for (let q = tr.length - 1; q >= 1; q--) { const T = tr[q]; P.line(T.ts.length, i => T.ts[i] * unit, i => T.ph[i] / TWO_PI, COL.other, 1.3); }
  const T = tr[0];
  g.save(); P.clip(g); g.lineWidth = 3.6; g.lineJoin = 'round'; g.lineCap = 'round';
  for (const s of [1, -1]) {
    g.strokeStyle = s > 0 ? COL.A : COL.B; g.beginPath();
    for (let i = 0; i < T.ts.length - 1; i++) if (T.ss[i] === s) { g.moveTo(P.X(T.ts[i] * unit), P.Y(T.ph[i] / TWO_PI)); g.lineTo(P.X(T.ts[i + 1] * unit), P.Y(T.ph[i + 1] / TWO_PI)); }
    g.stroke();
  }
  g.restore();
  for (let i = 0; i < T.ts.length - 1; i++) {            // strip: site of the coloured nucleus
    const x1 = P.X(T.ts[i] * unit), x2 = P.X(T.ts[i + 1] * unit);
    g.fillStyle = T.ss[i] > 0 ? COL.A : COL.B; g.fillRect(x1, 10, Math.max(0.6, x2 - x1), 16);
  }
  P.onPresent = c => {
    const x = P.hoverX();
    if (x !== null) {
      const t = x / unit; P.vline(c, x, COL.ink2);
      P.tag(c, 't = ' + fmtTime(t) + '   phase of the coloured nucleus ' + fixed(phaseAt(traj[0], A, t) / TWO_PI, 2).replace('-', '−') + ' rev');
    }
  };
  P.present();

  const nEx = traj[0].t.filter(t => t < tEnd).length;
  $('rTr').textContent = 'A stay lasts ' + fmtTime(tau) + ' on average. In the ' + fmtTime(tEnd) + ' shown, the coloured nucleus ' +
    (nEx === 0 ? 'does not exchange.' : nEx === 1 ? 'exchanges once.' : 'exchanges ' + nEx + ' times.');
}

segmented('segK', v => { st.k = Number(v); simulate(); draw(); });
segmented('segView', v => { st.view = v; draw(); });
$('bNew').addEventListener('click', () => { st.seed += 1; simulate(); draw(); });
P.onDraw = draw;
simulate(); draw();
})();
