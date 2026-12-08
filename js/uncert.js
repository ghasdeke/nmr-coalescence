/* Lifetimes, line widths and the energy-time uncertainty relation. A page has one of
   <canvas id="cLevels"> and <canvas id="cLevLine">: two energy levels of which the upper one is blurred by dE = hbar/tau,
                        and the line that belongs to them, with dnu = dE/h marked; buttons #segTau (lifetime in s);
   <div id="calcU">:    the calculation dnu = 1/(2 pi tau), dE = h dnu, dE * tau = hbar for slow exchange; slider #sK;
   <canvas id="cSigU"> and <canvas id="cLineU">: a signal that decays with the time constant tau and its line, whose
                        frequency axis is also given in units of energy; buttons #segTau;
   <canvas id="cWin">:  the frequencies found for one nucleus when its contribution exp(i phi) is analysed within a window
                        that is moved along the time axis (Gaussian window; its length is the full width at half height
                        of its square). Buttons #segK (rate constant), #segW (window in ms), #bNew. Separation 10 Hz. */
(function () {
'use strict';
const { $, PI, TWO_PI, COL, FONT, FAM, FS, HP, sig, sigHtml, fixed, fmtTime, mulberry32, trajectory, Plot, arrow, fitCanvas, segmented } = NMR;
const HBAR = HP / TWO_PI, NA = 6.02214076e23;

// ---------------------------------------------------------------- two levels and their line
if ($('cLevels')) {
  const cv = $('cLevels'), P = new Plot('cLevLine', { l: 16, r: 16, t: 14, b: 60 });
  const st = { tau: 1 };
  const drawLevels = () => {
    const { c, W, H } = fitCanvas(cv);
    const x1 = 56, x2 = W - 64, yLow = H - 56, yUp = 70, thick = Math.min(60, 22 / st.tau);       // not to scale
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    arrow(c, 26, H - 30, 26, 24, COL.axis, 1.4);                                                   // the energy axis
    c.save(); c.translate(13, H / 2); c.rotate(-PI / 2); c.font = FONT; c.fillStyle = COL.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('energy', 0, 0); c.restore();
    const gr = c.createLinearGradient(0, yUp - thick, 0, yUp + thick);
    gr.addColorStop(0, 'rgba(18,68,184,0)'); gr.addColorStop(0.5, 'rgba(18,68,184,0.85)'); gr.addColorStop(1, 'rgba(18,68,184,0)');
    c.fillStyle = gr; c.fillRect(x1, yUp - thick, x2 - x1, 2 * thick);
    c.strokeStyle = COL.ink; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x1, yLow); c.lineTo(x2, yLow); c.stroke();
    const xm = (x1 + x2) / 2;
    arrow(c, xm, (yLow + yUp) / 2, xm, yUp + thick / 2 + 6, COL.ink, 1.5); arrow(c, xm, (yLow + yUp) / 2, xm, yLow - 4, COL.ink, 1.5);
    c.font = FONT; c.fillStyle = COL.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('hν', xm + 10, (yLow + yUp) / 2);
    const xb = x2 + 10, h = thick / 2;                                                             // bracket for dE
    c.lineWidth = 1.4; c.beginPath(); c.moveTo(xb, yUp - h); c.lineTo(xb + 6, yUp - h); c.lineTo(xb + 6, yUp + h); c.lineTo(xb, yUp + h); c.stroke();
    c.fillText('δE', xb + 13, yUp);
  };
  const drawLine = () => {
    const hw = 1 / (TWO_PI * st.tau), g = P.g, F = 1.3;
    P.scale(-F, F, -0.04, 1.16);
    P.axes('frequency from the centre of the line (Hz)', '', { noY: true, xTicks: [-1, 0, 1].map(v => ({ v, label: String(v).replace('-', '−') })) });
    P.line(801, i => -F + 2 * F * i / 800, i => { const f = -F + 2 * F * i / 800; return hw * hw / (hw * hw + f * f); }, COL.A, 3);
    const y = P.Y(0.5), xa = P.X(0), xb = P.X(hw);
    g.save(); g.strokeStyle = COL.ink; g.setLineDash([5, 4]); g.lineWidth = 1.3; g.beginPath(); g.moveTo(xa + 0.5, P.Y(1)); g.lineTo(xa + 0.5, P.Y(0)); g.stroke(); g.restore();
    if (xb - xa > 26) { const xm = (xa + xb) / 2; arrow(g, xm, y, xa + 1, y, COL.ink, 1.5); arrow(g, xm, y, xb, y, COL.ink, 1.5); }
    else { g.strokeStyle = COL.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xa, y); g.lineTo(xb, y); g.stroke(); }
    g.font = FONT; g.fillStyle = COL.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('δν', xb + 9, y);
    P.present();
  };
  const draw = () => {
    drawLevels(); drawLine();
    $('rLev').innerHTML = 'Lifetime τ = ' + fmtTime(st.tau, 2) + ': δ<i>E</i> = ħ/τ = ' + sigHtml(HBAR / st.tau, 3) + ' J, and δν = δ<i>E</i>/<i>h</i> = ' + sig(1 / (TWO_PI * st.tau), 2) + ' Hz.';
  };
  segmented('segTau', v => { st.tau = Number(v); draw(); });
  P.onDraw = draw;
  if (window.ResizeObserver) new ResizeObserver(drawLevels).observe(cv);
  draw();
}

// ---------------------------------------------------------------- the duration of a signal and the width of its line
if ($('cSigU')) {
  const PS = new Plot('cSigU', { l: 54, r: 14, t: 14, b: 60 }), PL = new Plot('cLineU', { l: 16, r: 16, t: 66, b: 60 });
  const st = { tau: 1 }, TMAX = 4, F = 1.3, UNIT = 1e-34 / HP, SMALL = Math.round(FS * 0.72) + 'px ' + FAM;   // UNIT: 1e-34 J in Hz
  const draw = () => {
    const tau = st.tau, hw = 1 / (TWO_PI * tau);
    PS.scale(0, TMAX, 0, 1.08);
    PS.axes('time (s)', '', { yTicks: [0, 0.5, 1].map(v => ({ v, label: String(v) })) });
    PS.vdash(tau, COL.ink, 0, Math.exp(-1));
    PS.line(401, i => TMAX * i / 400, i => Math.exp(-TMAX * i / 400 / tau), COL.A, 3);
    PS.g.font = FONT; PS.g.fillStyle = COL.ink; PS.g.textAlign = 'left'; PS.g.textBaseline = 'middle'; PS.g.fillText('τ', PS.X(tau) + 7, PS.Y(0.07));
    PS.present();

    let g = PL.g;
    PL.scale(-F, F, -0.04, 1.16);
    PL.axes('frequency (Hz)', '', { noY: true, xTicks: [-1, 0, 1].map(v => ({ v, label: String(v).replace('-', '−') })) });
    PL.line(801, i => -F + 2 * F * i / 800, i => { const f = -F + 2 * F * i / 800; return hw * hw / (hw * hw + f * f); }, COL.A, 3);
    // the second axis at the top: the same differences in frequency as differences in energy
    const yt = PL.m.t - 8;
    g.strokeStyle = COL.axis; g.lineWidth = 1.3; g.beginPath(); g.moveTo(PL.m.l, yt); g.lineTo(PL.W - PL.m.r, yt);
    for (const v of [-8, -4, 0, 4, 8]) { const x = PL.X(v * UNIT); g.moveTo(x, yt); g.lineTo(x, yt - 6); }
    g.stroke();
    g.font = FONT; g.fillStyle = COL.ink; g.textAlign = 'center'; g.textBaseline = 'bottom';
    for (const v of [-8, -4, 0, 4, 8]) g.fillText(String(v).replace('-', '−'), PL.X(v * UNIT), yt - 9);
    const a = 'energy (10', e = '−34', b = ' J)';
    g.font = FONT; const wa = g.measureText(a).width, wb = g.measureText(b).width; g.font = SMALL; const we = g.measureText(e).width;
    const x0 = PL.m.l + PL.pw / 2 - (wa + we + wb) / 2;
    g.textAlign = 'left'; g.textBaseline = 'top';
    g.font = FONT; g.fillText(a, x0, 6); g.fillText(b, x0 + wa + we, 6); g.font = SMALL; g.fillText(e, x0 + wa, 3); g.font = FONT;
    // half of the width at half height
    const y = PL.Y(0.5), xa = PL.X(0), xb = PL.X(hw);
    g.save(); g.strokeStyle = COL.ink; g.setLineDash([5, 4]); g.lineWidth = 1.3; g.beginPath(); g.moveTo(xa + 0.5, PL.Y(1)); g.lineTo(xa + 0.5, PL.Y(0)); g.stroke(); g.restore();
    if (xb - xa > 26) { const xm = (xa + xb) / 2; arrow(g, xm, y, xa + 1, y, COL.ink, 1.5); arrow(g, xm, y, xb, y, COL.ink, 1.5); }
    else { g.strokeStyle = COL.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xa, y); g.lineTo(xb, y); g.stroke(); }
    g.fillStyle = COL.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('δν, δE', xb + 9, y);
    PL.present();
    $('rSigU').innerHTML = 'The signal lasts for τ = ' + fmtTime(tau, 2) + '. Its line is 1/(πτ) = ' + sig(2 * hw, 2) + ' Hz wide; δν = ' + sig(hw, 2) +
      ' Hz, which in units of energy is δ<i>E</i> = ' + sigHtml(HP * hw, 3) + ' J.';
  };
  segmented('segTau', v => { st.tau = Number(v); draw(); });
  PS.onDraw = draw; PL.onDraw = draw;
  draw();
}

// ---------------------------------------------------------------- the calculation for slow exchange
if ($('calcU')) {
  const KMIN = 0.1, KMAX = 5;
  const row = r => r ? '<span class="l">' + r[0] + '</span><span class="r">' + r[1] + '</span>' : '<span class="rule"></span>';
  const show = k => {
    const tau = 1 / k, dnu = 1 / (TWO_PI * tau), dE = HP * dnu;
    $('vK').innerHTML = sig(k, 2) + ' s<sup>−1</sup>';
    $('calcU').innerHTML = [
      ['mean residence time τ = 1/<i>k</i>', fmtTime(tau, 2)],
      ['width of each line, 1/(πτ)', sig(2 * dnu, 2) + ' Hz'],
      ['half of this width, δν = 1/(2πτ)', sig(dnu, 2) + ' Hz'],
      ['δ<i>E</i> = <i>h</i>&thinsp;δν', sigHtml(dE, 3) + ' J'],
      ['the same for one mole', sigHtml(dE * NA, 2) + ' J mol<sup>−1</sup>'],
      null,
      ['δ<i>E</i> × τ', sigHtml(dE * tau, 4) + ' J s'],
      ['ħ = <i>h</i>/2π', sigHtml(HBAR, 4) + ' J s']
    ].map(row).join('');
  };
  const fromSlider = v => Number((KMIN * Math.pow(KMAX / KMIN, v / 1000)).toPrecision(2));
  $('sK').min = 0; $('sK').max = 1000; $('sK').step = 1; $('sK').value = Math.round(1000 * Math.log(1 / KMIN) / Math.log(KMAX / KMIN));
  $('sK').addEventListener('input', e => show(fromSlider(Number(e.target.value))));
  show(1);
}

// ---------------------------------------------------------------- one nucleus analysed within a moving window
if ($('cWin')) {
  const DNU = 10, A = PI * DNU, TSHOW = 4, PAD = 0.8, DT = 0.002, FMAX = 15, NF = 121, NC = 200;
  const NT = Math.round((TSHOW + 2 * PAD) / DT);                      // samples of the contribution, from -PAD to TSHOW + PAD
  const P = new Plot('cWin', { l: 70, r: 20, t: 40, b: 60 });
  const st = { k: 1, w: 0.3, seeds: { 1: 5, 22.2: 2, 1000: 3 } };
  const freq = m => -FMAX + 2 * FMAX * m / (NF - 1);
  const CF = [], SF = [];                                             // cos and sin of 2 pi f t for every frequency and sample
  for (let m = 0; m < NF; m++) {
    const c = new Float32Array(NT + 1), s = new Float32Array(NT + 1), w = TWO_PI * freq(m) * DT;
    for (let j = 0; j <= NT; j++) { c[j] = Math.cos(w * j); s[j] = Math.sin(w * j); }
    CF.push(c); SF.push(s);
  }
  let tr = null, cs = null, sn = null, pw = null, pmax = 0;

  function simulate() {
    tr = trajectory(st.k, TSHOW + 2 * PAD, mulberry32(st.seeds[st.k]));
    cs = new Float32Array(NT + 1); sn = new Float32Array(NT + 1);
    let site = tr.s0, t = 0, phi = 0, q = 0;
    for (let j = 0; j <= NT; j++) {
      const tj = j * DT;
      while (q < tr.t.length && tr.t[q] <= tj) { phi += site * A * (tr.t[q] - t); t = tr.t[q]; site = -site; q++; }
      const p = phi + site * A * (tj - t); cs[j] = Math.cos(p); sn[j] = Math.sin(p);
    }
  }
  function analyse() {
    const sigma = st.w / (2 * Math.sqrt(Math.LN2)), half = Math.round(3 * sigma / DT);
    const g = new Float32Array(2 * half + 1);
    for (let i = -half; i <= half; i++) g[i + half] = Math.exp(-0.5 * (i * DT / sigma) ** 2);
    pw = new Float32Array(NF * (NC + 1)); pmax = 0;
    for (let n = 0; n <= NC; n++) {
      const j0 = Math.round((PAD + TSHOW * n / NC) / DT);
      for (let m = 0; m < NF; m++) {
        const c = CF[m], s = SF[m]; let re = 0, im = 0;
        for (let i = -half; i <= half; i++) {
          const j = j0 + i; if (j < 0 || j > NT) continue;
          const w = g[i + half];
          re += w * (cs[j] * c[j] + sn[j] * s[j]); im += w * (sn[j] * c[j] - cs[j] * s[j]);
        }
        const v = re * re + im * im; pw[m * (NC + 1) + n] = v; if (v > pmax) pmax = v;
      }
    }
  }
  function draw() {
    const g = P.g;
    P.scale(0, TSHOW, -FMAX, FMAX);
    P.axes('time (s)', 'frequency (Hz)', { yTicks: [-10, -5, 0, 5, 10].map(v => ({ v, label: String(v).replace('-', '−') })), noGridX: true, noGridY: true });
    const cw = P.pw / NC, ch = P.ph / (NF - 1);
    g.save(); P.clip(g);
    for (let n = 0; n <= NC; n++) for (let m = 0; m < NF; m++) {
      const v = Math.pow(pw[m * (NC + 1) + n] / pmax, 0.8);
      if (v < 0.02) continue;
      g.fillStyle = 'rgb(' + Math.round(255 - 237 * v) + ',' + Math.round(255 - 187 * v) + ',' + Math.round(255 - 71 * v) + ')';
      g.fillRect(P.X(TSHOW * n / NC) - cw / 2, P.Y(freq(m)) - ch / 2, cw + 0.6, ch + 0.6);
    }
    g.restore();
    g.strokeStyle = COL.axis; g.lineWidth = 1.3; g.beginPath();                    // the axes again, on top of the coloured cells
    g.moveTo(P.m.l, P.m.t); g.lineTo(P.m.l, P.H - P.m.b); g.lineTo(P.W - P.m.r, P.H - P.m.b); g.stroke();
    for (const s of [1, -1]) P.line(2, i => i * TSHOW, () => s * DNU / 2, COL.ink, 1.2, [5, 4]);
    // strip above the plot: the site of the nucleus
    const inside = tr.t.filter(t => t > PAD && t < PAD + TSHOW);
    if (inside.length > 400) { g.fillStyle = COL.fill; g.fillRect(P.m.l, 10, P.pw, 16); }
    else {
      let site = tr.s0, t = PAD; for (const tj of tr.t) if (tj <= PAD) site = -site;
      for (const tj of inside.concat([PAD + TSHOW])) {
        g.fillStyle = site > 0 ? COL.A : COL.B; g.fillRect(P.X(t - PAD), 10, Math.max(0.6, P.X(tj - PAD) - P.X(t - PAD)), 16);
        t = tj; site = -site;
      }
    }
    P.present();
    $('rWin').innerHTML = 'With a window of ' + fixed(st.w * 1000, 0) + ' ms, frequencies closer than ' + sig(2 * Math.LN2 / (PI * st.w), 2) +
      ' Hz cannot be told apart. In the ' + TSHOW + ' s shown the nucleus exchanges ' + (inside.length === 1 ? 'once.' : inside.length + ' times.');
  }
  const run = full => { if (full) simulate(); analyse(); draw(); };
  segmented('segK', v => { st.k = Number(v); run(true); });
  segmented('segW', v => { st.w = Number(v) / 1000; run(false); });
  $('bNew').addEventListener('click', () => { st.seeds[st.k] += 1; run(true); });
  P.onDraw = draw;
  run(true);
}
})();
