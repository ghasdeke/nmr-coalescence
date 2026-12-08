/* The NMR time scale 1/(2 pi dnu). A page has one of
   <canvas id="cScale" data-kind="...">: times on a logarithmic scale.
       "dmf":     the time scale of the two methyl signals of DMF at 60 MHz and the residence time at coalescence, with
                  the mean residence time at the temperature set with the slider #sT as a triangle;
       "nmr":     the other times of an NMR experiment at 60 MHz beside the time scale;
       "methods": the time scales of three pairs of signals or bands, with a residence time of 1 microsecond as a triangle;
   <canvas id="cTc">: the temperature at which the two proton signals of DMF coalesce against the spectrometer
                  frequency; slider #sF (MHz);
   <table id="tabScale">: the time scale, the rate constant, the residence time and the temperature at coalescence for
                  the methyl groups of DMF in four experiments. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, FONT, FS, RGAS, KB, HP, sig, fixed, fmtTime, kEyring, fitCanvas, Plot, DMF_PPM, DMF_DNU_60 } = NMR;
const scale = dnu => 1 / (TWO_PI * dnu);
const ms = t => t >= 1e-3 ? fmtTime(t, 2) : (t * 1000).toPrecision(2) + ' ms';      // times below 1 ms in ms as well
// temperature in degrees Celsius at which the rate constant of DMF has the value k
const tempFor = k => { let lo = 0, hi = 400; for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (kEyring(m) < k) lo = m; else hi = m; } return 0.5 * (lo + hi); };

// ---------------------------------------------------------------- the table
if ($('tabScale')) {
  const EXP = [['<sup>1</sup>H, 60 MHz', DMF_PPM * 60], ['<sup>1</sup>H, 400 MHz', DMF_PPM * 400], ['<sup>1</sup>H, 600 MHz', DMF_PPM * 600],
               ['<sup>13</sup>C, 151 MHz', 5 * 150.9]];
  const rows = EXP.map(e => {
    const dnu = e[1], kc = PI * dnu / Math.SQRT2;
    return '<tr><td>' + e[0] + '</td><td>' + sig(dnu, dnu < 100 ? 2 : 3) + '</td><td>' + ms(scale(dnu)) + '</td><td>' + sig(kc, kc < 100 ? 2 : 3) +
      '</td><td>' + ms(1 / kc) + '</td><td>' + fixed(tempFor(kc), 0) + '</td></tr>';
  });
  $('tabScale').innerHTML = '<thead><tr><th>experiment</th><th>Δν / Hz</th><th>1/(2πΔν)</th><th><i>k</i><sub>c</sub> / s<sup>−1</sup></th><th>τ<sub>c</sub></th>' +
    '<th><i>T</i><sub>c</sub> / °C</th></tr></thead><tbody>' + rows.join('') + '</tbody>';
}

// ---------------------------------------------------------------- coalescence temperature against spectrometer frequency
if ($('cTc')) {
  const F0 = 60, F1 = 1000, BP = 153, N = 240;
  const P = new Plot('cTc', { l: 78, r: 24, t: 14, b: 60 });
  const st = { f: Number($('sF').value) };
  const kc = f => PI * DMF_PPM * f / Math.SQRT2, Tc = f => tempFor(kc(f));
  const fq = i => F0 + (F1 - F0) * i / (N - 1);
  const draw = () => {
    P.scale(0, F1, 110, 175);
    P.axes('spectrometer frequency for protons (MHz)', 'coalescence temperature (°C)', { xTicks: [60, 200, 400, 600, 800, 1000].map(v => ({ v, label: String(v) })) });
    P.line(2, i => i * F1, () => BP, COL.ink, 1.3, [5, 4]);
    P.text('boiling point of DMF', F1, BP + 3.2, 'right', COL.ink);
    P.line(N, fq, i => Tc(fq(i)), COL.A, 3);
    P.onPresent = c => P.marker(c, st.f, Tc(st.f), 6.5, '#fff', COL.ink);
    P.present();
    const T = Tc(st.f), TK = T + 273.15, dG = RGAS * TK * Math.log(KB * TK / (HP * kc(st.f))) / 1000;
    $('vF').textContent = st.f + ' MHz';
    $('rTc').innerHTML = 'At ' + st.f + ' MHz the two signals are ' + sig(DMF_PPM * st.f, 3) + ' Hz apart and coalesce at <i>k</i><sub>c</sub> = ' + sig(kc(st.f), 3) +
      ' s<sup>−1</sup>, which DMF reaches at ' + fixed(T, 0) + ' °C. The Gibbs energy of activation calculated from this pair of values is ' + fixed(dG, 1) + ' kJ mol<sup>−1</sup>.';
  };
  $('sF').addEventListener('input', e => { st.f = Number(e.target.value); draw(); });
  P.onDraw = draw;
  draw();
}

// ---------------------------------------------------------------- times on a logarithmic scale
const cv = $('cScale');
if (!cv) return;
const KIND = cv.dataset.kind;
const TS60 = scale(DMF_DNU_60);
const CFG = {
  dmf: { lo: -3, hi: 3, step: 1, marks: [
    { t: TS60, label: 'NMR time scale 1/(2πΔν): ' + fmtTime(TS60, 2) },
    { t: Math.SQRT2 / (PI * DMF_DNU_60), label: 'mean residence time at coalescence: ' + fmtTime(Math.SQRT2 / (PI * DMF_DNU_60), 2) }] },
  nmr: { lo: -9, hi: 1, step: 3, marks: [
    { t: 1 / 60e6, label: 'period of the Larmor precession: ' + fmtTime(1 / 60e6, 2) },
    { t0: 1e-6, t1: 1e-5, label: 'length of the radiofrequency pulse: some microseconds' },
    { t: TS60, label: 'NMR time scale of the two methyl signals of DMF: ' + fmtTime(TS60, 2) },
    { t0: 1, t1: 10, label: 'time for which the signal is recorded: seconds' }] },
  methods: { lo: -13, hi: 1, step: 3, pointer: 1e-6, marks: [
    { t: scale(2.998e11), label: 'two infrared bands 10 cm<sup>−1</sup> apart: ' + fmtTime(scale(2.998e11), 1) },
    { t: scale(5 * 150.9), label: 'the <sup>13</sup>C signals of the methyl groups of DMF at 151 MHz: ' + ms(scale(5 * 150.9)) },
    { t: TS60, label: 'the <sup>1</sup>H signals of the methyl groups of DMF at 60 MHz: ' + fmtTime(TS60, 2) }] }
}[KIND];
const st = { T: $('sT') ? Number($('sT').value) : null };
const lg = Math.log10;
function decade(e) {
  const u = e >= 0 ? [0, 's'] : e >= -3 ? [-3, 'ms'] : e >= -6 ? [-6, 'µs'] : e >= -9 ? [-9, 'ns'] : [-12, 'ps'];
  return String(Number(Math.pow(10, e - u[0]).toPrecision(1))) + ' ' + u[1];
}

function draw() {
  const { c, W, H } = fitCanvas(cv);
  const l = 26, r = W - 26, y = H - 44, X = v => l + (v - CFG.lo) / (CFG.hi - CFG.lo) * (r - l);
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.strokeStyle = COL.axis; c.lineWidth = 1.3; c.beginPath(); c.moveTo(l, y + 0.5); c.lineTo(r, y + 0.5);
  for (let e = CFG.lo; e <= CFG.hi; e++) { const x = Math.round(X(e)) + 0.5, big = (e - CFG.lo) % CFG.step === 0 || CFG.step === 1; c.moveTo(x, y - (big ? 6 : 3)); c.lineTo(x, y + (big ? 7 : 4)); }
  c.stroke();
  c.font = FONT; c.fillStyle = COL.ink; c.textAlign = 'center'; c.textBaseline = 'top';
  const every = CFG.step === 1 && W < 520 ? 2 : CFG.step;                        // fewer labels on a narrow screen
  for (let e = CFG.lo; e <= CFG.hi; e++) if ((e - CFG.lo) % every === 0) c.fillText(decade(e), X(e), y + 13);
  // the marks: a numbered circle above the scale; the list below the figure says what each number stands for
  CFG.marks.forEach((m, i) => {
    const x = X(lg(m.t !== undefined ? m.t : Math.sqrt(m.t0 * m.t1))), yc = y - 40 - (i % 2 ? 28 : 0), rc = FS * 0.72;
    c.strokeStyle = COL.ink; c.lineWidth = 1.3; c.beginPath(); c.moveTo(Math.round(x) + 0.5, yc + rc); c.lineTo(Math.round(x) + 0.5, y - 1); c.stroke();
    if (m.t === undefined) { c.lineWidth = 5; c.beginPath(); c.moveTo(X(lg(m.t0)), y - 3); c.lineTo(X(lg(m.t1)), y - 3); c.stroke(); }
    c.beginPath(); c.arc(x, yc, rc, 0, TWO_PI); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.5; c.stroke();
    c.fillStyle = COL.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), x, yc + 1);
  });
  const tp = st.T !== null ? 1 / kEyring(st.T) : CFG.pointer;
  if (tp && lg(tp) >= CFG.lo && lg(tp) <= CFG.hi) {
    const x = X(lg(tp));
    c.fillStyle = COL.A; c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x - 9, y - 22); c.lineTo(x + 9, y - 22); c.closePath(); c.fill();
  }
  if (st.T !== null) {
    const tau = 1 / kEyring(st.T), ratio = tau / TS60;
    $('vT').textContent = st.T + ' °C';
    $('rScale').textContent = st.T + ' °C: the mean residence time is ' + fmtTime(tau, 2) + '. This is ' +
      (ratio >= 100 ? sig(ratio, 2) : ratio >= 10 ? fixed(ratio, 0) : ratio >= 1 ? fixed(ratio, 1) : fixed(ratio, 2)) + ' times the NMR time scale.';
  }
}
$('lScale').innerHTML = CFG.marks.map((m, i) => '<div><b>' + (i + 1) + '</b>' + m.label + '</div>').join('');
if ($('sT')) $('sT').addEventListener('input', e => { st.T = Number(e.target.value); draw(); });
if (window.ResizeObserver) new ResizeObserver(draw).observe(cv);
draw();
})();
