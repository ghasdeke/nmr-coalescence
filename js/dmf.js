/* The structural formula of DMF, drawn into <svg id="mol">.
   data-mode="plain":     the molecule alone.
   data-mode="bond":      the molecule with a curved arrow for the rotation about the C-N bond.
   data-mode="resonance": the two resonance structures of the amide group side by side; the first with the lone pair
                          on the nitrogen and the curved arrows that lead to the second.
   data-mode="sites":     one molecule with the two sites labelled.
   data-mode="rotate":    the same; one methyl group is marked, and the button #bRotate turns the N(CH3)2 group
                          by 180 degrees about the C-N bond. */
(function () {
'use strict';
const { $, COL } = NMR;
const svg = $('mol'), mode = svg.dataset.mode || 'rotate';
const st = { n: 0, anim: 0 };                // n: number of rotations so far; anim: 0..1 during a rotation
const SANS = NMR.FAM.replace(/"/g, "'");          // the typeface of the text
const STYLE = '<style>.at{font:22px ' + SANS + ';fill:' + COL.ink + ';text-anchor:middle;dominant-baseline:central}' +
              '.lab{font:700 17px ' + SANS + ';fill:' + COL.ink + ';dominant-baseline:central}' +
              '.sub{font:16px ' + SANS + ';fill:' + COL.ink + ';dominant-baseline:central}</style>';

function bond(p, q, gapP, gapQ, off) {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  const nx = -uy * (off || 0), ny = ux * (off || 0);
  return '<line x1="' + (p[0] + ux * gapP + nx).toFixed(1) + '" y1="' + (p[1] + uy * gapP + ny).toFixed(1) +
         '" x2="' + (q[0] - ux * gapQ + nx).toFixed(1) + '" y2="' + (q[1] - uy * gapQ + ny).toFixed(1) + '"/>';
}
// a curved arrow along a cubic Bezier curve from p0 to p3 (control points p1, p2), with its head at p3
function curved(p0, p1, p2, p3, color) {
  const dx = p3[0] - p2[0], dy = p3[1] - p2[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, h = 9.5, w = 4.2;
  const bx = p3[0] - h * ux, by = p3[1] - h * uy, f = v => v.toFixed(1);
  return '<path d="M ' + f(p0[0]) + ' ' + f(p0[1]) + ' C ' + f(p1[0]) + ' ' + f(p1[1]) + ', ' + f(p2[0]) + ' ' + f(p2[1]) + ', ' +
         f(p3[0] - 0.6 * h * ux) + ' ' + f(p3[1] - 0.6 * h * uy) + '" fill="none" stroke="' + color + '" stroke-width="1.8"/>' +
         '<path d="M ' + f(p3[0]) + ' ' + f(p3[1]) + ' L ' + f(bx - w * uy) + ' ' + f(by + w * ux) + ' L ' + f(bx + w * uy) + ' ' + f(by - w * ux) +
         ' z" fill="' + color + '"/>';
}

// one molecule, shifted horizontally by dx. polar: the structure with the C=N double bond and the charges.
// alpha: angle by which the N(CH3)2 group has been turned about the C-N axis. marked: mark the methyl group that starts in site A.
// pair: draw the lone pair on the nitrogen, and the curved arrows that lead to the polar structure.
function molecule(dx, polar, alpha, marked, pair) {
  const C = [215 + dx, 125], O = [180.5 + dx, 72.1], H = [180.5 + dx, 177.9], N = [277.1 + dx, 125], MX = 332.6 + dx, DY = 52.9;
  const text = (p, label) => '<text x="' + p[0] + '" y="' + p[1] + '" class="at">' + label + '</text>';
  function methyl(a, mark) {
    const s = Math.sin(a), x = MX + 15 * s, y = C[1] - DY * Math.cos(a), sc = 1 + 0.10 * s;
    let out = '<g stroke="' + COL.ink + '" stroke-width="2.3" stroke-linecap="round">' + bond(N, [x, y], 15, 25 * sc) + '</g>';
    if (mark) out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (27 * sc).toFixed(1) + '" fill="' + COL.mark + '"/>';
    out += '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" class="at" font-size="' + (22 * sc).toFixed(1) + '"' +
           (mark ? ' font-weight="700"' : '') + '>CH<tspan font-size="' + (15 * sc).toFixed(1) + '" dy="5">3</tspan></text>';
    return { depth: s, out };
  }
  let s = '<g stroke="' + COL.ink + '" stroke-width="2.3" stroke-linecap="round">';
  if (polar) s += bond(C, O, 0, 15) + bond(C, N, 0, 15, 3.4) + bond(C, N, 0, 15, -3.4);
  else s += bond(C, O, 0, 15, 3.4) + bond(C, O, 0, 15, -3.4) + bond(C, N, 0, 15);
  s += bond(C, H, 0, 13) + '</g>' + text(O, 'O') + text(H, 'H') + text(N, 'N');
  if (polar) s += '<text x="' + (O[0] - 17) + '" y="' + (O[1] - 13) + '" class="at" font-size="19">−</text>' +
                  '<text x="' + (N[0] + 3) + '" y="' + (N[1] - 23) + '" class="at" font-size="17">+</text>';
  if (pair) {
    // the lone pair above the nitrogen; one curved arrow from it to the C-N bond, one from the C=O double bond to the oxygen
    s += '<circle cx="' + (N[0] - 4.6) + '" cy="' + (N[1] - 17.5) + '" r="2.3" fill="' + COL.ink + '"/>' +
         '<circle cx="' + (N[0] + 4.6) + '" cy="' + (N[1] - 17.5) + '" r="2.3" fill="' + COL.ink + '"/>';
    s += curved([N[0] - 1, N[1] - 24], [N[0] - 6, N[1] - 46], [C[0] + 31, C[1] - 40], [C[0] + 29, C[1] - 7], COL.B);
    s += curved([C[0] - 10, C[1] - 31], [C[0] + 3, C[1] - 42], [O[0] + 30, O[1] - 2], [O[0] + 13, O[1] - 5], COL.B);
  }
  const m1 = methyl(alpha, marked), m2 = methyl(alpha + Math.PI, false);
  return s + (m1.depth <= m2.depth ? m1.out + m2.out : m2.out + m1.out);    // the group that is behind is drawn first
}
// curved arrow about the C-N bond
const TURN = '<path d="M 243 106 C 257 112, 257 138, 243 144" fill="none" stroke="' + COL.ink + '" stroke-width="1.7"/>' +
             '<path d="M 243 144 l 9.5 -1.5 l -4.5 -8 z" fill="' + COL.ink + '"/>';

function drawResonance() {
  const y = 125, x1 = 296, x2 = 352;
  svg.innerHTML = STYLE + molecule(-99, false, 0, false, true) + molecule(232, true, 0, false) +
    '<g stroke="' + COL.ink + '" stroke-width="1.6" fill="' + COL.ink + '"><line x1="' + (x1 + 7) + '" y1="' + y + '" x2="' + (x2 - 7) + '" y2="' + y + '"/>' +
    '<path d="M ' + x1 + ' ' + y + ' l 9 -4.5 v 9 z" stroke="none"/><path d="M ' + x2 + ' ' + y + ' l -9 -4.5 v 9 z" stroke="none"/></g>';
}

function drawRotate() {
  const ease = st.anim * st.anim * (3 - 2 * st.anim), cy = 125, DY = 52.9;
  let s = STYLE + molecule(0, false, (st.n + ease) * Math.PI, mode === 'rotate');
  if (mode === 'rotate') s += TURN;
  s += '<circle cx="408" cy="' + (cy - DY) + '" r="7.5" fill="' + COL.A + '"/><text x="422" y="' + (cy - DY) + '" class="lab">site A</text>' +
       '<text x="422" y="' + (cy - DY + 24) + '" class="sub">on the side of the oxygen</text>';
  s += '<circle cx="408" cy="' + (cy + DY) + '" r="7.5" fill="' + COL.B + '"/><text x="422" y="' + (cy + DY) + '" class="lab">site B</text>' +
       '<text x="422" y="' + (cy + DY + 24) + '" class="sub">on the side of the hydrogen</text>';
  svg.innerHTML = s;
  if ($('rMol')) $('rMol').textContent = st.anim > 0 ? 'Rotating …' : 'The shaded methyl group is in site ' + (st.n % 2 === 0 ? 'A' : 'B') + '.';
}

function rotate() {
  if (st.anim > 0) return;
  // the movement is what the figure is about, so it is shown even if the browser asks for reduced motion; it lasts one second
  const t0 = performance.now(), dur = 1100;
  $('bRotate').disabled = true;
  (function step(now) {
    const u = Math.min(1, (now - t0) / dur);
    if (u >= 1) { st.anim = 0; st.n++; $('bRotate').disabled = false; drawRotate(); return; }
    st.anim = Math.max(1e-6, u); drawRotate(); NMR.nextFrame(step);
  })(t0);
}

if (mode === 'resonance') drawResonance();
else if (mode === 'plain') svg.innerHTML = STYLE + molecule(0, false, 0, false);
else if (mode === 'bond') svg.innerHTML = STYLE + molecule(0, false, 0, false) + TURN;
else { if ($('bRotate')) $('bRotate').addEventListener('click', rotate); drawRotate(); }
})();
