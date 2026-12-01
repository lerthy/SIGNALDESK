// Tiny hand-drawn diagram kit on top of rough.js (the same look as a whiteboard sketch).
const C = {
  ink: '#1e1e1e',
  red: '#c92a2a',
  note: '#e03131',
  blue: '#1864ab',
  green: '#2f9e44',
  orange: '#e8890c',
  grey: '#868e96',
};
let cv,
  ctx,
  rc,
  seedN = 7;
function setup(w, h) {
  cv = document.getElementById('c');
  cv.width = w;
  cv.height = h;
  cv.style.width = w + 'px';
  cv.style.height = h + 'px';
  ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  rc = rough.canvas(cv);
}
const O = (o = {}) => ({ roughness: 1.05, strokeWidth: 2.4, seed: seedN++, ...o });
function font(size, weight = 500) {
  ctx.font = `${weight} ${size}px 'Caveat'`;
}
function text(
  str,
  x,
  y,
  {
    size = 30,
    color = C.ink,
    weight = 500,
    align = 'center',
    lh = 1.12,
    maxW = 0,
    halo = false,
  } = {},
) {
  font(size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  let lines = String(str).split('\n');
  if (maxW) lines = lines.flatMap((l) => wrap(l, maxW));
  const top = y - ((lines.length - 1) * size * lh) / 2;
  if (halo) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 9;
    lines.forEach((l, i) => ctx.strokeText(l, x, top + i * size * lh));
  }
  lines.forEach((l, i) => ctx.fillText(l, x, top + i * size * lh));
  return lines.length * size * lh;
}
function wrap(str, maxW) {
  const out = [];
  let cur = '';
  for (const w of str.split(' ')) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) {
      out.push(cur);
      cur = w;
    } else cur = t;
  }
  out.push(cur);
  return out;
}
function roundedPath(x, y, w, h, r) {
  return `M ${x + r} ${y} H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r} V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
}
function service(
  x,
  y,
  w,
  h,
  title,
  sub,
  { stroke = C.ink, tcolor = C.blue, tsize = 36, ssize = 26 } = {},
) {
  rc.path(roundedPath(x, y, w, h, 16), O({ stroke }));
  const lines = sub ? String(sub).split('\n').length : 0;
  const total = tsize * 1.1 + lines * ssize * 1.1,
    y0 = y + h / 2 - total / 2 + tsize * 0.55;
  text(title, x + w / 2, y0, { size: tsize, color: tcolor, weight: 700 });
  if (sub)
    text(sub, x + w / 2, y0 + tsize * 0.55 + (lines * ssize * 1.1) / 2 + 4, {
      size: ssize,
      color: C.ink,
    });
}
function circle(cx, cy, r, title, sub, { stroke = C.ink, tcolor = C.blue } = {}) {
  rc.ellipse(cx, cy, r * 2, r * 2, O({ stroke }));
  text(title, cx, cy - (sub ? 14 : 0), { size: 40, color: tcolor, weight: 700 });
  if (sub) text(sub, cx, cy + 26, { size: 30, color: C.ink });
}
function diamond(cx, cy, w, h, title, sub, { stroke = C.ink, tcolor = C.ink } = {}) {
  rc.polygon(
    [
      [cx, cy - h / 2],
      [cx + w / 2, cy],
      [cx, cy + h / 2],
      [cx - w / 2, cy],
    ],
    O({ stroke }),
  );
  text(title, cx, cy - (sub ? 14 : 0), { size: 32, color: tcolor, weight: 700 });
  if (sub) text(sub, cx, cy + 20, { size: 26, color: C.ink });
}
const STYLES = {
  solid: {},
  ret: { color: C.ink, dash: [9, 8] },
  dashed: { color: C.orange, dash: [13, 9] },
  dotted: { color: C.green, dash: [3, 11] },
};
function head(x, y, ang, color, w = 2.4, len = 18) {
  [-0.45, 0.45].forEach((d) =>
    rc.line(
      x,
      y,
      x - Math.cos(ang + d) * len,
      y - Math.sin(ang + d) * len,
      O({ stroke: color, strokeWidth: w, roughness: 0.6 }),
    ),
  );
}
// pts: [[x,y], ...] a polyline (or a smooth curve when curve:true)
function arrow(pts, { style = 'solid', both = false, curve = false, width = 2.6 } = {}) {
  const s = STYLES[style],
    color = s.color || C.ink,
    o = O({ stroke: color, strokeWidth: width, ...(s.dash ? { strokeLineDash: s.dash } : {}) });
  curve && pts.length > 2 ? rc.curve(pts, o) : rc.linearPath(pts, o);
  const n = pts.length,
    b = pts[n - 1],
    a = pts[n - 2];
  head(b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0]), color, width);
  if (both) {
    const f = pts[0],
      g = pts[1];
    head(f[0], f[1], Math.atan2(f[1] - g[1], f[0] - g[0]), color, width);
  }
}
function label(str, x, y, o = {}) {
  return text(str, x, y, { size: 26, color: C.ink, halo: true, ...o });
}
function note(n, str, x, y, maxW, { align = 'left', size = 23 } = {}) {
  return text(`Note ${n}: ${str}`, x, y, {
    size,
    color: C.note,
    weight: 500,
    align,
    maxW,
    lh: 1.08,
    halo: true,
  });
}
async function ready() {
  await document.fonts.load("700 30px 'Caveat'");
  await document.fonts.load("500 30px 'Caveat'");
  await document.fonts.ready;
}
