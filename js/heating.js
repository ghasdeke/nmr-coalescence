/* The two methyl signals of DMF at 60 MHz as a function of temperature (exact line shape of the model).
   <canvas id="cSpec" data-t="100" data-ref="25" data-note="sep">: temperature at the start, temperature of a grey
   reference trace, and a mark for the separation of the two lines. The slider #sT and the buttons #segT are optional. */
(function () {
'use strict';
const { $, COL, FONT, sig, fixed, params, exactSpectrum, lineInfo, kEyring, Plot, arrow, segmented, DMF_DNU_60 } = NMR;
const DNU = DMF_DNU_60, W0 = 0.3, SPAN = 13;
const cv = $('cSpec');
const st = { T: Number(cv.dataset.t || 25) };
const REF = cv.dataset.ref ? Number(cv.dataset.ref) : null;
const P = new Plot(cv, { l: 22, r: 24, t: 14, b: 60 });

// frequencies at which the spectrum is drawn
const NU = [];
for (let i = 0; i <= 2600; i++) NU.push(-SPAN + 2 * SPAN * i / 2600);
function spectrum(T) {
  const p = params(kEyring(T), DNU, W0), y = NU.map(f => exactSpectrum(f, p));
  return { p, y, mx: Math.max.apply(null, y) };
}
const ref = REF !== null ? spectrum(REF) : null;

function draw() {
  const S = spectrum(st.T);
  P.scale(-SPAN, SPAN, -0.04, 1.14);
  P.axes('frequency relative to the midpoint (Hz)', '', { noY: true,
    xTicks: [-10, -5, 0, 5, 10].map(v => ({ v, label: String(v).replace('-', '−') })) });
  P.vdash(-DNU / 2, COL.axis, 0, 1.1); P.vdash(DNU / 2, COL.axis, 0, 1.1);
  if (ref && st.T !== REF) P.line(NU.length, i => NU[i], i => ref.y[i] / ref.mx, COL.ref, 1.6);
  P.line(NU.length, i => NU[i], i => S.y[i] / S.mx, COL.A, 3);
  if (cv.dataset.note === 'sep') {              // the separation of the two lines
    const g = P.g, y = P.Y(0.62), x1 = P.X(-DNU / 2) + 5, x2 = P.X(DNU / 2) - 5, xm = (x1 + x2) / 2;
    arrow(g, xm, y, x1, y, COL.ink, 1.5); arrow(g, xm, y, x2, y, COL.ink, 1.5);
    g.font = FONT; g.fillStyle = COL.ink; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(fixed(DNU, 1) + ' Hz', xm, y - 9);
  }
  const li = lineInfo(S.p);
  if ($('rSpec')) $('rSpec').textContent = st.T + ' °C: ' +
    (li.resolved ? 'two lines ' + fixed(2 * li.fm, 1) + ' Hz apart, each ' + sig(li.width, 2) + ' Hz wide.'
     : li.fm > 0 ? 'two maxima ' + fixed(2 * li.fm, 1) + ' Hz apart on one band ' + sig(li.width, 2) + ' Hz wide.'
     : 'one line at the midpoint, ' + sig(li.width, 2) + ' Hz wide.');
  if ($('vT')) $('vT').textContent = st.T + ' °C';
  P.onPresent = c => {
    const f = P.hoverX();
    if (f !== null) { P.vline(c, f, COL.ink2); P.tag(c, fixed(f, 1).replace('-', '−') + ' Hz   height ' + fixed(exactSpectrum(f, S.p) / S.mx, 2)); }
  };
  P.present();
}

const segT = $('segT') ? segmented('segT', v => { st.T = Number(v); $('sT').value = st.T; draw(); }) : null;
if ($('sT')) {
  $('sT').value = st.T;
  $('sT').addEventListener('input', e => { st.T = Number(e.target.value); if (segT) segT.select(st.T); draw(); });
}
P.onDraw = draw;
draw();
})();
