// Plots from a WhatsApp group export (2/12): the sales team posts each plot as one message (free Egyptian Arabic text,
// usually as the caption of the allocation notice photo) plus a photo or two. This file reads the export in the browser:
// parse the chat (iPhone and Android, Arabic or English) -> group each plot text with its photos -> pull the fields out by
// rules. Nothing here talks to the server; the desk sends the rows to desk_import like an Excel sheet.

const AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
export const toEn = (s) => String(s ?? '').replace(/[٠-٩۰-۹]/g, (c) => String(AR.indexOf(c) >= 0 ? AR.indexOf(c) : FA.indexOf(c)));
const clean = (s) => toEn(s).replace(/[‎‏‪-‮⁦-⁩⁠﻿]/g, '');
const nrm = (s) => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْـ]/g, '');

// ---------- 1) the chat text -> messages ----------
// iPhone:  [11/23/26, 1:21:53 PM] Name: text      (attachments: <attached: 00000012-PHOTO-...jpg> / <مرفق: ...>)
// Android: 23/11/2026, 1:21 م - Name: text          (attachments: IMG-20261123-WA0012.jpg (file attached) / (ملف مرفق))
const IOS = /^\[(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})[,،]?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp]\.?[Mm]\.?|ص|م)?\]\s?([^:]{1,60}?):\s?([\s\S]*)$/;
const AND = /^(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})[,،]?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp]\.?[Mm]\.?|ص|م)?\s+[-–]\s([^:]{1,60}?):\s?([\s\S]*)$/;
const START = /^(\[)?\d{1,2}[/.]\d{1,2}[/.]\d{2,4}[,،]?\s+\d{1,2}:\d{2}/;
const ATT = /<(?:attached|مرفق):\s*([^>]+?)>|([\w\- ]+\.(?:jpe?g|png|webp|heic|mp4|opus|pdf|vcf))\s*\((?:file attached|ملف مرفق|الملف مرفق)\)/gi;
const OMIT = /<(?:image|video|media|sticker|GIF|document|audio)?\s*omitted>|<Media omitted>|<تم استبعاد الوسائط>|تم استبعاد الصورة|image omitted|<الوسائط محذوفة>/gi;
const SYS = /this message was deleted|تم حذف هذه الرسالة|messages and calls are end-to-end encrypted|الرسائل والمكالمات مشفرة|created group|added|left$|joined|changed (the )?(subject|group|this group)|غادر|انضم|أضاف|غيّر|تمت إضافة|<album message>|<رسالة ألبوم>/i;
const IMG = /\.(jpe?g|png|webp)$/i;

export function parseChat(raw) {
  const lines = clean(raw).replace(/\r\n?/g, '\n').split('\n'), heads = [];
  lines.forEach((l, i) => { if (START.test(l)) heads.push(i); });
  const parts = heads.map((h, k) => lines.slice(h, heads[k + 1] ?? lines.length).join('\n'));
  const tmp = [];
  for (const p of parts) {
    const m = p.match(IOS) || p.match(AND); if (!m) continue;
    tmp.push({ a: +m[1], b: +m[2], y: +m[3], h: +m[4], mi: +m[5], s: +(m[6] || 0), ap: m[7] || '', sender: m[8].trim(), body: m[9] });
  }
  // day/month order: a field above 12 decides; otherwise the order that keeps the chat going forward in time
  const dmy = tmp.some((t) => t.a > 12) ? true : tmp.some((t) => t.b > 12) ? false : (() => {
    const back = (d) => { let n = 0, prev = 0; tmp.forEach((t) => { const v = (d ? t.b * 40 + t.a : t.a * 40 + t.b); if (v < prev) n++; prev = v; }); return n; };
    return back(true) <= back(false);
  })();
  const out = [];
  tmp.forEach((t, i) => {
    const day = dmy ? t.a : t.b, mon = dmy ? t.b : t.a, yr = t.y < 100 ? 2000 + t.y : t.y;
    let h = t.h; const pm = /^(p|م)/i.test(t.ap), am = /^(a|ص)/i.test(t.ap);
    if (pm && h < 12) h += 12; if (am && h === 12) h = 0;
    const at = new Date(yr, mon - 1, day, h, t.mi, t.s);
    let body = t.body, fwd = false; const atts = [];
    if (/^\s*\[(Forwarded|تمت إعادة التوجيه|معاد توجيهها)\]\s*/i.test(body)) { fwd = true; body = body.replace(/^\s*\[[^\]]+\]\s*/, ''); }
    body = body.replace(ATT, (x, a, b) => { const f = (a || b || '').trim(); if (f) atts.push(f); return ' '; });
    let omitted = 0; body = body.replace(OMIT, () => { omitted++; return ' '; });
    const text = body.replace(/[ \t]+\n/g, '\n').trim();
    const sys = !text && !atts.length && !omitted ? true : SYS.test(text) && text.length < 80;
    out.push({ i, at, sender: t.sender, text: sys ? '' : text, atts, omitted, fwd, sys, deleted: /deleted|تم حذف/.test(t.body) });
  });
  return out;
}

// ---------- 2) money and numbers in Egyptian sales text ----------
const N = String.raw`\d[\d,.]*`;
const numOf = (s) => {
  let t = String(s || '').replace(/[,،]/g, '');
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); // 1.800.000 / 99.375 / 45.340: dots are thousands
  const v = Number(t); return Number.isFinite(v) ? v : null;
};
// "مليون 670" 1,670,000 · "2 مليون و 200 الف" · "٢.٥ مليون" · "820 الف" · "1400" (thousands) · "1.875.000"
export function money(s, small = true) {
  const t = nrm(clean(s)).replace(/ج\.?\s?م|جنيه|جنية/g, ' ');
  let m = t.match(new RegExp(String.raw`(?:(${N})\s*)?مليون\s*(?:و\s*)?(?:(${N})\s*(الف|ألف)?)?`));
  if (m) {
    const mm = m[1] ? numOf(m[1]) : 1; let r = m[2] ? numOf(m[2]) : 0;
    if (mm == null || r == null) return null;
    if (r && r < 1000) r *= 1000;
    return Math.round(mm * 1e6 + r);
  }
  m = t.match(new RegExp(String.raw`(${N})\s*(?:الف|ألف|الاف|k)\b`));
  if (m) { const v = numOf(m[1]); return v == null ? null : v >= 1000 ? Math.round(v) : Math.round(v * 1000); }
  m = t.match(new RegExp(String.raw`(${N})`));
  if (!m) return null;
  const v = numOf(m[1]); if (v == null) return null;
  return small && v > 0 && v < 10000 ? Math.round(v * 1000) : Math.round(v);
}

// ---------- 3) the fields of one plot text ----------
const QD = [8, 9, 10, 12, 17, 20, 22, 23], AD = [28, 29, 30, 31, 32, 33, 35, 36];
const TIERS = [209, 276, 350, 400, 450, 500];
const ORD = { الاول: 1, الثاني: 2, التاني: 2, الثالث: 3, التالت: 3, الرابع: 4, الخامس: 5, السادس: 6, السابع: 7, الثامن: 8, التامن: 8, التاسع: 9, العاشر: 10,
  الاولي: 1, الثانيه: 2, التانيه: 2, الثالثه: 3, التالته: 3, الرابعه: 4, الخامسه: 5, السادسه: 6, السابعه: 7, الثامنه: 8, التامنه: 8, التاسعه: 9, العاشره: 10 };
const PHONE = /(?:\+?\s*2\s*0\s*)?(?:0\s*)?1[0125](?:[\s-]*\d){8}/g;
const phoneOf = (s) => { const d = String(s).replace(/\D/g, '').replace(/^20(?=1)/, '').replace(/^(?=1[0125]\d{8}$)/, '0'); return /^01[0125]\d{8}$/.test(d) ? d : null; };
export const senderPhone = (sender) => phoneOf(clean(sender));

export function extract(raw) {
  const T = clean(raw), t = nrm(T).replace(/\d\ufe0f?\u20e3/gu, ' ').replace(/[\p{Extended_Pictographic}\ufe0f•*]/gu, ' ');
  const lines = t.split('\n').map((l) => l.trim());
  const o = { zone: '', district: '', nb: '', block: '', plot: '', area_final: '', area_orig: '', paid: '', pm: '', comp: '', comp_paid: false, waiver: '',
    inst_v: '', inst_n: '', inst_done: false, received: null, phones: [], party: '', notes: [] };
  // place
  if (/قاد[يى]?س|القادسيه|قاديسيه/.test(t)) o.zone = 'القادسية'; else if (/(^|[^ء-ي])(ال)?امل([^ء-ي]|$)/.test(t)) o.zone = 'الأمل';
  let m = t.match(/(?:^|[^ء-ي])(?:ال)?حي\s*(?:رقم\s*)?(?:ال\s*)?(\d{1,2})(?!\d)/) || t.match(/\bحي(\d{1,2})\b/);
  if (m) o.district = +m[1]; else { m = t.match(/الحي\s+(ال\S+)/); if (m && ORD[m[1]]) o.district = ORD[m[1]]; }
  if (o.district && QD.includes(o.district) && !o.zone) o.zone = 'القادسية';
  if (o.district && AD.includes(o.district) && !o.zone) o.zone = 'الأمل';
  if (o.district && !QD.includes(o.district) && !AD.includes(o.district)) { o.notes.push('الحي ' + o.district + ' مش من أحيائنا'); o.district = ''; }
  if (o.district && ((o.zone === 'القادسية' && !QD.includes(o.district)) || (o.zone === 'الأمل' && !AD.includes(o.district)))) o.notes.push('الحي مش في المنطقة المكتوبة');
  m = t.match(/(?:مجاور[هة]|المجاوره|مج|(?:^|\s)ج)\s*(?:رقم\s*)?(\d{1,2})(?!\d)/);
  if (m) o.nb = +m[1]; else { m = t.match(/المجاوره\s+(ال\S+)/); if (m && ORD[m[1]]) o.nb = ORD[m[1]]; }
  m = t.match(/بلوك\s*(?:رقم\s*)?(\d{2,6})/); if (m) o.block = m[1];
  m = t.match(/(?:قطع[هة]|القطعه)\s*رقم\s*(\d{1,4})(?!\d)/) || t.match(/رقم\s*(?:الارض|القطعه)\s*(\d{1,4})(?!\d)/) || t.match(/(?:^|[\s\n])ق\s*(\d{1,4})(?!\d)/)
    || t.match(/(?:^|\n)\s*رقم\s*(\d{1,4})\s*(?:\n|$)/);
  if (m) o.plot = m[1];
  else { m = t.match(/(?:قطع[هة]|القطعه)\s+(\d{1,4})(?!\d)(?![ \t]*(?:م(?![ء-ي])|متر))/); if (m && !TIERS.includes(+m[1])) o.plot = m[1]; }
  // areas: "276م من اصل 335" · "اصل المساحه 200" · "شريحة 276" · "مساحه 209"
  const orig = t.match(/(?:من\s*)?(?:ا|أ)صل(?:\s*(?:المساحه|القطعه|العقد|مساحه))?\s*(?:ب|:)?\s*(\d{3,4})/) || t.match(/اصلها\s*(\d{3,4})/);
  if (orig) o.area_orig = +orig[1];
  const ar = [];
  const areaRe = /(\d{3,4})\s*(?:م\s*2|م²|م(?![ء-ي])|متر(?!\s*مربع\s*ف)|m)/g; let a;
  while ((a = areaRe.exec(t))) { const pre = t.slice(Math.max(0, a.index - 14), a.index); if (/شارع|عرض|محور|الف|اصل|أصل|مسافه/.test(pre)) continue; ar.push(+a[1]); }
  m = t.match(/(?:مساحه|مساحة|المساحه(?:\s*الحاليه)?|شريحه|قطع[هة](?:\s*ارض)?|ارض)\s*:?\s*(\d{3,4})(?!\d)/); if (m) ar.unshift(+m[1]);
  if (!ar.length) { m = t.match(/(?:^|[\s\n*])(\d{3})(?=\s*(?:حي|امل|قادسيه|\n|$))/); if (m && TIERS.includes(+m[1])) ar.push(+m[1]); }
  const af = ar.find((x) => x >= 100 && x <= 3000 && x !== o.area_orig); if (af) o.area_final = af;
  // price per meter (kept apart: it is not the price)
  m = t.match(/سعر\s*المتر\s*(?:ب)?\s*:?\s*([\d.,]+\s*(?:الف)?)/) || t.match(/المتر\s*ب\s*([\d.,]+\s*(?:الف)?)/) || t.match(/([\d.,]+\s*(?:الف)?)\s*للمتر/);
  if (m) { const v = money(m[1], false); o.pm = v != null && v < 100 ? v * 1000 : v; }
  // the asking price: a labelled line (the value may be on the next line), else a lone money line
  const PL = /(?:^|\s)(?:ال)?مطلوب|السعر|سعرها|(?:^|\s)ب(?=مليون)|بسعر/;
  for (let i = 0; i < lines.length && o.paid === ''; i++) {
    const l = lines[i]; if (!PL.test(l) || /سعر\s*المتر|للمتر|المتر\s*ب/.test(l)) continue;
    let seg = l.replace(/.*?(?:مطلوب|السعر|سعرها|بسعر)\s*:?/, '').replace(/^\s*ب(?=مليون)/, '');
    if (!/\d|مليون/.test(seg) && lines[i + 1] != null) seg = lines[i + 1] + (lines[i + 2] && /^\s*(الف|مليون)/.test(lines[i + 2]) ? ' ' + lines[i + 2] : '');
    seg = seg.split(/تنزل|وممكن|او\s|بدون|بالعموله|من غير|نهائي/)[0];
    const v = money(seg); if (v && v >= 100000) o.paid = v;
  }
  if (o.paid === '') {
    for (const l of lines) {
      if (/استكمال|تنازل|قسط|اقساط|شيك|متر|حي|مجاور|بلوك|01\d{9}|\+20/.test(l) || l.length > 30) continue;
      if (/مليون|الف/.test(l)) { const v = money(l); if (v && v >= 300000) { o.paid = v; o.notes.push('السعر من غير كلمة "مطلوب"'); break; } }
    }
  }
  // completion, waiver, installments: read line by line (a value belongs to its own line)
  const vals = (l) => { const out = []; const re = /(\d[\d.,]*)\s*(الف|ألف)?/g; let x;
    while ((x = re.exec(l))) { const raw = numOf(x[1]); if (raw == null) continue; const after = l.slice(re.lastIndex, re.lastIndex + 12);
      out.push({ raw, v: x[2] ? (raw >= 1000 ? raw : raw * 1000) : raw, k: !!x[2], count: raw <= 10 && /^\s*(اقساط|قسط|شيكات|شيك|سنوات|سنين|سنه)/.test(after), year: !x[2] && raw >= 2020 && raw <= 2040 }); }
    return out; };
  const pick = (l, min) => { for (const c of vals(l)) { if (c.count || c.year) continue; const v = !c.k && c.raw < 1000 ? c.raw * 1000 : c.v; if (v >= min && v < 3000000) return Math.round(v); } return null; };
  if (/(مدفوع|خالص[هة]?|خالصه)\s*(ال)?استكمال|(ال)?استكمال\s*(مدفوع|خالص)|لا\s*يوجد\s*استكمال|مش\s*عليها\s*استكمال|مستكمل/.test(t)) o.comp_paid = true;
  if (!o.comp_paid) for (const l of lines) { if (/استكمال/.test(l)) { const v = pick(l, 1000); if (v != null) { o.comp = v; break; } } }
  for (const l of lines) { if (/تنازل/.test(l)) { const v = pick(l, 1000); if (v != null && v < 500000) { o.waiver = v; break; } } }
  if (/خالص[هة]?\s*(ال)?اقساط|مش\s*عليها\s*اقساط|خالصه\s*الثمن|لا\s*يوجد\s*اقساط/.test(t)) { o.inst_done = true; o.inst_n = 0; }
  const chkInst = /شيكات|كل\s*شيك/.test(t);
  if (!o.inst_done) for (const l of lines) {
    if (!/قسط|اقساط|قسطين/.test(l) && !(chkInst && /شيك/.test(l))) continue;
    if (/مدفوع\s*(ال)?شيك|تم\s*دفع\s*(ال)?شيك|الشيك\s*الاول|استكمال|تنازل/.test(l) && !/قسط/.test(l)) continue;
    const v = pick(l, 5000); if (v != null) { o.inst_v = v; break; }
  }
  if (!o.inst_done) {
    if (/قسطين|قسطيين|2\s*(اقساط|شيكات)/.test(t)) o.inst_n = 2;
    else if (/(3|ثلاث|ثلاثه|تلات|تلاته)\s*(اقساط|شيكات)|اقساط\s*(سنويا|سنويه)?\s*ثلاثه|لمده\s*3\s*سنوات/.test(t)) o.inst_n = 3;
    else if (/قسط\s*واحد|باقي\s*قسط(?!ين)/.test(t)) o.inst_n = 1;
  }
  // received / allocated
  if (/غير\s*مستلم|مش\s*مستلم|لسه\s*مستلمتش/.test(t)) o.received = false;
  else if (/مستلم|متسلم|محضر\s*استلام|مع(?:اها)?\s*استلام|استلام\s*(فعلي|مباشر)|على\s*الاستلام|استلام\s*با/.test(t)) o.received = true;
  // phones, owner or broker
  const ph = new Set(); (T.match(PHONE) || []).forEach((x) => { const p = phoneOf(x); if (p) ph.add(p); }); o.phones = [...ph];
  if (/وسيط|سمسار|صديق\s*المالك|بالعموله/.test(t)) o.party = 'وسيط'; else if (/مالك|المالك/.test(t)) o.party = 'مالك';
  // the salesperson's signature: the last short line that is a title + a name
  const sig = lines.slice().reverse().find((l) => l && !/\d/.test(l) && l.length <= 22 && /^(?:\.{0,3}\s*مالك\s*\.{0,3}\s*)?(ا|د|م|أ)(?:\.\s*|\s+)[ء-ي]{3,}/.test(l.replace(/^.*\.\.\s*/, '')));
  o.sig = sig ? sig.replace(/^.*\.\.\s*/, '').replace(/^\.{0,3}\s*مالك\s*\.{0,3}\s*/, '').trim() : '';
  if (!o.sig) { const mm = t.match(/(?:\.\.|\s)\s*((?:ا|د|م)\s*\.?\s*[ء-ي]{3,})\s*$/); if (mm) o.sig = mm[1]; }
  return o;
}

// ---------- 4) messages -> plots (a plot text + its photos) ----------
const PLOTISH = (s) => { const t = nrm(s); return /\d/.test(t) && (/مطلوب|السعر|سعرها|بمليون|حي|مجاور|بلوك|قطع|استكمال|قسط|مساح/.test(t)) && t.replace(/\s/g, '').length > 18; };
export function buildPlots(msgs, { gapMin = 10, from = null, to = null } = {}) {
  const inRange = (d) => (!from || d >= from) && (!to || d < to);
  const ms = msgs.filter((m) => !m.sys && inRange(m.at));
  const plots = [], imgOwner = new Map();
  ms.forEach((m) => { if (m.text && PLOTISH(m.text)) plots.push({ key: m.at.toISOString() + '|' + m.sender, at: m.at, sender: m.sender, text: m.text, fwd: m.fwd, imgs: [], omitted: 0, mi: m.i }); });
  const byMsg = new Map(plots.map((p) => [p.mi, p]));
  const looseImgs = [];
  // a captioned photo belongs to its own text; a photo alone goes to the nearest plot text of the same sender (prefer the one before)
  ms.forEach((m) => {
    const own = byMsg.get(m.i), imgs = m.atts.filter((f) => IMG.test(f));
    if (own) { own.imgs.push(...imgs); own.omitted += m.omitted; return; }
    if (!imgs.length && !m.omitted) return;
    let best = null, bd = Infinity;
    plots.forEach((p) => {
      if (p.sender !== m.sender) return;
      const d = (m.at - p.at) / 60000; if (Math.abs(d) > gapMin) return;
      const score = d >= 0 ? d : -d + 0.5; // a photo right after the text wins over one right before the next text
      if (score < bd) { bd = score; best = p; }
    });
    if (best) { best.imgs.push(...imgs); best.omitted += m.omitted; } else imgs.forEach((f) => looseImgs.push({ file: f, at: m.at, sender: m.sender }));
  });
  // a phone number sent alone right after forwarded plots belongs to those plots
  ms.forEach((m) => {
    if (!m.text || PLOTISH(m.text)) return; const ph = (clean(m.text).match(PHONE) || []).map(phoneOf).filter(Boolean); if (!ph.length) return;
    plots.filter((p) => p.sender === m.sender && m.at - p.at >= 0 && m.at - p.at <= 5 * 60000 && !(clean(p.text).match(PHONE) || []).length).forEach((p) => { p.extraPhones = ph; });
  });
  // a message that is only a price (and maybe a phone) right after a plot of the same sender with no price finishes that plot
  for (let i = plots.length - 1; i > 0; i--) {
    const p = plots[i], f = extract(p.text); if (f.district || f.nb || f.area_final || f.zone || !f.paid) continue;
    const q = plots.slice(0, i).reverse().find((x) => x.sender === p.sender && p.at - x.at <= 5 * 60000 && !extract(x.text).paid);
    if (q) { q.text += '\n' + p.text; q.imgs.push(...p.imgs); q.omitted += p.omitted; plots.splice(i, 1); }
  }
  plots.forEach((p) => {
    const f = extract(p.text); if (p.extraPhones) f.phones = [...new Set([...f.phones, ...p.extraPhones])];
    const sp = senderPhone(p.sender); f.seller = f.phones.find((x) => x !== sp) || '';
    p.f = f; p.senderPhone = sp || '';
    p.letter = p.imgs[0] || ''; p.photo = p.imgs[1] || ''; p.extra = p.imgs.slice(2);
  });
  // the same plot twice in the file
  const seen = new Map();
  plots.forEach((p, i) => {
    const f = p.f, ks = [f.district && f.plot ? [f.district, f.nb, f.block, f.plot].join('|') : '', f.district && f.paid && f.area_final ? [f.district, f.nb, f.area_final, f.paid].join('|') : '',
      nrm(p.text).replace(/\s+/g, ' ').slice(0, 200)].filter(Boolean);
    const hit = ks.map((k) => seen.get(k)).find((x) => x != null); if (hit != null) p.twin = hit;
    ks.forEach((k) => { if (!seen.has(k)) seen.set(k, i); });
  });
  return { plots, loose: looseImgs };
}

// The fields a plot row is still missing before it can be checked (shown in the preview; the server decides at import).
export function lacks(f) {
  const out = [];
  if (!f.zone) out.push('المنطقة'); if (!f.district) out.push('الحي'); if (!f.nb) out.push('المجاورة'); if (!f.plot) out.push('رقم القطعة'); if (!f.block) out.push('البلوك');
  if (!f.area_final && !f.area_orig) out.push('المساحة'); if (!f.paid) out.push('المطلوب'); if (!f.seller) out.push('رقم البائع');
  return out;
}

// One plot -> the pay items and the row desk_import takes. The price is المطلوب + what the message says is left to the authority.
export function toRow(p) {
  const f = p.f, items = [];
  if (f.comp && !f.comp_paid) items.push({ k: 'comp', t: 'الاستكمال', amt: f.comp });
  if (f.waiver) items.push({ k: 'waiver', t: 'التنازل', amt: f.waiver });
  const n = f.inst_done ? 0 : f.inst_n === '' ? null : +f.inst_n;
  if (f.inst_v && n) items.push({ k: 'inst', t: `الأقساط المتبقية (${n})`, amt: f.inst_v * n });
  const known = f.paid && (n === 0 || (f.inst_v && n)) && (f.comp_paid || f.comp || f.received);
  const stage = f.received ? 'received' : f.comp_paid ? 'completed' : f.comp ? 'not_completed' : '';
  const descr = [p.text, f.notes.length ? 'ملاحظات الاستيراد: ' + f.notes.join('، ') : ''].filter(Boolean).join('\n').slice(0, 1000);
  return {
    zone: f.zone, district: f.district ? String(f.district) : '', nb: f.nb ? String(f.nb) : '', block: f.block || '', plot: f.plot || '', alloc: f.district ? 'true' : '', stage,
    area_orig: f.area_orig || '', area_final: f.area_final || '', paid: f.paid || '', price: known ? f.paid + items.reduce((s, i) => s + i.amt, 0) : '',
    inst_left: n ?? '', owner: f.party || '', phone: f.seller || '', phone2: p.senderPhone || '', descr,
    items, inst_v: f.inst_v || '', comp_paid: !!f.comp_paid, src_ref: 'wa:' + p.key,
  };
}
