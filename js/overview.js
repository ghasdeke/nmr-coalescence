/* Results of the exact solution as functions of the rate constant, for a separation of 10 Hz. A page has one of
   <canvas id="cMax">:   the positions of the two maxima of the spectrum: the formula, and the maxima of the exact
                         line shape found numerically;
   <canvas id="cWidth">: the width of the lines at half height over four orders of magnitude of the rate constant,
                         with the two limiting laws and, at the top, the temperature at which DMF has that rate
                         constant; slider #sK;
   <canvas id="cLife">:  the time constant T2 with which the signal decays as a function of the mean residence time,
                         with the two limiting laws; slider #sTau. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, FONT, sig, fixed, fmtTime, params, lineInfo, kEyring, Plot } = NMR;
const DNU = 10, A = PI * DNU, KC = A / Math.SQRT2, lg = Math.log10;

// ---------------------------------------------------------------- positions of the maxima
if ($('cMax')) {
  const P = new Plot('cMax', { l: 70, r: 22, t: 14, b: 60 }), KMAX = 40;
  const fmax = k => k < KC ? 0.5 * Math.sqrt(DNU * DNU - 2 * k * k / (PI * PI)) : 0;
  const KS = []; for (let k = 2; k <= 38; k += 2) KS.push(k);
  const found = KS.map(k => lineInfo(params(k, DNU, 0)).fm);
  const draw = () => {
    const g = P.g;
    P.scale(0, KMAX, -6.5, 6.5);
    P.axes('rate constant k (s⁻¹)', 'frequency of the maxima (Hz)', { yTicks: [-5, 0, 5].map(v => ({ v, label: String(v).replace('-', '−') })) });
    for (const s of [1, -1]) P.line(2, i => i * KMAX, () => s * DNU / 2, COL.ink, 1.5, [6, 4]);
    P.vdash(KC, COL.ink2);
    g.font = FONT; g.fillStyle = COL.ink; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('coalescence', P.X(KC) + 7, P.m.t + 2);
    for (const s of [1, -1]) P.line(401, i => KC * Math.sin(0.5 * PI * i / 400), i => s * fmax(KC * Math.sin(0.5 * PI * i / 400)), COL.A, 3);
    P.line(2, i => KC + (KMAX - KC) * i, () => 0, COL.A, 3);
    for (const s of [1, -1]) P.dots(KS.length, i => KS[i], i => s * found[i], 4.5, '#fff', COL.ink);
    P.onPresent = c => {
      const k = P.hoverX();
      if (k !== null && k > 0) {
        const f = lineInfo(params(k, DNU, 0)).fm; P.vline(c, k, COL.ink2);
        P.tag(c, 'k = ' + sig(k, 3) + ' s⁻¹   ' + (f > 0 ? 'maxima at ±' + fixed(f, 2) + ' Hz' : 'one maximum, at the midpoint'));
      }
    };
    P.present();
  };
  let dev = 0; KS.forEach((k, i) => { dev = Math.max(dev, Math.abs(found[i] - fmax(k))); });
  $('rMax').innerHTML = 'The formula and the maxima found numerically differ by at most ' + sig(dev, 1) + ' Hz. The maxima meet at <i>k</i><sub>c</sub> = ' + fixed(KC, 1) + ' s<sup>−1</sup>.';
  P.onDraw = draw; draw();
}

// ---------------------------------------------------------------- width of the lines over the whole range
if ($('cWidth')) {
  const X0 = -1, X1 = 3, Y0 = -2, Y1 = 1.4, N = 480;
  const P = new Plot('cWidth', { l: 76, r: 24, t: 62, b: 60 });
  const st = { k: Number($('cWidth').dataset.k || 1) };
  const pts = [];
  for (let i = 0; i <= N; i++) { const k = Math.pow(10, X0 + (X1 - X0) * i / N), li = lineInfo(params(k, DNU, 0)); pts.push({ k, li }); }
  const two = pts.filter(q => q.li.resolved), one = pts.filter(q => q.li.fm === 0);
  const kRes = two[two.length - 1].k;                     // above this rate constant the two lines overlap above half height
  const kFromSlider = v => Number(Math.pow(10, X0 + (X1 - X0) * v / 1000).toPrecision(3));
  const draw = () => {
    const g = P.g, m = P.m;
    P.scale(X0, X1, Y0, Y1);
    P.axes('rate constant k (s⁻¹)', 'width at half height (Hz)', {
      xTicks: [-1, 0, 1, 2, 3].map(v => ({ v, label: String(Math.pow(10, v)) })), yTicks: [-2, -1, 0, 1].map(v => ({ v, label: String(Math.pow(10, v)) })) });
    g.fillStyle = '#ececec'; g.fillRect(P.X(lg(kRes)), m.t, P.X(lg(KC)) - P.X(lg(kRes)), P.ph);
    P.line(2, i => X0 + (1.6 - X0) * i, i => lg(Math.pow(10, X0 + (1.6 - X0) * i) / PI), COL.ink, 1.5, [6, 4]);
    P.line(2, i => 1.1 + (X1 - 1.1) * i, i => lg(PI * DNU * DNU / (2 * Math.pow(10, 1.1 + (X1 - 1.1) * i))), COL.ink, 1.5, [6, 4]);
    P.line(two.length, i => lg(two[i].k), i => lg(two[i].li.width), COL.A, 3);
    P.line(one.length, i => lg(one[i].k), i => lg(one[i].li.width), COL.A, 3);
    // scale at the top: the temperature at which the exchange in DMF has the rate constant below it
    g.strokeStyle = COL.axis; g.lineWidth = 1.3; g.beginPath(); g.moveTo(m.l, m.t + 0.5); g.lineTo(P.W - m.r, m.t + 0.5);
    g.font = FONT; g.fillStyle = COL.ink; g.textAlign = 'center'; g.textBaseline = 'bottom';
    for (const T of [60, 80, 100, 120, 140, 160]) {
      const x = P.X(lg(kEyring(T))); g.moveTo(x, m.t); g.lineTo(x, m.t - 6); g.fillText(String(T), x, m.t - 9);
    }
    g.stroke();
    g.textAlign = 'left'; g.fillText('temperature for DMF (°C)', m.l, m.t - 13 - parseInt(FONT, 10));
    P.onPresent = c => {
      const k = st.k, li = lineInfo(params(k, DNU, 0));
      P.vline(c, lg(k), 'rgba(25,25,25,0.35)');
      if (li.resolved || li.fm === 0) P.marker(c, lg(k), lg(li.width), 7, COL.A);
    };
    P.present();
    const k = st.k, li = lineInfo(params(k, DNU, 0)), kt = '<i>k</i> = ' + sig(k, 3) + ' s<sup>−1</sup>: ';
    $('vK').innerHTML = sig(k, 3) + ' s<sup>−1</sup>';
    $('rWidth').innerHTML = li.resolved ? kt + 'each of the two lines is ' + sig(li.width, 2) + ' Hz wide; <i>k</i>/π = ' + sig(k / PI, 2) + ' Hz.'
      : li.fm > 0 ? kt + 'the two lines overlap above half height. The band they form is ' + sig(li.width, 2) + ' Hz wide.'
      : kt + 'the single line is ' + sig(li.width, 2) + ' Hz wide; πΔν<sup>2</sup>/(2<i>k</i>) = ' + sig(PI * DNU * DNU / (2 * k), 2) + ' Hz.';
  };
  $('sK').min = 0; $('sK').max = 1000; $('sK').step = 1; $('sK').value = Math.round(1000 * (lg(st.k) - X0) / (X1 - X0));
  $('sK').addEventListener('input', e => { st.k = kFromSlider(Number(e.target.value)); draw(); });
  P.onDraw = draw; draw();
}

// ---------------------------------------------------------------- the time for which the signal lasts
if ($('cLife')) {
  const X0 = -4, X1 = 1, Y0 = -2.6, Y1 = 1.4, N = 500;
  const P = new Plot('cLife', { l: 84, r: 24, t: 14, b: 60 });
  const st = { tau: Number($('cLife').dataset.tau || 0.001) };
  const T2 = tau => 1 / params(1 / tau, DNU, 0).rate;
  const tFromSlider = v => Number(Math.pow(10, X0 + (X1 - X0) * v / 1000).toPrecision(3));
  const lab = v => fmtTime(Math.pow(10, v), 1);
  const draw = () => {
    P.scale(X0, X1, Y0, Y1);
    P.axes('mean residence time τ', 'time constant T₂ of the signal', {
      xTicks: [-4, -3, -2, -1, 0, 1].map(v => ({ v, label: lab(v) })), yTicks: [-2, -1, 0, 1].map(v => ({ v, label: lab(v) })) });
    P.line(2, i => X0 + (X1 - X0) * i, i => X0 + (X1 - X0) * i, COL.ink, 1.5, [6, 4]);
    P.line(2, i => X0 + (X1 - X0) * i, i => lg(2 / (A * A)) - (X0 + (X1 - X0) * i), COL.ink, 1.5, [6, 4]);
    P.line(N + 1, i => X0 + (X1 - X0) * i / N, i => lg(T2(Math.pow(10, X0 + (X1 - X0) * i / N))), COL.A, 3);
    P.onPresent = c => { P.vline(c, lg(st.tau), 'rgba(25,25,25,0.35)'); P.marker(c, lg(st.tau), lg(T2(st.tau)), 7, COL.A); };
    P.present();
    const t2 = T2(st.tau);
    $('vTau').textContent = fmtTime(st.tau, 3);
    $('rLife').innerHTML = 'τ = ' + fmtTime(st.tau, 3) + ': the signal decays with <i>T</i><sub>2</sub> = ' + fmtTime(t2, 2) + ', so δν = 1/(2π<i>T</i><sub>2</sub>) = ' +
      sig(1 / (TWO_PI * t2), 2) + ' Hz. With τ in place of <i>T</i><sub>2</sub> the relation would give ' + sig(1 / (TWO_PI * st.tau), 3) + ' Hz.';
  };
  $('sTau').min = 0; $('sTau').max = 1000; $('sTau').step = 1; $('sTau').value = Math.round(1000 * (lg(st.tau) - X0) / (X1 - X0));
  $('sTau').addEventListener('input', e => { st.tau = tFromSlider(Number(e.target.value)); draw(); });
  P.onDraw = draw; draw();
}
})();
