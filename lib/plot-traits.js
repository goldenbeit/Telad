// مميزات القطعة للبحث (4/12، بـ"نفذ" من صاحب المشروع): رئيسي، بحري (صريح / بحري شرقي / بحري غربي / ناصية بحري)،
// ناصية (ناصية / ناصية ممر)، حديقة (تطل عليها)، خدمات (تطل عليها)، حرف T.
// القطعة المتطابقة مع المخطط: من listings.map_card.tr (متحسوبة على السيرفر من الرسمة، migration 20261178_plot_traits).
// غير كده: من إجابات البائع (الواجهة، و"القطعة قدامها إيه؟").
const fronts = (v) => String(v || '').split('، ').filter(Boolean);
const SVC_FRONTS = ['مسجد', 'خدمات', 'مول خدمي حي', 'مول خدمي داخلي مجاورة'];

export function traitsOf(card, facade, view) {
  const v = fronts(view);
  if (card && card.tr) {
    const t = card.tr;
    return { main: card.cat === 'main', n: t.n || '', nc: !!t.nc, c: !!t.c, cl: !!t.cl, g: !!t.g, s: !!t.s, t: !!t.t, map: true };
  }
  const c = v.includes('ناصية') || facade === 'ناصية', n = facade === 'بحري' ? 'x' : '';
  return { main: v.includes('محور') || v.includes('شارع رئيسي') || !!(card && card.cat === 'main'), n, nc: false, c, cl: false,
    g: v.includes('حديقة'), s: v.some((x) => SVC_FRONTS.includes(x)), t: v.includes('حرف T'), map: false };
}

export const N_TXT = { x: 'بحري', e: 'بحري شرقي', w: 'بحري غربي' };
// what is written on the plot (رئيسي has its own badge)
export function traitList(t) {
  if (!t) return [];
  const o = [];
  if (t.c) o.push(t.nc ? (t.cl ? 'ناصية ممر بحري' : 'ناصية بحري') : t.cl ? 'ناصية ممر' : 'ناصية');
  if (t.n && !(t.c && t.nc && t.n === 'x')) o.push(N_TXT[t.n]);
  if (t.g) o.push('تطل على حديقة');
  if (t.s) o.push('تطل على خدمات');
  if (t.t) o.push('حرف T');
  return o;
}

export const TR_KEYS = [['main', 'رئيسي'], ['n', 'بحري'], ['c', 'ناصية'], ['g', 'حديقة'], ['s', 'خدمات'], ['t', 'حرف T']];
export const TR_SUB = { n: [['x', 'صريح'], ['e', 'بحري شرقي'], ['w', 'بحري غربي'], ['nc', 'ناصية بحري']], c: [['c', 'ناصية'], ['cl', 'ناصية ممر']] };
const subOk = (t, k, q) => (k === 'n' ? (q === 'nc' ? t.nc : t.n === q) : q === 'cl' ? t.c && t.cl : t.c && !t.cl);
// sel: the features picked (all of them must hold); sub: { n: [...], c: [...] } (any of them). A sub alone counts as picking its feature.
export function traitOk(t, sel, sub) {
  if (!t) return false;
  const s = sub || {}, keys = [...new Set([...(sel || []), ...Object.keys(s).filter((k) => (s[k] || []).length)])];
  return keys.every((k) => {
    const q = s[k] || [];
    if (q.length) return q.some((x) => subOk(t, k, x));
    return k === 'n' ? !!(t.n || t.nc) : !!t[k];
  });
}
