// Telad public page (approved "الشكل ب"). Reads published listings from Supabase and
// sends offers and requests through the submit_offer / submit_request RPCs.
import { SVC, SVC_ORDER, WHY, LINE, ART } from './solutions';
import { wlAttr, waFromLink } from './wa-log';
import { stat, statVisit, statVid } from './stat-log';
import { GUIDE, GUIDE_TITLE, GUIDE_NOTE } from './guide';
import { traitsOf, traitList, traitOk, TR_KEYS, TR_SUB } from './plot-traits';

export function mount(sb, root) {
'use strict';
const WA = '201039339939';
const ZONES = { 'القادسية': [8, 9, 10, 12, 17, 20, 22, 23], 'الأمل': [28, 29, 30, 31, 32, 33, 35, 36] };
const FACADES = ['بحري', 'قبلي', 'شرقي', 'غربي', 'ناصية'];
const VIEWS = ['شارع رئيسي', 'حديقة', 'خدمات', 'داخلي'];
// 3/12: "القطعة قدامها إيه؟" more than one choice (saved in view_type joined by "، "); ناصية moved here from the facade
// 4/12: + خدمات و"حرف T" (شارع عمودي قدام الواجهة) عشان فلتر المميزات
const FRONTS = ['مسجد', 'ميدان', 'محور', 'ناصية', 'حديقة', 'خدمات', 'حرف T', 'مول خدمي حي', 'مول خدمي داخلي مجاورة'];
const FRONT_TXT = { 'مسجد': 'قدام مسجد', 'ميدان': 'على ميدان', 'محور': 'على محور', 'ناصية': 'ناصية', 'حديقة': 'قدام حديقة', 'مول خدمي حي': 'قدام مول خدمي للحي', 'مول خدمي داخلي مجاورة': 'قدام مول خدمي للمجاورة', 'خدمات': 'قدام خدمات', 'حرف T': 'حرف T', 'شارع رئيسي': 'على شارع رئيسي' };
const fronts = (v) => String(v || '').split('، ').filter(Boolean);
const DIRS = ['بحري', 'قبلي', 'شرقي', 'غربي'];

/* ---------- helpers ---------- */
// numbers are written with dots: 2.345.116 (owner's decision 4/12)
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('en-US').replace(/,/g, '.');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toEn = (v) => String(v ?? '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
// typed numbers: commas and spaces go; dots go too when they group thousands (1.850.000), but 250.5 stays a decimal
const num = (v) => { let s = toEn(v).replace(/[,\s]/g, ''); if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return s === '' || isNaN(Number(s)) ? null : Number(s); };
const zoneOf = (n) => Object.keys(ZONES).find((z) => ZONES[z].includes(n)) || '';
const jm = (n) => `<span class="num">${fmt(n)}</span> <small>ج.م</small>`;
const instTxt = (n) => (n === 0 ? 'الأقساط خلصت' : n === 1 ? 'قسط واحد' : n === 2 ? 'قسطين' : `${n} أقساط`);
// Where a unit is: its district, or "غير مخصصة" (no district yet).
const where = (x) => (x.alloc ? `الحي ${x.d}` : 'غير مخصصة');
const STAGE_TXT = { not_completed: 'مخصصة، غير مستكملة', completed: 'مستكملة، غير مستلمة', received: 'مستلمة' };
const PAY_TXT = { check: 'شيك التقنين', waiver: 'التنازل', comp: 'الاستكمال', inst: 'الأقساط' };
const unitStatus = (x) => (x.alloc ? STAGE_TXT[x.stage] || 'مخصصة' : `غير مخصصة · ${x.onList ? 'على الكشف' : 'مش على الكشف'} · الشيك ${x.chk ? 'مدفوع' : 'مش مدفوع'}`);
const ago = (h) => (h < 2 ? 'من ساعة' : h < 24 ? `من ${h} ساعات` : h < 48 ? 'امبارح' : `من ${Math.round(h / 24)} أيام`);
const RM = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Sellers give the original area, the area after legalization, or both.
const areaOf = (x) => x.af || x.ao;
// 4/12: the plot's features (plot-traits.js) first, then what is in front of it without repeating them
const TR_DUP = { 'ناصية': 'c', 'حرف T': 't', 'حديقة': 'g', 'خدمات': 's' };
function svcs(x) { const t = x.tr || {}, o = [...traitList(x.tr), ...fronts(x.v).filter((v) => !(TR_DUP[v] && t[TR_DUP[v]])).map((v) => FRONT_TXT[v]).filter(Boolean)]; if (x.f === 'ناصية' && !t.c && !o.includes('ناصية')) o.push('ناصية'); return o; }
const faceTag = (x) => x.f && x.f !== 'ناصية' && !(x.tr && x.tr.n);
function tags(x) { const t = svcs(x).map((s) => `<span class="tag svc">${s}</span>`); if (x.v === 'داخلي') t.push('<span class="tag">داخلي</span>'); if (faceTag(x)) t.push(`<span class="tag">واجهة ${x.f}</span>`); return t.length ? `<div class="tags">${t.join('')}</div>` : ''; }

// 29/11: the new logo (mark + word) from public/logo-mark.png and logo-word.png, drawn as CSS masks so each takes its color
const LOGO = '<span class="lg-mark" aria-hidden="true"></span><span class="lg-word" aria-hidden="true"></span>';
const SEARCH = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>';
const FILT = '<svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
const BACK = '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
const XI = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const SHARE = '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>';
const COPY = '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
const WAI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>';
// Google Analytics events (25/11): only what was tapped and on which plot area, never a name or phone number.
const STAT = { view_plot: (p) => ['plot', p.plot_code], select_district: (p) => ['district', (p.zone === 'الأمل' ? 'amal' : 'qadisiya') + '|' + (p.district === 'غير مخصصة' ? 'u' : p.district)],
  view_guide: () => ['guide'], share: (p) => ['share', p.item_id], contact_whatsapp: () => ['wa'], generate_lead: (p) => ['lead', p.lead_type],
  view_service: (p) => ['service', p.service], use_filter: () => ['filter'], use_compare: () => ['compare'] };
const track = (name, params) => {
  try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) { /* analytics blocked */ }
  try { const m = STAT[name]; if (m) { const [ev, ref] = m(params || {}); stat(ev, ref); } } catch (e) { /* never in the way */ }
};
const plotParams = (x) => ({ plot_code: x.code || '', zone: x.zone || '', district: x.district ? String(x.district) : 'غير مخصصة', allocated: x.alloc ? 'yes' : 'no', has_card: x.card ? 'yes' : 'no' });
const wa = (text, cls, label, wl) => `<a class="${cls}"${wl ? wlAttr(wl) : ''} href="https://wa.me/${WA}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener" aria-label="${label || 'تواصل واتساب'}">${WAI}${label || ''}</a>`;
const waUnit = (x) => `السلام عليكم، أنا مهتم بالقطعة ${x.code} ${x.alloc ? 'في الحي ' + x.d : 'غير المخصصة في ' + x.zone} (${areaOf(x)} م²، السعر الكلي ${fmt(x.price)} جنيه).`;
const codeChip = (x) => `<button class="code-chip" data-a="copy" data-code="${esc(x.code)}" aria-label="انسخ كود القطعة ${esc(x.code)}"><span class="num">${esc(x.code)}</span>${COPY}</button>`;

/* ---------- data ---------- */
let U = [], LOADED = false, LOADERR = false;
const toUnit = (r) => ({ id: r.id, code: r.code || '#' + r.id, zone: r.zone, d: r.district, // the neighborhood and block are for the team only (2/12): not read here
  ao: r.area_orig == null ? null : Number(r.area_orig), af: r.area_final == null ? null : Number(r.area_final),
  f: r.facade || '', v: r.view_type || '', price: Number(r.price), paid: Number(r.paid), rem: Number(r.remaining), inst: r.inst_left,
  alloc: r.allocated !== false, onList: !!r.on_list, chk: !!r.check_paid, stage: r.stage || '', pay: r.pay || {}, card: r.map_card && r.map_card.facade ? r.map_card : null, tr: traitsOf(r.map_card, r.facade, r.view_type), imp: r.import_id || null,
  h: Math.max(0, Math.round((Date.now() - new Date(r.published_at || r.created_at).getTime()) / 36e5)) });
// Supabase returns at most 1000 rows per request, so read the list in pages of 1000.
async function load() {
  const PAGE = 1000, rows = []; let error = null;
  for (let from = 0; ; from += PAGE) {
    const r = await sb.from('listings')
      .select('id,code,zone,district,area_orig,area_final,facade,view_type,price,paid,remaining,inst_left,allocated,on_list,check_paid,stage,pay,published_at,created_at,map_card,import_id')
      .eq('state', 'approved').order('published_at', { ascending: false }).order('id', { ascending: false }).range(from, from + PAGE - 1);
    if (r.error) { error = r.error; break; }
    rows.push(...(r.data || [])); if (!r.data || r.data.length < PAGE) break;
  }
  LOADED = true; LOADERR = !!error && !rows.length; U = rows.map(toUnit); render(); deepLink();
}
// Links from the plot and area pages (25/11): /?req=CODE opens the request form of that plot, /?plot=CODE its sheet,
// /?zone=amal&d=28 that area and district. The address goes back to "/" right after.
function deepLink() {
  const q = new URLSearchParams(location.search); if (![...q.keys()].length) return;
  const zn = { qadisiya: 'القادسية', amal: 'الأمل' }[q.get('zone')], code = q.get('req') || q.get('plot');
  try { history.replaceState(null, '', '/' + location.hash); } catch (e) { /* keep the address */ }
  if (code) { const x = U.find((u) => u.code === code); if (!x) return;
    S.zone = x.zone || S.zone; S.dist = x.alloc ? x.d : 'u'; render(); if (q.get('req')) openReq(x.id); else openUnit(x.id); return; }
  if (zn) { S.zone = zn; const d = q.get('d'); S.dist = d === 'u' ? 'u' : Number(d) || 0; render(); if (S.dist) setTimeout(() => $('units')?.scrollIntoView({ block: 'start' }), 300); }
}
const ERR = { invalid_phone: 'اكتب رقم موبايل مصري صح، زي 01012345678.', invalid_name: 'اكتب اسمك.', invalid_area: 'اكتب المساحة: أصل المساحة أو بعد التقنين أو الاتنين.',
  too_many_offers: 'بعت إعلانات كتير النهارده من الرقم ده. جرب بكرة أو كلمنا واتساب.', too_many_requests: 'بعت طلبات كتير النهارده. كلمنا واتساب.', site_busy: 'الطلبات كتير دلوقتي. جرّب كمان شوية أو كلمنا واتساب.',
  listing_not_found: 'القطعة دي مش متاحة دلوقتي.', busy: 'فيه ضغط دلوقتي. جرب كمان شوية.' };
const errMsg = (err, fb) => { const m = err?.message || ''; const k = Object.keys(ERR).find((key) => m.includes(key)); return k ? ERR[k] : fb; };

/* ---------- state ---------- */
const S = { zone: 'القادسية', dist: 0, sort: 'price', cmp: [], pick: null };
const CMP_MAX = 10;
const F0 = () => ({ pmax: '', paidMax: '', area: [], inst: [], view: [], facade: [], tr: [], trn: [], trc: [] });
// 1/12: فلتر المساحة بشرائح الجهاز، و"أخرى" = أي مساحة مش من الشرائح.
const AREAS = [209, 276, 350, 400, 450, 500];
const areaKey = (x) => (AREAS.includes(Number(areaOf(x))) ? Number(areaOf(x)) : 'other');
let F = F0(), REQ = null, intro = true;
const SORTS = [['price', 'الأرخص أولاً', (a, b) => a.price - b.price], ['priceD', 'الأغلى أولاً', (a, b) => b.price - a.price], ['paid', 'أقل مطلوب دفعه', (a, b) => a.paid - b.paid],
  ['rem', 'أقل متبقي', (a, b) => a.rem - b.rem], ['area', 'الأكبر مساحة', (a, b) => areaOf(b) - areaOf(a)], ['new', 'الأحدث', (a, b) => a.h - b.h]];

/* ---------- حلول تِلاد: services strip, service page (#invest, #develop, ...), two-step request ---------- */
let VIEW = null, SF = null;
const startSF = (k) => { SF = { k, step: 0, a: {}, name: '', phone: '', ch: 'واتساب', time: '', err: '', done: '' }; };
const LEGAL = '<p class="legal">تِلاد كيان عقاري مستقل، غير تابع لجهاز مدينة العبور الجديدة أو أي جهة حكومية.</p>';
function solutionsHTML() {
  const d = S.pick ? SVC[S.pick] : null;
  return `<section class="sol in" id="solutions"><div class="solcard"><h2 class="sol-t">حلول تِـــــــــلاد</h2><p class="sol-s">حلول عقارية متكاملة، في مكان واحد</p><p class="sol-h">اضغط على أي خدمة لعرض تفاصيلها.</p>
    <div class="pkwrap">${SCROLL_ARROWS}<div class="picker" id="picker">${SVC_ORDER.map((k) => `<button class="pk" data-a="pick" data-k="${k}" aria-pressed="${S.pick === k}" aria-expanded="${S.pick === k}"><span class="art">${ART[k]}</span>${SVC[k].short}</button>`).join('')}</div></div>
    ${d ? `<div class="sdetail"><h3>${d.n}</h3><p>${d.promise}</p><div class="soffer">${d.offer.map((o) => `<div>${LINE.tick}<span>${o}</span></div>`).join('')}</div><button class="btn primary" data-a="svc" data-k="${S.pick}">ابدأ طلب ${d.n}</button></div>` : ''}</div></section>`;
}
function whyHTML() {
  return `<section class="sol in"><div class="solcard why"><h2 class="sol-t">لماذا تِـــــــــلاد؟</h2><p class="sol-s">أربعة أسباب تجعل قرارك معنا أوضح</p>
    <div class="why4">${WHY.map(([i, b, s]) => `<div><span class="wic">${LINE[i]}</span><b>${b}</b><small>${s}</small></div>`).join('')}</div>
    <div class="snote"><b>لا تعرف من أين تبدأ؟</b><span>أخبرنا بموقفك، ونحدد معك الخدمة الأنسب.</span><button class="btn primary" data-a="svc" data-k="consult">${LINE.talk}اطلب استشارة</button></div></div>${LEGAL}</section>`;
}
// دليل التقنين (25/11): كارت في الرئيسية بعد القطع وقبل "ليه تِلاد"، والدليل بيتفتح جوه الموقع زي صفحات الحلول (#guide).
function guideCardHTML() {
  return `<section class="sol in" id="guide-card"><button class="gcard" data-a="guide"><span class="g-ey">دليل التقنين</span><b>15 سؤال بيتسألوا كتير</b>
    <span class="g-qs">${GUIDE.slice(0, 3).map((x) => `<span>${x.q}</span>`).join('')}</span><span class="g-go">افتح الدليل ←</span></button></section>`;
}
function guidePageHTML() {
  return `<nav class="nav in" id="nav"><button class="brand" data-a="home" aria-label="تِلاد">${LOGO}</button><button class="sback" data-a="home">${BACK}الرئيسية</button></nav>
    <header class="svc-hero in"><span class="eyebrow">دليل التقنين</span><h1>${GUIDE_TITLE}</h1><p>15 سؤال بيتسألوا كتير، وإجاباتها من إعلانات جهاز مدينة العبور الجديدة.</p></header>
    <div class="in"><section class="sol gd">${GUIDE.map((x, i) => `<details class="gq"${i === 0 ? ' open' : ''}><summary><span class="gn num">${i + 1}</span><span class="gt">${x.q}</span><span class="gch" aria-hidden="true">▾</span></summary><div class="ga">${x.a}</div></details>`).join('')}
    <p class="gnote">${GUIDE_NOTE}</p>
    <div class="srow"><button class="btn primary" data-a="home">شوف القطع المعروضة</button>${wa('السلام عليكم، عندي سؤال عن التقنين.', 'btn ghost', 'اسأل على واتساب', { k: 'general', p: 'guide' })}</div></section>${LEGAL}</div>`;
}
function openGuide(push = true) {
  VIEW = 'guide'; close();
  if (push) history.pushState({ guide: 1 }, '', '#guide');
  track('view_guide'); render(); window.scrollTo(0, 0);
}
function svcPageHTML(k) {
  const d = SVC[k];
  return `<nav class="nav in" id="nav"><button class="brand" data-a="home" aria-label="تِلاد">${LOGO}</button><button class="sback" data-a="home">${BACK}الرئيسية</button></nav>
    <header class="svc-hero in"><span class="sic">${ART[k]}</span><span class="eyebrow">حلول تِلاد</span><h1>${d.n}</h1><p>${d.promise}</p></header>
    <div class="in"><section class="sol"><h2 class="s-h2">ما الذي نقدّمه لك</h2><div class="soffer">${d.offer.map((o) => `<div>${LINE.tick}<span>${o}</span></div>`).join('')}</div></section>
    <section class="sol"><h2 class="s-h2">كيف نعمل</h2><div class="how"><div><b>نستمع</b>نفهم موقفك وهدفك</div><div><b>ندرس</b>نحلّل ونقارن بالأرقام</div><div><b>نرافقك</b>حتى إتمام الخطوة</div></div></section>
    <section class="sol" id="sform">${svcFormHTML()}</section>${LEGAL}</div>`;
}
function svcFormHTML() {
  const d = SVC[SF.k];
  if (SF.done) return `<div class="sform sok"><span class="ring">${LINE.tick}</span><h3>تم استلام طلبك</h3><p>سيتواصل معك أحد مستشاري تِلاد عبر ${SF.ch} لاستكمال التفاصيل.</p><span class="lbl">رقم الطلب</span><span class="sref num">${SF.done}</span>${wa(`السلام عليكم، أرسلت طلب ${d.n} رقم ${SF.done}.`, 'btn primary swa', 'تابع طلبك عبر واتساب')}<button class="btn ghost" data-a="home">العودة للرئيسية</button></div>`;
  const head = `<div class="fhead"><b>${SF.step ? 'بيانات التواصل' : 'طلب ' + d.n}</b><span class="fsteps" aria-hidden="true"><i class="on"></i><i class="${SF.step ? 'on' : ''}"></i></span></div>`;
  const err = SF.err ? `<p class="ferr" role="alert">${SF.err}</p>` : '';
  if (!SF.step) {
    return `<div class="sform">${head}${d.q.map((q, i) => (q.area
      ? `<label class="sq"><span>${q.t} <small>(اختياري)</small></span><textarea class="inp" data-sa="${i}" maxlength="500" placeholder="مثال: هل سعر القطعة مناسب لموقعها؟">${esc(SF.a[i] || '')}</textarea></label>`
      : `<div class="sq"><span>${q.t}</span><div class="sopts">${q.o.map((o) => `<button class="sopt" data-a="sq" data-i="${i}" data-v="${esc(o)}" aria-pressed="${SF.a[i] === o}">${o}</button>`).join('')}</div></div>`)).join('')}${err}<button class="btn dark" data-a="snext">متابعة</button></div>`;
  }
  return `<div class="sform">${head}<div class="two"><label class="sq"><span>الاسم</span><input class="inp" data-sf="name" value="${esc(SF.name)}" autocomplete="name" maxlength="80"></label><label class="sq"><span>رقم الهاتف</span><input class="inp num" data-sf="phone" value="${esc(SF.phone)}" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></label></div>
    <div class="sq"><span>وسيلة التواصل المفضلة</span><div class="sopts">${['واتساب', 'مكالمة هاتفية'].map((o) => `<button class="sopt" data-a="sch" data-v="${o}" aria-pressed="${SF.ch === o}">${o}</button>`).join('')}</div></div>
    <div class="sq"><span>الوقت المناسب للتواصل <small>(اختياري)</small></span><div class="sopts">${['صباحاً', 'مساءً', 'أي وقت'].map((o) => `<button class="sopt" data-a="stime" data-v="${o}" aria-pressed="${SF.time === o}">${o}</button>`).join('')}</div></div>
    ${err}<p class="fnote">${LINE.lock}<span>بياناتك لا يطّلع عليها إلا فريق تِلاد، وتُستخدم للتواصل بشأن طلبك فقط.</span></p>
    <div class="srow"><button class="btn ghost" data-a="sback">رجوع</button><button class="btn primary" data-a="ssend">إرسال الطلب</button></div></div>`;
}
const redrawSF = () => { const f = document.getElementById('sform'); if (f) f.innerHTML = svcFormHTML(); };
function openSvc(k, push = true) {
  startSF(k); VIEW = k; close(); track('view_service', { service: k });
  if (push) history.pushState({ svc: k }, '', '#' + k);
  render(); window.scrollTo(0, 0);
}
function goHome(push = true) {
  if (!VIEW) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const back = VIEW === 'guide' ? 'guide-card' : 'solutions';
  VIEW = null;
  if (push && location.hash) history.pushState({}, '', location.pathname + location.search);
  render(); setTimeout(() => document.getElementById(back)?.scrollIntoView({ block: 'start' }), 0);
}
window.addEventListener('popstate', () => {
  const k = location.hash.slice(1);
  if (k === 'guide') { if (VIEW !== 'guide') openGuide(false); } else if (SVC[k]) { if (VIEW !== k) openSvc(k, false); } else if (VIEW) { VIEW = null; render(); }
});
function svcNext() {
  const d = SVC[SF.k], i = d.q.findIndex((q, j) => !q.area && !SF.a[j]);
  if (i >= 0) { SF.err = 'يرجى اختيار: ' + d.q[i].t + '.'; redrawSF(); return; }
  SF.err = ''; SF.step = 1; redrawSF(); document.getElementById('sform')?.scrollIntoView({ block: 'start' });
}
const svcErr = (err) => { const m = err?.message || '';
  if (m.includes('site_busy')) return 'تعذّر الإرسال الآن. يرجى المحاولة بعد قليل أو التواصل معنا عبر واتساب.';
  if (m.includes('too_many')) return 'تم إرسال عدد كبير من الطلبات من هذا الرقم اليوم. يمكنك التواصل معنا عبر واتساب.';
  if (m.includes('busy')) return 'هناك ضغط حالياً. يرجى المحاولة بعد قليل.';
  if (m.includes('invalid_phone')) return 'يرجى كتابة رقم هاتف مصري صحيح.';
  return 'تعذّر إرسال الطلب. يرجى المحاولة مرة أخرى.'; };
function svcSend(btn) {
  if (SF.name.trim().length < 2) { SF.err = 'يرجى كتابة الاسم.'; redrawSF(); return; }
  const phone = toEn(SF.phone).replace(/\D/g, '');
  if (!/^01[0125]\d{8}$/.test(phone)) { SF.err = 'يرجى كتابة رقم هاتف مصري صحيح، مثل 01012345678.'; redrawSF(); return; }
  const d = SVC[SF.k], answers = {};
  d.q.forEach((q, i) => { const v = String(SF.a[i] || '').trim(); if (v) answers[q.t] = v.slice(0, 500); });
  const cur = SF; SF.err = ''; btn.disabled = true; btn.textContent = 'جارٍ الإرسال...';
  sb.rpc('submit_service_request', { p: { service: SF.k, answers, name: SF.name.trim(), phone, channel: SF.ch, contact_time: SF.time, vid: statVid() } }).then(({ data, error }) => {
    if (SF !== cur) return;
    if (error) { SF.err = svcErr(error); redrawSF(); return; }
    SF.done = 'T-' + data; track('generate_lead', { lead_type: 'service', service: SF.k }); redrawSF(); document.getElementById('sform')?.scrollIntoView({ block: 'start' });
  });
}
const fCount = () => ['pmax', 'paidMax'].filter((k) => num(F[k]) != null).length + ['area', 'inst', 'view', 'facade'].filter((k) => F[k].length).length + (F.tr.length + F.trn.length + F.trc.length ? 1 : 0);
const trF = (x) => (!F.tr.length && !F.trn.length && !F.trc.length) || traitOk(x.tr, F.tr, { n: F.trn, c: F.trc });
const applyF = (l) => l.filter((x) => (num(F.pmax) == null || x.price <= num(F.pmax)) && (num(F.paidMax) == null || x.paid <= num(F.paidMax)) &&
  (!F.area.length || F.area.includes(areaKey(x))) && (!F.inst.length || F.inst.includes(x.inst)) && (!F.view.length || F.view.some((v) => fronts(x.v).includes(v))) && (!F.facade.length || F.facade.includes(x.f)) && trF(x));
const inZone = () => U.filter((x) => x.zone === S.zone && (!S.dist || (S.dist === 'u' ? !x.alloc : x.d === S.dist)));
const ucnt = (z) => U.filter((x) => x.zone === z && !x.alloc).length;
const distTitle = () => (S.dist === 'u' ? 'غير المخصصة في ' + S.zone : S.dist ? 'الحي ' + S.dist + (zoneOf(S.dist) ? ' (' + zoneOf(S.dist) + ' سابقًا)' : '') : '');
const cnt = (d) => U.filter((x) => x.d === d).length;
const zcnt = (z) => U.filter((x) => x.zone === z).length;

/* ---------- shell ---------- */
document.documentElement.classList.add('js-site');
root.innerHTML = `<div id="shell" class="shell intro"><div id="app"></div><div class="dock"><div class="dock-in" id="dock"></div></div>
  <div class="sheet" id="sheet" hidden><div class="scrim" data-a="close"></div><div class="panel" role="dialog" aria-modal="true" aria-labelledby="pT"><div class="p-h"><button class="back" data-a="back" id="pBack"></button><b id="pT"></b></div><div class="p-b" id="pB"></div><div class="p-f" id="pF" hidden></div></div></div>
  <div class="okpop" id="pop" hidden><div class="pop-scrim" data-a="popclose"></div><div class="pop-card" role="dialog" aria-modal="true" aria-labelledby="popT" id="popC"></div></div>
  <div class="toast" id="toast" hidden><span></span></div></div>`;
const $ = (id) => document.getElementById(id);
const shell = $('shell'), app = $('app'), dock = $('dock'), sheet = $('sheet'), pT = $('pT'), pB = $('pB'), pF = $('pF'), pBack = $('pBack');
setTimeout(() => { intro = false; shell.classList.remove('intro'); }, 1400);

/* ---------- cards ---------- */
const cmpBtn = (x) => `<button class="cmpbtn" data-a="cmp" data-id="${x.id}" aria-pressed="${S.cmp.includes(x.id)}"><i></i>قارن</button>`;
function card(x, i) {
  const pct = Math.round((x.paid / x.price) * 100);
  // Compact card: one header row (district + code), price with area, payment bar, tags, then one row of actions.
  const sv = svcs(x).map((s) => `<span class="tag svc">${s}</span>`);
  if (x.v === 'داخلي') sv.push('<span class="tag">داخلي</span>');
  if (faceTag(x)) sv.push(`<span class="tag">واجهة ${x.f}</span>`);
  const inst = `<span class="tag inst"><span class="dots" aria-hidden="true">${[1, 2, 3].map((n) => `<i class="${n <= x.inst ? 'on' : ''}"></i>`).join('')}</span>${instTxt(x.inst)}</span>`;
  if (!x.alloc) sv.unshift(`<span class="tag">${x.onList ? 'على الكشف' : 'مش على الكشف'}</span>`); else if (x.stage) sv.unshift(`<span class="tag">${STAGE_TXT[x.stage]}</span>`);
  return `<article class="card${S.cmp.includes(x.id) ? ' on' : ''}" style="--i:${i}">
  <div class="c-head"><button class="dbadge${x.alloc ? '' : ' ua'}" data-a="unit" data-id="${x.id}">${x.alloc ? `<span>الحي</span><b class="num">${x.d}</b>` : `<span>${esc(x.zone)}</span><b>غير مخصصة</b>`}</button>${codeChip(x)}</div>
  <button class="c-top" data-a="unit" data-id="${x.id}" aria-label="افتح تفاصيل القطعة ${esc(x.code)}"><span class="c-price"><span class="lbl">السعر الكلي</span><span class="price"><span class="num" data-count="${x.price}">${fmt(x.price)}</span> <small>ج.م</small></span></span><span class="area"><b class="num">${areaOf(x)}</b><small>م²${x.af ? '' : ' أصل'}</small></span></button>
  <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
  <div class="bar-l"><span>المطلوب دفعه <b class="num" data-count="${x.paid}">${fmt(x.paid)}</b></span><span class="r">المتبقي <b class="num" data-count="${x.rem}">${fmt(x.rem)}</b></span></div>
  <div class="tags">${sv.join('')}${x.inst != null ? inst : ''}</div>
  <div class="acts3"><button class="btn dark" data-a="req" data-id="${x.id}">اطلبها</button>${wa(waUnit(x), 'btn ghost wa-ic', '', { k: 'plot', c: x.code, p: 'card' })}${cmpBtn(x)}</div>
  </article>`;
}

/* ---------- page ---------- */
function countUp() {
  if (RM()) return;
  const els = [...app.querySelectorAll('[data-count]')], t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3); els.forEach((el) => { el.textContent = fmt(Number(el.dataset.count) * (0.8 + 0.2 * e)); }); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -30px 0px' }) : null;
function reveal() { if (!io || RM()) return; app.querySelectorAll('.card').forEach((c) => { if (c.getBoundingClientRect().top > window.innerHeight) { c.classList.add('pre'); io.observe(c); } }); }

// Units as thumbnails (2 per row) in pages of 20; page numbers under the last one.
// Grid density: pinch on the list (or the − / + buttons) changes units per row; a page holds 10 rows (20 units by default).
const COLS_MIN = 1, COLS_MAX = 4;
let COLS = 2; try { const c = Number(localStorage.getItem('telad-cols2')); if (c >= COLS_MIN && c <= COLS_MAX) COLS = c; } catch (e) { /* storage off */ }
let PER = COLS * 10, PAGE = 1, listKey = '';
// 2/12 (owner, after the mock): two ways to show the plots. "الخرايط" (default): each plot as its plan map with the place and
// المطلوب دفعه (السعر الكلي); "عرض الكروت": the cards as before. The phone keeps the choice. Plots with no map go last (rank).
let LV = 'map'; try { if (localStorage.getItem('telad-lv') === 'card') LV = 'card'; } catch (e) { /* storage off */ }
function setCols(n) {
  n = Math.max(COLS_MIN, Math.min(COLS_MAX, n)); if (n === COLS) return false;
  const first = (PAGE - 1) * PER; COLS = n; PER = COLS * 10; PAGE = Math.floor(first / PER) + 1;
  try { localStorage.setItem('telad-cols2', String(COLS)); } catch (e) { /* storage off */ }
  const y = window.scrollY; render(); window.scrollTo(0, y);
  const l = app.querySelector('.list'); if (l && !RM()) { l.classList.remove('zoomed'); void l.offsetWidth; l.classList.add('zoomed'); }
  return true;
}
function thumb(x, i) {
  const pct = Math.round((x.paid / x.price) * 100);
  return `<article class="card th${x.card ? ' has-card' : ''}${S.cmp.includes(x.id) ? ' on' : ''}" style="--i:${i}">
  ${x.card ? `<button class="th-card" data-a="unit" data-id="${x.id}" tabindex="-1">${PC_IC.card}بطاقة القطعة${x.card.top ? ' ★' : ''}</button>` : ''}<button class="th-h" data-a="unit" data-id="${x.id}" aria-label="افتح تفاصيل القطعة ${esc(x.code)}"><span class="th-d">${x.alloc ? `الحي <b class="num">${x.d}</b>` : `<b>غير مخصصة</b>`}</span><span class="th-a"><b class="num">${areaOf(x)}</b> م²</span></button>
  <button class="th-p" data-a="unit" data-id="${x.id}" tabindex="-1"><span class="lbl">المطلوب دفعه</span><span class="price"><span class="num" data-count="${x.paid}">${fmt(x.paid)}</span> <small>ج.م</small></span></button>
  <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
  <div class="th-r"><span>السعر الكلي</span><b class="num">${fmt(x.price)}</b></div>
  <div class="th-r r"><span>المتبقي</span><b class="num">${fmt(x.rem)}</b></div>
  <div class="th-act"><button class="btn dark" data-a="req" data-id="${x.id}">اطلبها</button><button class="cmpbtn" data-a="cmp" data-id="${x.id}" aria-pressed="${S.cmp.includes(x.id)}"><i></i>قارن</button></div>
  </article>`;
}
const MT_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>';
const CD_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/></svg>';
const mtFace = (x) => (x.card && SVGC[x.id] ? SVGC[x.id]
  : `<span class="mt-ph"><span>${esc(x.zone || '')}</span>${x.alloc ? `<b class="num">${x.d}</b><small>الحي</small>` : '<b class="ua">غير<br>مخصصة</b>'}</span>`);
function mtile(x, i) {
  return `<button class="mt" data-a="unit" data-id="${x.id}" style="--i:${i}" aria-label="افتح تفاصيل القطعة ${esc(x.code)}">
  <span class="mt-m" data-mt="${x.id}">${mtFace(x)}${catBadge(x.card)}<span class="mt-a"><span class="num">${areaOf(x)}</span> م²</span></span>
  <span class="mt-t"><span class="mt-l1">${esc(x.zone || '')} · ${x.alloc ? 'الحي <span class="num">' + x.d + '</span>' : 'غير مخصصة'}</span>
  <span class="mt-l2"><b class="num">${fmt(x.paid)}</b><small class="num">(${fmt(x.price)})</small></span>${x.card && x.card.top ? `<span class="mt-r">${(x.card.why || []).map(esc).join(' · ')}</span>` : traitList(x.tr).length ? `<span class="mt-r">${traitList(x.tr).map(esc).join(' · ')}</span>` : ''}</span></button>`;
}
// the plan maps of the tiles on the screen, a few at a time (listing_map_svg: published plots only)
const mtQ = new Set(); let mtT = null, mtIO = null;
function mtFill(id) { const el = document.querySelector(`[data-mt="${id}"]`); if (el && SVGC[id]) { const keep = [...el.querySelectorAll('.mt-c,.mt-a')].map((n) => n.outerHTML).join(''); el.innerHTML = SVGC[id] + keep; el.classList.add('in'); } }
async function mtFetch() {
  const ids = [...mtQ]; mtQ.clear(); if (!ids.length) return;
  ids.forEach((id) => { SVGC[id] = SVGC[id] || ''; });
  const { data } = await sb.from('listing_map_svg').select('listing_id,svg').in('listing_id', ids);
  (data || []).forEach((r) => { SVGC[r.listing_id] = r.svg || ''; mtFill(r.listing_id); });
}
function mtWatch() {
  if (LV !== 'map') return;
  const need = [...app.querySelectorAll('[data-mt]')].filter((el) => { const x = U.find((u) => u.id === Number(el.dataset.mt)); return x && x.card && SVGC[x.id] === undefined; });
  if (!need.length) return;
  if (!('IntersectionObserver' in window)) { need.forEach((el) => mtQ.add(Number(el.dataset.mt))); mtFetch(); return; }
  if (!mtIO) mtIO = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) { mtIO.unobserve(e.target); const id = Number(e.target.dataset.mt); if (SVGC[id] === undefined) mtQ.add(id); } }); clearTimeout(mtT); mtT = setTimeout(mtFetch, 60); }, { rootMargin: '300px 0px' });
  need.forEach((el) => mtIO.observe(el));
}
// switching the view: the tiles turn into the cards (and back) in place where the browser can (View Transitions)
function vtNames() { app.querySelectorAll('.list.grid2 > *').forEach((el) => { const b = el.matches('[data-id]') ? el : el.querySelector('[data-id]'); if (b) el.style.viewTransitionName = 'u' + b.dataset.id; }); }
function setLV(v) {
  if (v === LV) return; LV = v; try { localStorage.setItem('telad-lv', v); } catch (e) { /* storage off */ }
  track('list_view', { view: v });
  if (document.startViewTransition && !RM()) { vtNames(); document.startViewTransition(() => { render(); vtNames(); }); } else render();
}
const lvSwitch = () => `<div class="lvsw" role="tablist" aria-label="طريقة العرض" data-v="${LV}"><i aria-hidden="true"></i><button role="tab" data-a="lv" data-v="map" aria-selected="${LV === 'map'}">${MT_IC}الخرايط</button><button role="tab" data-a="lv" data-v="card" aria-selected="${LV === 'card'}">${CD_IC}عرض الكروت</button></div>`;
function pager(total) {
  const pages = Math.ceil(total / PER); if (pages < 2) return '';
  const nums = [...new Set([1, 2, PAGE - 1, PAGE, PAGE + 1, pages - 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  let out = '', prev = 0;
  nums.forEach((n) => { if (n - prev > 1) out += '<span class="pg-gap">…</span>'; out += `<button class="num" data-a="page" data-p="${n}" aria-current="${n === PAGE ? 'page' : 'false'}" aria-label="صفحة ${n}">${n}</button>`; prev = n; });
  return `<nav class="pager" aria-label="صفحات القطع"><button data-a="page" data-p="${PAGE - 1}" ${PAGE === 1 ? 'disabled' : ''} aria-label="الصفحة السابقة">${BACK}</button>${out}<button data-a="page" data-p="${PAGE + 1}" ${PAGE === pages ? 'disabled' : ''} aria-label="الصفحة التالية" class="pg-next">${BACK}</button></nav>`;
}
// List order (24/11, owner's request): plots with a plot card first, then the rest, then the broker sheet uploaded on 23/11
// (listing_imports id 9, 128 plots) last; the visitor's sort applies inside each group.
const LAST_SHEET = 9;
// Plot category (2/12, plan): "★ مميزة" first by points (main and inner equal), then the other plots with a card, then
// the corridors (ممر, street 8 m or less), then no card, then the broker sheet. The visitor's sort applies inside each group.
const rank = (x) => (x.card ? (x.card.top ? 0 : x.card.mm ? 2 : 1) : x.imp === LAST_SHEET ? 4 : 3);
const pts = (x) => (x.card && x.card.top ? x.card.pts || 0 : 0);
let CAT = '';
const CATS = [['', 'الكل'], ['top', 'مميزة'], ['main', 'رئيسي'], ['in', 'داخلي']];
const catOk = (x) => !CAT || (x.card && (CAT === 'top' ? x.card.top : x.card.cat === CAT));
const catBar = (l) => (l.some((x) => x.card && x.card.cat) ? `<div class="catf" role="group" aria-label="نوع القطعة">${CATS.map(([k, t]) => `<button data-a="cat" data-k="${k}" aria-pressed="${CAT === k}">${k === 'top' ? '★ ' : ''}${t}</button>`).join('')}</div>` : '');
const catBadge = (c) => (c && c.cat ? `<span class="mt-c"><span class="${c.cat === 'main' ? 'c-main' : 'c-in'}">${c.cat === 'main' ? 'رئيسي' : 'داخلي'}</span>${c.top ? '<span class="c-top">★ مميزة</span>' : ''}</span>` : '');
function render() {
  if (VIEW === 'guide') { app.innerHTML = guidePageHTML(); renderDock(); return; }
  if (VIEW) { app.innerHTML = svcPageHTML(VIEW); renderDock(); return; }
  const srt = SORTS.find((s) => s[0] === S.sort)[2], zl = applyF(inZone()), us = zl.filter(catOk).sort((a, b) => rank(a) - rank(b) || pts(b) - pts(a) || srt(a, b)), fc = fCount(), zd = ZONES[S.zone];
  const zi = Object.keys(ZONES).indexOf(S.zone);
  const zoneTabs = Object.keys(ZONES).map((z) => `<button role="tab" data-a="zone" data-z="${z}" aria-pressed="${S.zone === z}">${z}<small class="num">${zcnt(z)}</small></button>`).join('');
  let body;
  if (!LOADED) body = '<div class="empty"><b>بنحمّل القطع...</b></div>';
  else if (LOADERR) body = '<div class="empty"><b>مقدرناش نحمّل القطع.</b><button class="btn primary" data-a="reload">جرب تاني</button></div>';
  else if (us.length) { const key = [S.zone, S.dist, S.sort, CAT, JSON.stringify(F)].join('|'); if (key !== listKey) { listKey = key; PAGE = 1; } PAGE = Math.min(PAGE, Math.ceil(us.length / PER)); body = us.slice((PAGE - 1) * PER, PAGE * PER).map(LV === 'map' ? mtile : thumb).join(''); }
  else if (fc) body = '<div class="empty"><b>مفيش قطع بالفلاتر دي.</b><span>وسّع الفلاتر أو امسحها.</span><button class="btn primary" data-a="fclear">امسح الفلاتر</button></div>';
  else body = `<div class="empty"><b>مفيش قطع معروضة ${S.dist === 'u' ? 'غير مخصصة في ' + S.zone : S.dist ? 'في الحي ' + S.dist : 'في ' + S.zone} دلوقتي.</b><span>سيب رقمك ونكلمك أول ما تنزل قطعة.</span><button class="btn primary" data-a="ask">بلّغني لما تنزل قطعة</button></div>`;
  app.innerHTML = `<nav class="nav in" id="nav"><button class="brand" data-a="top" aria-label="تِلاد">${LOGO}</button><button class="iconbtn" data-a="search" aria-label="ابحث برقم الحي أو كود القطعة">${SEARCH}</button><button class="cta" data-a="offer"><span class="plus">+</span>اعرض قطعتك</button></nav>
    <header class="band in"><h1>العقار <em>قرارٌ</em> لا صفقةٌ</h1><p>أراضي التقنين في القادسية والأمل، وحلول عقارية متكاملة.</p></header>
    <div class="scard"><div class="ztabs" role="tablist" aria-label="التقسيم">${zoneTabs}<i class="zink" style="right:${zi * 50}%"></i></div>
      <p class="pills-l">الحي</p>
      <div class="pkwrap pl">${SCROLL_ARROWS}<div class="pills" role="group" aria-label="أحياء ${S.zone}"><button class="${zcnt(S.zone) ? 'has' : ''}" data-a="dist" data-d="0" aria-pressed="${!S.dist}"><b>الكل</b><small class="num">${zcnt(S.zone)} قطعة</small></button>${zd.map((n) => `<button class="${cnt(n) ? 'has' : 'none'}" data-a="dist" data-d="${n}" aria-pressed="${S.dist === n}" aria-label="الحي ${n}، ${cnt(n)} قطعة"><b class="num">${n}</b><small>${cnt(n) ? cnt(n) + ' قطعة' : 'فاضي'}</small></button>`).join('')}</div></div></div>
    ${solutionsHTML()}
    <div class="in" id="units"><div class="toolbar"><h2>${distTitle() || 'كل أحياء ' + S.zone}</h2><span class="count"><span class="num">${us.length}</span> ${us.length === 1 ? 'قطعة' : 'قطع'}${us.length ? ` / <span class="num">${Math.ceil(us.length / PER)}</span> ${Math.ceil(us.length / PER) === 1 ? 'صفحة' : 'صفحات'}` : ''}</span></div>
    ${LOADED && !LOADERR && us.length ? lvSwitch() : ''}${LOADED && !LOADERR ? catBar(zl) : ''}<div class="lv-ctrl"><button class="lv-fbtn" data-a="filters" aria-pressed="${fc > 0}">${FILT}الفلاتر${fc ? ` <span class="num">(${fc})</span>` : ''}</button><label class="lv-sort"><span>ترتيب حسب</span><select data-sortsel aria-label="ترتيب حسب">${SORTS.map(([k, t]) => `<option value="${k}" ${S.sort === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><span class="zoomc" role="group" aria-label="عدد القطع في الصف"><button data-a="cols" data-d="1" aria-label="صغّر: قطع أكتر في الصف" ${COLS >= COLS_MAX ? 'disabled' : ''}>−</button><button data-a="cols" data-d="-1" aria-label="كبّر: قطع أقل في الصف" ${COLS <= COLS_MIN ? 'disabled' : ''}>+</button></span></div></div>
    <section class="list grid2 in${LV === 'map' ? ' mtl' : ''}" data-cols="${COLS}" style="--cols:${COLS}" aria-live="polite">${body}</section>${us.length ? pager(us.length) : ''}${guideCardHTML()}${whyHTML()}`;
  renderDock(); if (LV === 'map') mtWatch(); else { countUp(); reveal(); } pkInit();
}
// Services row: animated arrows on both sides hint that it scrolls; each hides at its end.
const SCROLL_ARROWS = '<button class="pk-ar r" data-a="pkscroll" data-dir="1" aria-label="مرّر للسابق" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><button class="pk-ar l" data-a="pkscroll" data-dir="-1" aria-label="مرّر لعرض المزيد"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>';
function pkSync() {
  app.querySelectorAll('.pkwrap').forEach((w) => {
    const p = w.querySelector('.picker,.pills'); if (!p) return; const max = p.scrollWidth - p.clientWidth, pos = Math.abs(p.scrollLeft);
    const r = w.querySelector('.pk-ar.r'), l = w.querySelector('.pk-ar.l');
    if (r) r.hidden = pos < 24; if (l) l.hidden = max - pos < 24;
  });
}
function pkInit() { app.querySelectorAll('.pkwrap .picker, .pkwrap .pills').forEach((p) => p.addEventListener('scroll', pkSync, { passive: true })); pkSync(); }
function renderDock() {
  const n = S.cmp.length;
  const tray = n ? `<div class="tray" role="status"><span>${n === 1 ? 'اختار قطعة تانية أو أكتر للمقارنة' : `<span class="num">${n}</span> قطع في المقارنة${n >= CMP_MAX ? ' (الحد الأقصى)' : ''}`}</span><button class="btn ghost" data-a="cmpclear">مسح</button>${n >= 2 ? '<button class="btn primary" data-a="compare">قارن</button>' : ''}</div>` : '';
  dock.innerHTML = tray + `<div class="dockrow"><button class="cta big" data-a="offer"><span class="plus">+</span>اعرض قطعتك</button>${wa('السلام عليكم، عايز أستفسر عن أراضي القادسية والأمل.', 'wa-round', '', { k: 'general', p: 'dock' })}</div>`;
}
function syncCmp() {
  app.querySelectorAll('.card').forEach((c) => { const b = c.querySelector('.cmpbtn'); if (!b) return; const on = S.cmp.includes(Number(b.dataset.id)); c.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  renderDock();
}

/* ---------- sheet with a back stack ---------- */
let stack = [];
function draw() {
  const top = stack[stack.length - 1], deep = stack.length > 1;
  pT.textContent = top.title; pB.innerHTML = top.body; pF.innerHTML = top.foot || ''; pF.hidden = !top.foot;
  pBack.innerHTML = deep ? BACK + 'رجوع' : XI; pBack.classList.toggle('x', !deep); pBack.setAttribute('aria-label', deep ? 'رجوع' : 'قفل');
  pB.classList.remove('swap'); void pB.offsetWidth; pB.classList.add('swap'); pB.scrollTop = 0;
  if (top.after) top.after();
}
function push(title, body, foot, after) {
  stack.push({ title, body, foot, after });
  if (sheet.hidden) { sheet.hidden = false; document.body.classList.add('lock'); void sheet.offsetWidth; sheet.classList.add('open'); }
  draw();
}
function replace(title, body, foot, after) { stack = []; push(title, body, foot, after); }
function back() { stack.pop(); if (!stack.length) return close(); draw(); }
function close() { sheet.classList.remove('open'); stack = []; O = null; document.body.classList.remove('lock'); setTimeout(() => { if (!stack.length) sheet.hidden = true; }, 300); }

// "بطاقة القطعة" (23/11): for a plot matched with the New Obour plan on the server (listings.map_card): where it is,
// the facade and two features. No plot number or block reaches the page. Plots without a clean match show no card.
const PC_IC = {
  card: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h6M7 13h10M7 17h4"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  face: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V8l8-4 8 4v12"/><path d="M4 20h16"/><path d="M9 20v-6h6v6"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/></svg>',
  dim: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 7l3-3M4 7l3 3M20 17H4M20 17l-3-3M20 17l-3 3"/></svg>',
};
// the map (drawn on the server, relative coordinates only): fetched when the plot is opened, then kept
const SVGC = {};
const mapHTML = (id) => (SVGC[id] ? `<div class="mapw">${SVGC[id]}</div><div class="pc-leg"><span><i style="background:#F0A63A"></i>القطعة</span><span><i style="background:#D5E6C8"></i>حديقة / مساحة خضراء</span><span><i style="background:#E6E9F2"></i>خدمات</span></div>` : '');
async function loadMap(id) {
  if (SVGC[id] !== undefined) return; SVGC[id] = '';
  const { data } = await sb.from('listing_map_svg').select('svg').eq('listing_id', id).maybeSingle();
  SVGC[id] = (data && data.svg) || '';
  const el = document.querySelector(`[data-pmap="${id}"]`); if (el && SVGC[id]) el.innerHTML = mapHTML(id);
}
function plotCard(x) {
  const c = x.card; if (!c) return '';
  const place = [esc(x.zone), x.alloc && x.d ? 'الحي <span class="num">' + x.d + '</span>' : ''].filter(Boolean).join(' · ');
  const row = (ic, k, v) => `<div class="pc-row"><i>${ic}</i><span><small>${k}</small><b>${v}</b></span></div>`;
  return `<section class="pcard" aria-label="بطاقة القطعة"><div class="pc-h"><span class="pc-brand">تِلاد</span><span class="pc-t">بطاقة القطعة</span></div>
    <div class="pc-map" data-pmap="${x.id}">${mapHTML(x.id)}</div>
    ${row(PC_IC.pin, 'المكان', place)}${row(PC_IC.face, 'الواجهة', esc(c.facade))}
    ${c.cat ? row(PC_IC.star, 'الفئة', `<span class="pc-cat"><span class="k ${c.cat}">${c.cat === 'main' ? 'رئيسي' : 'داخلي'}</span>${c.top ? '<span class="k top">★ مميزة</span>' : ''}${c.w ? `<span>على شارع <span class="num">${c.w}</span> م</span>` : ''}</span>`)
      + (c.top ? row(PC_IC.star, 'ليه مميزة', `<ul class="pc-why">${(c.why || []).map((w) => '<li>' + esc(w) + '</li>').join('')}</ul>`) : '')
      : (c.feats || []).slice(0, 2).map((f) => row(PC_IC.star, 'ميزة', esc(f))).join('')}${traitList(x.tr).length ? row(PC_IC.star, 'المميزات', esc(traitList(x.tr).join(' · '))) : ''}${c.dims ? row(PC_IC.dim, 'الأبعاد', esc(String(c.dims).replace(/^الأبعاد\s*/, ''))) : ''}
    <p class="pc-src">من مخطط مدينة العبور الجديدة. المساحات تقريبية.</p></section>`;
}
function openUnit(id) {
  const x = U.find((u) => u.id === id); if (!x) return;
  const pct = Math.round((x.paid / x.price) * 100), sv = svcs(x);
  if (x.card) loadMap(id);
  track('view_plot', plotParams(x));
  replace(`${where(x)} · ${areaOf(x)} م²`, `${plotCard(x)}<div class="hero-box"><span class="lbl">السعر الكلي</span><span class="price">${jm(x.price)}</span>
    <div class="bar"><i style="width:${pct}%"></i></div><div class="bar-l"><span>المطلوب دفعه<b class="num">${fmt(x.paid)}</b></span><span class="r">المتبقي<b class="num">${fmt(x.rem)}</b></span></div>
    <span class="code-row">${codeChip(x)}<button class="code-chip share-chip" data-a="share" data-id="${x.id}" aria-label="شارك القطعة">${SHARE}<span>شارك</span></button></span></div>
    <div class="kv"><div><span>المطلوب دفعه <small>(اللي هيتدفع للبائع)</small></span><b>${jm(x.paid)}</b></div><div><span>المتبقي <small>(اللي هيتدفع للجهاز)</small></span><b class="r">${jm(x.rem)}</b></div>${x.inst != null ? `<div><span>الأقساط المتبقية</span><b>${instTxt(x.inst)}</b></div>` : ''}</div>
    ${(x.pay.items || []).length ? `<details class="ri ri-u"><summary><span>بنود المتبقي</span><b>${jm(x.rem)}</b></summary><div class="ri-d">${x.pay.items.map((i) => `<div><span>${PAY_TXT[i.k] || i.k}${i.k === 'inst' && x.inst ? ` (${instTxt(x.inst)})` : ''}</span><b>${i.amt != null ? jm(i.amt) : '—'}</b></div>`).join('')}${[['موعد الاستكمال', x.pay.completion_due], ['موعد أول قسط', x.pay.inst_first], ['موعد آخر قسط', x.pay.inst_last]].filter(([, v]) => v).map(([l, v]) => `<div><span>${l}</span><b>${fmtMonth(v)}</b></div>`).join('')}<p>أسعار استرشادية، والنهائية بيحددها جهاز مدينة العبور الجديدة.</p></div></details>` : ''}
    <div class="kv"><div><span>المكان</span><b>${esc(x.zone)} · ${where(x)}</b></div><div><span>الحالة</span><b>${unitStatus(x)}</b></div>${bldRow(x)}
      ${x.af ? `<div><span>المساحة بعد التقنين</span><b><span class="num">${x.af}</span> م²</b></div>` : ''}${x.ao ? `<div><span>أصل المساحة</span><b><span class="num">${x.ao}</span> م²</b></div>` : ''}</div>
    ${sv.length || x.f || x.v ? `<div class="badges">${sv.map((t) => `<span class="bdg svc">${t}</span>`).join('')}${x.v === 'داخلي' ? '<span class="bdg">داخلي</span>' : ''}${faceTag(x) ? `<span class="bdg">واجهة ${x.f}</span>` : ''}</div>` : ''}
    <div class="ctx"><button data-a="svc" data-k="valuation">${LINE.value}<span><b>هل السعر مناسب؟</b>اطلب تقييم تِلاد قبل أن تقرر.</span></button><button data-a="svc" data-k="develop">${LINE.build}<span><b>تنوي البناء عليها؟</b>نطوّرها معك أو نشاركك فيها.</span></button></div>
`,
  `<button class="btn ghost" data-a="cmp" data-id="${id}">${S.cmp.includes(id) ? 'شيلها من المقارنة' : 'ضيفها للمقارنة'}</button><button class="btn primary" data-a="req" data-id="${id}">اطلب القطعة</button>${wa(waUnit(x), 'btn ghost wa-ic', '', { k: 'plot', c: x.code, p: 'sheet' })}`);
}
// Compare 2 to CMP_MAX units side by side; the table scrolls sideways on a phone.
// Compare 2 to CMP_MAX units side by side; the table scrolls sideways on a phone.
// Sorting: tap a row name (again to flip), or pick from the list above the table.
const CMP_ROWS = [['السعر الكلي', (x) => x.price, 'min', 1], ['المطلوب دفعه', (x) => x.paid, 'min', 1], ['المتبقي', (x) => x.rem, 'min', 1], ['الأقساط', (x) => x.inst ?? '—', '', 0], ['المساحة', (x) => areaOf(x), 'max', 0], ['سعر المتر', (x) => x.price / areaOf(x), 'min', 1]];
let CSORT = { r: -1, dir: 1 };
const cmpSortOpts = () => [['-1:1', 'بدون ترتيب (زي ما اخترتهم)'], ...CMP_ROWS.flatMap(([n], r) => (CMP_ROWS[r][2] || r === 3 ? [[`${r}:1`, `${n}: الأقل أولاً`], [`${r}:-1`, `${n}: الأعلى أولاً`]] : []))];
function cmpBody() {
  let us = S.cmp.map((id) => U.find((u) => u.id === id)).filter(Boolean);
  if (CSORT.r >= 0) { const f = CMP_ROWS[CSORT.r][1], v = (x) => { const n = f(x); return typeof n === 'number' ? n : Infinity; }; us = [...us].sort((a, b) => (v(a) - v(b)) * CSORT.dir); }
  const cell = (x, [, f, best, m]) => { const vals = us.map(f), v = f(x), top = best === 'min' ? Math.min(...vals) : Math.max(...vals);
    const g = best && v === top && vals.filter((w) => w === top).length < vals.length;
    return `<td class="${g ? 'best' : ''}">${m ? `<span class="num">${fmt(v)}</span>` : `<span class="num">${v}</span>${best === 'max' ? ' م²' : ''}`}</td>`; };
  const arrow = (r) => (CSORT.r === r ? `<i class="cs-ar">${CSORT.dir === 1 ? '▲' : '▼'}</i>` : '<i class="cs-ar off">⇅</i>');
  return `<label class="lv-sort cmp-sort"><span>رتّب حسب</span><select data-csort aria-label="رتّب المقارنة حسب">${cmpSortOpts().map(([v, t]) => `<option value="${v}" ${v === `${CSORT.r}:${CSORT.dir}` || (CSORT.r < 0 && v === '-1:1') ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <div class="cmpw"><table class="cmpt"><thead><tr><th></th>${us.map((x) => `<th><button data-a="unit" data-id="${x.id}">${x.alloc ? `الحي <b class="num">${x.d}</b>` : `${esc(x.zone)} <b>غير مخصصة</b>`}<small class="num">${esc(x.code)}</small></button></th>`).join('')}</tr></thead>
    <tbody>${CMP_ROWS.map((r, k) => `<tr${CSORT.r === k ? ' class="sorted"' : ''}><th><button class="cs-h" data-a="csort" data-r="${k}" aria-label="رتّب حسب ${r[0]}">${r[0]}${arrow(k)}</button></th>${us.map((x) => cell(x, r)).join('')}</tr>`).join('')}<tr><th>الخدمات</th>${us.map((x) => `<td>${svcs(x).join('، ') || '—'}</td>`).join('')}</tr></tbody></table></div>
    <p class="note">الخانة الملوّنة هي الأفضل في صفّها. اضغط على اسم أي صف (زي السعر الكلي) علشان ترتّب بيه، واضغط تاني تعكس الترتيب. المبالغ بالجنيه.</p>`;
}
function openCompare() {
  const n = S.cmp.filter((id) => U.some((u) => u.id === id)).length; if (n < 2) return;
  CSORT = { r: -1, dir: 1 }; replace(`مقارنة ${n} قطع`, cmpBody(), '');
}
function redrawCompare() { const top = stack[stack.length - 1]; if (!top) return; top.body = cmpBody(); pB.innerHTML = top.body; }
const contactFields = '<div class="field"><label for="rqN">اسمك</label><input id="rqN" autocomplete="name" maxlength="80"></div><div class="field"><label for="rqP">رقم موبايلك</label><input id="rqP" class="num" type="tel" inputmode="tel" placeholder="01xxxxxxxxx"></div><p class="err" id="rqE" hidden></p>';
function openReq(id) {
  const x = U.find((u) => u.id === id); if (!x) return; REQ = { listing_id: id };
  push('اطلب القطعة', `<p style="margin:0">قطعة <b class="num">${esc(x.code)}</b> ${x.alloc ? 'في الحي ' + x.d : 'غير مخصصة في ' + esc(x.zone)}. سيب اسمك ورقمك، وفريق تِلاد هيكلمك.</p>${contactFields}`, '<button class="btn primary" data-a="send">ابعت الطلب</button>', () => $('rqN').focus());
}
function openAsk() {
  REQ = { d: typeof S.dist === 'number' ? S.dist : 0, zone: S.zone };
  replace('بلّغني', `<p style="margin:0">${S.dist === 'u' ? 'عايز قطعة غير مخصصة في ' + S.zone + '؟' : S.dist ? 'عايز قطعة في الحي ' + S.dist + '؟' : 'مش لاقي اللي يناسبك في ' + S.zone + '؟'} قولنا وإحنا ندوّرلك.</p><div class="field money"><label for="akB">ميزانيتك التقريبية <span class="opt">اختياري</span></label><input id="akB" inputmode="numeric" placeholder="مثلاً 1000000"></div>${contactFields}`, '<button class="btn primary" data-a="send">ابعت</button>');
}
function openSearch() { replace('ابحث', '<div class="field"><label for="sq">رقم الحي أو كود القطعة</label><input id="sq" inputmode="search" autocomplete="off" placeholder="مثلاً 12 أو Q2611-103"></div><div class="sugg" id="sg"></div>', '', () => $('sq').focus()); }
function suggestions(text) {
  const t = toEn(text).trim(); if (!t) return '';
  const byCode = U.find((x) => x.code.toLowerCase() === t.toLowerCase());
  const n = (t.match(/\d+/g) || []).pop(); if (!n && !byCode) return '<p class="note">اكتب رقم الحي أو كود القطعة.</p>';
  const d = Number(n), out = [];
  if (!byCode && zoneOf(d)) out.push(`<button data-a="goDist" data-d="${d}"><span class="n num">${d}</span><span>الحي ${d}<small>${zoneOf(d)} · ${cnt(d) ? cnt(d) + ' قطعة' : 'مفيش قطع دلوقتي'}</small></span></button>`);
  const u = byCode || U.find((x) => x.id === d);
  if (u) out.push(`<button data-a="unit" data-id="${u.id}"><span class="n num">${u.alloc ? u.d : '—'}</span><span>القطعة ${esc(u.code)}<small>${areaOf(u)} م² · ${where(u)} · ${fmt(u.price)} ج.م</small></span></button>`);
  return out.join('') || `<p class="note">الرقم ${esc(n)} مش من أحياء القادسية ولا الأمل.</p>`;
}
function filterBody() {
  const ch = (k, opts, lbl = (v) => v) => `<div class="chips">${opts.map((v) => `<button class="chip" data-a="fchip" data-k="${k}" data-v="${v}" aria-pressed="${F[k].includes(v)}">${lbl(v)}</button>`).join('')}</div>`;
  // 4/12: المميزات أول حاجة، وتحت بحري وناصية تفصيلتهم (اختيار التفصيلة لوحده بيكفي)
  const sub = (k, key) => `<div class="chips trsub"><small>${TR_KEYS.find((t) => t[0] === key)[1]}:</small>${TR_SUB[key].map(([v, t]) => `<button class="chip" data-a="fchip" data-k="${k}" data-v="${v}" aria-pressed="${F[k].includes(v)}">${t}</button>`).join('')}</div>`;
  return `<div class="field"><span class="flbl">المميزات <small>اختار كل اللي عايزه</small></span>${ch('tr', TR_KEYS.map((t) => t[0]), (v) => TR_KEYS.find((t) => t[0] === v)[1])}${sub('trn', 'n')}${sub('trc', 'c')}</div>
  <div class="two"><div class="field money"><label for="f-pmax">السعر الكلي لحد</label><input id="f-pmax" data-f="pmax" inputmode="numeric" placeholder="أي مبلغ" value="${esc(F.pmax)}"></div><div class="field money"><label for="f-paidMax">المطلوب دفعه لحد</label><input id="f-paidMax" data-f="paidMax" inputmode="numeric" placeholder="أي مبلغ" value="${esc(F.paidMax)}"></div></div>
  <div class="field"><span class="flbl">المساحة <small>م²</small></span>${ch('area', [...AREAS, 'other'], (v) => (v === 'other' ? 'أخرى' : `<span class="num">${v}</span>`))}</div><div class="field"><span class="flbl">الأقساط المتبقية</span>${ch('inst', [1, 2, 3])}</div><div class="field"><span class="flbl">القطعة قدامها</span>${ch('view', FRONTS)}</div><div class="field"><span class="flbl">الواجهة</span>${ch('facade', FACADES)}</div>`;
}
const fGo = () => `اعرض ${applyF(inZone()).length} قطعة`;
function openFilters() { track('use_filter'); replace('الفلاتر', filterBody(), `<button class="btn ghost" data-a="fclear">مسح الكل</button><button class="btn primary" data-a="close" id="fGo">${fGo()}</button>`); }
const fRefresh = () => { const b = $('fGo'); if (b) b.textContent = fGo(); render(); };

/* ---------- offer: two pages, two paths (مخصصة / غير مخصصة) ---------- */
// Legalization rules and guide prices, from the Golden Beit platform (the city authority sets the final ones).
const SIZE_RULES = { minArea: 100, autoBelow: 751, roadCut: (a) => (a <= 300 ? 0.15 : 0.2), buyPerM: 3000, sellPerM: 700,
  pricePerM: (a) => (a <= 300 ? 1200 : 1400), adminFee: 0.015, waiverPerM: 180, instCount: 3, tiers: [209, 276, 300, 350, 400, 450, 500],
  // The authority's size table (18/11, the owner's decision): أصل المساحة below each limit → its official size. No choice.
  byArea: [[276, 209], [375, 276], [475, 350], [525, 400], [600, 450], [751, 500]] };
const r1 = (n) => Math.round(n * 10) / 10;
// شيك التقنين حسب أصل المساحة.
const checkFor = (a) => (!(a >= SIZE_RULES.minArea) ? null : a <= 300 ? 60000 : a <= 500 ? 100000 : 150000); // the city's table (24/11): up to 300 م², 301–500, above 500
// أصل المساحة → official size from the authority's table; the net after the road cut decides what is bought or sold → the bill.
// any: accept any official size as the pick (allocated plots already have their size).
function legalSize(a, pick, any) {
  if (!(a >= SIZE_RULES.minArea && a < SIZE_RULES.autoBelow)) return null;
  const cutPct = SIZE_RULES.roadCut(a), net = r1(a - a * cutPct);
  // The table gives the size; the seller may only go down to a smaller size from the table, never up.
  const base = (SIZE_RULES.byArea.find(([lim]) => a < lim) || [])[1];
  const options = SIZE_RULES.byArea.map(([, t]) => t).filter((t) => t <= base).reverse();
  let tier = base; if (options.includes(Number(pick))) tier = Number(pick);
  const missing = r1(Math.max(0, tier - net)), extra = r1(Math.max(0, net - tier));
  const buy = r1(missing * SIZE_RULES.buyPerM), sell = r1(extra * SIZE_RULES.sellPerM), perM = SIZE_RULES.pricePerM(tier); // by the area after legalization (24/11), not أصل المساحة
  const kept = Math.min(net, tier), legal = r1(kept * perM), total = r1(legal + buy - sell), admin = r1(total * SIZE_RULES.adminFee), grand = r1(total + admin);
  const quarter = r1(grand / 4), check = checkFor(a);
  return { a, cutPct, net, kept, tier, options, missing, extra, buy, sell, perM, legal, total, admin, grand, quarter, check, completion: r1(quarter - check) };
}
// The legalized size has to fit أصل المساحة: its size from the table or a smaller one, or less than it above 750 م².
function afCheck() {
  const a = num(O.ao), f = num(O.af); if (!(a >= SIZE_RULES.minArea) || !(f > 0)) return '';
  const c = legalSize(a);
  if (c) return c.options.includes(f) ? '' : `أصل المساحة ${a} م² مساحتها بعد التقنين في جدول الجهاز ${c.options[0]} م²${c.options.length > 1 ? `، وينفع تنزل لـ ${c.options.slice(1).join(' أو ')} بس` : ''}، ومينفعش تطلع. راجع المساحة بعد التقنين أو أصل المساحة.`;
  return f < a ? '' : 'المساحة بعد التقنين لازم تكون أقل من أصل المساحة، لأن جزء منها بيتخصم للطرق والخدمات. راجع الرقمين.';
}
const afWarn = () => { const m = afCheck(); return m ? `<p class="afwarn" role="alert">${m}</p>` : ''; };
let O = null, totPrev = 0, raf;
const blankO = () => ({ step: 0, alloc: '', onList: '', chk: '', stage: '', recvd: '', compd: '', compV: '', compDate: '', instSt: '', lastDate: '', instV: '', recvDate: '', instPaid: '', compDue: '', instFirst: '', instLast: '', zone: S.zone, d: typeof S.dist === 'number' ? S.dist : 0, nb: '', block: '', plot: '',
  ao: '', tier: '', af: '', afOther: false, f: '', v: '', seller: '', compM: '', instM: '', name: '', phone: '', phone2: '', desc: '', photo: null, letter: null, itemsOpen: false, err: '' });
const isU = () => O.alloc === 'no';
// The plot's size after legalization: chosen from أصل المساحة (غير مخصصة) or typed/picked (مخصصة).
const oArea = () => { if (!isU()) return num(O.af); const c = legalSize(num(O.ao), O.tier); return c ? c.tier : num(O.af); };
// The authority's bill, when it can be worked out from أصل المساحة.
const oCalc = () => (isU() ? legalSize(num(O.ao), O.tier) : num(O.ao) ? legalSize(num(O.ao), num(O.af), true) : null);
const ocalcFits = (c) => c && (isU() || c.tier === num(O.af));
// Month/year values are 'YYYY-MM'. 3 installments spread evenly from the first to the last (like the Golden Beit platform).
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const ymNum = (v) => (/^\d{4}-\d{2}$/.test(v || '') ? Number(v.slice(0, 4)) * 12 + Number(v.slice(5, 7)) - 1 : null);
const fmtMonth = (v) => { const n = ymNum(v); return n == null ? '' : `${MONTHS[n % 12]} ${Math.floor(n / 12)}`; };
const nowYm = () => { const d = new Date(); return d.getFullYear() * 12 + d.getMonth(); };
function instSched(first, last) {
  const a = ymNum(first), b = ymNum(last); if (a == null || b == null || b < a) return null;
  const k = SIZE_RULES.instCount; return Array.from({ length: k }, (_, i) => Math.round(a + ((b - a) * i) / (k - 1)));
}
const instPaidN = () => { const sc = instSched(O.instFirst, O.instLast); return sc ? sc.filter((m) => m <= nowYm()).length : 0; };
const received = () => !isU() && O.recvd === 'yes';
const instLeft = () => { const n = money().remN; return n == null ? SIZE_RULES.instCount : n; };
function monthPick(k, label, req) {
  const y0 = new Date().getFullYear(), mm = O[k + '_m'] || '', yy = O[k + '_y'] || '';
  return `<div class="pi-m"><span>${label} ${req ? '<em class="req">إجباري</em>' : '<em class="opt">اختياري</em>'}</span><span class="mpick">
    <select data-mo="${k}" data-part="m" aria-label="${label}: الشهر"><option value="">الشهر</option>${MONTHS.map((n, i) => { const v = String(i + 1).padStart(2, '0'); return `<option value="${v}" ${mm === v ? 'selected' : ''}>${n}</option>`; }).join('')}</select>
    <select data-mo="${k}" data-part="y" aria-label="${label}: السنة"><option value="">السنة</option>${Array.from({ length: 17 }, (_, i) => y0 - 8 + i).map((y) => `<option value="${y}" ${String(yy) === String(y) ? 'selected' : ''}>${y}</option>`).join('')}</select></span></div>`;
}
const STAGES = [['not_completed', 'مخصصة، غير مستكملة', 'لسه دفعة الاستكمال ما اتدفعتش.'], ['completed', 'مستكملة، غير مستلمة', 'الاستكمال اتدفع، ولسه القطعة ما اتستلمتش.'], ['received', 'مستلمة', 'القطعة اتستلمت والأقساط بدأت.']];
const stageTxt = (k) => (STAGES.find((s) => s[0] === k) || [])[1] || '';
const statusTxt = () => (isU() ? `غير مخصصة · ${O.onList === 'yes' ? 'على الكشف' : 'مش على الكشف'} · الشيك ${O.chk === 'paid' ? 'مدفوع' : 'مش مدفوع'}` : `مخصصة، ${received() ? 'مستلمة' : 'غير مستلمة'}${!received() && O.compd ? (O.compd === 'yes' ? ' · مستكملة' : ' · غير مستكملة') : ''}`);
// The stage the database keeps, from the two questions (1/12): مستلمة / غير مستلمة on page 1, and مستكملة / لسة on page 2.
const syncStage = () => { O.stage = isU() ? '' : O.recvd === 'yes' ? 'received' : O.compd === 'yes' ? 'completed' : O.compd === 'no' ? 'not_completed' : ''; };
const m2 = (n) => `<span class="num">${n}</span> م²`;
const jn = (n) => `<span class="num">${fmt(n)}</span>`;
// 1/12 (approved mock): the money page. المطلوب دفعه on top, then numbered questions (الاستكمال، الأقساط، مهلة البناء),
// then المتبقي and السعر الكلي. Allocated plots: completion paid or not; installments "خالصة" or "لسة" with the last
// installment's date (3 yearly installments ending on it: the ones past today are paid, the rest go into المتبقي).
// What the seller already paid to the authority shows under المطلوب دفعه for information only (it is inside that amount).
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const pDate = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3]); return isNaN(d) ? null : d; };
const addYears = (d, y) => { const x = new Date(d); x.setFullYear(x.getFullYear() + y); return x; };
const dmy = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
const isoD = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function untilTxt(d) {
  const t = today0(); if (d <= t) return ''; let m = (d.getFullYear() - t.getFullYear()) * 12 + d.getMonth() - t.getMonth(), x = new Date(t); x.setMonth(x.getMonth() + m);
  if (x > d) { m--; x = new Date(t); x.setMonth(x.getMonth() + m); }
  const days = Math.round((d - x) / 864e5), y = Math.floor(m / 12), mm = m % 12;
  return [y ? `${y} سنة` : '', mm ? `${mm} شهر` : '', days ? `${days} يوم` : ''].filter(Boolean).join(' و ') || 'النهارده';
}
const typed = (k) => String(O[k] || '').trim() !== '';
function fillAuto() {
  const m = money();
  [['compV', m.compAuto], ['instV', m.instAuto]].forEach(([k, a]) => { const e = $('o-' + k); if (e && !typed(k)) e.value = a != null ? fmt(a) : ''; });
}
function money() {
  const c = oCalc(), fits = ocalcFits(c), u = isU(), rc = received(), area = oArea(), K = SIZE_RULES.instCount;
  // Until the seller answers, the completion counts as unpaid and all 3 installments as remaining, so المتبقي and
  // السعر الكلي show from the start (1/12); the answers are still required before sending.
  const compUnpaid = u || (!rc && O.compd !== 'yes');
  const credit = compUnpaid && fits && c.completion < 0 ? -c.completion : 0;
  const compAuto = fits ? Math.round(Math.max(0, c.completion)) : null, comp = typed('compV') ? num(O.compV) : compAuto;
  const instAuto = fits ? Math.round(c.quarter - credit / K) : null, instV = typed('instV') ? num(O.instV) : instAuto;
  let sched = null, paidN = 0, remN = null, nextDue = null;
  if (O.instSt === 'done' && !u) { paidN = K; remN = 0; }
  else {
    remN = K; const L = !u && O.instSt === 'open' ? pDate(O.lastDate) : null;
    if (L) { const t = today0(); paidN = 0; sched = Array.from({ length: K }, (_, i) => addYears(L, i - (K - 1))); sched.forEach((d) => { if (d <= t) paidN++; else if (!nextDue) nextDue = d; }); remN = K - paidN; }
  }
  const items = [];
  if (u && O.chk === 'unpaid') items.push({ k: 'check', t: 'شيك التقنين', amt: checkFor(num(O.ao)) });
  if (area) items.push({ k: 'waiver', t: 'التنازل', amt: r1(area * SIZE_RULES.waiverPerM) });
  if (compUnpaid) items.push({ k: 'comp', t: 'الاستكمال', amt: comp, d: O.compDate });
  if (remN) items.push({ k: 'inst', t: `الأقساط المتبقية (${remN})`, amt: instV != null ? r1(instV * remN) : null });
  const rem = items.some((i) => i.amt == null) ? null : r1(items.reduce((sm, i) => sm + i.amt, 0));
  return { c, fits, u, rc, compUnpaid, credit, compAuto, comp, instAuto, instV, sched, paidN, remN, nextDue, items, rem };
}
const remTotal = () => money().rem;
const oTotal = () => { const s = num(O.seller), g = remTotal(); return s != null && g != null ? s + g : null; };
// مهلة البناء on the plot sheet (1/12): 5 years from the receipt date the seller wrote.
const bldRow = (x) => { const R = x.pay && pDate(x.pay.received_at); if (!R) return ''; const E = addYears(R, 5), t = untilTxt(E);
  return `<div><span>مهلة البناء</span><b>لحد <span class="num">${dmy(E)}</span>${t ? ` <small>· فاضل ${t}</small>` : ' <small>· خلصت</small>'}</b></div>`; };
const autoHint = (k, a) => `<small class="pq-h" id="h-${k}">${typed(k) ? (a != null ? `<button type="button" class="mlink" data-a="oauto" data-k="${k}">رجّع المحسوب (${fmt(a)})</button>` : '') : a != null ? 'محسوبة تلقائي · تقدر تغيّرها' : ''}</small>`;
const autoVal = (k, a) => esc(typed(k) ? O[k] : a != null ? fmt(a) : '');
const optQ = (k, v, b, sub) => `<button class="popt" data-a="oset" data-k="${k}" data-v="${v}" aria-pressed="${O[k] === v}"><b>${b}</b><small>${sub}</small></button>`;
function compCard(n, m) {
  const u = isU(); let h = `<div class="pq mq"><span class="pq-t"><i class="num">${n}</i>الاستكمال</span>`;
  if (!u) h += `<div class="pq-o">${optQ('compd', 'yes', 'مستكملة', 'الاستكمال اتدفع.')}${optQ('compd', 'no', 'لسة', 'الاستكمال لسه ما اتدفعش.')}</div>`;
  if (u || O.compd === 'no') {
    h += `<div class="two"><div class="field"><label for="o-compV">قيمة الاستكمال <span class="req">إجباري</span></label><input id="o-compV" data-o="compV" class="num" inputmode="numeric" placeholder="بالجنيه" value="${autoVal('compV', m.compAuto)}">${autoHint('compV', m.compAuto)}</div>
      <div class="field"><label for="o-compDate">تاريخ الاستحقاق ${u ? '<span class="opt">اختياري</span>' : '<span class="req">إجباري</span>'}</label><input id="o-compDate" data-o="compDate" type="date" value="${esc(O.compDate)}"></div></div>
      <span class="mtag rem">بيتحسب في المتبقي (على المشتري)</span>${m.credit ? `<p class="pq-h">الشيك أكبر من ربع التقنين، فليك ${jn(m.credit)} ج.م عند الجهاز. بتتخصم من الـ <span class="num">3</span> أقساط بالتساوي.</p>` : ''}`;
  } else if (O.compd === 'yes') {
    h += `<div class="field"><label for="o-compV">قيمة الاستكمال <span class="opt">اختياري</span></label><input id="o-compV" data-o="compV" class="num" inputmode="numeric" placeholder="بالجنيه" value="${autoVal('compV', m.compAuto)}">${autoHint('compV', m.compAuto)}</div><span class="mtag paid">اتدفع · جوه المطلوب دفعه</span>`;
  }
  return h + '</div>';
}
function instSumHTML(m) {
  const K = SIZE_RULES.instCount;
  if (!m.sched) return `<p class="pq-h">اختار تاريخ آخر قسط، والباقي بيتحسب لوحده: <span class="num">${K}</span> أقساط كل سنة، وآخرهم في التاريخ ده.</p>`;
  const t = today0(), v = m.instV;
  return `<div class="msched">${m.sched.map((d, i) => `<div><span>القسط <span class="num">${i + 1}</span> · <span class="num">${dmy(d)}</span></span><span class="${d <= t ? 'ok' : 'due'}">${d <= t ? 'اتدفع ✓' : 'لسه'}</span></div>`).join('')}</div>
    <div class="msum"><div><span>الأقساط المتبقية</span><b><span class="num">${m.remN}</span>${v != null ? ` × ${jn(v)} = ${jn(v * m.remN)} ج.م` : ''}</b></div>${m.nextDue ? `<div><span>أول قسط مستحق</span><b class="num">${dmy(m.nextDue)}</b></div><div><span>فاضل عليه</span><b>${untilTxt(m.nextDue)}</b></div>` : '<div><span>كل الأقساط عدّى ميعادها</span><b>اتدفعت</b></div>'}</div>`;
}
function instCard(n, m) {
  const u = isU(), K = SIZE_RULES.instCount; let h = `<div class="pq mq"><span class="pq-t"><i class="num">${n}</i>الأقساط</span>`;
  const valF = `<div class="field"><label for="o-instV">قيمة القسط ${m.instAuto == null ? '<span class="req">إجباري</span>' : ''}</label><input id="o-instV" data-o="instV" class="num" inputmode="numeric" placeholder="بالجنيه" value="${autoVal('instV', m.instAuto)}">${autoHint('instV', m.instAuto)}</div>`;
  if (u) return h + valF + `<p class="pq-h"><span class="num">${K}</span> أقساط، وأول قسط بيتدفع بعد سنة من موعد الاستكمال.</p></div>`;
  h += `<div class="pq-o">${optQ('instSt', 'done', 'خالصة', 'الأقساط كلها اتدفعت.')}${optQ('instSt', 'open', 'لسة', 'فيه أقساط لسه عليها.')}</div>`;
  if (O.instSt === 'done') h += `<p class="pq-h">الأقساط الـ<span class="num">${K}</span> اتدفعت، ومفيش أقساط في المتبقي.</p>`;
  if (O.instSt === 'open') h += `<div class="two"><div class="field"><label for="o-lastDate">تاريخ استحقاق آخر قسط <span class="req">إجباري</span></label><input id="o-lastDate" data-o="lastDate" type="date" value="${esc(O.lastDate)}"></div>${valF}</div><div id="instSum">${instSumHTML(m)}</div>`;
  return h + '</div>';
}
function bldHTML() {
  const R = pDate(O.recvDate); if (!R) return '<p class="pq-h">اكتب تاريخ الاستلام، ونحسب آخر ميعاد للبناء (<span class="num">5</span> سنين) والفاضل عليه.</p>';
  const E = addYears(R, 5), late = E <= today0();
  return `<div class="mbd"><div><span>آخر ميعاد للبناء (<span class="num">5</span> سنين)</span><b class="num">${dmy(E)}</b></div><div class="${late ? 'late' : ''}"><span>${late ? 'المهلة' : 'فاضل'}</span><b>${late ? 'خلصت' : untilTxt(E)}</b></div></div>`;
}
const bldCard = (n) => `<div class="pq mq"><span class="pq-t"><i class="num">${n}</i>مهلة البناء</span><div class="field"><label for="o-recvDate">تاريخ الاستلام <span class="req">إجباري</span></label><input id="o-recvDate" data-o="recvDate" type="date" value="${esc(O.recvDate)}"></div><div id="bldInfo">${bldHTML()}</div></div>`;
function insideHTML(m) {
  const L = [];
  if (!m.u && !m.rc && O.compd === 'yes' && m.comp) L.push(['الاستكمال اتدفع', m.comp]);
  if (m.paidN && m.instV != null) L.push([m.paidN === 1 ? 'قسط واحد اتدفع' : `<span class="num">${m.paidN}</span> أقساط اتدفعت`, m.paidN * m.instV]);
  return L.length ? `<div class="pin"><b>اللي البائع دفعه للجهاز قبل كده (للعلم)</b>${L.map(([t, v]) => `<div><span>${t}</span><span>${jn(v)} ج.م</span></div>`).join('')}</div>` : '';
}
function remListHTML(m) {
  return `<div class="mrem"><div class="mrem-h"><span>المتبقي <small>(اللي هيتدفع للجهاز)</small></span><b id="remN">${m.rem != null ? jn(m.rem) + ' <small>ج.م</small>' : '—'}</b></div>
    ${m.rem == null && !isU() && !num(O.ao) ? '<small class="mrem-n">اكتب أصل مساحتك فوق، والاستكمال والأقساط يتحسبوا تلقائي.</small>' : !isU() && ((!m.rc && !O.compd) || !O.instSt || (O.instSt === 'open' && !m.sched)) ? '<small class="mrem-n">محسوب لحد ما تجاوب: الاستكمال لسة، والأقساط الـ<span class="num">3</span> متبقية.</small>' : ''}
    ${m.items.map((i) => `<div class="mrem-i"><span>${i.t}${i.k === 'comp' && pDate(i.d) ? ' · <span class="num">' + dmy(pDate(i.d)) + '</span>' : ''}</span><b>${i.amt != null ? jn(i.amt) + ' <small>ج.م</small>' : '<span class="ri-q">اكتبها</span>'}</b></div>`).join('')}</div>`;
}
function legalBox() {
  const a = num(O.ao), c = legalSize(a, O.tier);
  if (!a) return '';
  if (!c) return `<p class="note">${a < SIZE_RULES.minArea ? `أقل أصل مساحة ${SIZE_RULES.minArea} م².` : 'للمساحات أكبر من 750 م²، اكتب المساحة بعد التقنين بنفسك.'}</p>${a >= SIZE_RULES.autoBelow ? `<div class="field"><label for="o-af">المساحة بعد التقنين (م²)</label><input id="o-af" data-o="af" inputmode="decimal" placeholder="مثلاً 400" value="${esc(O.af)}"></div><div id="afWarn">${afWarn()}</div>` : ''}`;
  const base = c.options[0], downs = c.options.slice(1), open = O.tierEdit || c.tier !== base;
  const opt = (t) => `<button class="lgo" data-a="otier" data-t="${t}" aria-pressed="${c.tier === t}"><b>${t === base ? '' : 'تنزل لـ '}<span class="num">${t}</span> م²</b>${t === base ? '<small>حسب جدول الجهاز</small>' : ''}</button>`;
  return `<div class="lgl">
    <span class="flbl">المساحة بعد التقنين${downs.length && !open ? ' <button class="lgl-ed" data-a="otedit" aria-label="تنزل لمساحة أصغر">✎</button>' : ''}</span><div class="lgl-o">${(open ? c.options : [base]).map(opt).join('')}</div>
    ${open ? '<p class="lgl-n">تقدر تنزل لمساحة أصغر وتبيع الزيادة للجهاز، ومينفعش تطلع لمساحة أكبر.</p>' : ''}
    <p class="lgl-n">الأسعار استرشادية، والنهائية بيحددها جهاز مدينة العبور الجديدة.</p></div>`;
}
// ملخص قطعتك (1/12، موكب الكوبون): كارت القطعة مصغر. الخريطة بتظهر بس لو الحي والمجاورة والبلوك ورقم القطعة
// متطابقين مع المخطط (offer_map_preview: الرسمة بس، من غير أرقام). بنسأل مرة واحدة لكل بيانات، وبعدها من الذاكرة.
const MAPC = {};
const mapKey = () => (isU() || !O.d || !O.nb || !String(O.block).trim() || !String(O.plot).trim() ? '' : [O.zone, O.d, O.nb, String(O.block).trim(), String(O.plot).trim(), num(O.af) || ''].join('|'));
// 3/12: offer_map_info gives the drawing plus what the plan says (facade and fronts). A matched plot doesn't ask
// "القطعة قدامها إيه؟": the plan answers it, and only ميدان / mall stay a small optional question.
function mapInfo() {
  const k = mapKey(); if (!k) return null;
  if (!(k in MAPC)) {
    MAPC[k] = null;
    const done = (v) => { MAPC[k] = v && typeof v === 'object' ? v : null; if (MAPC[k] && mapKey() === k) { const ps = $('psum'); if (ps) ps.innerHTML = summaryHTML(); const fb = $('frontsBox'); if (fb) fb.innerHTML = frontsHTML(); } };
    sb.rpc('offer_map_info', { p: { d: O.d, nb: +O.nb, block: String(O.block).trim(), plot: String(O.plot).trim(), area: num(O.af) || null } }).then(({ data }) => done(data), () => done(null));
  }
  return MAPC[k];
}
const mapPrev = () => { const i = mapInfo(); return i && typeof i.svg === 'string' && i.svg.startsWith('<svg') ? i.svg : ''; };
const NOT_IN_MAP = ['ميدان', 'مول خدمي حي', 'مول خدمي داخلي مجاورة'];
// What gets saved: the plan's answer when the plot matches (plus the seller's ميدان / mall), otherwise the seller's.
const effF = () => { const i = mapInfo(); return (i && i.facade) || O.f; };
const effV = () => { const i = mapInfo(); if (!i) return O.v; const mine = fronts(O.v), mf = i.fronts || []; return FRONTS.filter((x) => mf.includes(x) || (NOT_IN_MAP.includes(x) && mine.includes(x))).join('، '); };
function frontsHTML() {
  const i = mapInfo();
  if (!i) return `<div class="field"><span class="flbl">الواجهة</span><div class="chips">${DIRS.map((v) => `<button class="chip" data-a="ochip" data-k="f" data-v="${v}" aria-pressed="${O.f === v}">${v}</button>`).join('')}</div></div>
    <div class="field"><span class="flbl">القطعة قدامها إيه؟ <small>اختار كل اللي ينطبق</small></span><div class="chips">${FRONTS.map((v) => `<button class="chip" data-a="ochipm" data-k="v" data-v="${v}" aria-pressed="${fronts(O.v).includes(v)}">${v}</button>`).join('')}</div></div>`;
  const ln = (i.line || []).slice(); if (i.facade) ln.push('الواجهة ' + i.facade + (i.street ? ` على شارع <span class="num">${i.street}</span> م` : ''));
  return `<div class="field"><span class="flbl">من المخطط</span><div class="mapln">${ln.length ? ln.join(' · ') : 'مفيش حاجة مميزة قدامها في المخطط'}</div></div>
    <div class="field"><span class="flbl">قدامها ميدان أو مول؟ <span class="opt">اختياري</span></span><div class="chips">${NOT_IN_MAP.map((v) => `<button class="chip" data-a="ochipm" data-k="v" data-v="${v}" aria-pressed="${fronts(O.v).includes(v)}">${v}</button>`).join('')}</div></div>`;
}
function summaryHTML() {
  const m = money(), u = isU(), rc = received(), s = num(O.seller), t = s != null && m.rem != null ? s + m.rem : null, ar = oArea(), ao = num(O.ao), svg = mapPrev();
  const tags = u ? ['غير مخصصة', O.onList === 'yes' ? 'على الكشف' : 'مش على الكشف', `الشيك ${O.chk === 'paid' ? 'مدفوع' : 'مش مدفوع'}`]
    : ['مخصصة', rc ? 'مستلمة' : 'غير مستلمة', ...(!rc && O.compd ? [O.compd === 'yes' ? 'مستكملة' : 'غير مستكملة'] : []), ...(O.instSt === 'done' ? ['الأقساط خالصة'] : [])];
  { const f = u ? '' : effF(); if (f) tags.push(f === 'ناصية' ? 'ناصية' : 'واجهة ' + f); fronts(u ? '' : effV()).forEach((v) => { if (v !== 'ناصية' || f !== 'ناصية') tags.push(FRONT_TXT[v] || v); }); }
  const sub = u ? 'بتتعرض بالمنطقة والمساحة بس' : `المجاورة <span class="num">${esc(O.nb)}</span>${String(O.block).trim() ? ` · بلوك <span class="num">${esc(String(O.block).trim())}</span>` : ''} · رقم القطعة لفريق تِلاد بس`;
  const fact = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  const facts = `<div class="cpn-f">${fact('المساحة', ar ? m2(ar) : '—')}${fact('أصل المساحة', ao ? m2(ao) : '—')}${fact('سعر المتر', t != null && ar ? jn(t / ar) : '—')}</div>`;
  const paidB = []; if (!u && !rc && O.compd === 'yes' && m.comp) paidB.push(`الاستكمال ${jn(m.comp)}`); if (m.paidN && m.instV != null) paidB.push(`${m.paidN === 1 ? 'قسط واحد' : m.paidN === 2 ? 'قسطين' : `<span class="num">${m.paidN}</span> أقساط`} ${jn(m.paidN * m.instV)}`);
  const notes = [];
  if (paidB.length) notes.push(['✓', `اتدفع للجهاز قبل كده: ${paidB.join(' + ')}`]);
  if (m.nextDue) notes.push(['📅', `${m.remN === 1 ? 'آخر قسط' : 'أول قسط مستحق'} <b class="num">${dmy(m.nextDue)}</b> · فاضل <b>${untilTxt(m.nextDue)}</b>`]);
  const R = rc && pDate(O.recvDate); if (R) { const E = addYears(R, 5), l = untilTxt(E); notes.push(['🏗', `مهلة البناء لحد <b class="num">${dmy(E)}</b>${l ? ` · فاضل <b>${l}</b>` : ' · <b>خلصت</b>'}`]); }
  return `<div class="cpn-l"><b>ملخص قطعتك</b><small>راجعه قبل ما تبعت</small></div><div class="cpn">
    <div class="cpn-h"><div class="cpn-r"><span class="cpn-b">تِلاد</span><span class="cpn-c">الكود بيتحدد بعد الإرسال</span></div>
      <div class="cpn-p">${esc(O.zone)} · ${u ? 'غير مخصصة' : `الحي <span class="num">${O.d}</span>`}<small>${sub}</small></div>
      <div class="cpn-t">${tags.map((x, i) => `<span${i === 0 ? ' class="g"' : ''}>${x}</span>`).join('')}</div></div>
    ${svg ? `<div class="cpn-mf"><div class="cpn-m">${svg}<span>مكانها على مخطط العبور الجديدة</span></div>${facts}</div>` : facts}
    <div class="cpn-perf" aria-hidden="true"><i></i><i></i></div>
    <div class="cpn-mo">
      <div class="cpn-row paid"><span>المطلوب دفعه <small>(للبائع)</small></span><b>${s != null ? jn(s) : '—'}</b></div>
      <div class="cpn-row rem"><span>المتبقي <small>(للجهاز)</small></span><b>${m.rem != null ? jn(m.rem) : '—'}</b></div>
      ${m.items.length ? `<div class="cpn-sub">${m.items.map((i) => `<div><span>${i.t}${i.k === 'comp' && pDate(i.d) ? ' · <span class="num">' + dmy(pDate(i.d)) + '</span>' : ''}</span><span>${i.amt != null ? jn(i.amt) : '—'}</span></div>`).join('')}</div>` : ''}
      <div class="cpn-tot"><span>السعر الكلي</span><b>${t != null ? jn(t) + ' <small>ج.م</small>' : '—'}</b></div></div>
    ${notes.length ? `<div class="cpn-n">${notes.map(([i, x]) => `<div><i aria-hidden="true">${i}</i><span>${x}</span></div>`).join('')}</div>` : ''}</div>`;
}
const pBox = (k, l, sub, ph, extra = '') => { const v = num(O[k]); return `<label class="pbox${k === 'seller' ? ' pbig' + (v > 0 ? ' filled' : '') : ''}" for="o-${k}">${k === 'seller' ? '<i class="parrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 12h15M12 5l7 7-7 7"/></svg></i>' : ''}<span>${l} <small>(${sub})</small></span><input id="o-${k}" data-o="${k}" class="num" inputmode="numeric" placeholder="${ph}" value="${esc(O[k])}"><em class="echo" id="e-${k}">${v != null ? fmt(v) + ' ج.م' : ''}</em>${extra}</label>`; };
// The price as a tree, like the Golden Beit platform: إجمالي السعر → (للبائع) + (للجهاز) → بنود المتبقي → how each item was worked out.
const riAmt = (i) => (i.amt != null ? jn(i.amt) + ' <small>ج.م</small>' : '<span class="ri-q">اكتبها</span>');
const CHEV = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
// السعر الكلي: a plain label with "(للبائع) + (للجهاز)" under each other beside it, and the amount in a box next to them.
function ptotHTML() {
  const t = oTotal();
  return `<div class="ptl"><b>السعر الكلي</b><span class="pfx"><span>(اللي هيتدفع للبائع)</span><i aria-hidden="true">+</i><span>(اللي هيتدفع للجهاز)</span></span></div>
    <div class="ptbox"><span class="num" id="totN">${t != null ? fmt(t) : '—'}</span>${t != null ? ' <small>ج.م</small>' : ''}</div>`;
}
// Each item shows its amount; it opens only when there is a note or something to type.
// Which items are open, so a redraw keeps them open.
const OPEN = new Set();
function itemsHTML() {
  return [].map((i) => {
    const head = `<span class="pi-n">${i.t}</span><b class="pi-a" id="ra-${i.k}">${riAmt(i)}</b>`;
    if (!i.manual && !i.note && !i.extra && !i.rows) return `<div class="br pi"><div class="pi-s">${head}</div></div>`;
    return `<details class="br pi" data-k="${i.k}"${(i.manual && i.amt == null) || OPEN.has(i.k) ? ' open' : ''}><summary>${head}${CHEV}</summary><div class="pi-b">
      ${(i.rows || []).map(([l, v]) => `<div class="pi-r"><span>${l}</span><b>${v}</b></div>`).join('')}
      ${i.manual ? `<label class="pi-m"><span>${i.ml}</span><input data-o="${i.manual}" class="num" inputmode="numeric" placeholder="بالجنيه" value="${esc(O[i.manual])}"></label>` : ''}
      ${i.extra ? i.extra() : ''}
      ${i.note ? `<p>${i.note}</p>` : ''}</div></details>`;
  }).join('');
}
function remHTML() {
  const g = remTotal(), open = O.itemsOpen || g == null; if (open) O.itemsOpen = true; // once shown, it stays open until the seller hides it
  return `<div class="br-h"><span>المتبقي <small>(اللي هيتدفع للجهاز)</small></span><b id="remN">${g != null ? jn(g) + ' <small>ج.م</small>' : '—'}</b></div>
    <small class="br-s">المتبقي من إجمالي السعر، بيتحسب تلقائي من البنود.</small>
    <button type="button" class="items-btn" data-a="oitems" aria-expanded="${open}"><b>البنود</b><small>${open ? 'اضغط لإخفاء البنود' : 'اضغط لإظهار البنود'}</small>${CHEV}</button>
    ${open ? `<div class="ptree sub">${itemsHTML()}</div>` : ''}`;
}
const fileBox = (k, title, sub) => `<label class="fbox${O[k] ? ' has' : ''}"><input type="file" accept="image/*" data-file="${k}" hidden><span class="fic">${O[k] ? '✓' : '+'}</span><span><b>${title}</b><small>${O[k] ? esc(O[k].name) : sub}</small></span>${O[k] ? `<button type="button" class="fx" data-a="ofile-x" data-k="${k}" aria-label="شيل الصورة">×</button>` : ''}</label>`;
// One question of the path: big tappable options with a line of explanation each.
const pathQ = (n, title, k, opts, hint) => `<div class="pq"><span class="pq-t"><i class="num">${n}</i>${title}</span>${hint ? `<small class="pq-h">${hint}</small>` : ''}<div class="pq-o${opts.length > 3 ? ' sm' : ''}">${opts.map(([v, b, s]) => `<button class="popt" data-a="oset" data-k="${k}" data-v="${v}" aria-pressed="${String(O[k]) === String(v)}"><b>${b}</b>${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div></div>`;
const zoneSeg = () => `<div class="field"><span class="flbl">المنطقة</span><div class="seg">${Object.keys(ZONES).map((z) => `<button data-a="ozone" data-z="${z}" aria-pressed="${O.zone === z}">${z}</button>`).join('')}</div></div>`;
function pathUnallocated() {
  let h = pathQ(2, 'القطعة على الكشف؟', 'onList', [['yes', 'على الكشف', 'اسمك نزل في كشف المستحقين.'], ['no', 'مش على الكشف', 'لسه ما نزلتش في الكشف.']]);
  if (!O.onList) return h;
  // 1/12: a plot that is not on the list never has its check paid, so the question only shows for plots on the list;
  // off the list the check goes into the remaining amount by itself (O.chk = 'unpaid', set when picking "مش على الكشف").
  if (O.onList === 'yes') {
    h += pathQ(3, 'شيك التقنين مدفوع؟', 'chk', [['paid', 'مدفوع', 'داخل في المطلوب دفعه للبائع.'], ['unpaid', 'مش مدفوع', 'بيتحسب على المشتري ضمن المتبقي.']]);
    if (!O.chk) return h;
  }
  return h + `<div class="pq"><span class="pq-t"><i class="num">${O.onList === 'yes' ? 4 : 3}</i>المنطقة والمساحة</span><small class="pq-h">القطعة غير المخصصة بتتعرض بالمنطقة والمساحة بس، من غير رقم حي أو تفاصيل.</small>
    ${zoneSeg()}
    <div class="field"><label for="o-ao">أصل المساحة (م²) <span class="req">إجباري</span></label><input id="o-ao" data-o="ao" inputmode="decimal" placeholder="مثلاً 300" value="${esc(O.ao)}"></div>
    <div id="lglBox">${legalBox()}</div>
    <p class="pq-h">الاستكمال والأقساط في الصفحة التالية.</p></div>`;
}
// 1/12: the allocated path asks for the district, neighborhood, block and plot number (the block required for all since 2/12). With the
// place complete, only one image is asked: the allocation notice, or the receipt notice for a received plot.
let NBB = null;
const loadNbb = () => { if (NBB) return; NBB = {};
  sb.rpc('offer_nb_tiers').then(({ data }) => { if (data) { NBT = data; afRefresh(); } }); };
// 1/12: the sizes after legalization offered for an allocated plot are the ones the plan has in that district and
// neighborhood (offer_nb_tiers; a neighborhood the plan does not know offers them all). With أصل المساحة written,
// sizes above its tier in the authority's table are disabled (afCheck still refuses them). "مساحة تانية" stays.
let NBT = null;
const aoBase = () => { const a = num(O.ao); return a >= SIZE_RULES.minArea && a < SIZE_RULES.autoBelow ? (SIZE_RULES.byArea.find(([lim]) => a < lim) || [])[1] || null : null; };
const nbTiers = () => { const nt = NBT && O.d && O.nb ? NBT[O.d + '|' + O.nb] : null; return nt && nt.length ? SIZE_RULES.tiers.filter((t) => nt.includes(t)) : null; };
function afChipsHTML() {
  const nt = nbTiers(), list = nt || SIZE_RULES.tiers, b = aoBase(), on = (t) => !O.afOther && num(O.af) === t;
  return `<div class="chips">${list.map((t) => `<button class="chip num" data-a="oaf" data-v="${t}" aria-pressed="${on(t)}"${b && t > b ? ' disabled' : ''}>${t} م²</button>`).join('')}<button class="chip" data-a="oaf" data-v="other" aria-pressed="${O.afOther}">مساحة تانية</button></div>
    ${nt ? '<small class="pq-h">دي المساحات الموجودة في المجاورة دي في المخطط.</small>' : ''}${b && list.some((t) => t > b) ? `<small class="pq-h">أصل المساحة <span class="num">${num(O.ao)}</span> م² بيدّي لحد <span class="num">${b}</span> م² حسب جدول الجهاز.</small>` : ''}`;
}
// Drop a picked size that the neighborhood or أصل المساحة no longer allows, and redraw the size chips in place.
function afRefresh() {
  if (!O || isU()) return; const nt = nbTiers(), b = aoBase(), f = num(O.af);
  if (!O.afOther && f && ((nt && !nt.includes(f)) || (b && f > b))) O.af = '';
  const e = $('afChips'); if (e) e.innerHTML = afChipsHTML();
}
// 2/12 (owner): the block is required for every allocated plot, whatever the plan says
const needBlock = () => true;
const blkTag = () => `<span id="blkReq" class="${needBlock() ? 'req' : 'opt'}">${needBlock() ? 'إجباري' : 'اختياري'}</span>`;
const noticeName = () => (O.recvd === 'yes' ? 'إخطار الاستلام' : 'إخطار التخصيص');
function pathAllocated() {
  let h = pathQ(2, 'القطعة مستلمة؟', 'recvd', [['no', 'غير مستلمة', 'لسه ما اتستلمتش من الجهاز.'], ['yes', 'مستلمة', 'اتستلمت، وليها محضر استلام.']]);
  if (!O.recvd) return h;
  let n = 3;
  const afOn = (t) => !O.afOther && num(O.af) === t;
  return h + `<div class="pq"><span class="pq-t"><i class="num">${n++}</i>مكان القطعة</span>${zoneSeg()}
    <div class="field"><span class="flbl">رقم الحي</span><div class="dgrid">${ZONES[O.zone].map((d) => `<button class="num" data-a="od" data-d="${d}" aria-pressed="${O.d === d}">${d}</button>`).join('')}</div></div>
    <div class="two"><div class="field"><label for="o-nb">المجاورة <span class="req">إجباري</span></label><select id="o-nb" data-o="nb"><option value="">اختار</option>${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}" ${String(O.nb) === String(i + 1) ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></div><div class="field"><label for="o-block">البلوك ${blkTag()}</label><input id="o-block" data-o="block" maxlength="40" value="${esc(O.block)}"></div></div>
    <div class="field"><label for="o-plot">رقم القطعة <span class="req">إجباري</span> <span class="opt">لفريق تِلاد بس</span></label><input id="o-plot" data-o="plot" maxlength="40" value="${esc(O.plot)}"></div></div>
    <div class="pq"><span class="pq-t"><i class="num">${n++}</i>المساحة</span>
    <div class="field"><span class="flbl">المساحة بعد التقنين</span><div id="afChips">${afChipsHTML()}</div></div>
    ${O.afOther ? `<div class="field"><label for="o-af">اكتب المساحة (م²)</label><input id="o-af" data-o="af" inputmode="decimal" placeholder="مثلاً 320" value="${esc(O.af)}"></div>` : ''}
    <div class="field"><label for="o-ao">أصل المساحة (م²) <span class="opt">اختياري</span></label><input id="o-ao" data-o="ao" inputmode="decimal" placeholder="مثلاً 300" value="${esc(O.ao)}"><small class="pq-h">لو كتبتها، بنحسب الاستكمال والأقساط تلقائي.</small></div><div id="afWarn">${afWarn()}</div></div>
    <div class="pq"><span class="pq-t"><i class="num">${n++}</i>تفاصيل القطعة <span class="opt">اختياري</span></span>
    <div id="frontsBox">${frontsHTML()}</div>
    <div class="field"><span class="flbl">الصورة <span class="req">إجباري</span></span><div class="fboxes">${fileBox('letter', 'صورة ' + noticeName(), 'لفريق تِلاد فقط، ومش بتظهر للناس')}</div></div></div>`;
}
function offerBody() {
  const top = `<div class="steps"><i class="${O.step > 0 ? 'done' : 'on'}"></i><i class="${O.step === 1 ? 'on' : ''}"></i></div><p class="step-n">صفحة <span class="num">${O.step + 1}</span> من <span class="num">2</span>: <b>${O.step ? 'السعر وبياناتك' : 'القطعة'}</b></p>`;
  const err = O.err ? `<p class="err" role="alert">${esc(O.err)}</p>` : '';
  if (O.step === 0) {
    return top + pathQ(1, 'القطعة مخصصة؟', 'alloc', [['yes', 'مخصصة', 'طلع لها جواب تخصيص، وليها رقم حي وقطعة.'], ['no', 'غير مخصصة', 'لسه ما اتخصصتش، ومالهاش رقم حي.']])
      + (O.alloc === 'no' ? pathUnallocated() : O.alloc === 'yes' ? pathAllocated() : '') + err;
  }
  const m = money(); let qn = 1;
  return top + `<div class="pchip">${esc(statusTxt())}<button data-a="oback">تعديل</button></div>
    ${pBox('seller', 'المطلوب دفعه', 'اللي هيتدفع للبائع', 'اكتب المبلغ', `<div id="pinside">${insideHTML(m)}</div>`)}
    ${isU() ? '' : `<div class="maob"><label for="o-ao">لو عايز حساب تقريبي للاستكمال والأقساط، اكتب أصل مساحتك</label><span class="maob-in"><input id="o-ao" data-o="ao" class="num" inputmode="decimal" placeholder="مثلًا 300" value="${esc(O.ao)}"><i>م²</i></span><div id="aoWarn2">${afWarn()}</div></div>`}
    ${m.rc ? '<p class="pq-h mnote">القطعة مستلمة، يعني الاستكمال اتدفع أكيد.</p>' : compCard(qn++, m)}${instCard(qn++, m)}${m.rc ? bldCard(qn++) : ''}
    <div id="remBox">${remListHTML(m)}</div>
    <div class="ptrow" id="ptot">${ptotHTML()}</div>
    <p class="lgl-n">بنود المتبقي محسوبة بأسعار استرشادية، والنهائية بيحددها جهاز مدينة العبور الجديدة.</p>
    <div class="two"><div class="field"><label for="o-name">اسمك</label><input id="o-name" data-o="name" autocomplete="name" maxlength="80" value="${esc(O.name)}"></div><div class="field"><label for="o-phone">رقم موبايلك</label><input id="o-phone" data-o="phone" class="num" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" value="${esc(O.phone)}"></div></div>
    <div class="field"><label for="o-phone2">رقم هاتف تاني <small>(اختياري)</small></label><input id="o-phone2" data-o="phone2" class="num" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" value="${esc(O.phone2)}"></div>
    <div class="field"><label for="o-desc">وصف <span class="opt">اختياري</span></label><textarea id="o-desc" data-o="desc" maxlength="1000">${esc(O.desc)}</textarea></div>
    <div class="field" id="psum">${summaryHTML()}</div>` + err;
}
const offerFoot = () => `${O.step ? '<button class="btn ghost" data-a="oback">رجوع</button>' : ''}<button class="btn primary" data-a="onext">${O.step ? 'ابعت للمراجعة' : 'التالي'}</button>`;
// Redraw the form; sections already on screen don't replay their entrance animation, only new ones do.
function drawOffer(keepScroll) {
  const st = pB.scrollTop, top = stack[stack.length - 1], seen = pB.querySelectorAll('.pq').length;
  top.body = offerBody(); top.foot = offerFoot(); pB.innerHTML = top.body; pF.innerHTML = top.foot;
  if (keepScroll) { pB.querySelectorAll('.pq').forEach((e, i) => { if (i < seen) e.style.animation = 'none'; }); pB.scrollTop = st; }
}
function openOffer() { OPEN.clear(); O = blankO(); loadNbb(); totPrev = 0; replace('اعرض قطعتك', offerBody(), offerFoot()); }
function validate() {
  const n = (k) => num(O[k]);
  if (O.step === 0) {
    if (!O.alloc) return 'اختار: القطعة مخصصة ولا غير مخصصة؟';
    if (isU()) {
      if (!O.onList) return 'اختار: القطعة على الكشف ولا لأ؟'; if (O.onList === 'yes' && !O.chk) return 'اختار: شيك التقنين مدفوع ولا لأ؟';
      if (!(n('ao') > 0)) return 'اكتب أصل المساحة.'; if (n('ao') < SIZE_RULES.minArea) return `أقل أصل مساحة ${SIZE_RULES.minArea} م².`;
      if (n('ao') >= SIZE_RULES.autoBelow && !(n('af') > 0)) return 'اكتب المساحة بعد التقنين.'; return afCheck();
    }
    if (!O.recvd) return 'اختار: القطعة مستلمة ولا لأ؟';
    if (!O.d) return 'اختار رقم الحي.'; if (!O.nb) return 'اختار المجاورة.'; if (needBlock() && !String(O.block).trim()) return 'اكتب رقم البلوك.';
    if (!String(O.plot).trim()) return 'اكتب رقم القطعة.'; if (!(n('af') > 0)) return 'اختار المساحة بعد التقنين.';
    if (n('ao') > 0 && n('ao') < SIZE_RULES.minArea) return `أقل أصل مساحة ${SIZE_RULES.minArea} م².`;
    if (!O.letter) return `ارفع صورة ${noticeName()}.`; return afCheck();
  }
  if (!(n('seller') > 0)) return 'اكتب المطلوب دفعه (اللي هيتدفع للبائع).';
  const m = money();
  if (!isU()) { const w = afCheck(); if (w) return w; }
  if (!isU() && !m.rc && !O.compd) return 'اختار: القطعة مستكملة ولا لسة؟';
  if (m.compUnpaid && m.comp == null) return 'اكتب قيمة الاستكمال.';
  if (!isU() && !m.rc && O.compd === 'no' && !pDate(O.compDate)) return 'اختار تاريخ استحقاق الاستكمال.';
  if (!isU() && !O.instSt) return 'اختار: الأقساط خالصة ولا لسة؟';
  if (!isU() && O.instSt === 'open' && !pDate(O.lastDate)) return 'اختار تاريخ استحقاق آخر قسط.';
  if (!isU() && O.recvd === 'yes' && !pDate(O.recvDate)) return 'اكتب تاريخ الاستلام (من محضر الاستلام).';
  if ((isU() || O.instSt === 'open') && !(m.instV > 0)) return 'اكتب قيمة القسط.';
  if (O.name.trim().length < 2) return 'اكتب اسمك.'; if (!/^01[0125]\d{8}$/.test(toEn(O.phone).replace(/\D/g, ''))) return 'اكتب رقم موبايل مصري صح، زي 01012345678.'; const p2 = toEn(O.phone2).replace(/\D/g, ''); if (p2 && !/^01[0125]\d{8}$/.test(p2)) return 'الرقم التاني مش صح. اكتبه زي 01012345678، أو سيبه فاضي.'; return '';
}
// Live total + summary while typing.
function refreshPrice() {
  const m = money(), put = (id, h) => { const e = $(id); if (e) e.innerHTML = h; };
  put('remBox', remListHTML(m)); put('pinside', insideHTML(m)); put('instSum', instSumHTML(m)); put('bldInfo', bldHTML());
  ['compV', 'instV'].forEach((k) => { const e = $('h-' + k); if (e) e.outerHTML = autoHint(k, k === 'compV' ? m.compAuto : m.instAuto); });
  const ps = $('psum'); if (ps) ps.innerHTML = summaryHTML();
  const box = $('ptot'); if (!box) return; const t = oTotal(); box.innerHTML = ptotHTML(); if (t == null) { totPrev = 0; return; }
  box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  const el = $('totN'), from = totPrev, to = t, t0 = performance.now(); cancelAnimationFrame(raf);
  const step = (tt) => { const k = Math.min(1, (tt - t0) / 350), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) raf = requestAnimationFrame(step); };
  if (RM()) el.textContent = fmt(to); else raf = requestAnimationFrame(step);
  totPrev = to;
}
// Photos: shrink on the phone before upload (max 1600px JPEG), then store under incoming/.
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file); const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
  } catch (e) { return file.size <= 3e6 && /^image\/(jpeg|png|webp)$/.test(file.type) ? file : null; }
}
async function uploadTo(bucket, file) {
  if (!file) return null; const blob = await shrink(file); if (!blob) return null;
  const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2));
  const path = `incoming/${id}.jpg`;
  const { error } = await sb.storage.from(bucket).upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: false });
  return error ? null : path;
}
async function submitOffer(btn) {
  btn.disabled = true; btn.textContent = O.photo || O.letter ? 'بنرفع الصور...' : 'بيتبعت...';
  const cur = O;
  const [photo, letter] = await Promise.all([uploadTo('listing-photos', O.photo), uploadTo('allocation-letters', O.letter)]);
  if (O !== cur) return;
  btn.textContent = 'بيتبعت...';
  syncStage();
  const area = oArea(), ao = num(O.ao), u = isU(), m = money(), c = m.c, fits = m.fits, K = SIZE_RULES.instCount, n = m.remN == null ? K : m.remN;
  // Dates stay 'YYYY-MM' in the old keys (the dashboard and the plot sheet read them), with the full day in the new ones.
  const L = !u && O.instSt === 'open' ? pDate(O.lastDate) : null, first = L ? addYears(L, -(K - 1)) : null, ym = (d) => (d ? isoD(d).slice(0, 7) : null);
  const pay = { v: 2, items: m.items.map((i) => ({ k: i.k, amt: i.amt })), inst_value: m.instV, inst_count: K, inst_left: n, inst_paid: m.paidN,
    inst_done: !u && O.instSt === 'done', comp_paid: !u && (m.rc || O.compd === 'yes'), ...(!u && !m.rc && O.compd === 'yes' && m.comp != null ? { comp_value: m.comp } : {}),
    completion_due: m.compUnpaid && O.compDate ? O.compDate.slice(0, 7) : null, completion_due_date: m.compUnpaid && O.compDate ? O.compDate : null,
    inst_first: ym(first), inst_last: ym(L), inst_last_date: L ? O.lastDate : null, received_at: !u && m.rc && pDate(O.recvDate) ? O.recvDate : null,
    auto: !!fits && !typed('compV') && !typed('instV'), ...(fits ? { net: c.net, tier: c.tier, check: c.check } : {}) };
  const p = { allocated: !u, on_list: u ? O.onList === 'yes' : null, check_paid: u ? O.onList === 'yes' && O.chk === 'paid' : null, stage: u ? '' : O.stage, pay,
    zone: O.zone, district: u ? null : O.d, neighborhood: u ? '' : O.nb, block: u ? '' : O.block, plot_number: u ? '' : O.plot, area_orig: ao, area_final: area,
    facade: u ? '' : effF(), view_type: u ? '' : effV(), price: oTotal(), paid: num(O.seller), inst_left: n, description: O.desc, name: O.name.trim(),
    phone: toEn(O.phone).replace(/\D/g, ''), phone2: toEn(O.phone2).replace(/\D/g, ''), photo: u ? null : photo, letter: u ? null : letter, vid: statVid() };
  sb.rpc('submit_offer', { p }).then(({ data, error }) => {
    if (!O) return;
    if (error) { O.err = errMsg(error, 'مقدرناش نبعت الإعلان. جرب تاني.'); drawOffer(true); pB.scrollTop = 1e6; return; }
    const failed = !!((O.photo && !photo) || (O.letter && !letter));
    track('generate_lead', { lead_type: 'seller_offer', zone: O.zone || '', allocated: O.alloc === 'no' ? 'no' : 'yes' }); close(); showPop(String(data), failed);
  });
}
// Success popup after an offer: formal Arabic, with the unit code ready to copy.
function showPop(code, photoFailed) {
  const c = esc(code);
  $('popC').innerHTML = `<div class="pop-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
    <h3 id="popT">تم استلام إعلانك بنجاح</h3>
    <p>شكرًا لك. سيراجع فريق تِلاد بيانات قطعتك، وستُنشر فور اعتمادها.</p>${photoFailed ? '<p class="pop-hint">تعذّر رفع إحدى الصور. يمكنك إرسالها لنا عبر واتساب مع كود الوحدة.</p>' : ''}
    <span class="pop-lbl">كود وحدتك</span>
    <button class="pop-code" data-a="copy" data-code="${c}" aria-label="نسخ كود الوحدة ${c}"><span class="num">${c}</span><span class="cp">${COPY}<span class="cp-l">نسخ</span></span></button>
    <p class="pop-hint">احتفظ بهذا الكود، واذكره عند التواصل مع فريق تِلاد بخصوص إعلانك.</p>
    <div class="pop-acts">${wa(`السلام عليكم، أضفت قطعتي على تِلاد، وكود الوحدة ${code}.`, 'btn ghost', 'تواصل عبر واتساب', { k: 'seller', c: code, p: 'seller' })}<button class="btn dark" data-a="popclose">تم</button></div>`;
  const p = $('pop'); p.hidden = false; document.body.classList.add('lock');
  void p.offsetWidth; p.classList.add('open');
}
function closePop() { const p = $('pop'); p.classList.remove('open'); document.body.classList.remove('lock'); setTimeout(() => { p.hidden = true; }, 250); }
function sendRequest(btn) {
  const n = $('rqN'), p = $('rqP'), e = $('rqE');
  const name = n ? n.value.trim() : '', phone = p ? toEn(p.value).replace(/\D/g, '') : '';
  if (name.length < 2) { e.hidden = false; e.textContent = 'اكتب اسمك.'; return; }
  if (!/^01[0125]\d{8}$/.test(phone)) { e.hidden = false; e.textContent = 'اكتب رقم موبايل مصري صح، زي 01012345678.'; return; }
  const payload = { name, phone, vid: statVid() };
  if (REQ?.listing_id) payload.listing_id = REQ.listing_id;
  else { if (REQ?.zone) payload.zone = REQ.zone; if (REQ?.d) payload.district = REQ.d; const b = num($('akB')?.value); if (b != null) payload.budget = b; }
  const label = btn.textContent; btn.disabled = true; btn.textContent = 'بيتبعت...';
  sb.rpc('submit_request', { p: payload }).then(({ error }) => {
    if (error) { btn.disabled = false; btn.textContent = label; e.hidden = false; e.textContent = errMsg(error, 'مقدرناش نبعت الطلب. جرب تاني.'); return; }
    { const x = REQ && REQ.listing_id ? U.find((u) => u.id === REQ.listing_id) : null; track('generate_lead', { lead_type: x ? 'buy_plot' : 'find_plot', ...(x ? plotParams(x) : { zone: (REQ && REQ.zone) || '' }) }); }
    doneSheet('وصل طلبك', 'فريق تِلاد هيكلمك قريب.');
  });
}
function doneSheet(t, s) { replace('تمام', `<div class="done"><i><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i><b>${t}</b><span>${s}</span></div>`, '<button class="btn primary" data-a="close">تمام</button>'); }
function copyCode(btn) {
  const c = btn.dataset.code;
  const lab = btn.querySelector('.cp-l');
  const ok = () => { toast('تم نسخ الكود ' + c); btn.classList.add('copied'); if (lab) lab.textContent = 'تم النسخ';
    setTimeout(() => { btn.classList.remove('copied'); if (lab) lab.textContent = 'نسخ'; }, 1600); };
  const fallback = () => { const r = document.createRange(); r.selectNodeContents(btn.querySelector('.num')); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); toast('الكود محدد، يمكنك نسخه الآن'); };
  try { navigator.clipboard.writeText(c).then(ok, fallback); } catch (e) { fallback(); }
}
// Share a plot's own page (25/11): the phone's share menu where there is one, otherwise the link is copied.
function sharePlot(id) {
  const x = U.find((u) => u.id === id); if (!x) return;
  const url = location.origin + '/plot/' + encodeURIComponent(x.code), title = `${x.alloc ? 'أرض مخصصة' : 'أرض غير مخصصة'} ${areaOf(x)} م² · ${where(x)} · ${x.zone}`;
  track('share', { method: navigator.share ? 'share_menu' : 'copy', content_type: 'plot', item_id: x.code });
  if (navigator.share) { navigator.share({ title, text: title + ' على تِلاد', url }).catch(() => {}); return; }
  const done = () => toast('اتنسخ لينك القطعة');
  try { navigator.clipboard.writeText(url).then(done, () => toast(url)); } catch (e) { toast(url); }
}
let tT;
function toast(m) { const t = $('toast'); t.querySelector('span').textContent = m; t.hidden = false; clearTimeout(tT); tT = setTimeout(() => { t.hidden = true; }, 2200); }

/* ---------- events ---------- */
document.addEventListener('click', (ev) => {
  const w = ev.target.closest('a[href*="wa.me"]'); if (w && root.contains(w)) { track('contact_whatsapp', { place: w.className || '' }); waFromLink(w); }
  const t = ev.target.closest('[data-a]'); if (!t || !root.contains(t)) return;
  const a = t.dataset.a, id = Number(t.dataset.id);
  switch (a) {
    case 'top': window.scrollTo({ top: 0, behavior: 'smooth' }); break;
    case 'zone': S.zone = t.dataset.z; S.dist = 0; track('select_zone', { zone: S.zone }); render(); break;
    case 'dist': S.dist = t.dataset.d === 'u' ? 'u' : Number(t.dataset.d); track('select_district', { zone: S.zone, district: S.dist === 'u' ? 'غير مخصصة' : String(S.dist) }); render(); $('units')?.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); break;
    case 'cols': setCols(COLS + Number(t.dataset.d)); break;
    case 'lv': setLV(t.dataset.v); break;
    case 'cat': CAT = t.dataset.k || ''; track('plot_cat', { cat: CAT || 'all' }); render(); break;
    case 'page': PAGE = Number(t.dataset.p); render(); $('units')?.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); break;
    case 'pkscroll': t.closest('.pkwrap')?.querySelector('.picker,.pills')?.scrollBy({ left: Number(t.dataset.dir) * 180, behavior: RM() ? 'auto' : 'smooth' }); break;
    case 'pick': {
      const sl = $('picker')?.scrollLeft || 0;
      S.pick = S.pick === t.dataset.k ? null : t.dataset.k; if (S.pick) track('view_service', { service: S.pick }); render();
      const pr = $('picker'); if (pr) { pr.scrollLeft = sl; pkSync(); }
      document.querySelector('.sdetail')?.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'nearest' }); break;
    }
    case 'svc': openSvc(t.dataset.k); break;
    case 'home': goHome(); break;
    case 'guide': openGuide(); break;
    case 'sq': SF.a[t.dataset.i] = t.dataset.v; SF.err = ''; redrawSF(); break;
    case 'sch': SF.ch = t.dataset.v; redrawSF(); break;
    case 'stime': SF.time = SF.time === t.dataset.v ? '' : t.dataset.v; redrawSF(); break;
    case 'snext': svcNext(); break;
    case 'sback': SF.step = 0; SF.err = ''; redrawSF(); break;
    case 'ssend': svcSend(t); break;
    case 'goDist': S.dist = Number(t.dataset.d); S.zone = zoneOf(S.dist); close(); render(); break;
    case 'sort': S.sort = t.dataset.s; render(); break;
    case 'reload': LOADED = false; render(); load(); break;
    case 'copy': ev.stopPropagation(); copyCode(t); break;
    case 'share': ev.stopPropagation(); sharePlot(id); break;
    case 'unit': openUnit(id); break;
    case 'cmp': {
      if (!S.cmp.includes(id)) track('use_compare');
      if (S.cmp.includes(id)) S.cmp = S.cmp.filter((v) => v !== id); else { if (S.cmp.length >= CMP_MAX) { toast(`الحد الأقصى ${CMP_MAX} قطع في المقارنة. شيل قطعة الأول.`); break; } S.cmp.push(id); }
      if (stack.length) { const b = pF.querySelector('[data-a="cmp"]'); if (b) { b.textContent = S.cmp.includes(id) ? 'شيلها من المقارنة' : 'ضيفها للمقارنة'; stack[stack.length - 1].foot = pF.innerHTML; } }
      syncCmp(); toast(S.cmp.includes(id) ? 'اتضافت للمقارنة' : 'اتشالت من المقارنة'); break;
    }
    case 'cmpclear': S.cmp = []; syncCmp(); break;
    case 'compare': openCompare(); break;
    case 'csort': { const r = Number(t.dataset.r); CSORT = CSORT.r === r ? { r, dir: -CSORT.dir } : { r, dir: CMP_ROWS[r][2] === 'max' ? -1 : 1 }; redrawCompare(); break; }
    case 'req': openReq(id); break;
    case 'ask': openAsk(); break;
    case 'search': openSearch(); break;
    case 'filters': openFilters(); break;
    case 'fchip': { const k = t.dataset.k, v = /^\d+$/.test(t.dataset.v) ? Number(t.dataset.v) : t.dataset.v; F[k] = F[k].includes(v) ? F[k].filter((x) => x !== v) : [...F[k], v]; t.setAttribute('aria-pressed', F[k].includes(v)); fRefresh(); break; }
    case 'fclear': F = F0(); if ($('fGo')) { pB.innerHTML = filterBody(); stack[stack.length - 1].body = pB.innerHTML; } fRefresh(); break;
    case 'offer': openOffer(); break;
    case 'ozone': if (O.zone !== t.dataset.z) { O.zone = t.dataset.z; O.d = 0; } drawOffer(true); break;
    case 'od': O.d = Number(t.dataset.d); O.err = ''; afRefresh(); drawOffer(true); break;
    case 'oset': { const k = t.dataset.k, v = t.dataset.v; if (String(O[k]) === v) break; O[k] = k === 'instPaid' ? Number(v) : v; O.err = '';
      if (k === 'alloc') { O.onList = ''; O.chk = ''; O.stage = ''; O.recvd = ''; O.compd = ''; O.instSt = ''; O.instPaid = ''; O.tier = ''; O.af = ''; O.afOther = false; }
      if (k === 'recvd') { O.compd = ''; O.instSt = ''; }
      if (k === 'onList') O.chk = v === 'no' ? 'unpaid' : '';
      if (k === 'stage') O.instPaid = '';
      const qi = [...pB.querySelectorAll('.pq')].indexOf(t.closest('.pq'));
      drawOffer(true); requestAnimationFrame(() => { const nx = pB.querySelectorAll('.pq')[qi + 1]; if (!nx) return; const top = nx.getBoundingClientRect().top - pB.getBoundingClientRect().top;
        if (top > pB.clientHeight * 0.6) pB.scrollTo({ top: pB.scrollTop + top - 12, behavior: RM() ? 'auto' : 'smooth' }); }); break; }
    case 'oauto': O[t.dataset.k] = ''; drawOffer(true); break;
    case 'oitems': O.itemsOpen = !(O.itemsOpen || remTotal() == null); { const rb = $('remBox'); if (rb) rb.innerHTML = remHTML(); } stack[stack.length - 1].body = offerBody(); break;
    case 'oaf': if (t.dataset.v === 'other') { O.afOther = true; O.af = ''; } else { O.afOther = false; O.af = t.dataset.v; } O.err = ''; drawOffer(true); if (O.afOther) $('o-af')?.focus(); break;
    // Facade / view chips: flip in place, no redraw (a redraw flickers the whole form).
    case 'ochipm': { const k = t.dataset.k, cur = fronts(O[k]), v = t.dataset.v; O[k] = (cur.includes(v) ? cur.filter((x) => x !== v) : FRONTS.filter((x) => x === v || cur.includes(x))).join('، ');
      t.setAttribute('aria-pressed', String(fronts(O[k]).includes(v))); stack[stack.length - 1].body = offerBody(); break; }
    case 'ochip': { const k = t.dataset.k; O[k] = O[k] === t.dataset.v ? '' : t.dataset.v;
      t.parentElement.querySelectorAll('[data-a="ochip"]').forEach((b) => b.setAttribute('aria-pressed', String(O[k] === b.dataset.v)));
      stack[stack.length - 1].body = offerBody(); break; }
    case 'otedit': O.tierEdit = true; { const lb = $('lglBox'); if (lb) lb.innerHTML = legalBox(); } break;
    case 'otier': O.tier = Number(t.dataset.t); { const lb = $('lglBox'); if (lb) lb.innerHTML = legalBox(); } stack[stack.length - 1].body = offerBody(); break;
    case 'ofile-x': ev.preventDefault(); O[t.dataset.k] = null; drawOffer(true); break;
    case 'oback': O.step = 0; O.err = ''; drawOffer(); pB.scrollTop = 0; break;
    case 'onext': {
      const e = validate(); O.err = e;
      if (e) { drawOffer(true); pB.scrollTop = 1e6; break; }
      if (O.step === 0) { O.step = 1; totPrev = 0; drawOffer(); pB.scrollTop = 0; pB.classList.remove('swap'); void pB.offsetWidth; pB.classList.add('swap'); break; }
      submitOffer(t); break;
    }
    case 'send': sendRequest(t); break;
    case 'popclose': closePop(); break;
    case 'back': back(); break;
    case 'close': close(); break;
  }
});
let fbT;
document.addEventListener('input', (ev) => {
  const el = ev.target; if (!root.contains(el)) return;
  if (el.dataset.sf !== undefined && SF) { SF[el.dataset.sf] = el.value; return; }
  if (el.dataset.sa !== undefined && SF) { SF.a[el.dataset.sa] = el.value; return; }
  if (el.id === 'sq') { $('sg').innerHTML = suggestions(el.value); return; }
  if (el.dataset.f) { F[el.dataset.f] = el.value; fRefresh(); return; }
  if (el.dataset.o && O) {
    const k = el.dataset.o; O[k] = el.value;
    if (k === 'ao') { O.tier = ''; O.tierEdit = false; const lb = $('lglBox'); if (lb) lb.innerHTML = legalBox(); }
    if (k === 'ao' || k === 'af') { const w = $('afWarn'); if (w) w.innerHTML = afWarn(); }
    stack[stack.length - 1].body = offerBody();
    const e = $('e-' + k); if (e) { const v = num(el.value); e.textContent = v != null ? fmt(v) + ' ج.م' : ''; }
    if (k === 'seller') el.closest('.pbox')?.classList.toggle('filled', num(el.value) > 0);
    if (k === 'nb') { const b = $('blkReq'); if (b) b.outerHTML = blkTag(); afRefresh(); }
    if (O.step === 0 && ['nb', 'block', 'plot', 'af'].includes(k)) { clearTimeout(fbT); fbT = setTimeout(() => { const fb = $('frontsBox'); if (fb && O) fb.innerHTML = frontsHTML(); }, 700); }
    if (k === 'ao' && !isU()) { if (O.step === 0) { afRefresh(); const w = $('afWarn'); if (w) w.innerHTML = afWarn(); } else { fillAuto(); const w = $('aoWarn2'); if (w) w.innerHTML = afWarn(); } }
    if (['seller', 'compM', 'instM', 'compV', 'instV', 'compDate', 'lastDate', 'recvDate'].includes(k) || (k === 'ao' && O.step === 1)) refreshPrice();
  }
});
document.addEventListener('change', (ev) => {
  const el = ev.target; if (!root.contains(el)) return;
  if (O && O.step === 1 && el.dataset.o === 'ao') { drawOffer(true); return; }
  if (el.dataset.mo && O) {
    const k = el.dataset.mo; O[k + '_' + el.dataset.part] = el.value; const m = O[k + '_m'], y = O[k + '_y']; O[k] = m && y ? `${y}-${m}` : '';
    const rb = $('remBox'); if (rb) { rb.querySelectorAll('details.pi[open]').forEach((d) => OPEN.add(d.dataset.k)); rb.innerHTML = remHTML(); }
    stack[stack.length - 1].body = offerBody(); refreshPrice(); return;
  }
  if (el.dataset.file && O) { const f = el.files && el.files[0]; if (f) { O[el.dataset.file] = f; drawOffer(true); } return; }
  if (el.dataset.csort !== undefined) { const [r, d] = el.value.split(':').map(Number); CSORT = { r, dir: d }; redrawCompare(); return; }
  if (el.dataset.sortsel === undefined) return;
  S.sort = el.value; render(); $('units')?.scrollIntoView({ block: 'start' });
});
document.addEventListener('toggle', (ev) => { const d = ev.target; if (d.matches && d.matches('details.pi') && d.dataset.k) { if (d.open) OPEN.add(d.dataset.k); else OPEN.delete(d.dataset.k); } }, true);
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && !$('pop').hidden) { closePop(); return; }
  if (ev.key === 'Escape' && !sheet.hidden) back();
  if (ev.key === 'Enter' && ev.target.id === 'sq') { const b = document.querySelector('#sg button'); if (b) b.click(); }
});
let pinch = null;
const inList = (t) => t && t.closest && t.closest('.list.grid2');
const tDist = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
app.addEventListener('touchstart', (e) => { if (e.touches.length === 2 && inList(e.target)) pinch = { d: tDist(e) }; }, { passive: true });
app.addEventListener('touchmove', (e) => {
  if (!pinch || e.touches.length !== 2) return; e.preventDefault();
  const r = tDist(e) / pinch.d;
  if (r < 0.75) { setCols(COLS + 1); pinch.d = tDist(e); } else if (r > 1.33) { setCols(COLS - 1); pinch.d = tDist(e); }
}, { passive: false });
app.addEventListener('touchend', (e) => { if (e.touches.length < 2) pinch = null; }, { passive: true });
let swp = null;
app.addEventListener('touchstart', (e) => { swp = e.touches.length === 1 && inList(e.target) ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
app.addEventListener('touchend', (e) => {
  if (!swp || e.touches.length) { swp = null; return; }
  const dx = e.changedTouches[0].clientX - swp.x, dy = e.changedTouches[0].clientY - swp.y; swp = null;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) setLV(LV === 'map' ? 'card' : 'map');
}, { passive: true });
// iOS Safari: keep its page zoom off while pinching inside the list.
document.addEventListener('gesturestart', (e) => { if (inList(e.target)) e.preventDefault(); });
let lastY = 0;
window.addEventListener('scroll', () => {
  const y = window.scrollY, n = $('nav'); if (n) n.classList.toggle('scrolled', y > 30);
  // The bottom bar steps aside while scrolling down so it never sits on top of a card.
  if (y > lastY + 6 && y > 220 && !S.cmp.length) dock.classList.add('away');
  else if (y < lastY - 6 || y < 220) dock.classList.remove('away');
  lastY = y;
}, { passive: true });

// A shared link like www.telad-group.com/#invest opens that service page directly.
if (SVC[location.hash.slice(1)]) { startSF(location.hash.slice(1)); VIEW = location.hash.slice(1); }
else if (location.hash === '#guide') VIEW = 'guide';
statVisit();
render(); load();
}
