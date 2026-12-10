import { h } from './dom.js';

/** Linjediagram med en serie. points: [{label, y}]. Tryck eller för fingret över för att läsa av. */
export function lineChart({ title, points, max, show }) {
  const H = 170, L = 44, R = 14, T = 12, B = 22;
  const out = h('p', { class: 'readout', 'aria-live': 'polite' });
  const svg = h('svg', { class: 'plot', role: 'img', 'aria-label': `${title}. Senaste: ${show(points.at(-1).y)}` });
  let sel = points.length - 1;
  const draw = () => {
    const W = svg.clientWidth || 320;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const x = i => points.length === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (points.length - 1);
    const y = v => T + (1 - v / max) * (H - T - B);
    svg.replaceChildren(
      ...[0, max / 2, max].flatMap(v => [
        h('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid' }),
        h('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, show(v))]),
      h('line', { x1: x(sel), x2: x(sel), y1: T, y2: H - B, class: 'cross' }),
      h('path', { d: points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.y)}`).join(''), class: 'line' }),
      h('circle', { cx: x(sel), cy: y(points[sel].y), r: 5, class: 'dot' }));
    out.textContent = `${points[sel].label}: ${show(points[sel].y)}`;
  };
  const pick = e => {
    const b = svg.getBoundingClientRect(), f = (e.clientX - b.left - L) / (b.width - L - R);
    sel = Math.max(0, Math.min(points.length - 1, Math.round(f * (points.length - 1)))); draw();
  };
  svg.addEventListener('pointermove', pick); svg.addEventListener('pointerdown', pick);
  new ResizeObserver(draw).observe(svg);
  return h('figure', {}, h('figcaption', {}, title), out, svg);
}
