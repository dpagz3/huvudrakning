// Exakta tal: {n, d} med heltal. Avrundning kan aldrig ge fel rättning.
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const equal = (a, b) => a.n * b.d === b.n * a.d;
export const isReduced = a => gcd(a.n, a.d) === 1;
export const format = a => String(a.n).replace('-', '−') + (a.d === 1 ? '' : '/' + a.d);

/** Läser "12", "-3", "0,75" och "3/4". Ger null om svaret inte är ett tal. */
export function parse(str) {
  const s = String(str).trim().replaceAll('−', '-').replace('.', ',');
  let m = /^(-?)(\d{1,7})(?:,(\d{1,6}))?$/.exec(s);
  if (m) {
    const d = 10 ** (m[3]?.length ?? 0);
    const n = Number(m[2]) * d + Number(m[3] ?? 0);
    return { n: m[1] && n ? -n : n, d };
  }
  m = /^(-?\d{1,7})\/(\d{1,7})$/.exec(s);
  return m && Number(m[2]) ? { n: Number(m[1]) || 0, d: Number(m[2]) } : null;
}
