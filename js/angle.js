/* The angle 2 pi dnu tau by which the contributions of the two sites move apart during one average stay,
   for a rate constant and a separation chosen with two sliders; shown as a number and on a logarithmic scale. */
(function () {
'use strict';
const { $, TWO_PI, COL, FONT, FS, sig, fmtTime, fitCanvas } = NMR;
const st = { k: Number($('sK').dataset.k || 1), dnu: 10 };
// both sliders are logarithmic, with 1000 steps for each factor of ten, so that round values can be set exactly
const kFromSlider = v => Number(Math.pow(10, -1 + v / 1000).toPrecision(3));     // 0.1 ... 3160 s^-1
const dFromSlider = v => Number(Math.pow(10, v / 1000).toPrecision(3));          // 1 ... 1000 Hz
const A1 = 3.5, A2 = -3.5;                    // the scale runs from 10^3.5 rad on the left to 10^-3.5 rad on the right

function drawScale(angle) {
  const { c, W, H } = fitCanvas($('cAngle'));
  const l = 24, r = W - 24, y = H - 70, X = lg => l + (A1 - lg) / (A1 - A2) * (r - l);
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.strokeStyle = COL.axis; c.lineWidth = 1.3; c.beginPath(); c.moveTo(l, y + 0.5); c.lineTo(r, y + 0.5);
  for (let e = 3; e >= -3; e--) { const x = Math.round(X(e)) + 0.5; c.moveTo(x, y - 6); c.lineTo(x, y + 7); }
  c.stroke();
  c.font = FONT; c.fillStyle = COL.ink; c.textAlign = 'center'; c.textBaseline = 'top';
  for (let e = 3; e >= -3; e--) c.fillText(e === 0 ? '1 rad' : String(Math.pow(10, e)), X(e), y + 13);
  c.textBaseline = 'bottom'; c.fillStyle = COL.ink;
  c.textAlign = 'left'; c.fillText('slow exchange', l, 20);
  c.textAlign = 'right'; c.fillText('fast exchange', r, 20);
  if ('kc' in $('cAngle').dataset) {           // the angle at coalescence, 2 * sqrt(2) rad
    const x = Math.round(X(Math.log10(2 * Math.SQRT2))) + 0.5;
    c.save(); c.strokeStyle = COL.ink; c.setLineDash([5, 4]); c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, 32 + FS); c.lineTo(x, y + 7); c.stroke(); c.restore();
    c.textAlign = 'center'; c.fillText('coalescence', x, 28 + FS);       // on a line of its own: the canvas is higher on that page
  }
  const lg = Math.log10(angle);
  if (lg <= A1 && lg >= A2) {                  // marker at the present angle
    const x = X(lg);
    c.fillStyle = COL.A; c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x - 9, y - 22); c.lineTo(x + 9, y - 22); c.closePath(); c.fill();
  }
}

function draw() {
  const tau = 1 / st.k, angle = TWO_PI * st.dnu * tau, revs = angle / TWO_PI, rev = sig(revs, 2);
  $('vK').innerHTML = sig(st.k) + ' s<sup>−1</sup>';
  if ($('vD')) $('vD').textContent = sig(st.dnu) + ' Hz';
  const verdict = ('kc' in $('cAngle').dataset && Math.abs(angle - 2 * Math.SQRT2) < 0.02) ? 'the angle at coalescence'
                : angle >= 10 ? 'much more than one radian: slow exchange'
                : angle <= 0.3 ? 'much less than one radian: fast exchange'
                : 'comparable with one radian: neither';
  const rows = [
    ['mean residence time τ = 1/<i>k</i>', fmtTime(tau)],
    ['angle 2πΔν τ', sig(angle, 2) + ' rad, ' + (revs < 0.995 ? rev + ' of a revolution' : rev + (rev === '1' ? ' revolution' : ' revolutions'))],
    ['this is', verdict]
  ];
  $('calc').innerHTML = rows.map(r => '<span class="l">' + r[0] + '</span><span class="r">' + r[1] + '</span>').join('');
  drawScale(angle);
}

$('sK').addEventListener('input', e => { st.k = kFromSlider(Number(e.target.value)); draw(); });
if ($('sD')) $('sD').addEventListener('input', e => { st.dnu = dFromSlider(Number(e.target.value)); draw(); });
$('sK').value = Math.round((Math.log10(st.k) + 1) * 1000);
if ($('sD')) $('sD').value = Math.round(Math.log10(st.dnu) * 1000);
if (window.ResizeObserver) new ResizeObserver(draw).observe($('cAngle'));
draw();
})();
