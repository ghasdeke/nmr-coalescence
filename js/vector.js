/* The magnetization of the sample in three situations, drawn in perspective into <svg id="vec">:
   (a) at equilibrium along the field, (b) after a 90 degree pulse along x, (c) precessing in the xy plane.
   The drawings are fixed; nothing can be changed in them. */
(function () {
'use strict';
const { $, COL } = NMR;
const svg = $('vec');
const FAMILY = NMR.FAM.replace(/"/g, "'");
const W = 220, L = 82, AZ = 40 * Math.PI / 180, EL = 28 * Math.PI / 180;        // width of one panel, length of an axis, direction of view
// a point (x, y, z) of panel n in the coordinates of the drawing
function pt(n, x, y, z) {
  const ox = n * W + 120, oy = 138;
  return [ox + L * (-x * Math.sin(AZ) + y * Math.cos(AZ)),
          oy + L * (x * Math.cos(AZ) * Math.sin(EL) + y * Math.sin(AZ) * Math.sin(EL) - z * Math.cos(EL))];
}
const f = v => v.toFixed(1);
function arrow(p, q, color, width, head) {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, h = head || 11, w = h * 0.42;
  const bx = q[0] - h * ux, by = q[1] - h * uy;
  return '<line x1="' + f(p[0]) + '" y1="' + f(p[1]) + '" x2="' + f(q[0] - 0.7 * h * ux) + '" y2="' + f(q[1] - 0.7 * h * uy) +
         '" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round"/>' +
         '<path d="M ' + f(q[0]) + ' ' + f(q[1]) + ' L ' + f(bx - w * uy) + ' ' + f(by + w * ux) + ' L ' + f(bx + w * uy) + ' ' + f(by - w * ux) + ' z" fill="' + color + '"/>';
}
// a curve through the points, with an arrow head at its end
function curve(points, color, width, dash, head) {
  let d = ''; points.forEach((p, i) => { d += (i ? ' L ' : 'M ') + f(p[0]) + ' ' + f(p[1]); });
  let s = '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
  if (head) {
    const q = points[points.length - 1], p = points[points.length - 3], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    const ux = dx / len, uy = dy / len, h = 9, w = 4, bx = q[0] - h * ux, by = q[1] - h * uy;
    s += '<path d="M ' + f(q[0] + 2 * ux) + ' ' + f(q[1] + 2 * uy) + ' L ' + f(bx - w * uy) + ' ' + f(by + w * ux) + ' L ' + f(bx + w * uy) + ' ' + f(by - w * ux) + ' z" fill="' + color + '"/>';
  }
  return s;
}
const text = (p, t, cls, dx, dy) => '<text x="' + f(p[0] + (dx || 0)) + '" y="' + f(p[1] + (dy || 0)) + '" class="' + cls + '">' + t + '</text>';

function panel(n, title) {
  let s = '<text x="' + (n * W + 110) + '" y="20" class="vt">' + title + '</text>';
  // the field, at the left of the panel
  const b0 = [n * W + 12, 186], b1 = [n * W + 12, 86];
  s += arrow(b0, b1, COL.axis, 2, 10) + '<text x="' + (n * W + 21) + '" y="100" class="vi" style="text-anchor:start">B<tspan class="vs" dy="5">0</tspan></text>';
  // the axes
  const o = pt(n, 0, 0, 0), ax = [[1.22, 0, 0, 'x', -9, 9], [0, 1.22, 0, 'y', 11, 6], [0, 0, 1.22, 'z', 11, -2]];
  for (const a of ax) {
    const e = pt(n, a[0], a[1], a[2]);
    s += '<line x1="' + f(o[0]) + '" y1="' + f(o[1]) + '" x2="' + f(e[0]) + '" y2="' + f(e[1]) + '" stroke="' + COL.axis + '" stroke-width="1.3"/>' + text(e, a[3], 'vi', a[4], a[5]);
  }
  return s;
}

let s = '<style>.vt{font:17px ' + FAMILY + ';fill:' + COL.ink + ';text-anchor:middle}' +
        '.vi{font:italic 17px ' + FAMILY + ';fill:' + COL.ink + ';text-anchor:middle;dominant-baseline:central}' +
        '.vs{font:12px ' + FAMILY + '}.vm{font:italic 700 18px ' + FAMILY + ';fill:' + COL.A + ';text-anchor:middle;dominant-baseline:central}' +
        '.vn{font:16px ' + FAMILY + ';fill:' + COL.ink + ';text-anchor:middle;dominant-baseline:central}</style>';

// (a) at equilibrium: along the field
s += panel(0, '(a) at equilibrium');
s += arrow(pt(0, 0, 0, 0), pt(0, 0, 0, 0.92), COL.A, 4.5, 14) + text(pt(0, 0, 0, 0.92), 'M', 'vm', -17, 10);

// (b) after a 90 degree pulse: along x; the arc shows the rotation by the pulse
s += panel(1, '(b) after a 90° pulse');
s += arrow(pt(1, 0, 0, 0), pt(1, 0, 0, 0.92), COL.ref, 2, 9).replace(/stroke-linecap="round"/, 'stroke-linecap="round" stroke-dasharray="5 4"');
const arc = []; for (let i = 0; i <= 30; i++) { const t = (12 + 66 * i / 30) * Math.PI / 180; arc.push(pt(1, 0.62 * Math.sin(t), 0, 0.62 * Math.cos(t))); }
s += curve(arc, COL.ink, 1.5, null, true) + text(pt(1, 0.62 * Math.sin(0.75), 0, 0.62 * Math.cos(0.75)), '90°', 'vn', -22, -8);
s += arrow(pt(1, 0, 0, 0), pt(1, 0.92, 0, 0), COL.A, 4.5, 14) + text(pt(1, 0.92, 0, 0), 'M', 'vm', 4, 17);

// (c) precession: the magnetization moves round a circle in the xy plane
s += panel(2, '(c) precession');
const ring = []; for (let i = 0; i <= 72; i++) { const t = i * Math.PI / 36; ring.push(pt(2, 0.92 * Math.cos(t), 0.92 * Math.sin(t), 0)); }
s += curve(ring, COL.ref, 1.3, '5 4');
const PHI = 62 * Math.PI / 180, sense = [];
for (let i = 0; i <= 24; i++) { const t = PHI + (16 + 62 * i / 24) * Math.PI / 180; sense.push(pt(2, 0.92 * Math.cos(t), 0.92 * Math.sin(t), 0)); }
s += curve(sense, COL.ink, 1.8, null, true);
s += arrow(pt(2, 0, 0, 0), pt(2, 0.92 * Math.cos(PHI), 0.92 * Math.sin(PHI), 0), COL.A, 4.5, 14) + text(pt(2, 0.92 * Math.cos(PHI), 0.92 * Math.sin(PHI), 0), 'M', 'vm', -16, 14);
svg.innerHTML = s;
})();
