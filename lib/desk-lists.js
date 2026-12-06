// 6/12 (بـ"نفذ" على موكب "الداشبورد بتبويباته + منطق بنك القطع"): كل خانة فيها قايمة = نفس محرك بنك القطع (lib/bank-ui.js)
// بعواميدها وفلاترها ومربعاتها هي. الداشبورد (desk-ui.js) بيبني الصفوف من الداتا الحقيقية (listRows) ويفتح الشاشات زي ما هي.
// الفلوس في الصفوف بالآلاف زي بنك القطع، والتواريخ ms.
const QD = [8, 9, 10, 12, 17, 20, 22, 23], AD = [28, 29, 30, 31, 32, 33, 35, 36];
const DAYS = ['النهارده', 'امبارح', 'آخر أسبوع', 'آخر شهر', 'أقدم'];
const PB_R = [[0, 1000, 'لحد مليون'], [1000, 1500, 'لحد مليون ونص'], [1500, 2000, 'لحد 2 مليون'], [2000, 2500, 'لحد 2 مليون ونص'], [2500, 3000, 'لحد 3 مليون'], [3000, 1e12, 'فوق 3 مليون']];
const pb2 = (v) => (v == null ? 'من غير رقم' : (PB_R.find((r) => v > r[0] && v <= r[1]) || PB_R[PB_R.length - 1])[2]);
const RORD = ['gm', 'super', 'sadmin', 'web', 'tl', 'sup', 'senior', 'junior'];
const ACT = { ping: ['ping', 'نبّه حد', 'bolt'], ext: ['ext', 'مدّ المهلة', 'up'], drop: ['drop', 'شيله من المسار', 'hide'], vassign: ['vassign', 'وزّعهم', 'right'],
  talk: ['talk', 'علّم اتكلمنا', 'pen'], close: ['close', 'علّم اتقفل', 'hide'], bomb: ['bomb', 'قنبلة', 'pub'], arch: ['arch', 'أرشيف', 'hide'], ok: ['ok', 'وافق وشيلها', 'hide'], no: ['no', 'مش موافق', 'x'] };

export const RQS = { wait: ['لسه متوزعتش', '#B7791F'], late: ['متأخر', '#B4441F'], near: ['قرّب', '#B7791F'], ok: ['في الوقت', '#2F6B47'], up: ['راجع لفوق', '#6D4BB0'],
  sold: ['اتباع', '#2F6B47'], lost: ['ما اتباعش', '#B4441F'], dropped: ['اتشال من المسار', '#6B7385'], pub: ['اتنشر', '#2F6B47'], rej: ['اترفض', '#B4441F'], sound: ['اتوثقت', '#2F6B47'], unsound: ['مش سليمة', '#B4441F'], done: ['اتقفل', '#6B7385'] };
export const SV_ST2 = { new: ['جديد', '#B4441F'], contacted: ['اتكلمنا', '#B7791F'], closed: ['اتقفل', '#6B7385'] };
export const CL_ST = { open: ['عنده طلب مفتوح', '#B7791F'], won: ['اشترى أو باع', '#2F6B47'], idle: ['مفيش مفتوح', '#6B7385'] };
export const PR_ST = { far: ['فوقه بأكتر من 25%', '#B4441F'], mid: ['فوقه 10% – 25%', '#B7791F'], close: ['فوقه بأقل من 10%', '#6D4BB0'], nob: ['المساحة مش في الجدول', '#6B7385'] };
export const GN_ST = { pending: ['مستني قرار', '#B7791F'], approved: ['اتشالت', '#6B7385'], rejected: ['اترفض', '#B4441F'], restored: ['رجعت للموقع', '#2F6B47'] };
export const WA_ST = { plot: ['على قطعة', '#15213B'], district: ['من صفحة حي', '#B7791F'], general: ['عام', '#6B7385'], seller: ['بائع', '#6D4BB0'] };
export const MR_ST = { on: ['أونلاين', '#2F6B47'], late: ['عنده متأخر', '#B4441F'], ok: ['تمام', '#15213B'], never: ['مادخلش لسه', '#6B7385'] };
export const TM_ST = { active: ['شغال', '#2F6B47'], pending: ['لسه ما فعّلش', '#B7791F'], stopped: ['موقوف', '#6B7385'] };

export function makeLists({ esc, when, ROLES }) {
  const now = () => Date.now();
  const day0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const dayK = (t) => { if (!t) return '—'; const a = new Date(t); a.setHours(0, 0, 0, 0); const x = Math.round((day0() - a.getTime()) / 864e5); return x <= 0 ? DAYS[0] : x === 1 ? DAYS[1] : x < 7 ? DAYS[2] : x < 31 ? DAYS[3] : DAYS[4]; };
  const tm = (t) => (t ? `<span class="num" style="color:var(--mut)">${when(t)}</span>` : '');
  const dN = (x) => (x.d ? 'الحي ' + x.d : x.z ? 'من غير حي' : '—');
  const placeTree = (k) => ({ t: 'المكان', ch: [{ t: 'القادسية', k, vals: QD.map((d) => 'الحي ' + d) }, { t: 'الأمل', k, vals: AD.map((d) => 'الحي ' + d) }, { t: 'تانية', k, vals: ['من غير حي', '—'] }, { t: 'المنطقة', k: 'z' }] });
  const dcol = { k: 'd', t: 'الحي', subs: ['z'], fv: dN, sv: (x) => x.d || 999, grp: 1 };
  const zcol = { k: 'z', t: 'المنطقة', sub: 1, fv: (x) => x.z || '—', grp: 1 };
  const sp = (t, c) => `<span class="st" style="--c:${c}">${esc(t)}</span>`;
  const kvs = (a) => a.map(([k, v]) => `<span class="dk"><small>${k}</small><b>${v}</b></span>`).join('');
  const phone = (p) => (p ? `<span class="num" dir="ltr">${esc(p)}</span>` : '');
  const money = (v) => (v == null ? '—' : Math.round(v * 1000).toLocaleString('en-US').replace(/,/g, '.') + ' ج.م');
  const DAYT = { t: 'اتعمل', k: 'cr' };

  // ---------- الطلبات والعروض والتوثيق وعندي وللاعتماد وللعلم وخلصت ----------
  // v: mine/all/offers/verify/ql/info/done · o: { sales (السيلز: عمود "عند مين" مستخبي), acts }
  function reqCfg(v, o) {
    const verify = v === 'verify', offer = v === 'offers', mine = v === 'mine' || v === 'ql' || v === 'info';
    const closedK = verify ? ['sound', 'unsound', 'dropped'] : offer ? ['pub', 'rej', 'dropped'] : ['sold', 'lost', 'dropped', 'done'];
    const steps = (r) => (r.n ? `<span style="display:inline-flex;gap:2px;vertical-align:middle">${Array.from({ length: r.n }, (_, i) => `<i style="width:9px;height:6px;border-radius:2px;background:${i < r.done ? '#2F6B47' : '#E7DFD0'}"></i>`).join('')}</span> <small class="num" style="color:var(--mut)">${r.done}/${r.n}</small>` : '');
    const C = [
      { k: 'code', t: 'الطلب', fix: 1, sv: (r) => r.id },
      { ...dcol, g: 'place', subs: ['z', 'plot', 'area'] },
      { k: 'cn', g: 'who', t: verify || offer ? 'البائع' : 'العميل', subs: ['cp'], fv: (r) => r.cn || '—' },
      { k: 'hold', g: 'who', t: 'عند مين', subs: ['stg'], fv: (r) => r.hold, grp: 1 },
      { k: 'st', g: 'work', t: 'الحالة', subs: ['step', 'res'], fv: (r) => RQS[r.st][0], f: (r) => sp(RQS[r.st][0], RQS[r.st][1]), grp: 1 },
      { k: 'due', g: 'work', t: 'المهلة', sv: (r) => (r.open ? (r.due || 9e15) : 9.9e15), fv: (r) => (r.open ? RQS[r.st][0] : 'اتقفل'),
        f: (r) => (!r.open ? tm(r.closed) : r.dueTxt ? `<b style="color:${r.st === 'late' ? '#B4441F' : r.st === 'near' ? '#B7791F' : '#2F6B47'};font-weight:700">${r.dueTxt}</b>` : '') },
      { k: 'paid', g: 'money', t: v === 'all' || v === 'mine' ? 'المطلوب / الميزانية' : 'المطلوب', subs: ['price'], num: 1, m: 1, sv: (r) => r.paid, fv: (r) => pb2(r.paid), f: (r, h) => h.money(r.paid), agg: 'avg', grp: 1 },
      ...(v === 'mine' || v === 'done' || v === 'info' ? [{ k: 'kind', g: 'work', t: 'النوع', fv: (r) => r.kind, grp: 1 }] : []),
      ...(v === 'all' || v === 'ql' ? [{ k: 'ql', g: 'work', t: 'الكواليفايد', fv: (r) => r.qlT, grp: 1 }] : []),
      { k: 'nts', g: 'more', t: 'ملاحظات', num: 1, sv: (r) => r.nts, fv: (r) => (r.nts ? 'فيه ملاحظات' : 'مفيش'), f: (r) => r.nts || '', agg: 'sum' },
      { k: 'cr', g: 'more', t: 'اتعمل', sv: (r) => r.cr, fv: (r) => dayK(r.cr), f: (r) => tm(r.cr), grp: 1 },
      { ...zcol },
      { k: 'plot', t: 'القطعة', sub: 1, fv: (r) => r.plot || '—', f: (r) => `<span class="num">${esc(r.plot || '')}</span>` },
      { k: 'area', t: 'المساحة', sub: 1, num: 1, sv: (r) => r.area, fv: (r) => (r.area ? String(r.area) : '—'), f: (r) => r.area || '' },
      { k: 'cp', t: 'الرقم', sub: 1, fv: (r) => r.cp || '—', f: (r) => phone(r.cp) },
      { k: 'stg', t: 'المرحلة', sub: 1, fv: (r) => r.stgT, grp: 1 },
      { k: 'step', t: 'وصل لفين', sub: 1, sv: (r) => r.done, fv: (r) => (r.n ? r.done + ' من ' + r.n : '—'), f: steps },
      { k: 'res', t: 'النتيجة', sub: 1, fv: (r) => r.res || '—', f: (r) => esc(r.res || '') },
      { k: 'price', t: 'السعر الكلي', sub: 1, num: 1, m: 1, sv: (r) => r.price, fv: (r) => pb2(r.price), f: (r, h) => h.money(r.price), agg: 'avg' },
    ];
    const TG = mine ? [['all', 'الكل', null, 'var(--ink)'], ['late', 'متأخر', ['late'], '#B4441F'], ['near', 'قرّب', ['near'], '#B7791F'], ['ok', 'في الوقت', ['ok', 'up', 'wait'], '#2F6B47']]
      : verify ? [['all', 'الكل', null, 'var(--ink)'], ['wait', 'لسه متوزعتش', ['wait'], '#B7791F'], ['open', 'في المسار', ['late', 'near', 'ok', 'up'], '#15213B'], ['done', 'اتقفل', closedK, '#6B7385']]
      : [['all', 'الكل', null, 'var(--ink)'], ['open', 'مفتوح', ['late', 'near', 'ok', 'wait'], '#15213B'], ['up', 'راجع لفوق', ['up'], '#6D4BB0'], ['done', 'اتقفل', closedK, '#6B7385']];
    return {
      noun: 'طلب', none: 'طلبات', codeT: 'الطلب', keep: 'telad.list.' + v, file: { mine: 'عندي', all: 'الطلبات', offers: 'العروض', verify: 'التوثيق', ql: 'للاعتماد', info: 'للعلم', done: 'خلصت' }[v],
      ph: 'دوّر: رقم الطلب، القطعة، ' + (verify || offer ? 'البائع' : 'العميل') + '، رقمه، عند مين…', codeMenu: 'افتح الطلب',
      C, OUT: { place: 'المكان', who: 'الناس', work: 'الشغل', money: 'الفلوس', more: 'تانية' }, HIDE0: ['nts'].concat(o.sales ? ['hold'] : []), xc0: ['hold'],
      ST: RQS, TG,
      QK: [['late', 'متأخر', (r) => r.st === 'late', '#B4441F'], ['near', 'قرّب', (r) => r.st === 'near', '#B7791F'], ['client', 'العميل اتأخر', (r) => r.cl > 0, '#6B7385'],
        ['qlask', 'مستني كواليفايد', (r) => r.ql === 'asked', '#6D4BB0'], ['qlyes', 'كواليفايد ليد', (r) => r.ql === 'yes', '#2F6B47'], ['notes', 'فيه ملاحظات', (r) => r.nts > 0, '#15213B'], ['ask', 'دوّرلي', (r) => r.via === 'ask', '#7A5A12'],
        ['miss', 'بيانات ناقصة', (r) => r.miss, '#B4441F'], ['over', 'فوق النطاق', (r) => r.over, '#6D4BB0'], ['bad', 'ما اتباعش / مش مناسب', (r) => r.bad, '#B4441F']],
      QG: [['المهلة', ['late', 'near', 'client']], ['الشغل', verify || offer ? ['miss', 'over', 'notes'] : ['qlask', 'qlyes', 'notes']], ['النتيجة', verify || offer ? ['bad'] : ['bad', 'ask']]],
      GOPT: [['hold', 'عند مين'], ['st', 'الحالة'], ['stg', 'المرحلة'], ['d', 'الحي'], ['z', 'المنطقة'], ['paid', 'المطلوب'], ['cr', 'اتعمل'], ...(v === 'mine' || v === 'done' || v === 'info' ? [['kind', 'النوع']] : [])],
      TREE: [placeTree('d'), { t: 'الشغل', ch: [{ t: 'الحالة', k: 'st' }, { t: 'عند مين', k: 'hold' }, { t: 'المرحلة', k: 'stg' }, ...(v === 'mine' || v === 'done' || v === 'info' ? [{ t: 'النوع', k: 'kind' }] : []), ...(v === 'all' || v === 'ql' ? [{ t: 'الكواليفايد', k: 'ql' }] : [])] },
        { t: 'الفلوس', ch: [{ t: 'المطلوب', k: 'paid' }, { t: 'السعر الكلي', k: 'price' }] }, { t: 'التواريخ', ch: [DAYT] }],
      ORD: { paid: PB_R, price: PB_R, cr: DAYS.map((d) => [0, 0, d]) }, sort0: v === 'done' ? [{ k: 'cr', d: -1 }] : [{ k: 'due', d: 1 }], addsort: ['due', 'd', 'paid', 'cr'],
      autoG: (S) => (S.F.hold && S.F.hold.size > 1 ? ['hold'] : S.sorts[0] && S.sorts[0].k === 'paid' ? ['paid'] : []),
      q: (r) => [r.code, r.plot, r.cn, r.cp, r.hold, dN(r), r.z, RQS[r.st][0]],
      sum: (a, h) => `<span><b class="num">${a.length}</b> طلب</span><span>متأخر <b class="num">${a.filter((r) => r.st === 'late').length}</b></span><span>مجموع المطلوب <b class="num">${h.money(a.reduce((s, r) => s + (r.paid || 0), 0))}</b></span>`,
      det: (r) => kvs([['النوع', esc(r.kind)], ['المرحلة', esc(r.stgT)], ['عند مين', esc(r.hold)], ['وصل لفين', r.n ? r.done + ' من ' + r.n : '—'], ['الرقم', phone(r.cp) || '—'], ['المكان', esc(dN(r) + (r.z ? ' · ' + r.z : ''))], ['المطلوب', money(r.paid)], ['السعر الكلي', money(r.price)], ...(r.res ? [['النتيجة', esc(r.res)]] : [])]),
      waLine: (r) => [r.code, r.kind, r.plot, dN(r) + (r.z ? ' ' + r.z : ''), r.area ? r.area + ' م²' : '', r.paid ? 'المطلوب ' + money(r.paid) : '', r.open ? 'عند ' + r.hold : RQS[r.st][0]].filter(Boolean).join(' · '),
      acts: o.acts,
    };
  }

  // ---------- الخدمات ----------
  const svcCfg = (o) => ({
    noun: 'طلب', none: 'طلبات', codeT: 'الطلب', keep: 'telad.list.svc', file: 'الخدمات', ph: 'دوّر: رقم الطلب، الخدمة، الاسم، الرقم…', codeMenu: 'افتح الطلب',
    C: [{ k: 'code', t: 'الطلب', fix: 1, sv: (x) => x.id }, { k: 'svc', g: 'w', t: 'الخدمة', fv: (x) => x.svc, grp: 1 }, { k: 'nm', g: 'who', t: 'العميل', subs: ['ph', 'ch'], fv: (x) => x.nm || '—' },
      { k: 'st', g: 'w', t: 'الحالة', fv: (x) => SV_ST2[x.st][0], f: (x) => sp(SV_ST2[x.st][0], SV_ST2[x.st][1]), grp: 1 },
      { k: 'nts', g: 'w', t: 'ملاحظات', num: 1, sv: (x) => x.nts, fv: (x) => (x.nts ? 'فيه' : 'مفيش'), f: (x) => x.nts || '', agg: 'sum' }, { k: 'cr', g: 'w', t: 'اتعمل', sv: (x) => x.cr, fv: (x) => dayK(x.cr), f: (x) => tm(x.cr), grp: 1 },
      { k: 'ph', t: 'الرقم', sub: 1, fv: (x) => x.ph || '—', f: (x) => phone(x.ph) }, { k: 'ch', t: 'يفضّل', sub: 1, fv: (x) => x.ch || '—', grp: 1 }],
    OUT: { w: 'الطلب', who: 'العميل' }, HIDE0: [], xc0: [],
    ST: SV_ST2, TG: [['all', 'الكل', null, 'var(--ink)'], ['new', 'جديد', ['new'], '#B4441F'], ['contacted', 'اتكلمنا', ['contacted'], '#B7791F'], ['closed', 'اتقفل', ['closed'], '#6B7385']],
    QK: [['old', 'جديد من أكتر من يومين', (x) => x.st === 'new' && now() - x.cr > 1728e5, '#B4441F'], ['today', 'جه النهارده', (x) => x.cr >= day0(), '#2F6B47'], ['notes', 'فيه ملاحظات', (x) => x.nts > 0, '#15213B']],
    QG: [['المتابعة', ['old', 'today']], ['الشغل', ['notes']]],
    GOPT: [['svc', 'الخدمة'], ['st', 'الحالة'], ['cr', 'اتعمل']],
    TREE: [{ t: 'الطلب', ch: [{ t: 'الخدمة', k: 'svc' }, { t: 'الحالة', k: 'st' }, { t: 'يفضّل', k: 'ch' }, DAYT] }],
    ORD: { cr: DAYS.map((d) => [0, 0, d]) }, sort0: [{ k: 'cr', d: -1 }], addsort: ['cr', 'svc'], autoG: () => [],
    q: (x) => [x.code, x.nm, x.ph, x.svc], sum: (a) => `<span><b class="num">${a.length}</b> طلب</span><span>جديد <b class="num">${a.filter((x) => x.st === 'new').length}</b></span><span>اتكلمنا <b class="num">${a.filter((x) => x.st === 'contacted').length}</b></span>`,
    det: (x) => kvs([['الخدمة', esc(x.svc)], ['العميل', esc(x.nm || '—')], ['الرقم', phone(x.ph) || '—'], ['يفضّل', esc(x.ch || '—')], ['اتعمل', when(x.cr)]]),
    waLine: (x) => [x.code, x.svc, x.nm, x.ph, SV_ST2[x.st][0]].filter(Boolean).join(' · '), acts: o.acts,
  });

  // ---------- بنك العملاء ----------
  const cliCfg = () => ({
    noun: 'عميل', none: 'عملاء', codeT: 'العميل', keep: 'telad.list.clients', file: 'العملاء', ph: 'دوّر: الاسم، الرقم، كود قطعة، رقم طلب…', codeMenu: 'افتح العميل',
    C: [{ k: 'code', t: 'العميل', fix: 1, sv: (x) => x.code }, { k: 'ph', g: 'who', t: 'الرقم', fv: (x) => x.ph, f: (x) => phone(x.ph) },
      { k: 'typ', g: 'who', t: 'النوع', subs: ['what'], fv: (x) => x.typ, f: (x) => esc(x.typ.join(' · ')), grp: 1 }, { k: 'st', g: 'w', t: 'طلباته', subs: ['n', 'open'], fv: (x) => CL_ST[x.st][0], f: (x) => sp(CL_ST[x.st][0], CL_ST[x.st][1]), grp: 1 },
      { ...dcol, g: 'want', subs: ['z'] }, { k: 'bud', g: 'want', t: 'الميزانية / المطلوب', num: 1, m: 1, sv: (x) => x.bud, fv: (x) => pb2(x.bud), f: (x, h) => h.money(x.bud), agg: 'avg', grp: 1 },
      { k: 'last', g: 'more', t: 'آخر تواصل', subs: ['src', 'first'], sv: (x) => x.last, fv: (x) => dayK(x.last), f: (x) => tm(x.last), grp: 1 },
      { ...zcol }, { k: 'n', t: 'الطلبات', sub: 1, num: 1, sv: (x) => x.n, fv: (x) => (x.n > 1 ? 'أكتر من مرة' : 'مرة واحدة'), f: (x) => x.n, agg: 'sum' },
      { k: 'open', t: 'مفتوح', sub: 1, num: 1, sv: (x) => x.open, fv: (x) => (x.open ? 'عنده مفتوح' : 'مفيش'), f: (x) => x.open || '', agg: 'sum' }, { k: 'src', t: 'جه منين', sub: 1, fv: (x) => x.src, grp: 1 },
      { k: 'what', t: 'طلب إيه', sub: 1, fv: (x) => x.what, f: (x) => esc(x.what.join(' · ')), grp: 1 }, { k: 'first', t: 'أول تواصل', sub: 1, sv: (x) => x.first, fv: (x) => dayK(x.first), f: (x) => tm(x.first) }],
    OUT: { who: 'العميل', w: 'طلباته', want: 'عايز إيه', more: 'التواصل' }, HIDE0: [], xc0: [],
    ST: CL_ST, TG: [['all', 'الكل', null, 'var(--ink)'], ['open', 'عنده مفتوح', ['open'], '#B7791F'], ['won', 'اشترى أو باع', ['won'], '#2F6B47'], ['idle', 'مفيش مفتوح', ['idle'], '#6B7385']],
    QK: [['buy', 'مشترين', (x) => x.typ.includes('مشتري'), '#1E4FA8'], ['sell', 'بائعين', (x) => x.typ.includes('بائع'), '#B7791F'], ['svc', 'طلبات خدمات', (x) => x.typ.includes('طالب خدمة'), '#6D4BB0'],
      ['rep', 'أكتر من مرة', (x) => x.n > 1, '#15213B'], ['week', 'اتواصل آخر 7 أيام', (x) => now() - x.last < 6048e5, '#2F6B47']],
    QG: [['النوع', ['buy', 'sell', 'svc']], ['التواصل', ['rep', 'week']]],
    GOPT: [['st', 'طلباته'], ['typ', 'النوع'], ['d', 'الحي'], ['z', 'المنطقة'], ['bud', 'الميزانية'], ['last', 'آخر تواصل'], ['src', 'جه منين']],
    TREE: [{ t: 'العميل', ch: [{ t: 'النوع', k: 'typ' }, { t: 'طلب إيه', k: 'what' }, { t: 'طلباته', k: 'st' }, { t: 'عدد الطلبات', k: 'n' }] }, placeTree('d'), { t: 'الفلوس', ch: [{ t: 'الميزانية / المطلوب', k: 'bud' }] }, { t: 'التواصل', ch: [{ t: 'آخر تواصل', k: 'last' }, { t: 'جه منين', k: 'src' }] }],
    ORD: { bud: PB_R, last: DAYS.map((d) => [0, 0, d]) }, sort0: [{ k: 'last', d: -1 }], addsort: ['last', 'bud', 'd'], autoG: () => [],
    q: (x) => [x.nm, x.ph, x.codes, x.typ.join(' ')], sum: (a) => `<span><b class="num">${a.length}</b> عميل</span><span>طلبات <b class="num">${a.reduce((s, x) => s + x.n, 0)}</b></span><span>عندهم مفتوح <b class="num">${a.filter((x) => x.open).length}</b></span>`,
    det: (x) => kvs([['الرقم', phone(x.ph)], ['النوع', esc(x.typ.join(' · '))], ['طلب إيه', esc(x.what.join(' · '))], ['الطلبات', x.n + (x.open ? ' · ' + x.open + ' مفتوح' : '')], ['الميزانية / المطلوب', money(x.bud)], ['جه منين', esc(x.src)], ['آخر تواصل', when(x.last)]]),
    waLine: (x) => [x.nm, x.ph, x.typ.join('/'), x.n + ' طلب'].filter(Boolean).join(' · '), acts: [],
  });

  // ---------- مراجعة السعر (المستنية بس، زي النهارده) ----------
  const prcCfg = (o) => ({
    noun: 'قطعة', none: 'قطع', keep: 'telad.list.prc', file: 'مراجعة-السعر', ph: 'دوّر: الكود، الحي، السيلز…', codeMenu: 'افتح المراجعة',
    C: [{ k: 'code', t: 'الكود', fix: 1, sv: (x) => x.code }, { ...dcol, g: 'place', subs: ['z', 'area', 'al'] },
      { k: 'paid', g: 'money', t: 'المطلوب', subs: ['bmax', 'price'], num: 1, m: 1, sv: (x) => x.paid, fv: (x) => pb2(x.paid), f: (x, h) => h.money(x.paid), agg: 'avg', grp: 1 },
      { k: 'ovp', g: 'money', t: 'فوق الأقصى بـ', num: 1, sv: (x) => (x.ovp == null ? -1 : x.ovp), fv: (x) => PR_ST[x.st][0], f: (x) => (x.ovp == null ? '<span style="color:var(--mut)">مش في الجدول</span>' : `<b class="num" style="color:${PR_ST[x.st][1]}">${x.ovp}%</b>`), grp: 1 },
      { k: 'st', g: 'w', t: 'الفرق', fv: (x) => PR_ST[x.st][0], f: (x) => sp(PR_ST[x.st][0], PR_ST[x.st][1]), grp: 1 },
      { k: 'sales', g: 'w', t: 'السيلز', subs: ['held', 'reqs'], fv: (x) => x.sales || '—', grp: 1 }, { k: 'ver', g: 'w', t: 'موثقة', fv: (x) => (x.ver ? 'موثقة' : 'مش موثقة'), grp: 1 },
      { ...zcol }, { k: 'area', t: 'المساحة', sub: 1, num: 1, sv: (x) => x.area, fv: (x) => String(x.area || '—'), f: (x) => x.area || '' }, { k: 'al', t: 'النوع', sub: 1, fv: (x) => (x.al ? 'مخصص' : 'غير مخصص'), grp: 1 },
      { k: 'bmax', t: 'أقصى النطاق', sub: 1, num: 1, m: 1, sv: (x) => x.bmax, f: (x, h) => h.money(x.bmax) }, { k: 'price', t: 'السعر الكلي', sub: 1, num: 1, m: 1, sv: (x) => x.price, f: (x, h) => h.money(x.price) },
      { k: 'held', t: 'مستنية من', sub: 1, sv: (x) => x.held, fv: (x) => dayK(x.held), f: (x) => tm(x.held) }, { k: 'reqs', t: 'طلبات عليها', sub: 1, num: 1, sv: (x) => x.reqs, f: (x) => x.reqs || '', agg: 'sum' }],
    OUT: { place: 'المكان', money: 'الفلوس', w: 'القطعة' }, HIDE0: [], xc0: [],
    ST: PR_ST, TG: [['all', 'الكل', null, 'var(--ink)'], ['far', 'أكتر من 25%', ['far'], '#B4441F'], ['mid', '10% – 25%', ['mid'], '#B7791F'], ['rest', 'أقل أو من غير جدول', ['close', 'nob'], '#6D4BB0']],
    QK: [['old', 'مستنية أكتر من أسبوع', (x) => now() - x.held > 6048e5, '#6B7385'], ['reqs', 'عليها طلبات', (x) => x.reqs > 0, '#15213B'], ['map', 'ليها بطاقة', (x) => x.map, '#2F6B47']],
    QG: [['القطعة', ['old', 'reqs', 'map']]],
    GOPT: [['d', 'الحي'], ['sales', 'السيلز'], ['st', 'الفرق'], ['z', 'المنطقة']],
    TREE: [placeTree('d'), { t: 'الفلوس', ch: [{ t: 'المطلوب', k: 'paid' }, { t: 'الفرق', k: 'st' }] }, { t: 'القطعة', ch: [{ t: 'السيلز', k: 'sales' }, { t: 'موثقة', k: 'ver' }, { t: 'النوع', k: 'al' }, { t: 'مستنية من', k: 'held' }] }],
    ORD: { paid: PB_R }, sort0: [{ k: 'ovp', d: -1 }], addsort: ['ovp', 'paid', 'd', 'held'], autoG: () => [],
    q: (x) => [x.code, dN(x), x.z, x.sales], sum: (a, h) => `<span><b class="num">${a.length}</b> قطعة</span><span>مجموع المطلوب <b class="num">${h.money(a.reduce((s, x) => s + (x.paid || 0), 0))}</b></span>`,
    det: (x) => kvs([['المطلوب', money(x.paid)], ['أقصى النطاق', x.bmax ? money(x.bmax) : 'المساحة مش في الجدول'], ['فوقه بـ', x.ovp == null ? '—' : x.ovp + '%'], ['السيلز', esc(x.sales || '—')], ['موثقة', x.ver ? 'أيوه' : 'لأ']]),
    waLine: (x) => [x.code, dN(x), x.area ? x.area + ' م²' : '', 'المطلوب ' + money(x.paid), x.ovp == null ? '' : '+' + x.ovp + '%'].filter(Boolean).join(' · '), acts: o.acts,
  });

  // ---------- اتشالت ----------
  const goneCfg = (o) => ({
    noun: 'طلب شيل', none: 'طلبات', codeT: 'القطعة', keep: 'telad.list.gone', file: 'اتشالت', ph: 'دوّر: الكود، السبب، مين طلب…', codeMenu: 'افتح القطعة',
    C: [{ k: 'code', t: 'القطعة', fix: 1, sv: (x) => x.code }, { ...dcol, g: 'place', subs: ['z', 'area'] }, { k: 'why', g: 'w', t: 'السبب', fv: (x) => x.why || '—' },
      { k: 'by', g: 'w', t: 'طلبها', subs: ['cr'], fv: (x) => x.by || '—', grp: 1 }, { k: 'st', g: 'w', t: 'الحالة', subs: ['dec', 'note'], fv: (x) => GN_ST[x.st][0], f: (x) => sp(GN_ST[x.st][0], GN_ST[x.st][1]), grp: 1 },
      { k: 'open', g: 'w', t: 'طلبات مفتوحة', num: 1, sv: (x) => x.open, f: (x) => x.open || '', agg: 'sum' },
      { k: 'paid', g: 'money', t: 'المطلوب', num: 1, m: 1, sv: (x) => x.paid, fv: (x) => pb2(x.paid), f: (x, h) => h.money(x.paid), agg: 'avg' },
      { ...zcol }, { k: 'area', t: 'المساحة', sub: 1, num: 1, sv: (x) => x.area, f: (x) => x.area || '' }, { k: 'cr', t: 'امتى', sub: 1, sv: (x) => x.cr, fv: (x) => dayK(x.cr), f: (x) => tm(x.cr) },
      { k: 'dec', t: 'قرّر', sub: 1, fv: (x) => x.dec || '—' }, { k: 'note', t: 'ملاحظة القرار', sub: 1, fv: (x) => x.note || '—' }],
    OUT: { place: 'المكان', w: 'الطلب', money: 'الفلوس' }, HIDE0: [], xc0: [],
    ST: GN_ST, TG: [['all', 'الكل', null, 'var(--ink)'], ['pending', 'مستني قرار', ['pending'], '#B7791F'], ['approved', 'اتشالت', ['approved'], '#6B7385'], ['other', 'اترفض أو رجعت', ['rejected', 'restored'], '#2F6B47']],
    QK: [['week', 'آخر 7 أيام', (x) => now() - x.cr < 6048e5, '#15213B'], ['open', 'عليها طلب مفتوح', (x) => x.open > 0, '#B4441F']], QG: [['الطلب', ['week', 'open']]],
    GOPT: [['by', 'طلبها'], ['st', 'الحالة'], ['d', 'الحي']],
    TREE: [placeTree('d'), { t: 'الطلب', ch: [{ t: 'طلبها', k: 'by' }, { t: 'الحالة', k: 'st' }, { t: 'امتى', k: 'cr' }] }],
    ORD: { paid: PB_R }, sort0: [{ k: 'cr', d: -1 }], addsort: ['cr', 'd'], autoG: () => [],
    q: (x) => [x.code, x.why, x.by, dN(x)], sum: (a) => `<span><b class="num">${a.length}</b> طلب</span><span>مستني قرار <b class="num">${a.filter((x) => x.st === 'pending').length}</b></span><span>اتشالت <b class="num">${a.filter((x) => x.st === 'approved').length}</b></span>`,
    det: (x) => kvs([['السبب', esc(x.why || '—')], ['طلبها', esc(x.by || '—')], ['امتى', when(x.cr)], ['قرّر', esc(x.dec || '—')], ...(x.note ? [['ملاحظة', esc(x.note)]] : [])]),
    waLine: (x) => [x.code, dN(x), x.why, GN_ST[x.st][0]].filter(Boolean).join(' · '), acts: o.acts,
  });

  // ---------- واتساب ----------
  const WPL = { card: 'كارت القطعة', sheet: 'تفاصيل القطعة', plot_page: 'صفحة القطعة', district_page: 'صفحة الحي', dock: 'زرار الموقع', seo_footer: 'آخر صفحات المناطق', seller: 'بعد ما عرض قطعته', guide: 'دليل التقنين', plot_sold: 'صفحة قطعة اتباعت' };
  const waCfg = () => ({
    noun: 'دوسة', none: 'دوسات', codeT: 'القطعة', keep: 'telad.list.wa', file: 'واتساب', ph: 'دوّر: كود القطعة أو الحي…', codeMenu: 'افتح القطعة',
    C: [{ k: 'code', t: 'القطعة', fix: 1, sv: (x) => x.code }, { k: 'at', g: 'w', t: 'امتى', sv: (x) => x.at, fv: (x) => dayK(x.at), f: (x) => tm(x.at), grp: 1 },
      { k: 'st', g: 'w', t: 'النوع', fv: (x) => WA_ST[x.st][0], f: (x) => sp(WA_ST[x.st][0], WA_ST[x.st][1]), grp: 1 }, { ...dcol, g: 'place', subs: ['z'] }, { k: 'place', g: 'w', t: 'داس منين', fv: (x) => WPL[x.place] || x.place || '—', grp: 1 }, { ...zcol }],
    OUT: { w: 'الدوسة', place: 'المكان' }, HIDE0: [], xc0: [],
    ST: WA_ST, TG: [['all', 'الكل', null, 'var(--ink)'], ['plot', 'على قطعة', ['plot'], '#15213B'], ['district', 'صفحة حي', ['district'], '#B7791F'], ['other', 'عام وبائعين', ['general', 'seller'], '#6B7385']],
    QK: [['today', 'النهارده', (x) => x.at >= day0(), '#2F6B47'], ['week', 'آخر 7 أيام', (x) => now() - x.at < 6048e5, '#15213B']], QG: [['امتى', ['today', 'week']]],
    GOPT: [['at', 'اليوم'], ['st', 'النوع'], ['d', 'الحي'], ['place', 'داس منين']],
    TREE: [placeTree('d'), { t: 'الدوسة', ch: [{ t: 'امتى', k: 'at' }, { t: 'النوع', k: 'st' }, { t: 'داس منين', k: 'place' }] }],
    ORD: { at: DAYS.map((d) => [0, 0, d]) }, sort0: [{ k: 'at', d: -1 }], addsort: ['at', 'd'], autoG: () => [],
    q: (x) => [x.code, dN(x), x.z, WPL[x.place]], sum: (a) => `<span><b class="num">${a.length}</b> دوسة</span><span>النهارده <b class="num">${a.filter((x) => x.at >= day0()).length}</b></span><span>على قطعة <b class="num">${a.filter((x) => x.st === 'plot').length}</b></span>`,
    det: (x) => kvs([['النوع', WA_ST[x.st][0]], ['داس منين', esc(WPL[x.place] || x.place || '—')], ['المكان', esc(dN(x) + (x.z ? ' · ' + x.z : ''))], ['امتى', when(x.at)], ['ملحوظة', 'الدوسة معناها إن حد فتح واتساب، مش لازم يكون بعت رسالة']]),
    waLine: (x) => [x.code, WA_ST[x.st][0], dN(x)].filter(Boolean).join(' · '), acts: [],
  });

  // ---------- المراية والفريق ----------
  const mirCfg = (team, o) => ({
    noun: 'عضو', none: 'أعضاء', codeT: 'الاسم', keep: 'telad.list.' + (team ? 'team' : 'mirror'), file: team ? 'الفريق' : 'المراية', ph: 'دوّر: الاسم أو الدور' + (team ? ' أو الموبايل…' : '…'), codeMenu: team ? 'تفاصيل العضو' : 'شوف شغله',
    C: [{ k: 'code', t: 'الاسم', fix: 1, sv: (x) => x.code }, { k: 'role', g: 'who', t: 'الدور', fv: (x) => ROLES[x.role] || x.role, sv: (x) => RORD.indexOf(x.role), grp: 1 },
      ...(team ? [{ k: 'st', g: 'acc', t: 'الحساب', fv: (x) => TM_ST[x.st][0], f: (x) => sp(TM_ST[x.st][0], TM_ST[x.st][1]), grp: 1 }, { k: 'phone', g: 'acc', t: 'الموبايل', fv: (x) => x.phone || '—', f: (x) => phone(x.phone) },
        { k: 'seen', g: 'acc', t: 'آخر ظهور', sv: (x) => -(x.seen || 0), fv: (x) => (!x.seenOk ? '—' : !x.seen ? 'مادخلش' : dayK(x.seen)), f: (x) => (x.seenOk ? (x.seen ? tm(x.seen) : '<span style="color:var(--mut)">مادخلش لسه</span>') : ''), grp: 1 }]
        : [{ k: 'st', g: 'now', t: 'دلوقتي', fv: (x) => MR_ST[x.st][0], f: (x) => sp(MR_ST[x.st][0], MR_ST[x.st][1]), grp: 1 },
          { k: 'hand', g: 'work', t: 'في إيده', subs: ['near'], num: 1, sv: (x) => x.hand, f: (x) => `<b>${x.hand}</b>`, agg: 'sum' },
          { k: 'late', g: 'work', t: 'متأخر', num: 1, sv: (x) => x.late, fv: (x) => (x.late ? 'عنده متأخر' : 'مفيش'), f: (x) => (x.late ? `<b style="color:#B4441F">${x.late}</b>` : ''), agg: 'sum' },
          { k: 'month', g: 'res', t: 'اتقفل الشهر ده', subs: ['sold', 'lost'], num: 1, sv: (x) => x.month, f: (x) => x.month || '', agg: 'sum' },
          { k: 'seen', g: 'now', t: 'آخر ظهور', subs: ['av'], sv: (x) => -(x.seen || 0), fv: (x) => (!x.seenOk ? '—' : !x.seen ? 'مادخلش' : now() - x.seen < 15e4 ? 'أونلاين' : dayK(x.seen)), f: (x) => (!x.seenOk ? '' : !x.seen ? '<span style="color:var(--mut)">مادخلش لسه</span>' : now() - x.seen < 15e4 ? '🟢 أونلاين' : tm(x.seen)), grp: 1 },
          { k: 'near', t: 'قرّب', sub: 1, num: 1, sv: (x) => x.near, f: (x) => x.near || '', agg: 'sum' }, { k: 'sold', t: 'اتباع', sub: 1, num: 1, sv: (x) => x.sold, f: (x) => x.sold || '', agg: 'sum' },
          { k: 'lost', t: 'ما اتباعش', sub: 1, num: 1, sv: (x) => x.lost, f: (x) => x.lost || '', agg: 'sum' }, { k: 'av', t: 'متاح', sub: 1, fv: (x) => (x.av == null ? '—' : x.av ? 'متاح' : 'مش متاح'), grp: 1 }]),
    ],
    OUT: team ? { who: 'العضو', acc: 'الحساب' } : { who: 'العضو', now: 'دلوقتي', work: 'في إيده', res: 'الشهر ده' }, HIDE0: [], xc0: [],
    ST: team ? TM_ST : MR_ST, TG: team ? [['all', 'الكل', null, 'var(--ink)'], ['active', 'شغالين', ['active'], '#2F6B47'], ['pending', 'لسه ما فعّلوش', ['pending'], '#B7791F'], ['stopped', 'موقوفين', ['stopped'], '#6B7385']]
      : [['all', 'الكل', null, 'var(--ink)'], ['late', 'عندهم متأخر', ['late'], '#B4441F'], ['on', 'أونلاين', ['on'], '#2F6B47'], ['rest', 'الباقي', ['ok', 'never'], '#6B7385']],
    QK: team ? [['sales', 'السيلز', (x) => x.role === 'senior' || x.role === 'junior', '#15213B'], ['heads', 'الإدارة والتيم ليدر والمشرفين', (x) => x.role !== 'senior' && x.role !== 'junior', '#6D4BB0']]
      : [['busy', 'في إيده أكتر من 10', (x) => x.hand > 10, '#B7791F'], ['free', 'سيلز متاح', (x) => x.av === true, '#2F6B47'], ['off', 'سيلز مش متاح', (x) => x.av === false, '#6B7385'], ['sup', 'المشرفين', (x) => x.role === 'sup', '#15213B'], ['sales', 'السيلز', (x) => x.role === 'senior' || x.role === 'junior', '#1E4FA8']],
    QG: team ? [['الدور', ['sales', 'heads']]] : [['الشغل', ['busy']], ['التوزيع', ['free', 'off']], ['الدور', ['sup', 'sales']]],
    GOPT: [['role', 'الدور'], ['st', team ? 'الحساب' : 'دلوقتي']],
    TREE: [{ t: 'العضو', ch: [{ t: 'الدور', k: 'role' }, { t: team ? 'الحساب' : 'دلوقتي', k: 'st' }, { t: 'آخر ظهور', k: 'seen' }, ...(team ? [] : [{ t: 'متأخر', k: 'late' }, { t: 'متاح', k: 'av' }])] }],
    ORD: {}, sort0: team ? [{ k: 'role', d: 1 }] : [{ k: 'late', d: -1 }, { k: 'hand', d: -1 }], addsort: ['role', 'seen'], autoG: () => [],
    q: (x) => [x.code, ROLES[x.role], x.phone], sum: (a) => (team ? `<span><b class="num">${a.length}</b> عضو</span><span>شغالين <b class="num">${a.filter((x) => x.st === 'active').length}</b></span><span>لسه ما فعّلوش <b class="num">${a.filter((x) => x.st === 'pending').length}</b></span>`
      : `<span><b class="num">${a.length}</b> عضو</span><span>في إيدهم <b class="num">${a.reduce((s, x) => s + x.hand, 0)}</b></span><span>متأخر <b class="num">${a.reduce((s, x) => s + x.late, 0)}</b></span>`),
    det: (x) => kvs(team ? [['الدور', esc(ROLES[x.role] || '')], ['الحساب', TM_ST[x.st][0]], ['الموبايل', phone(x.phone) || '—']]
      : [['الدور', esc(ROLES[x.role] || '')], ['في إيده', x.hand], ['متأخر', x.late], ['اتقفل الشهر ده', x.month], ...(x.av == null ? [] : [['متاح', x.av ? 'أيوه' : 'لأ']])]),
    waLine: (x) => [x.code, ROLES[x.role], team ? TM_ST[x.st][0] : x.hand + ' في إيده · ' + x.late + ' متأخر'].join(' · '), acts: o.acts || [],
  });

  return { reqCfg, svcCfg, cliCfg, prcCfg, goneCfg, waCfg, mirCfg, dayK, ACT };
}
