/* Checks of the calculations used on the pages, each against an independent reference. */
(function () {
'use strict';
const { PI, TWO_PI, sig, fixed, mulberry32, kEyring, eyringParts, params, exactSignal, exactSpectrum, lineInfo, trajectory,
        decaySpectrum, decaySum, DMF_DNU_60, DG_DMF, RGAS, KB, HP } = NMR;

// direct numerical solution (Runge-Kutta) of the two coupled equations for the contributions of the two sites
function rk(k, dnu, w0, tEnd, h) {
  const a = PI * dnu, R = PI * w0;
  let y = [0.5, 0, 0.5, 0];                         // Re A, Im A, Re B, Im B
  const f = v => [-(k + R) * v[0] - a * v[1] + k * v[2], a * v[0] - (k + R) * v[1] + k * v[3],
                  -(k + R) * v[2] + a * v[3] + k * v[0], -a * v[2] - (k + R) * v[3] + k * v[1]];
  const n = Math.round(tEnd / h);
  for (let i = 0; i < n; i++) {
    const k1 = f(y), k2 = f(y.map((v, q) => v + h / 2 * k1[q])), k3 = f(y.map((v, q) => v + h / 2 * k2[q])), k4 = f(y.map((v, q) => v + h * k3[q]));
    y = y.map((v, q) => v + h / 6 * (k1[q] + 2 * k2[q] + 2 * k3[q] + k4[q]));
  }
  return y[0] + y[2];
}
// signal of N nuclei that follow the two rules, sampled at M times up to tEnd; compared with the exact signal
function nucleiAgainstExact(k, dnu, tEnd, M, N, seed) {
  const rng = mulberry32(seed), a = PI * dnu, sumC = new Float64Array(M), sumC2 = new Float64Array(M), dt = tEnd / (M - 1);
  for (let n = 0; n < N; n++) {
    const tr = trajectory(k, tEnd, rng); let s = tr.s0, t = 0, phi = 0, q = 0;
    for (let j = 0; j < M; j++) {
      const tj = j * dt;
      while (q < tr.t.length && tr.t[q] <= tj) { phi += s * a * (tr.t[q] - t); t = tr.t[q]; s = -s; q++; }
      const c = Math.cos(phi + s * a * (tj - t)); sumC[j] += c; sumC2[j] += c * c;
    }
  }
  const p = params(k, dnu, 0); let d2 = 0, v = 0;
  for (let j = 0; j < M; j++) { const m = sumC[j] / N, diff = m - exactSignal(j * dt, p); d2 += diff * diff; v += (sumC2[j] / N - m * m) / N; }
  return { rms: Math.sqrt(d2 / M), expected: Math.sqrt(v / M) };
}

NMR.runChecks = function () {
  const out = [];
  // 1. Eyring equation against values calculated separately (Python)
  const tab = [[25, 0.0025], [60, 0.11], [80, 0.73], [100, 3.9], [110, 8.3], [120, 17], [130, 34], [140, 66], [150, 124], [160, 227]];
  let w = 0; for (const [T, kTab] of tab) w = Math.max(w, Math.abs(kEyring(T) / kTab - 1));
  out.push(['Rate constants of DMF from the Eyring equation at ten temperatures against values calculated separately with a Python script (rounded to two or three figures)',
            'largest relative difference ' + fixed(100 * w, 1) + '%; k(25 °C) = ' + sig(kEyring(25), 3) + ' s⁻¹, k(150 °C) = ' + sig(kEyring(150), 4) + ' s⁻¹',
            'a few per cent at most, from the rounding of the reference values']);
  const e = eyringParts(25, 65e3);
  out.push(['Self-test on the Eyring equation: ΔG‡ = 65 kJ/mol at 25 °C', 'k = ' + sig(e.k, 3) + ' s⁻¹, τ = ' + sig(1000 / e.k, 3) + ' ms', '25 s⁻¹ and 39 ms']);

  // 2. exact signal of the model against a direct numerical solution
  w = 0;
  for (const [k, dnu, w0] of [[1, 10, 0], [22.2, 10, 0], [31.4159, 10, 0.3], [40, 10, 0], [1000, 10, 0], [124.4, 91.2, 0.3]]) {
    const p = params(k, dnu, w0), T = 6 / p.rate;
    for (const frac of [0.05, 0.2, 0.5]) { const t = frac * T; w = Math.max(w, Math.abs(exactSignal(t, p) - rk(k, dnu, w0, t, t / 40000))); }
  }
  out.push(['Formula for the signal of the model against a step-by-step numerical solution of its two coupled equations (six sets of values, three times each)',
            'largest difference ' + sig(w, 2), 'below 10⁻⁹ (the signal starts at 1)']);

  // 3. line shape against the closed formula
  w = 0;
  for (const [k, dnu] of [[1, 10], [22.2, 10], [200, 10]]) {
    const p = params(k, dnu, 0);
    for (const nu of [0, 1.3, 4.9, 5, 7.7]) {
      const ch = 2 * k * dnu * dnu / (PI * PI * Math.pow(dnu * dnu - 4 * nu * nu, 2) + 16 * k * k * nu * nu);
      w = Math.max(w, Math.abs(exactSpectrum(nu, p) / ch - 1));
    }
  }
  out.push(['Line shape used for the spectra against the closed formula I(ν) = 2kΔν² / [π²(Δν² − 4ν²)² + 16k²ν²]',
            'largest relative difference ' + sig(w, 2), 'below 10⁻¹²']);

  // 4. the spectra of DMF on heating
  const kc = PI * DMF_DNU_60 / Math.SQRT2;
  let lo = 300, hi = 500;                             // temperature (K) at which k = kc, by bisection
  for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (KB * m / HP * Math.exp(-DG_DMF / (RGAS * m)) < kc) lo = m; else hi = m; }
  let Tflat = null;
  for (let T = 100; T <= 140 && Tflat === null; T += 0.1) if (lineInfo(params(kEyring(T), DMF_DNU_60, 0.3)).fm === 0) Tflat = T;
  out.push(['Spectra of DMF on heating: temperature at which the two maxima merge',
            'model without natural line width: k = πΔν/√2 = ' + sig(kc, 3) + ' s⁻¹ is reached at ' + fixed(lo - 273.15, 1) + ' °C; with the 0.3 Hz line width of the figure the maxima merge at ' + fixed(Tflat, 1) + ' °C',
            '‘near 120 °C’ in the text']);
  const li100 = lineInfo(params(kEyring(100), DMF_DNU_60, 0.3));
  out.push(['Spectra of DMF on heating: width of each line at 100 °C', sig(li100.width, 3) + ' Hz; from k/π plus 0.3 Hz: ' + sig(kEyring(100) / PI + 0.3, 3) + ' Hz',
            'close to one another; the limiting law k/π holds for slow exchange']);

  // 5. residence times
  const rng = mulberry32(3), N = 200000; let sum = 0, nTau = 0; const first = new Float64Array(N);
  for (let i = 0; i < N; i++) { first[i] = -Math.log(1 - rng()); sum += first[i]; if (first[i] > 1) nTau++; }
  w = 0;
  for (let j = 0; j <= 24; j++) { const t = j * 0.25; let n = 0; for (let i = 0; i < N; i++) if (first[i] > t) n++; w = Math.max(w, Math.abs(n / N - Math.exp(-t))); }
  out.push(['Residence times: 200 000 random residence times for k = 1 s⁻¹ against the exponential law',
            'mean stay ' + fixed(sum / N, 4) + ' s; fraction longer than τ ' + fixed(nTau / N, 4) + '; largest difference from e^(−kt) ' + fixed(w, 4),
            'mean 1 s; e⁻¹ = 0.3679; differences of the order of 0.001 (scatter of 200 000 groups)']);

  // 6. the sum of the products against the formula
  w = 0;
  for (const T2 of [1, 0.5, 0.3, 0.1]) {
    const top = decaySpectrum(5, 5, T2);
    for (const f of [0, 3, 4.5, 5, 5.5, 6, 10]) w = Math.max(w, Math.abs(decaySum(f, 5, T2, 0.0005, Math.max(3, 12 * T2)) - decaySpectrum(f, 5, T2)) / top);
  }
  out.push(['From the signal to the spectrum: the integral evaluated as a sum in steps of 0.5 ms against the exact integral (four decay times, seven test frequencies)',
            'largest difference, relative to the height of the line: ' + sig(w, 2), 'below 0.001']);
  const widths = [1, 0.5, 0.25, 0.1].map(T2 => {
    const S = f => decaySpectrum(f, 5, T2), half = S(5) / 2; let a = 5, b = 9, c = 5, d = 1;
    for (let i = 0; i < 60; i++) { const m = 0.5 * (a + b); if (S(m) > half) a = m; else b = m; }
    for (let i = 0; i < 60; i++) { const m = 0.5 * (c + d); if (S(m) > half) c = m; else d = m; }
    return a - c;
  });
  out.push(['Width of a line: width at half height of the calculated line for T₂ = 1 s, 0.5 s, 0.25 s and 0.1 s',
            widths.map(w => fixed(w, 3) + ' Hz').join(', '),
            '1/(πT₂) = 0.318, 0.637, 1.273 and 3.183 Hz; the three values offered on the page agree to better than 1%, the broadest line comes out about 3% wider because its mirror image at −5 Hz overlaps with it']);

  // 7. nuclei that follow the two rules against the exact signal
  const sims = [[1, 3, 300, 10000], [22.2, 0.4, 200, 10000], [1000, 3, 300, 2000]].map(([k, tEnd, M, n]) => {
    let rms = 0, ex = 0; const runs = 6;
    for (let s = 0; s < runs; s++) { const r = nucleiAgainstExact(k, 10, tEnd, M, n, 11 + s); rms += r.rms / runs; ex += r.expected / runs; }
    return 'k = ' + k + ' s⁻¹, ' + n + ' nuclei: ' + fixed(rms, 4) + ' (expected from the scatter ' + fixed(ex, 4) + ')';
  });
  out.push(['Model: average of cos φ over nuclei that follow the two rules against the formula for the signal, Δν = 10 Hz (root-mean-square difference, mean of six runs)',
            sims.join('; '), 'each difference about as large as the scatter expected for that number of nuclei']);
  out.push(['Slow or fast: angle 2πΔν τ for k = 1, 22.2 and 1000 s⁻¹ and Δν = 10 Hz', [1, 22.2, 1000].map(k => sig(TWO_PI * 10 / k, 2) + ' rad').join(', '), '63, 2.8 and 0.063 rad']);

  // ------------------------------------------------------------------ sections 5 to 10
  const A10 = PI * 10;
  const tempFor = k => { let a = 0, b = 400; for (let i = 0; i < 60; i++) { const m = 0.5 * (a + b); if (kEyring(m) < k) a = m; else b = m; } return 0.5 * (a + b); };
  const merge = (dnu, w0) => { let a = 0.5 * dnu, b = 4 * dnu; for (let i = 0; i < 50; i++) { const m = 0.5 * (a + b); if (lineInfo(params(m, dnu, w0)).fm > 0) a = m; else b = m; } return 0.5 * (a + b); };

  // 8. slow exchange
  {
    const p = params(1, 10, 0); let d = 0;
    for (let i = 0; i <= 5000; i++) { const t = i * 0.001; d = Math.max(d, Math.abs(Math.exp(-t) * Math.cos(A10 * t) - exactSignal(t, p))); }
    const E = NMR.ensemble(1, 10, 3, 300, 10000, 1, 21); let r2 = 0, ds = 0;
    for (let j = 0; j <= 300; j++) { const t = j * E.dt; r2 += Math.pow(E.s[j] - Math.exp(-t) * Math.cos(A10 * t), 2); ds = Math.max(ds, Math.abs(E.surv[j] - Math.exp(-t))); }
    out.push(['Slow exchange, k = 1 s⁻¹, Δν = 10 Hz: the signal e^(−kt) cos(πΔν t) against the exact signal and against 10 000 simulated nuclei; fraction of these nuclei that have not exchanged against e^(−kt)',
              'largest difference from the exact signal ' + fixed(d, 3) + '; root-mean-square difference from the simulation ' + fixed(Math.sqrt(r2 / 301), 4) + '; fraction not exchanged: largest difference ' + fixed(ds, 4),
              'k/(πΔν) = 0.032 for the first; of the order of 0.01 for the other two (scatter of 10 000 nuclei)']);
    const res = [1, 3].map(k => 'k = ' + k + ' s⁻¹: ' + fixed(lineInfo(params(k, 10, 0)).width, 3) + ' Hz (k/π = ' + fixed(k / PI, 3) + ' Hz)');
    const k100 = kEyring(100);
    res.push('DMF at 100 °C: ' + fixed(lineInfo(params(k100, DMF_DNU_60, 0)).width, 2) + ' Hz (k/π = ' + fixed(k100 / PI, 2) + ' Hz)');
    out.push(['Slow exchange: width of each line of the exact line shape against k/π', res.join('; '),
              'agreement to about 1% for Δν = 10 Hz and to about 2% for DMF at 100 °C, where 2πΔν τ is 15 rad']);
  }

  // 9. fast exchange
  {
    const rng2 = mulberry32(7), NP = 200000, tau = 0.001; let s2 = 0;
    for (let i = 0; i < NP; i++) { const d = -tau * Math.log(1 - rng2()) + tau * Math.log(1 - rng2()); s2 += d * d; }
    const E = NMR.ensemble(1000, 10, 1, 100, 5000, 1, 22); let rel = 0;
    for (let j = 20; j <= 100; j += 20) rel = Math.max(rel, Math.abs(E.msq[j] / (A10 * A10 * tau * j * E.dt) - 1));
    out.push(['Fast exchange, k = 1000 s⁻¹: mean square of the difference between two stays (200 000 pairs); mean square phase of 5000 simulated nuclei against (πΔν)²τt at five times up to 1 s',
              '⟨d²⟩ = ' + fixed(s2 / NP * 1e6, 3) + ' ms²; mean square phase: largest relative difference ' + fixed(100 * rel, 1) + '%',
              '2τ² = 2 ms²; a few per cent (scatter of 5000 nuclei)']);
    const dev = [1000, 200].map(k => {
      const p = params(k, 10, 0), R = A10 * A10 / (2 * k); let d = 0;
      for (let i = 0; i <= 4000; i++) { const t = i * 5 / R / 4000; d = Math.max(d, Math.abs(Math.exp(-R * t) - exactSignal(t, p))); }
      return 'k = ' + k + ' s⁻¹: ' + sig(d, 2);
    });
    out.push(['Fast exchange: the signal exp[−(πΔν)²τt/2] against the exact signal, Δν = 10 Hz (largest difference)', dev.join('; '),
              'about (πΔν/2k)², that is, 0.00025 and 0.006']);
    const wf = [[1000, 10, 'k = 1000 s⁻¹'], [200, 10, 'k = 200 s⁻¹'], [kEyring(150), DMF_DNU_60, 'DMF at 150 °C'], [kEyring(160), DMF_DNU_60, 'DMF at 160 °C']].map(([k, dnu, name]) =>
      name + ': ' + sig(lineInfo(params(k, dnu, 0)).width, 3) + ' Hz (formula ' + sig(PI * dnu * dnu / (2 * k), 3) + ' Hz)');
    out.push(['Fast exchange: width of the line of the exact line shape against πΔν²/(2k)', wf.join('; '), 'agreement to better than 2%']);
  }

  // 10. coalescence
  {
    const KC = A10 / Math.SQRT2; let d = 0;
    for (let k = 2; k <= 22; k += 2) d = Math.max(d, Math.abs(lineInfo(params(k, 10, 0)).fm - 0.5 * Math.sqrt(100 - 2 * k * k / (PI * PI))));
    out.push(['Coalescence, Δν = 10 Hz: positions of the maxima from the formula against maxima located numerically (k = 2 to 22 s⁻¹); rate constant at which the located maxima merge; width of the line at k = πΔν/√2',
              'largest difference ' + sig(d, 1) + ' Hz; the maxima merge at k = ' + fixed(merge(10, 0), 2) + ' s⁻¹; width ' + fixed(lineInfo(params(KC, 10, 0)).width, 3) + ' Hz; angle 2πΔν/k = ' + fixed(TWO_PI * 10 / KC, 4) + ' rad',
              'differences below 10⁻⁵ Hz; πΔν/√2 = ' + fixed(KC, 2) + ' s⁻¹; width 10 Hz; 2√2 = 2.8284 rad']);
    const k = 22.2, E = NMR.ensemble(k, 10, 0.2, 100, 20000, 1, 23), h = E.dt / 40; let y = [0.5, 0, 0.5, 0], r2 = 0;
    const f = v => [-k * v[0] - A10 * v[1] + k * v[2], A10 * v[0] - k * v[1] + k * v[3], -k * v[2] + A10 * v[3] + k * v[0], -A10 * v[2] - k * v[3] + k * v[1]];
    for (let j = 1; j <= 100; j++) {
      for (let i = 0; i < 40; i++) {
        const k1 = f(y), k2 = f(y.map((v, q) => v + h / 2 * k1[q])), k3 = f(y.map((v, q) => v + h / 2 * k2[q])), k4 = f(y.map((v, q) => v + h * k3[q]));
        y = y.map((v, q) => v + h / 6 * (k1[q] + 2 * k2[q] + 2 * k3[q] + k4[q]));
      }
      r2 += Math.pow(E.aRe[j] - y[0], 2) + Math.pow(E.aIm[j] - y[1], 2);
    }
    out.push(['The equations for the two sites (k = 22.2 s⁻¹, Δν = 10 Hz): their step-by-step solution for a(t) against the sums over 20 000 simulated nuclei',
              'root-mean-square difference ' + fixed(Math.sqrt(r2 / 200), 4), 'about 0.003 (scatter of 20 000 nuclei)']);
    const T = 119 + 273.15, kc91 = PI * DMF_DNU_60 / Math.SQRT2;
    out.push(['Worked example: ΔG‡ of DMF from the coalescence temperature of 119 °C and Δν = 9.1 Hz',
              'k_c = ' + fixed(kc91, 1) + ' s⁻¹; ΔG‡ = ' + fixed(RGAS * T * Math.log(KB * T / (HP * kc91)) / 1000, 1) + ' kJ/mol', '20.2 s⁻¹ and 87.1 kJ/mol']);
    out.push(['Natural line width: rate constant at which the maxima merge for Δν = 10 Hz and a natural line width of 0, 0.3 and 3 Hz; lowering of the merging temperature of DMF (Δν = 9.1 Hz) by a natural line width of 0.3 Hz',
              [0, 0.3, 3].map(w0 => fixed(merge(10, w0), 1) + ' s⁻¹').join(', ') + '; ' + fixed(tempFor(merge(9.1, 0)) - tempFor(merge(9.1, 0.3)), 2) + ' degrees',
              '22.2, 21.9 and 18.6 s⁻¹; 0.25 degrees (calculated separately from the transform of the signal)']);
  }

  // 11. the NMR time scale
  {
    const rows = [NMR.DMF_PPM * 60, NMR.DMF_PPM * 400, NMR.DMF_PPM * 600, 5 * 150.9].map(dnu => {
      const kc = PI * dnu / Math.SQRT2;
      return sig(dnu, 3) + ' Hz: ' + (1000 / (TWO_PI * dnu)).toPrecision(2) + ' ms, ' + sig(kc, kc < 100 ? 2 : 3) + ' s⁻¹, ' + (1000 / kc).toPrecision(2) + ' ms, ' + fixed(tempFor(kc), 0) + ' °C';
    });
    out.push(['The NMR time scale in four experiments on DMF: 1/(2πΔν), k at coalescence, τ at coalescence and the coalescence temperature', rows.join('; '),
              'calculated separately with a Python script: 17 ms, 20 s⁻¹, 49 ms, 122 °C; 2.6 ms, 135 s⁻¹, 7.4 ms, 151 °C; 1.7 ms, 203 s⁻¹, 4.9 ms, 158 °C; 0.21 ms, 1680 s⁻¹, 0.60 ms, 197 °C']);
    const k150 = kEyring(150);
    out.push(['DMF at 150 °C in three experiments: residence time divided by the time scale, and number of maxima of the spectrum (natural line width 0.3 Hz)',
              [9.12, 91.2, 754.5].map(dnu => sig(TWO_PI * dnu / k150, 2) + ' (' + (lineInfo(params(k150, dnu, 0.3)).fm > 0 ? 'two maxima' : 'one maximum') + ')').join('; '),
              '0.46 (one maximum), 4.6 (two), 38 (two)']);
  }

  // 12. uncertainty relation
  {
    const hbar = HP / TWO_PI, p = params(1000, 10, 0);
    out.push(['Uncertainty relation: δE for τ = 1 s; for k = 1000 s⁻¹ and Δν = 10 Hz the width that the residence time would give, the width of the line of the model and the time constant of its signal',
              'δE = ' + sig(hbar, 3) + ' J = ' + sig(hbar * 6.02214076e23, 2) + ' J/mol; 1/(πτ) = ' + sig(1000 / PI, 3) + ' Hz; width ' + sig(lineInfo(p).width, 3) + ' Hz; T₂ = ' + sig(1 / p.rate, 3) + ' s',
              '1.05 × 10⁻³⁴ J, 6.4 × 10⁻¹¹ J/mol, 318 Hz, 0.157 Hz, 2/[(πΔν)²τ] = 2.03 s (2 s in the text)']);
    const res = [0.04, 0.3].map(wd => {
      const sg = wd / (2 * Math.sqrt(Math.LN2));
      const P = fr => { let re = 0; for (let i = -3000; i <= 3000; i++) { const t = i * sg / 500; re += Math.exp(-0.5 * t * t / (sg * sg)) * Math.cos(TWO_PI * fr * t); } return re * re; };
      const half = P(0) / 2; let a = 0, b = 5 / wd;
      for (let i = 0; i < 40; i++) { const m = 0.5 * (a + b); if (P(m) > half) a = m; else b = m; }
      return fixed(wd * 1000, 0) + ' ms: ' + sig(2 * a, 3) + ' Hz';
    });
    out.push(['Moving window: width at half height of the frequency response of the window, summed numerically', res.join('; '), '2 ln 2/(πw) = 11.0 Hz and 1.47 Hz']);
  }

  // 13. questions and self-tests
  {
    const T = 298.15, k150 = kEyring(150);
    out.push(['Answers to the questions: 1, Gibbs energy of activation; 3, widths from the exact line shape and rate constant at coalescence; 5, spectrometer frequency; 6, width at 150 °C and 60 MHz from the exact line shape',
              '1: ' + fixed(RGAS * T * Math.log(KB * T / (HP * 5e4)) / 1000, 1) + ' kJ/mol; 3: ' + fixed(lineInfo(params(5, 40, 0)).width, 2) + ' Hz, ' + fixed(PI * 40 / Math.SQRT2, 1) + ' s⁻¹, ' +
              fixed(lineInfo(params(2000, 40, 0)).width, 3) + ' Hz; 5: ' + fixed(124 * Math.SQRT2 / PI / 0.152, 0) + ' MHz; 6: ' + fixed(lineInfo(params(k150, DMF_DNU_60, 0)).width, 2) + ' Hz',
              '46.2 kJ/mol; 1.6 Hz, 89 s⁻¹, 1.26 Hz; 367 MHz; 1.05 Hz from the formula for fast exchange']);
    const rng3 = mulberry32(31), N8 = 4000, M = 200; let worst = 0;
    for (const [k, tEnd] of [[1, 3], [22, 0.3], [200, 0.05]]) {
      const sum = new Float64Array(M + 1);
      for (let n = 0; n < N8; n++) {
        let site = rng3() < 0.5 ? 1 : -1, t = 0, phi = 0, next = -Math.log(1 - rng3()) / k;
        for (let j = 0; j <= M; j++) {
          const tj = j * tEnd / M;
          while (next <= tj) { t = next; site = -site; phi = TWO_PI * rng3(); next += -Math.log(1 - rng3()) / k; }
          sum[j] += Math.cos(phi + site * A10 * (tj - t));
        }
      }
      for (let j = 0; j <= M; j++) { const tj = j * tEnd / M; worst = Math.max(worst, Math.abs(sum[j] / N8 - Math.exp(-k * tj) * Math.cos(A10 * tj))); }
    }
    out.push(['Question 8: signal of 4000 nuclei whose phase is replaced by a random angle at every exchange, against e^(−kt) cos(πΔν t), for k = 1, 22 and 200 s⁻¹',
              'largest difference ' + fixed(worst, 3), 'a few hundredths (scatter of 4000 nuclei)']);
    const k80 = kEyring(80);
    out.push(['Self-tests of sections 5 to 8',
              'section 5: k(80 °C) = ' + sig(k80, 2) + ' s⁻¹, k/π = ' + sig(k80 / PI, 2) + ' Hz, angle ' + sig(TWO_PI * DMF_DNU_60 / k80, 2) + ' rad; section 6: ' + fixed(PI * 100 / (2 * 0.5), 0) +
              ' s⁻¹; section 7: ' + fixed(2.22 * 91, 0) + ' s⁻¹, which DMF reaches at ' + fixed(tempFor(2.22 * 91), 0) + ' °C; section 8: ' + sig(1000 / (TWO_PI * 30), 2) + ' ms, ' + fixed(2.22 * 30, 0) + ' s⁻¹',
              '0.73 s⁻¹, 0.23 Hz, 78 rad; 314 s⁻¹; 202 s⁻¹, 158 °C; 5.3 ms, 67 s⁻¹']);
  }
  return out;
};

const rows = document.getElementById('rows');
if (rows) setTimeout(() => {
  const res = NMR.runChecks();
  rows.innerHTML = res.map(r => '<tr><td>' + r[0] + '</td><td class="num" style="white-space:normal">' + r[1] + '</td><td>' + r[2] + '</td></tr>').join('');
}, 50);
})();
