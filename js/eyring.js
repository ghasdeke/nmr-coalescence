/* The Eyring equation, evaluated factor by factor in <div id="calc">, for a temperature (slider #sT, optional) and a
   Gibbs energy of activation (slider #sG, optional; buttons with class setG and data-v set it to a given value).
   <canvas id="cTau"> shows the mean residence time on a logarithmic scale. */
(function () {
'use strict';
const { $, COL, FONT, sigHtml, fixed, fmtTime, eyringParts, fitCanvas, DG_DMF } = NMR;
const row = r => r ? '<span class="l">' + r[0] + '</span><span class="r">' + r[1] + '</span>' : '<span class="rule"></span>';

const st = { T: $('sT') ? Number($('sT').value) : 25, dG: $('sG') ? Number($('sG').value) * 1000 : DG_DMF };

// the mean residence time on a logarithmic scale (<canvas id="cTau" data-lo data-hi data-step>: powers of ten, in seconds)
function drawTau(tau) {
  const cv = $('cTau'), { c, W, H } = fitCanvas(cv);
  const lo = Number(cv.dataset.lo), hi = Number(cv.dataset.hi), step = Number(cv.dataset.step || 1);
  const l = 24, r = W - 24, y = 62, X = v => l + (v - lo) / (hi - lo) * (r - l);
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.strokeStyle = COL.axis; c.lineWidth = 1.3; c.beginPath(); c.moveTo(l, y + 0.5); c.lineTo(r, y + 0.5);
  for (let e = Math.ceil(lo); e <= hi; e++) { const x = Math.round(X(e)) + 0.5, big = e % step === 0; c.moveTo(x, y - (big ? 6 : 3)); c.lineTo(x, y + (big ? 7 : 4)); }
  c.stroke();
  c.font = FONT; c.fillStyle = COL.ink; c.textAlign = 'center'; c.textBaseline = 'top';
  const marks = []; for (let e = Math.ceil(lo); e <= hi; e++) if (e % step === 0) marks.push(e);
  // on a narrow screen only every second mark is labelled, so that the labels do not run into one another
  const widest = Math.max(...marks.map(e => c.measureText(fmtTime(Math.pow(10, e), 2)).width));
  const skip = marks.length > 1 && X(marks[1]) - X(marks[0]) < widest + 10 ? 2 : 1;
  marks.forEach((e, i) => { if (i % skip === 0) c.fillText(fmtTime(Math.pow(10, e), 2), X(e), y + 13); });
  c.textBaseline = 'bottom'; c.fillStyle = COL.ink; c.textAlign = 'left'; c.fillText('mean residence time (each mark is a factor of ten)', l, 20);
  const v = Math.log10(tau);
  if (v >= lo && v <= hi) {
    const x = X(v);
    c.fillStyle = COL.A; c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x - 9, y - 22); c.lineTo(x + 9, y - 22); c.closePath(); c.fill();
  }
}

function draw() {
  const e = eyringParts(st.T, st.dG);
  if ($('vT')) $('vT').textContent = st.T + ' °C  (' + fixed(e.T, 0) + ' K)';
  if ($('vG')) $('vG').innerHTML = fixed(st.dG / 1000, 1) + ' kJ mol<sup>−1</sup>';
  if ($('calc')) $('calc').innerHTML = [
    ['<i>k</i><sub>B</sub><i>T</i>/<i>h</i>', sigHtml(e.pre, 3) + ' s<sup>−1</sup>'],
    ['<i>RT</i>', fixed(e.RT / 1000, 2) + ' kJ mol<sup>−1</sup>'],
    ['Δ<i>G</i><sup>‡</sup>/<i>RT</i>', fixed(e.ratio, 1)],
    ['exp(−Δ<i>G</i><sup>‡</sup>/<i>RT</i>)', sigHtml(e.factor, 2)],
    null,
    ['rate constant <i>k</i>', sigHtml(e.k, 2) + ' s<sup>−1</sup>'],
    ['mean residence time τ = 1/<i>k</i>', fmtTime(1 / e.k, 2)]
  ].map(row).join('');
  if ($('cTau')) drawTau(1 / e.k);
}

if ($('sT')) $('sT').addEventListener('input', e => { st.T = Number(e.target.value); draw(); });
if ($('sG')) $('sG').addEventListener('input', e => { st.dG = Number(e.target.value) * 1000; draw(); });
for (const b of document.querySelectorAll('.setG')) b.addEventListener('click', () => { st.dG = Number(b.dataset.v) * 1000; $('sG').value = b.dataset.v; draw(); });
if ($('cTau') && window.ResizeObserver) new ResizeObserver(draw).observe($('cTau'));
draw();
})();
