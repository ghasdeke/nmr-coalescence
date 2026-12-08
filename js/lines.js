/* The spectrum of the model for two sites 10 Hz apart (exact line shape), for a rate constant that is set with the
   slider #sK (logarithmic, from data-kmin to data-kmax) or with the buttons #segK. There is no natural line width
   unless the page has the slider #sW, which sets one between 0 and 3 Hz.
   <canvas id="cLines"> has the settings:
   data-k:      rate constant at the start (1/s);
   data-x0, data-x1: range of frequencies (Hz);
   data-limit:  what is drawn together with the exact line shape:
                "slow"  two lines of width k/pi at +5 and -5 Hz (grey band);
                "fast"  one line of width pi dnu^2/(2k) at the midpoint (grey band);
                "both"  the first as a grey band and the second as a dashed line;
                "tau"   one line of width k/pi at the midpoint, drawn to the same height (grey band);
                "sites" the two lines of width k/pi separately, in blue and red, each drawn to the same height as
                        the exact line shape, which is then the grey band;
   data-refk:   a grey trace for this rate constant, drawn to the same height;
   data-mark:   "max": the maxima are marked; "width": the width at half height is marked;
   data-read:   which sentence is written below the figure. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, FONT, sig, fixed, fmtTime, params, exactSpectrum, lineInfo, Plot, arrow, segmented } = NMR;
const cv = $('cLines'), d = cv.dataset;
const DNU = 10, A = PI * DNU, NP = 2000;
const X0 = Number(d.x0 || -10), X1 = Number(d.x1 || 10);
const LIMIT = d.limit || '', MARK = d.mark || '', READ = d.read || 'general', REFK = d.refk ? Number(d.refk) : null;
const KMIN = Number(d.kmin || 1), KMAX = Number(d.kmax || 100);
const st = { k: Number(d.k || 1), w0: 0 };
const P = new Plot(cv, { l: 22, r: 24, t: 14, b: 60 });
const fq = i => X0 + (X1 - X0) * i / NP;
const sq = x => x * x;
// the limiting forms, with the same area as the exact line shape
const slowLine = (f, k, s) => 0.5 * k / (k * k + sq(TWO_PI * f - s * A));
const slow = (f, k) => slowLine(f, k, 1) + slowLine(f, k, -1);
const fast = (f, k) => { const R = A * A / (2 * k); return R / (R * R + sq(TWO_PI * f)); };
const kFromSlider = v => Number((KMIN * Math.pow(KMAX / KMIN, v / 1000)).toPrecision(3));
const sliderFromK = k => Math.round(1000 * Math.log(k / KMIN) / Math.log(KMAX / KMIN));
const pm = v => fixed(v, 1).replace('-', '−');

function trace(k) {
  const p = params(k, DNU, st.w0), li = lineInfo(p), y = [];
  let mx = exactSpectrum(li.fm, p);
  for (let i = 0; i <= NP; i++) { y.push(exactSpectrum(fq(i), p)); if (y[i] > mx) mx = y[i]; }
  return { p, li, y, mx };
}
// frequency between f1 (above the level) and f2 (below it) at which the exact line shape passes through the level
function crossing(p, f1, f2, level) {
  for (let i = 0; i < 70; i++) { const m = 0.5 * (f1 + f2); if (exactSpectrum(m, p) > level) f1 = m; else f2 = m; }
  return 0.5 * (f1 + f2);
}

function draw() {
  const k = st.k, T = trace(k), p = T.p, li = T.li, g = P.g;
  P.scale(X0, X1, -0.04, 1.14);
  P.axes('frequency relative to the midpoint (Hz)', '', { noY: true });
  for (const s of [-1, 1]) if (s * DNU / 2 > X0 && s * DNU / 2 < X1 && X1 - X0 <= 100) P.vdash(s * DNU / 2, COL.axis, 0, 1.1);
  if (REFK !== null && REFK !== k) { const R = trace(REFK); P.line(NP + 1, fq, i => R.y[i] / R.mx, COL.ref, 1.6); }
  if (LIMIT === 'slow' || LIMIT === 'both') P.line(NP + 1, fq, i => slow(fq(i), k) / T.mx, COL.band, 7);
  if (LIMIT === 'fast') P.line(NP + 1, fq, i => fast(fq(i), k) / T.mx, COL.band, 7);
  if (LIMIT === 'tau') P.line(NP + 1, fq, i => k * k / (k * k + sq(TWO_PI * fq(i))), COL.band, 7);
  if (LIMIT === 'sites') {
    P.line(2, i => X0 + (X1 - X0) * i, () => 0.5, COL.ink, 1.3, [5, 4]);
    P.line(NP + 1, fq, i => T.y[i] / T.mx, COL.band, 7);
    P.line(NP + 1, fq, i => 2 * k * slowLine(fq(i), k, 1), COL.A, 2.6);
    P.line(NP + 1, fq, i => 2 * k * slowLine(fq(i), k, -1), COL.B, 2.6);
  } else P.line(NP + 1, fq, i => T.y[i] / T.mx, COL.A, 3);
  if (LIMIT === 'both') P.line(NP + 1, fq, i => fast(fq(i), k) / T.mx, COL.ink, 1.6, [6, 4]);
  if (MARK === 'max') P.dots(li.fm > 0 ? 2 : 1, i => (i ? -1 : 1) * li.fm, () => exactSpectrum(li.fm, p) / T.mx, 5.5, '#fff', COL.ink);
  if (MARK === 'width' && (li.resolved || li.fm === 0)) {            // the width at half height of the line at +5 Hz, or of the single line
    const half = exactSpectrum(li.fm, p) / 2;
    const fo = crossing(p, li.fm, li.fm + 4 * DNU, half), fi = li.fm > 0 ? crossing(p, li.fm, 0, half) : -fo;
    const y = P.Y(0.5 * exactSpectrum(li.fm, p) / T.mx), x1 = P.X(fi), x2 = P.X(fo);
    g.save(); P.clip(g);
    if (x2 - x1 > 34) { const xm = (x1 + x2) / 2; arrow(g, xm, y, x1, y, COL.ink, 1.5); arrow(g, xm, y, x2, y, COL.ink, 1.5); }
    else { arrow(g, x1 - 30, y, x1, y, COL.ink, 1.5); arrow(g, x2 + 30, y, x2, y, COL.ink, 1.5); }
    g.restore();
    g.font = FONT; g.fillStyle = COL.ink; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(sig(fo - fi, 2) + ' Hz', Math.min(x2 + (x2 - x1 > 34 ? 10 : 38), P.W - P.m.r - 70), y);
  }

  const kt = '<i>k</i> = ' + sig(k, 3) + ' s<sup>−1</sup>';
  let txt;
  if (READ === 'slow') txt = kt + ': each line is ' + sig(li.width, 3) + ' Hz wide; <i>k</i>/π = ' + sig(k / PI, 3) + ' Hz.';
  else if (READ === 'fast') txt = kt + ': the line is ' + sig(li.width, 3) + ' Hz wide; πΔν<sup>2</sup>/(2<i>k</i>) = ' + sig(PI * DNU * DNU / (2 * k), 3) + ' Hz.';
  else if (READ === 'holds') txt = kt + ': the angle 2πΔν τ is ' + sig(p.angle, 2) + ' rad. ' +
    (li.resolved ? 'Each line is ' + sig(li.width, 2) + ' Hz wide (<i>k</i>/π = ' + sig(k / PI, 2) + ' Hz), and the maxima are at ±' + fixed(li.fm, 2) + ' Hz.'
     : li.fm > 0 ? 'The two lines overlap above half height; the maxima are at ±' + fixed(li.fm, 2) + ' Hz.'
     : 'There is one maximum, at the midpoint.');
  else if (READ === 'max') txt = kt + ': ' + (li.fm > 0 ? 'the maxima are at ±' + fixed(li.fm, 2) + ' Hz.' : 'there is one maximum, at the midpoint.');
  else if (READ === 'both') {
    let ds = 0, df = 0;
    for (let i = 0; i <= NP; i++) { ds = Math.max(ds, Math.abs(T.y[i] - slow(fq(i), k))); df = Math.max(df, Math.abs(T.y[i] - fast(fq(i), k))); }
    txt = kt + ' (2πΔν τ = ' + sig(p.angle, 2) + ' rad). Largest difference from the exact line shape, as a fraction of its height: ' +
      'formula for slow exchange ' + sig(ds / T.mx, 2) + ', formula for fast exchange ' + sig(df / T.mx, 2) + '.';
  }
  else if (READ === 'tau') txt = kt + ' (τ = ' + fmtTime(1 / k, 2) + '): the residence time inserted into the uncertainty relation gives a line ' +
    sig(k / PI, 3) + ' Hz wide. The line of the model is ' + sig(li.width, 2) + ' Hz wide.';
  else if (READ === 'natural') {
    const merge = w0 => { let lo = 1, hi = 40; for (let i = 0; i < 40; i++) { const m = 0.5 * (lo + hi); if (lineInfo(params(m, DNU, w0)).fm > 0) lo = m; else hi = m; } return 0.5 * (lo + hi); };
    txt = 'Natural line width ' + fixed(st.w0, 1) + ' Hz: at ' + kt + ' the spectrum has ' + (li.fm > 0 ? 'two maxima, ' + fixed(2 * li.fm, 1) + ' Hz apart' : 'one maximum') +
      '. The maxima merge at <i>k</i> = ' + fixed(merge(st.w0), 1) + ' s<sup>−1</sup>; without a natural line width they merge at ' + fixed(merge(0), 1) + ' s<sup>−1</sup>.';
    if ($('vW')) $('vW').textContent = fixed(st.w0, 1) + ' Hz';
  }
  else if (READ === 'uncert') txt = kt + ': the half width 1/(2πτ) is ' + sig(k / TWO_PI, 3) + ' Hz; each site is Δν/2 = 5 Hz from the midpoint. ' +
    'The exact spectrum has ' + (li.fm > 0 ? 'two maxima.' : 'one maximum.');
  else txt = kt + ' (2πΔν τ = ' + sig(p.angle, 2) + ' rad): ' +
    (li.resolved ? 'two lines ' + fixed(2 * li.fm, 1) + ' Hz apart, each ' + sig(li.width, 2) + ' Hz wide.'
     : li.fm > 0 ? 'two maxima ' + fixed(2 * li.fm, 1) + ' Hz apart on one band ' + sig(li.width, 2) + ' Hz wide.'
     : 'one line at the midpoint, ' + sig(li.width, 2) + ' Hz wide.');
  if ($('rLines')) $('rLines').innerHTML = txt;
  if ($('vK')) $('vK').innerHTML = sig(k, 3) + ' s<sup>−1</sup>';
  P.onPresent = c => {
    const f = P.hoverX();
    if (f !== null) { P.vline(c, f, COL.ink2); P.tag(c, pm(f) + ' Hz   height ' + fixed(exactSpectrum(f, p) / T.mx, 2)); }
  };
  P.present();
}

const segK = $('segK') ? segmented('segK', v => { st.k = Number(v); if ($('sK')) $('sK').value = sliderFromK(st.k); draw(); }) : null;
if ($('sK')) {
  $('sK').min = 0; $('sK').max = 1000; $('sK').step = 1; $('sK').value = sliderFromK(st.k);
  $('sK').addEventListener('input', e => { st.k = kFromSlider(Number(e.target.value)); if (segK) segK.select(st.k); draw(); });
}
if ($('sW')) $('sW').addEventListener('input', e => { st.w0 = Number(e.target.value) / 10; draw(); });
P.onDraw = draw;
draw();
})();
