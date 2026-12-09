/* Chemical exchange in NMR spectra: code shared by all pages.
   Contents: constants, number formatting, the model (exact results and random residence times),
   a small plotting class for <canvas>, and the navigation that is added to every page. */
(function () {
'use strict';

const PI = Math.PI, TWO_PI = 2 * Math.PI;
// lettering is black, axes are dark grey, curves are coloured: a deep blue, and a blood red for site B or a second curve
const COL = { ink: '#000000', ink2: '#333333', grid: '#e4e4e4', axis: '#555555', A: '#1244b8', B: '#a80f18',
              ref: '#8a8a8a', other: '#8a8a8a', band: '#b4b4b4', fill: '#cccccc', mark: '#d2d2d2' };
// the lettering of the figures: the typeface of the text, and nearly its size (smaller only on a telephone)
const FAM = '"Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", "TeX Gyre Pagella", P052, Georgia, serif';
const FS = window.innerWidth < 560 ? 14 : 17;
const FONT = FS + 'px ' + FAM;
const KB = 1.380649e-23, HP = 6.62607015e-34, RGAS = 8.314462618;
const DG_DMF = 87.9e3;          // J/mol, Gibbs energy of activation for DMF (Rabinovitz and Pines 1969)
const DMF_PPM = 0.152;          // separation of the two methyl signals in ppm
const DMF_DNU_60 = 9.1;         // the same separation in Hz at 60 MHz

// ------------------------------------------------------------------ the pages, in order
// sec: section of the chapter; nofig: the page has no numbered figure
const SECTIONS = {
  1: 'Two signals that become one', 2: 'How often does a methyl group change sites?', 3: 'What an NMR spectrum records',
  4: 'A model for exchange', 5: 'Slow exchange: the lines become broader', 6: 'Fast exchange: one sharp line',
  7: 'Between the limits: coalescence', 8: 'What \u2018the NMR time scale\u2019 means',
  9: 'Lifetimes, line widths and the uncertainty principle', 10: 'Summary'
};
const PAGES = [
  { file: 'two-signals.html',          sec: 1, title: 'Two methyl groups, two signals' },
  { file: 'one-expected.html',         sec: 1, title: 'One signal would be expected' },
  { file: 'hindered-rotation.html',    sec: 1, title: 'Partial double-bond character' },
  { file: 'barrier.html',              sec: 1, title: 'The barrier to rotation' },
  { file: 'two-sites.html',            sec: 1, title: 'Site A and site B' },
  { file: 'exchange.html',             sec: 1, title: 'Rotation exchanges the two methyl groups' },
  { file: 'heating.html',              sec: 1, title: 'Heating the sample' },
  { file: 'heating-broad.html',        sec: 1, title: 'The lines broaden' },
  { file: 'coalescence.html',          sec: 1, title: 'Coalescence' },
  { file: 'sharp-again.html',          sec: 1, title: 'One sharp line' },
  { file: 'usual-explanation.html',    sec: 1, title: '‘Fast on the NMR time scale’' },
  { file: 'three-questions.html',      sec: 1, title: 'Three questions' },
  { file: 'rate-constant.html',        sec: 2, title: 'The rate constant' },
  { file: 'random-stays.html',         sec: 2, title: 'The stays differ in length' },
  { file: 'first-order-decay.html',    sec: 2, title: 'The first-order rate law' },
  { file: 'residence-time.html',       sec: 2, title: 'The mean residence time' },
  { file: 'self-test-residence.html',  sec: 2, title: 'Self-test: residence times', nofig: true },
  { file: 'eyring.html',               sec: 2, title: 'The Eyring equation' },
  { file: 'eyring-factors.html',       sec: 2, title: 'The two factors of the Eyring equation' },
  { file: 'barrier-height.html',       sec: 2, title: 'The height of the barrier' },
  { file: 'self-test-eyring.html',     sec: 2, title: 'Self-test: a rate constant', nofig: true },
  { file: 'precession.html',           sec: 3, title: 'Magnetization and precession' },
  { file: 'nmr-signal.html',           sec: 3, title: 'The NMR signal' },
  { file: 'chemical-shift.html',       sec: 3, title: 'Chemical shift' },
  { file: 'shift-in-hertz.html',       sec: 3, title: 'Shift differences in hertz' },
  { file: 'phase.html',                sec: 3, title: 'Phase' },
  { file: 'rotating-frame.html',       sec: 3, title: 'The rotating frame' },
  { file: 'two-phases.html',           sec: 3, title: 'The two sites in the rotating frame' },
  { file: 'signal.html',               sec: 3, title: 'The signal is an average' },
  { file: 'signal-oscillation.html',   sec: 3, title: 'The signal without exchange' },
  { file: 'test-frequency.html',       sec: 3, title: 'Testing a signal for one frequency' },
  { file: 'in-step.html',              sec: 3, title: 'When the integral is large' },
  { file: 'spectrum.html',             sec: 3, title: 'From the integral to the spectrum' },
  { file: 'two-lines.html',            sec: 3, title: 'The spectrum of the two sites' },
  { file: 'decay.html',                sec: 3, title: 'Why a line has a width' },
  { file: 'short-signal.html',         sec: 3, title: 'A signal that decays quickly' },
  { file: 'line-width.html',           sec: 3, title: 'The width of a line' },
  { file: 'one-radian.html',           sec: 3, title: 'A rule of thumb: one radian' },
  { file: 'self-test-spectrum.html',   sec: 3, title: 'Self-test: shifts, widths and phases', nofig: true },
  { file: 'model.html',                sec: 4, title: 'The model: two rules' },
  { file: 'phase-kept.html',           sec: 4, title: 'Exchange leaves the phase unchanged' },
  { file: 'single-nuclei.html',        sec: 4, title: 'The phases of ten nuclei' },
  { file: 'angle.html',                sec: 4, title: 'Slow and fast exchange' },
  { file: 'slow-fast-relative.html',   sec: 4, title: 'Slow or fast depends on the separation' },
  { file: 'program.html',              sec: 4, title: 'The model as a program' },
  { file: 'program-run.html',          sec: 4, title: 'Running the program' },
  { file: 'slow-stay.html',            sec: 5, title: 'One stay lasts for many revolutions' },
  { file: 'slow-offset.html',          sec: 5, title: 'The phase of a nucleus that has exchanged' },
  { file: 'slow-lost.html',            sec: 5, title: 'A nucleus that has exchanged is lost to the signal' },
  { file: 'slow-signal.html',          sec: 5, title: 'The signal in slow exchange' },
  { file: 'slow-width.html',           sec: 5, title: 'The width of the lines in slow exchange' },
  { file: 'lifetime-broadening.html',  sec: 5, title: 'Lifetime broadening' },
  { file: 'slow-limit.html',           sec: 5, title: 'Where the argument holds' },
  { file: 'self-test-slow.html',       sec: 5, title: 'Self-test: slow exchange', nofig: true },
  { file: 'fast-stay.html',            sec: 6, title: 'Steps in opposite senses cancel' },
  { file: 'fast-mean.html',            sec: 6, title: 'One line at the mean frequency' },
  { file: 'fast-spread.html',          sec: 6, title: 'Why the line is not infinitely sharp' },
  { file: 'fast-pairs.html',           sec: 6, title: 'The difference between two stays' },
  { file: 'random-walk.html',          sec: 6, title: 'A random walk' },
  { file: 'mean-square-phase.html',    sec: 6, title: 'The mean square phase' },
  { file: 'fast-signal.html',          sec: 6, title: 'The signal in fast exchange' },
  { file: 'fast-width.html',           sec: 6, title: 'The width of the line in fast exchange' },
  { file: 'exchange-narrowing.html',   sec: 6, title: 'Faster exchange gives a sharper line' },
  { file: 'two-limits.html',           sec: 6, title: 'The two limits compared' },
  { file: 'self-test-fast.html',       sec: 6, title: 'Self-test: fast exchange', nofig: true },
  { file: 'intermediate.html',         sec: 7, title: 'Intermediate exchange' },
  { file: 'line-shape.html',           sec: 7, title: 'The exact line shape' },
  { file: 'quick-return.html',         sec: 7, title: 'A nucleus that returns quickly' },
  { file: 'lines-move.html',           sec: 7, title: 'Why the lines move together' },
  { file: 'coalescence-point.html',    sec: 7, title: 'The coalescence point' },
  { file: 'coalescence-angle.html',    sec: 7, title: 'The angle at coalescence' },
  { file: 'coalescence-signal.html',   sec: 7, title: 'Coalescence seen in the signal' },
  { file: 'site-sums.html',            sec: 7, title: 'The contributions of the two sites' },
  { file: 'two-site-equations.html',   sec: 7, title: 'The equations for the two sites' },
  { file: 'damped-oscillation.html',   sec: 7, title: 'The signal as a damped oscillation' },
  { file: 'solution-limits.html',      sec: 7, title: 'The solution in the two limits' },
  { file: 'coalescence-method.html',   sec: 7, title: 'From the coalescence temperature to the barrier' },
  { file: 'coalescence-conditions.html', sec: 7, title: 'Conditions for the coalescence formula' },
  { file: 'worked-example.html',       sec: 7, title: 'Worked example: the barrier to rotation in DMF' },
  { file: 'whole-range.html',          sec: 7, title: 'The whole range of rate constants' },
  { file: 'self-test-coalescence.html',sec: 7, title: 'Self-test: coalescence', nofig: true },
  { file: 'time-scale.html',           sec: 8, title: 'A definition of the NMR time scale' },
  { file: 'time-scale-spectrometer.html',sec: 8, title: 'The time scale is not a property of the spectrometer' },
  { file: 'time-scale-pairs.html',     sec: 8, title: 'Every pair of signals has its own time scale' },
  { file: 'time-scale-example.html',   sec: 8, title: 'One sample, one temperature, three experiments' },
  { file: 'fast-or-slow.html',         sec: 8, title: 'Fast or slow depends on the pair of signals' },
  { file: 'other-spectroscopy.html',   sec: 8, title: 'Other kinds of spectroscopy' },
  { file: 'self-test-time-scale.html', sec: 8, title: 'Self-test: the NMR time scale', nofig: true },
  { file: 'uncertainty.html',          sec: 9, title: 'Exchange broadening and the uncertainty principle' },
  { file: 'uncertainty-slow.html',     sec: 9, title: 'Slow exchange: the lifetime in a site' },
  { file: 'uncertainty-origin.html',   sec: 9, title: 'What went into this result' },
  { file: 'uncertainty-fast.html',     sec: 9, title: 'Fast exchange: the residence time gives the wrong width' },
  { file: 'signal-lifetime.html',      sec: 9, title: 'The lifetime that counts' },
  { file: 'one-stay.html',             sec: 9, title: 'Where the uncertainty appears in fast exchange' },
  { file: 'moving-window.html',        sec: 9, title: 'The frequency of a single nucleus' },
  { file: 'uncertainty-estimate.html', sec: 9, title: 'Coalescence estimated from the uncertainty relation' },
  { file: 'three-answers.html',        sec: 10, title: 'The three questions answered' },
  { file: 'summary.html',              sec: 10, title: 'Summary' },
  { file: 'questions.html',            sec: 10, title: 'Questions', nofig: true },
  { file: 'sources.html',              sec: 10, title: 'Sources and further reading', nofig: true }
];
// pages that are planned but not yet written (shown in the table of contents without a link); none at present
const PLANNED = [
];
const SITE_TITLE = 'Chemical exchange in NMR spectra';

// ------------------------------------------------------------------ helpers
const $ = id => document.getElementById(id);
function sup(e) {
  const map = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  return String(e).split('').map(c => map[c]).join('');
}
// a number with n significant figures; very large and very small numbers as a x 10^b
function sig(x, n) {
  n = n || 3;
  if (!isFinite(x)) return '–';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e5 || a < 1e-3) {
    let e = Math.floor(Math.log10(a)), m = x / Math.pow(10, e);
    if (Math.abs(Number(m.toFixed(n - 1))) >= 10) { m /= 10; e += 1; }
    return m.toFixed(n - 1).replace('-', '−') + ' × 10' + sup(e);
  }
  return String(Number(x.toPrecision(n))).replace('-', '−');
}
function fixed(x, d) { return x.toFixed(d).replace('-', '−'); }
// the same number for use in HTML: the exponent as a real superscript
function sigHtml(x, n) {
  const back = { '⁻': '−', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  return sig(x, n).replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/, m => '<sup>' + m.split('').map(c => back[c]).join('') + '</sup>');
}
// a time with a suitable unit and n significant figures (default 3)
function fmtTime(t, n) {
  if (t === 0) return '0 s';
  if (t >= 6.3e7) return sig(t / 3.156e7, 2) + ' years';
  if (t >= 172800) return sig(t / 86400, 2) + ' days';
  if (t >= 7200) return sig(t / 3600, 2) + ' h';
  if (t >= 100) return sig(t / 60, 2) + ' min';
  if (t >= 1) return sig(t, n) + ' s';
  if (t >= 1e-3) return sig(t * 1e3, n) + ' ms';
  if (t >= 1e-6) return sig(t * 1e6, n) + ' µs';
  if (t >= 1e-9) return sig(t * 1e9, n) + ' ns';
  return sig(t * 1e12, n) + ' ps';
}
function ticks(lo, hi, n) {
  const span = hi - lo, raw = span / Math.max(1, n);
  const p = Math.pow(10, Math.floor(Math.log10(raw))), e = raw / p;
  const step = p * (e >= 7.5 ? 10 : e >= 3.5 ? 5 : e >= 1.5 ? 2 : 1);
  const vals = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9 * span; v += step) vals.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return { vals, step };
}
function fmtTick(v, step) {
  const d = Math.max(0, Math.min(8, -Math.floor(Math.log10(step) + 1e-9)));
  return v.toFixed(d).replace('-', '−');
}
// random numbers that can be repeated: the same seed gives the same sequence
function mulberry32(seed) {
  let s = seed | 0;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ rate constants
// Eyring equation; temperature in degrees Celsius, Gibbs energy of activation in J/mol
function eyringParts(tempC, dG) {
  const T = tempC + 273.15, pre = KB * T / HP, ratio = dG / (RGAS * T), factor = Math.exp(-ratio);
  return { T, pre, RT: RGAS * T, ratio, factor, k: pre * factor };
}
function kEyring(tempC, dG) { return eyringParts(tempC, dG === undefined ? DG_DMF : dG).k; }

// ------------------------------------------------------------------ the model: exact results
// Two equally populated sites, dnu apart (Hz); k: rate constant for leaving a site (1/s);
// w0: natural line width (Hz). a = pi*dnu is half the angular separation, R = pi*w0.
function params(k, dnu, w0) {
  w0 = w0 || 0;
  const a = PI * dnu, R = PI * w0, d = k * k - a * a;
  const Om = d > 0 ? Math.sqrt(d) : 0;
  const rate = (d > 0 ? a * a / (k + Om) : k) + R;      // slowest decay rate of the signal
  return { k, dnu, w0, a, R, d, Om, rate, kc: a / Math.SQRT2, tau: 1 / k, angle: 2 * a / k };
}
function exactSignal(t, p) {
  const k = p.k, a = p.a, R = p.R;
  if (p.d < 0) {
    const w = Math.sqrt(-p.d);
    return Math.exp(-(R + k) * t) * (Math.cos(w * t) + k * Math.sin(w * t) / w);
  }
  const Om = p.Om;
  if (Om * t < 1e-4) { const z = Om * t; return Math.exp(-(R + k) * t) * (1 + z * z / 2 + k * t * (1 + z * z / 6)); }
  const slow = a * a / (k + Om);
  return 0.5 * (1 + k / Om) * Math.exp(-(R + slow) * t) + 0.5 * (1 - k / Om) * Math.exp(-(R + k + Om) * t);
}
// Real part of the Fourier transform of the signal: Re[(z + k) / (z^2 + a^2 - k^2)], z = R + k + i*2*pi*f
function exactSpectrum(f, p) {
  const k = p.k, a = p.a, om = TWO_PI * f, zr = p.R + k;
  const nr = zr + k, ni = om;
  const dr = zr * zr - om * om + a * a - k * k, di = 2 * zr * om;
  return (nr * dr + ni * di) / (dr * dr + di * di);
}
// position of the maximum for f >= 0 and width at half height
function lineInfo(p) {
  const S = f => exactSpectrum(f, p);
  let lo = 0, hi = 0.75 * p.dnu;
  for (let i = 0; i < 80; i++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (S(m1) < S(m2)) lo = m1; else hi = m2; }
  let fm = 0.5 * (lo + hi); if (fm < 1e-3 * p.dnu || S(fm) - S(0) < 1e-9 * S(0)) fm = 0;   // a flat top counts as one line
  const half = S(fm) / 2;
  let o1 = fm, o2 = fm + p.dnu; while (S(o2) > half) o2 += p.dnu;
  for (let i = 0; i < 80; i++) { const m = 0.5 * (o1 + o2); if (S(m) > half) o1 = m; else o2 = m; }
  const fo = 0.5 * (o1 + o2);
  if (fm > 0 && S(0) < half) {
    let i1 = 0, i2 = fm;
    for (let i = 0; i < 80; i++) { const m = 0.5 * (i1 + i2); if (S(m) < half) i1 = m; else i2 = m; }
    return { fm, resolved: true, width: fo - 0.5 * (i1 + i2), dip: S(0) / S(fm) };
  }
  return { fm, resolved: false, width: 2 * fo, dip: S(0) / S(fm) };
}

// ------------------------------------------------------------------ the model: single nuclei
// One nucleus followed up to the time tEnd: the site at time zero (+1: A, -1: B) and the times of its exchange events.
// The time until the next event is drawn from the exponential distribution with mean 1/k.
function trajectory(k, tEnd, rng) {
  const s0 = rng() < 0.5 ? 1 : -1, t = [];
  let now = -Math.log(1 - rng()) / k;
  while (now < tEnd) { t.push(now); now += -Math.log(1 - rng()) / k; }
  return { s0, t };
}
// Phase of that nucleus at the corner points of its zigzag line (rule 1: precession at +a or -a; rule 2: the phase is kept)
function traceFromJumps(tr, a, tEnd) {
  const ts = [0], ph = [0], ss = []; let s = tr.s0, t = 0, phi = 0;
  for (const tj of tr.t) {
    if (tj >= tEnd) break;
    phi += s * a * (tj - t); t = tj; ss.push(s); s = -s; ts.push(t); ph.push(phi);
  }
  phi += s * a * (tEnd - t); ss.push(s); ts.push(tEnd); ph.push(phi);
  return { ts, ph, ss };
}
// Phase of that nucleus at one time
function phaseAt(tr, a, time) {
  let s = tr.s0, t = 0, phi = 0;
  for (const tj of tr.t) { if (tj >= time) break; phi += s * a * (tj - t); t = tj; s = -s; }
  return phi + s * a * (time - t);
}

// ------------------------------------------------------------------ the model: many nuclei
// n nuclei are followed one after the other up to the time tEnd, and their phases are noted at ns + 1 equally spaced
// times. Returned for every one of these times: s, the average of cos(phi); msq, the average of phi^2; surv, the
// fraction of the nuclei that have not yet exchanged, and ss, their share of s; aRe, aIm, bRe, bIm, the sums of cos(phi)
// and sin(phi) over the nuclei that are in site A or in site B at that time, divided by n. For the first nShow nuclei
// the phase (ph) and the site (si) at every time and the time of the first exchange (t1) are kept as well.
function ensemble(k, dnu, tEnd, ns, n, nShow, seed) {
  const rng = mulberry32(seed), a = PI * dnu, dt = tEnd / ns, m = ns + 1, F = () => new Float64Array(m);
  const s = F(), msq = F(), surv = F(), ss = F(), aRe = F(), aIm = F(), bRe = F(), bIm = F();
  const ph = new Float32Array(nShow * m), si = new Int8Array(nShow * m), t1 = new Float64Array(nShow);
  for (let i = 0; i < n; i++) {
    let site = rng() < 0.5 ? 1 : -1, t = 0, phi = 0, next = -Math.log(1 - rng()) / k;
    const first = next;
    for (let j = 0; j < m; j++) {
      const tj = j * dt;
      while (next <= tj) { phi += site * a * (next - t); t = next; site = -site; next += -Math.log(1 - rng()) / k; }
      const p = phi + site * a * (tj - t), c = Math.cos(p), sn = Math.sin(p);
      s[j] += c; msq[j] += p * p;
      if (first > tj) { surv[j] += 1; ss[j] += c; }
      if (site > 0) { aRe[j] += c; aIm[j] += sn; } else { bRe[j] += c; bIm[j] += sn; }
      if (i < nShow) { ph[i * m + j] = p; si[i * m + j] = site; }
    }
    if (i < nShow) t1[i] = first;
  }
  for (const v of [s, msq, surv, ss, aRe, aIm, bRe, bIm]) for (let j = 0; j < m; j++) v[j] /= n;
  return { k, dnu, tEnd, ns, n, nShow, dt, s, msq, surv, ss, aRe, aIm, bRe, bIm, ph, si, t1 };
}

// ------------------------------------------------------------------ a signal that decays, and its spectrum (pages 6 and 7)
// s(t) = exp(-t/T2) cos(2 pi f0 t). Sum of s(t) cos(2 pi f t) over the whole signal, as an integral:
function decaySpectrum(f, f0, T2) {
  const R = 1 / T2, d1 = TWO_PI * (f - f0), d2 = TWO_PI * (f + f0);
  return 0.5 * (R / (R * R + d1 * d1) + R / (R * R + d2 * d2));
}
// the same sum carried out numerically with the time step dt up to the time tEnd (first point with half weight)
function decaySum(f, f0, T2, dt, tEnd) {
  const n = Math.round(tEnd / dt); let acc = 0.5;
  for (let j = 1; j <= n; j++) { const t = j * dt; acc += Math.exp(-t / T2) * Math.cos(TWO_PI * f0 * t) * Math.cos(TWO_PI * f * t); }
  return acc * dt;
}

// ------------------------------------------------------------------ plotting on a canvas
class Plot {
  constructor(canvas, margin) {
    this.cv = typeof canvas === 'string' ? $(canvas) : canvas;
    this.ctx = this.cv.getContext('2d');
    this.buf = document.createElement('canvas'); this.g = this.buf.getContext('2d');
    this.m = Object.assign({ l: 78, r: 20, t: 14, b: 60 }, margin || {});
    this.hover = null; this.onPresent = null; this.onDraw = null; this.W = 0; this.H = 0;
    this.cv.addEventListener('pointermove', e => { const r = this.cv.getBoundingClientRect(); this.hover = { x: e.clientX - r.left, y: e.clientY - r.top }; this.present(); });
    this.cv.addEventListener('pointerleave', () => { this.hover = null; this.present(); });
    if (window.ResizeObserver) new ResizeObserver(() => { if (this.resize() && this.onDraw) this.onDraw(); }).observe(this.cv);
    this.resize();
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const W = Math.max(160, r.width), H = Math.max(80, r.height);
    if (W === this.W && H === this.H && dpr === this.dpr) return false;
    this.W = W; this.H = H; this.dpr = dpr;
    for (const c of [this.cv, this.buf]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }
  scale(x0, x1, y0, y1) { this.x0 = x0; this.x1 = x1; this.y0 = y0; this.y1 = y1; }
  get pw() { return this.W - this.m.l - this.m.r; }
  get ph() { return this.H - this.m.t - this.m.b; }
  X(x) { return this.m.l + (x - this.x0) / (this.x1 - this.x0) * this.pw; }
  Y(y) { return this.H - this.m.b - (y - this.y0) / (this.y1 - this.y0) * this.ph; }
  xInv(px) { return this.x0 + (px - this.m.l) / this.pw * (this.x1 - this.x0); }
  clear() { this.g.fillStyle = '#fff'; this.g.fillRect(0, 0, this.W, this.H); }
  // opt: xTicks / yTicks as arrays of {v, label}; noY: no y axis; noGridX / noGridY
  axes(xl, yl, opt) {
    opt = opt || {};
    const g = this.g, m = this.m, W = this.W, H = this.H, y0 = H - m.b;
    this.clear();
    let xt = opt.xTicks, yt = opt.yTicks;
    if (!xt) { const t = ticks(this.x0, this.x1, Math.max(this.pw < 200 ? 2 : 3, Math.floor(this.pw / 110))); xt = t.vals.map(v => ({ v, label: fmtTick(v, t.step) })); }
    if (!yt) { const t = ticks(this.y0, this.y1, Math.max(2, Math.floor(this.ph / 62))); yt = t.vals.map(v => ({ v, label: fmtTick(v, t.step) })); }
    g.lineWidth = 1; g.strokeStyle = COL.grid; g.beginPath();
    if (!opt.noGridX) for (const t of xt) { const x = Math.round(this.X(t.v)) + 0.5; g.moveTo(x, m.t); g.lineTo(x, y0); }
    if (!opt.noY && !opt.noGridY) for (const t of yt) { const y = Math.round(this.Y(t.v)) + 0.5; g.moveTo(m.l, y); g.lineTo(W - m.r, y); }
    g.stroke();
    // the axes, with a short mark at every labelled value
    g.strokeStyle = COL.axis; g.lineWidth = 1.3; g.lineCap = 'square'; g.beginPath();
    if (!opt.noY) { g.moveTo(m.l, m.t); g.lineTo(m.l, y0); } else g.moveTo(m.l, y0);
    g.lineTo(W - m.r, y0);
    for (const t of xt) { const x = this.X(t.v); g.moveTo(x, y0); g.lineTo(x, y0 + 6); }
    if (!opt.noY) for (const t of yt) { const y = this.Y(t.v); g.moveTo(m.l, y); g.lineTo(m.l - 6, y); }
    g.stroke(); g.lineCap = 'butt';
    g.font = FONT; g.fillStyle = COL.ink; g.textAlign = 'center'; g.textBaseline = 'top';
    for (const t of xt) g.fillText(t.label, this.X(t.v), y0 + 10);
    if (!opt.noY) {
      g.textBaseline = 'middle';
      for (const t of yt) {
        const parts = t.label.split('^'), y = this.Y(t.v);
        g.textAlign = 'right';
        if (parts.length === 2) {                        // 'base^exponent': the exponent is set small and raised
          g.font = Math.round(FS * 0.72) + 'px ' + FAM; const w = g.measureText(parts[1]).width;
          g.fillText(parts[1], m.l - 11, y - FS * 0.36);
          g.font = FONT; g.fillText(parts[0], m.l - 12 - w, y);
        } else g.fillText(t.label, m.l - 11, y);
      }
    }
    g.textAlign = 'center'; g.textBaseline = 'bottom';
    if (xl) {                                            // centred under the plot, but kept inside a narrow canvas
      let w = g.measureText(xl).width;
      if (w > W - 8) { g.font = Math.floor(FS * (W - 8) / w) + 'px ' + FAM; w = g.measureText(xl).width; }
      g.fillText(xl, Math.min(Math.max(m.l + this.pw / 2, w / 2 + 4), W - w / 2 - 4), H - 4); g.font = FONT;
    }
    if (yl) { g.save(); g.translate(FS * 0.5 + 6, m.t + this.ph / 2); g.rotate(-PI / 2); g.textBaseline = 'middle'; g.fillText(yl, 0, 0); g.restore(); }
  }
  clip(g) { g.beginPath(); g.rect(this.m.l, this.m.t - 1, this.pw + 1, this.ph + 2); g.clip(); }
  line(n, xf, yf, color, lw, dash) {
    const g = this.g; g.save(); this.clip(g); g.beginPath();
    for (let i = 0; i < n; i++) { const x = this.X(xf(i)), y = this.Y(yf(i)); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.strokeStyle = color; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; if (dash) g.setLineDash(dash);
    g.stroke(); g.restore();
  }
  area(n, xf, yf, base, fill) {
    const g = this.g; g.save(); this.clip(g); g.beginPath(); g.moveTo(this.X(xf(0)), this.Y(base));
    for (let i = 0; i < n; i++) g.lineTo(this.X(xf(i)), this.Y(yf(i)));
    g.lineTo(this.X(xf(n - 1)), this.Y(base)); g.closePath(); g.fillStyle = fill; g.fill(); g.restore();
  }
  dots(n, xf, yf, r, fill, stroke) {
    const g = this.g; g.save(); this.clip(g);
    for (let i = 0; i < n; i++) {
      g.beginPath(); g.arc(this.X(xf(i)), this.Y(yf(i)), r, 0, TWO_PI);
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
    }
    g.restore();
  }
  vdash(x, color, y0, y1) {
    const g = this.g, px = this.X(x);                  // not rounded: the line has to pass through the top of a sharp peak
    g.save(); this.clip(g); g.strokeStyle = color || COL.ink2; g.setLineDash([5, 4]); g.lineWidth = 1.3; g.beginPath();
    g.moveTo(px, this.Y(y1 === undefined ? this.y1 : y1)); g.lineTo(px, this.Y(y0 === undefined ? this.y0 : y0)); g.stroke(); g.restore();
  }
  text(str, x, y, align, color, base) {
    const g = this.g; g.font = FONT; g.fillStyle = color || COL.ink2; g.textAlign = align || 'left'; g.textBaseline = base || 'middle';
    g.fillText(str, this.X(x), this.Y(y));
  }
  message(text) {
    const g = this.g; g.font = FONT; g.fillStyle = COL.ink2; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, this.m.l + this.pw / 2, this.m.t + this.ph / 2);
  }
  // copy the finished drawing to the screen, then draw what moves (markers, the value under the pointer)
  present() {
    const c = this.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.cv.width, this.cv.height); c.drawImage(this.buf, 0, 0); c.restore();
    if (this.onPresent) this.onPresent(c);
  }
  hoverX() {
    if (!this.hover) return null;
    const x = this.xInv(this.hover.x);
    return (x >= Math.min(this.x0, this.x1) && x <= Math.max(this.x0, this.x1)) ? x : null;
  }
  vline(c, x, color) {
    const px = Math.round(this.X(x)) + 0.5;
    if (px < this.m.l || px > this.W - this.m.r + 1) return;
    c.save(); c.strokeStyle = color; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px, this.m.t); c.lineTo(px, this.H - this.m.b); c.stroke(); c.restore();
  }
  marker(c, x, y, r, fill, stroke) {
    c.save(); c.beginPath(); c.arc(this.X(x), this.Y(y), r, 0, TWO_PI);
    c.fillStyle = fill; c.fill(); c.strokeStyle = stroke || '#fff'; c.lineWidth = 2; c.stroke(); c.restore();
  }
  tag(c, text) {
    c.save(); c.font = FONT; const w = c.measureText(text).width + 18, h = FS + 14;
    const x = this.W - this.m.r - w - 2, y = this.m.t + 2;
    c.fillStyle = 'rgba(255,255,255,0.96)'; c.fillRect(x, y, w, h);
    c.strokeStyle = '#000'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    c.fillStyle = COL.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, x + 9, y + h / 2 + 1); c.restore();
  }
}
// an arrow from (x1, y1) to (x2, y2) in canvas coordinates
function arrow(c, x1, y1, x2, y2, color, lw) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  c.save(); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = lw || 2; c.lineCap = 'round';
  if (len < 12) { c.beginPath(); c.arc(x1, y1, 3.2, 0, TWO_PI); c.fill(); c.restore(); return; }
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len, h = 7 + 2.2 * (lw || 2), w = 2.6 + 1.3 * (lw || 2);
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - h * ux * 0.7, y2 - h * uy * 0.7); c.stroke();
  c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - h * ux + w * uy, y2 - h * uy - w * ux); c.lineTo(x2 - h * ux - w * uy, y2 - h * uy + w * ux); c.closePath(); c.fill();
  c.restore();
}
// a canvas without axes, sized for sharp lines on any screen; returns the drawing context and the size in CSS pixels
function fitCanvas(cv) {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { c, W: r.width, H: r.height };
}
// call f for the next picture of an animation; also works when the browser holds back animation frames
function nextFrame(f) {
  let done = false;
  const run = () => { if (done) return; done = true; f(performance.now()); };
  requestAnimationFrame(run); setTimeout(run, 80);
}
const reducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
// a group of buttons of which one is selected
function segmented(el, onChange) {
  el = typeof el === 'string' ? $(el) : el;
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !el.contains(b)) return;
    for (const x of el.querySelectorAll('button')) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }
    onChange(b.dataset.v, b);
  });
  for (const x of el.querySelectorAll('button')) x.setAttribute('aria-pressed', x.classList.contains('on') ? 'true' : 'false');
  return { select(v) { for (const x of el.querySelectorAll('button')) { const on = x.dataset.v === String(v); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); } } };
}

// ------------------------------------------------------------------ navigation added to every page
function chrome() {
  const here = decodeURIComponent(location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const idx = PAGES.findIndex(p => p.file === here), total = PAGES.length;
  const last = idx === total - 1;
  const prev = idx > 0 ? PAGES[idx - 1] : { file: 'index.html', title: 'Contents' };
  const next = last ? { file: 'simulation.html', title: 'Try the model yourself' } : PAGES[idx + 1];
  const start = here === 'index.html';                                        // the title page leads to page 1
  const top = document.createElement('header'); top.className = 'top';
  top.innerHTML = '<a class="site" href="index.html">' + SITE_TITLE + '</a><span class="right">' +
    (idx >= 0 ? '<a class="turn" rel="prev" href="' + prev.file + '" title="' + prev.title + '">\u2190 Back</a><span>Page ' + (idx + 1) + ' of ' + total +
                '</span><a class="turn" rel="next" href="' + next.file + '" title="' + next.title + '">Next \u2192</a>' : '') +
    (start ? '<a class="turn" rel="next" href="' + PAGES[0].file + '" title="' + PAGES[0].title + '">Next \u2192</a>' : '') +
    '<a href="index.html#contents">Contents</a></span>';
  if (start) document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY)$/.test(tag)) return;
    if (e.key === 'ArrowRight') location.href = PAGES[0].file;
  });
  document.body.insertBefore(top, document.body.firstChild);
  if (idx >= 0) {
    const p = PAGES[idx], main = document.querySelector('main'), text = main.querySelector('.text') || main;
    const bar = document.createElement('div'); bar.className = 'progress';
    bar.innerHTML = '<span style="width:' + (100 * (idx + 1) / total).toFixed(1) + '%"></span>';
    top.after(bar);
    const part = document.createElement('div'); part.className = 'part';
    part.innerHTML = '<span class="n">' + p.sec + '</span>' + SECTIONS[p.sec];
    text.insertBefore(part, text.firstChild);
    let n = 0; for (let i = 0; i <= idx; i++) if (!PAGES[i].nofig) n++;          // figures are numbered through all pages
    for (const el of main.querySelectorAll('.fignum')) el.textContent = 'Fig. ' + n;
    const on = document.createElement('p'); on.className = 'onward';
    on.innerHTML = '<span class="lead">Next:</span><a rel="next" href="' + next.file + '">' + next.title + ' \u2192</a>';
    text.appendChild(on);
    document.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (/^(INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY)$/.test(tag)) return;
      if (e.key === 'ArrowRight') location.href = next.file;
      if (e.key === 'ArrowLeft') location.href = prev.file;
    });
  }
  const foot = document.createElement('footer'); foot.className = 'site';
  foot.innerHTML = 'Everything on these pages is calculated in your browser; nothing is loaded from other servers. ' +
    '<a href="checks.html">How the calculations were checked</a>.' + (idx >= 0 || start ? ' The arrow keys ← and → turn the pages.' : '') +
    '<span class="legal">© 2026 Shadan Ghassemi, <a href="legal.html">CC BY-NC 4.0</a> · <a href="about.html">About these pages</a> · ' +
    '<a href="legal.html">Legal notice (Impressum)</a> · <a href="privacy.html">Privacy</a></span>';
  document.body.appendChild(foot);
}

window.NMR = { PI, TWO_PI, COL, FONT, FAM, FS, KB, HP, RGAS, DG_DMF, DMF_PPM, DMF_DNU_60, PAGES, PLANNED, SECTIONS, SITE_TITLE,
               $, sig, sigHtml, sup, fixed, fmtTime, ticks, fmtTick, mulberry32, eyringParts, kEyring,
               params, exactSignal, exactSpectrum, lineInfo, trajectory, traceFromJumps, phaseAt, ensemble,
               decaySpectrum, decaySum, Plot, arrow, fitCanvas, segmented, nextFrame, reducedMotion };
chrome();
})();
