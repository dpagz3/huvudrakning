/** Bygger element. Text läggs alltid in som text, aldrig som HTML. */
export function h(tag, props = {}, ...kids) {
  const svg = ['svg', 'path', 'circle', 'line', 'text', 'g', 'rect'].includes(tag);
  const e = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false));
  return e;
}
export const clockText = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const seconds = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
