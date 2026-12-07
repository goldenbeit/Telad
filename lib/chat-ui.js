// Team chat (6/12): groups inside the desk. Four fixed groups filled by role (announcements, the whole team,
// sales and supervisors, management) and groups management makes. Mounted into the desk's shadow root with its
// own overlay and styles (every selector under .cht), so it never clashes with the desk sheets.
// All data goes through the chat_* RPCs; images live in the private bucket chat-files (g<group>/<file>).
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
const ROLE_ORDER = ['owner', 'gm', 'super', 'sadmin', 'web', 'tl', 'sup', 'senior', 'junior'];
const ROLE_T = { owner: 'الأدمن', gm: 'GM', super: 'سوبر أدمن', sadmin: 'سيلز أدمن', web: 'ويب أدمن', tl: 'تيم ليدر', sup: 'مشرف', senior: 'سينيور', junior: 'جونيور' };
const RULE = {
  ann: 'الفريق كله، والإدارة بس اللي بتكتب (الأدمن والـGM والسوبر أدمن والسيلز أدمن والويب أدمن)',
  all: 'الفريق كله',
  ss: 'السيلز والمشرفين والتيم ليدر (والأدمن)',
  mg: 'الأدمن والـGM والسوبر أدمن والسيلز أدمن والويب أدمن والتيم ليدر',
};
const AV = { ann: '📢', all: 'ت', ss: 'س', mg: 'إ' };
const CERR = {
  ann_only_mgmt: 'الإدارة بس اللي بتكتب في الإعلانات.', all_mgmt: '@الكل للإدارة بس.', slow_down: 'استنى دقيقة، بعت رسايل كتير ورا بعض.',
  bad_img: 'الصورة مترفعتش صح. جرب تاني.', not_member: 'إنت مش في الجروب ده.', fixed_group: 'الجروبات الثابتة بتتملى لوحدها بالدور.',
  name_required: 'اكتب اسم الجروب.', ann_no_mute: 'الإعلانات مبتتكتمش.', too_long: 'الرسالة طويلة قوي.', empty: 'اكتب رسالة الأول.', not_allowed: 'مش مسموح لك.', group_hidden: 'الجروب ده مخفي. رجّعه الأول.', not_found: 'الجروب ده مبقاش موجود.', not_team: 'إنت مش في الفريق.',
};
const IC = {
  back: '<path d="m9 6 6 6-6 6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  clip: '<path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14 7"/>', send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
  reply: '<path d="M10 8 4 13l6 5"/><path d="M4 13h10a6 6 0 0 1 6 6"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  pin: '<path d="M9 4h6l-1 6 4 3H6l4-3zM12 13v8"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
};
const ic = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
export const CHAT_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>';
const COLS = ['#8A5A0B', '#2F6B47', '#6D4BB0', '#1E4FA8', '#B4441F', '#22335A', '#7A5A12'];
const color = (k) => COLS[Math.abs(Number(k) || 0) % COLS.length];
const initial = (n) => (String(n || '؟').trim().split(/\s+/).pop() || '؟')[0];
const T = (s) => new Date(s);
const hm = (d) => { const h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0'); return (h % 12 || 12) + ':' + m + (h < 12 ? ' ص' : ' م'); };
const dayOf = (d) => { const t = new Date(); t.setHours(0, 0, 0, 0); const x = new Date(d); x.setHours(0, 0, 0, 0); const n = Math.round((t - x) / 864e5); return n === 0 ? 'النهارده' : n === 1 ? 'امبارح' : x.getDate() + '/' + (x.getMonth() + 1) + (x.getFullYear() !== t.getFullYear() ? '/' + x.getFullYear() : ''); };
const whenShort = (d) => (dayOf(d) === 'النهارده' ? hm(d) : dayOf(d));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const MENTION = /@([^@\n]{0,14})$/;

export const CHAT_CSS = String.raw`
*,*::before,*::after{box-sizing:border-box}[hidden]{display:none!important}
.cht{position:fixed;inset:0;z-index:35;display:flex;align-items:flex-end;justify-content:center;font-family:var(--fb);color:var(--ink)}
.cht .c-ov{position:absolute;inset:0;background:rgba(21,33,59,.45)}
.cht button{font:inherit;cursor:pointer;border:0;background:none;color:inherit;padding:0}
.cht input,.cht textarea{font:inherit;color:inherit}
.cht .num{font-variant-numeric:tabular-nums}.cht .mut{color:var(--muted)}
.cht .sh{position:relative;background:#fff;width:100%;max-width:560px;height:min(calc(100dvh - 10px),820px);border-radius:18px 18px 0 0;display:flex;flex-direction:column;overflow:hidden;animation:cup .22s ease;padding-bottom:env(safe-area-inset-bottom,0px)}
@keyframes cup{from{transform:translateY(30px);opacity:.6}}@media (prefers-reduced-motion:reduce){.cht .sh{animation:none}}
.cht .shh{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line);flex:none}
.cht .shh h3{margin:0;font:700 17px var(--fd);flex:1;display:flex;align-items:center;gap:6px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.cht .shh h3 small{font:500 12px var(--fb);color:var(--muted)}
.cht .cb{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;flex:none}.cht .cb:hover{background:var(--soft)}
.cht .cb svg,.cht .menu button svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.cht .shb{flex:1;overflow:auto;overscroll-behavior:contain}
.cht .gl{display:flex;align-items:center;gap:12px;padding:11px 14px;border-bottom:1px solid var(--soft);width:100%;text-align:start}
.cht .gl:hover{background:#FBF8F2}.cht .av{width:44px;height:44px;border-radius:12px;background:var(--ink);color:#E0B15C;display:grid;place-items:center;font:700 16px var(--fd);flex:none}
.cht .av.ann{background:linear-gradient(135deg,#C9973F,#F0A63A);color:var(--ink)}.cht .av.cu{background:#EFE8DA;color:var(--ink)}
.cht .gl .t{flex:1;overflow:hidden;display:flex;flex-direction:column}.cht .gl .n{font-weight:700;display:flex;gap:6px;align-items:center}.cht .gl .n i{font-style:normal;color:var(--muted);font-size:12px;font-weight:500}
.cht .gl .p{font-size:13px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cht .gl .r{display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:11.5px;color:var(--muted)}
.cht .un{background:var(--ok);color:#fff;font:700 11.5px/20px var(--fb);min-width:20px;height:20px;border-radius:10px;padding:0 6px;text-align:center}.cht .un.mu{background:#B9BFCB}.cht .un.at{background:var(--gold);color:var(--ink)}
.cht .sec{font:700 12px var(--fd);color:var(--muted);padding:12px 14px 4px}
.cht .newg{display:flex;align-items:center;justify-content:center;gap:10px;margin:12px 14px;padding:10px 12px;border:1px dashed #C9973F;border-radius:12px;color:#7A5A12;font-weight:700;width:calc(100% - 28px);min-height:44px}
.cht .pin{display:flex;align-items:center;gap:8px;padding:8px 14px;background:#FBF6EC;border-bottom:1px solid var(--line);font-size:13px;flex:none;width:100%;text-align:start}
.cht .pin b{color:#7A5A12;flex:none}.cht .pin span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;flex:1}
.cht .msgs{padding:10px 12px 14px;background:#F8F4EC;display:flex;flex-direction:column;gap:4px;min-height:100%}
.cht .day{align-self:center;background:#EFE8DA;color:var(--muted);font-size:11.5px;font-weight:600;padding:2px 10px;border-radius:8px;margin:8px 0}
.cht .sys{align-self:center;color:var(--muted);font-size:12px;text-align:center;padding:2px 10px;max-width:90%}
.cht .more{align-self:center;font-size:12.5px;font-weight:700;color:#7A5A12;border:1px dashed #C9973F!important;border-radius:999px;padding:4px 14px;margin:4px 0;min-height:32px}
.cht .m{max-width:82%;align-self:flex-start;background:#fff;border:1px solid var(--line);border-radius:14px 14px 14px 4px;padding:6px 10px 4px;position:relative;text-align:start;cursor:pointer}
.cht .m.mine{align-self:flex-end;background:#FDF1DC;border-color:#F0DDB6;border-radius:14px 14px 4px 14px}
.cht .m .fr{font-size:12px;font-weight:700;display:flex;gap:6px;align-items:baseline}.cht .m .fr small{font-weight:500;color:var(--muted);font-size:11px}
.cht .m .tx{white-space:pre-wrap;overflow-wrap:anywhere}.cht .m .ft{display:flex;justify-content:flex-end;gap:8px;font-size:11px;color:var(--muted);margin-top:2px;align-items:center}
.cht .m.del .tx{color:var(--muted);font-style:italic}.cht .m.hl{box-shadow:0 0 0 2px var(--gold)}
.cht .m .q{border-inline-start:3px solid #C9973F;background:rgba(21,33,59,.04);border-radius:6px;padding:3px 8px;margin:3px 0 4px;font-size:12.5px;display:block;width:100%;text-align:start}
.cht .m .q b{font-size:11.5px;display:block}.cht .m .q span{display:block;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cht .m img{display:block;max-width:100%;max-height:240px;min-height:60px;min-width:80px;border-radius:9px;margin:4px 0;background:#EFE8DA}
.cht .m .pinmk{color:#7A5A12}
.cht .at{color:#8A5A0B;background:#FDF0DA;border-radius:5px;padding:0 3px;font-weight:600}.cht .at.me{background:var(--gold);color:var(--ink)}
.cht .code{color:#1E4FA8;text-decoration:underline;font-weight:600;font-variant-numeric:tabular-nums}
.cht .seen{font-size:11px;color:var(--ok);font-weight:600;text-decoration:underline dotted}
.cht .ack{margin-top:5px;display:flex;align-items:center;gap:8px}.cht .ack button{background:var(--ink);color:#fff;border-radius:8px;padding:5px 12px;font-size:12.5px;font-weight:700;min-height:32px}
.cht .ack .ok{color:var(--ok);font-size:12px;font-weight:700}
.cht .cmp{border-top:1px solid var(--line);padding:8px 10px;display:flex;flex-direction:column;gap:6px;flex:none;background:#fff;position:relative}
.cht .cmp .row{display:flex;align-items:flex-end;gap:6px}
.cht .cmp textarea{flex:1;resize:none;border:1px solid var(--line);border-radius:12px;padding:9px 12px;font-size:16px;max-height:120px;min-height:44px;line-height:1.4;background:#FBF8F2}
.cht .cmp textarea:focus{outline:2px solid var(--gold);outline-offset:-1px;background:#fff}
.cht .send{width:44px;height:44px;border-radius:12px;background:var(--ink);color:#E0B15C;display:grid;place-items:center;flex:none}.cht .send:disabled{opacity:.5}
.cht .send svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2;transform:scaleX(-1)}
.cht .rep{display:flex;align-items:center;gap:8px;background:#FBF6EC;border-inline-start:3px solid #C9973F;border-radius:8px;padding:5px 8px;font-size:12.5px}.cht .rep span{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.cht .att{display:flex;align-items:center;gap:8px}.cht .att img{height:56px;border-radius:8px}
.cht .ro{padding:12px;text-align:center;color:var(--muted);font-size:13px;background:#FBF8F2;border-top:1px solid var(--line);flex:none}
.cht .sug{position:absolute;bottom:100%;inset-inline:10px;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 8px 24px rgba(21,33,59,.12);max-height:240px;overflow:auto}
.cht .sug button{display:flex;gap:8px;align-items:center;width:100%;padding:8px 12px;text-align:start;min-height:44px}.cht .sug button:hover,.cht .sug button.on{background:#FBF6EC}.cht .sug small{color:var(--muted)}
.cht .mini{width:28px;height:28px;border-radius:8px;background:var(--ink);color:#E0B15C;font:700 12px/28px var(--fd);text-align:center;flex:none}
.cht .menu{position:absolute;inset:auto 0 0;background:#fff;border-radius:16px 16px 0 0;box-shadow:0 -10px 30px rgba(21,33,59,.18);padding:8px 0 calc(12px + env(safe-area-inset-bottom,0px));z-index:5}
.cht .menu .mq{padding:8px 16px 10px;font-size:13px;color:var(--muted);border-bottom:1px solid var(--line);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cht .menu button{display:flex;gap:12px;align-items:center;width:100%;padding:12px 18px;font-weight:600;min-height:48px}.cht .menu button:hover{background:var(--soft)}.cht .menu button.red{color:var(--bad)}
.cht .cf{padding:6px 18px 4px}.cht .cf p{margin:6px 0}.cht .cf .bt{display:flex;gap:8px;margin-top:10px}.cht .cf .bt button{flex:1;justify-content:center;border-radius:10px;padding:10px;min-height:44px}
.cht .cf .bt .r{background:var(--bad);color:#fff}.cht .cf .bt .g{border:1px solid var(--line)}
.cht .pane{padding:14px}.cht .pane h4{font:700 14px var(--fd);margin:14px 0 6px;color:var(--muted)}
.cht .mem{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--soft)}.cht .mem .t{flex:1}.cht .mem small{color:var(--muted)}
.cht .mem .x{color:var(--bad);font-size:12.5px;font-weight:700;padding:6px 8px;min-height:36px}
.cht .tg{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;margin:8px 0;min-height:48px;width:100%;text-align:start}
.cht .sw{width:44px;height:26px;border-radius:13px;background:#D6D0C4;position:relative;flex:none}.cht .sw:after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.15s}
.cht .sw.on{background:var(--ok)}.cht .sw.on:after{inset-inline-start:21px}
.cht .note{font-size:12.5px;color:var(--muted);background:#FBF8F2;border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:8px 0}
.cht .fld{width:100%;border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-size:16px;min-height:44px}
.cht .ck{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--soft);min-height:44px}.cht .ck input{width:20px;height:20px;accent-color:var(--ink)}
.cht .big{width:100%;background:var(--ink);color:#fff;border-radius:12px;padding:12px;font-weight:700;margin-top:14px;min-height:48px}.cht .big:disabled{opacity:.4}
.cht .sl{display:grid;grid-template-columns:1fr 1fr;gap:12px}.cht .sl>div{border:1px solid var(--line);border-radius:12px;padding:10px}.cht .sl h4{margin:0 0 6px}
.cht .empty{padding:30px 14px;text-align:center;color:var(--muted)}
@media (max-width:600px){.cht .m{max-width:88%}.cht .sl{grid-template-columns:1fr}}
`;

// h: { toast(text), openCode(code) -> handled?, onBadge() }
export function createChat(sb, root, h) {
  // its own shadow root inside the desk's, so no desk style (.me, .tg, .code...) leaks into the chat
  const box = document.createElement('div');
  box.id = 'cht'; box.hidden = true;
  const sr = box.attachShadow({ mode: 'open' });
  sr.innerHTML = `<style>${CHAT_CSS}</style><div class="cht"><div class="c-ov" data-c="close"></div><div class="sh" id="cSh" role="dialog" aria-modal="true"></div></div>`;
  root.appendChild(box);
  const $ = (id) => sr.getElementById(id);
  const sh = $('cSh');
  let dead = false;
  let L = null; // chat_list
  let PEOPLE = null; // chat_people
  const MS = {}; // gid -> chat_msgs
  const INFO = {}; // gid -> chat_info
  const SEEN = {}; // msg -> chat_seen
  const IMG = {}; // path -> { url, exp }
  const READ = {}; // gid -> last id sent to chat_read
  const STK = [];
  let HID = null; // chat_hidden
  const U = { gconf: null, hconf: null, reply: null, img: null, imgUrl: null, menu: null, conf: false, sug: null, sugI: 0, draft: {}, pick: null, ngname: '', busy: false, gname: null };
  const top = () => STK[STK.length - 1];
  const G = (id) => (L ? L.groups.find((g) => g.id === id) : null);
  const errText = (e) => { const m = (e && e.message) || ''; const k = Object.keys(CERR).find((x) => m.includes(x)); return k ? CERR[k] : 'محصلش. جرب تاني.'; };
  const call = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) throw error; return data; };

  // ---------- badge ----------
  function badge() {
    if (!L) return { n: 0, at: false };
    return { n: L.groups.reduce((a, g) => a + (g.muted ? 0 : g.unread), 0), at: L.groups.some((g) => g.at > 0) };
  }
  function badgeHTML() { const b = badge(); return b.n || b.at ? `<b class="num${b.at ? ' cat' : ''}">${b.at && !b.n ? '@' : b.n}</b>` : ''; }

  // ---------- data ----------
  let listBusy = false;
  async function loadList() {
    if (listBusy || dead) return; listBusy = true;
    try {
      const d = await call('chat_list');
      const old = L; L = d;
      const same = old && JSON.stringify(old) === JSON.stringify(d);
      if (!same) { h.onBadge(); onListChange(old); }
    } catch (e) { /* not in the team or offline: no chat button badge */ }
    listBusy = false;
  }
  function onListChange(old) {
    if (box.hidden) return;
    const s = top(); if (!s) return;
    if (s.v === 'list') renderAll();
    if (STK.some((x) => x.g && !G(x.g))) { toast('الجروب ده اتخفى أو اتمسح، أو إنت مبقتش فيه.'); STK.length = 0; STK.push({ v: 'list' }); return renderAll(); }
    if (s.v === 'chat') {
      const g = G(s.g);
      const o = old && old.groups.find((x) => x.id === s.g);
      if (!MS[s.g] || MS[s.g].rev !== g.rev || !o || o.rev !== g.rev) loadMsgs(s.g);
      const hd = sh.querySelector('.shh h3'); if (hd) hd.innerHTML = chatTitle(g);
    }
  }
  const msgBusy = {};
  async function loadMsgs(gid, before) {
    if (msgBusy[gid]) return; msgBusy[gid] = true;
    try {
      const d = await call('chat_msgs', { p_group: gid, p_before: before || null });
      if (before && MS[gid]) { const have = new Set(MS[gid].msgs.map((m) => m.id)); MS[gid] = { ...d, msgs: d.msgs.filter((m) => !have.has(m.id)).concat(MS[gid].msgs), more: d.more }; }
      else {
        // keep the older pages the person already opened
        const older = MS[gid] && d.msgs.length ? MS[gid].msgs.filter((m) => m.id < d.msgs[0].id) : [];
        MS[gid] = older.length ? { ...d, msgs: older.concat(d.msgs), more: MS[gid].more } : d;
      }
      const s = top();
      if (!box.hidden && s && s.v === 'chat' && s.g === gid) { refreshChat(before ? 'keep' : 'auto'); markRead(gid); }
    } catch (e) { if (String(e.message || '').includes('not_member')) { delete MS[gid]; loadList(); } }
    msgBusy[gid] = false;
  }
  function markRead(gid) {
    const d = MS[gid]; if (!d || !d.msgs.length || document.visibilityState === 'hidden') return;
    const last = d.msgs[d.msgs.length - 1].id;
    if ((READ[gid] || 0) >= last) return;
    READ[gid] = last;
    const g = G(gid); if (g && (g.unread || g.at)) { g.unread = 0; g.at = 0; h.onBadge(); }
    sb.rpc('chat_read', { p_group: gid, p_last: last }).then(() => {}, () => { READ[gid] = 0; });
  }
  async function people() {
    if (PEOPLE) return PEOPLE;
    try { PEOPLE = (await call('chat_people')) || []; } catch (e) { PEOPLE = []; }
    return PEOPLE;
  }
  async function info(gid, fresh) {
    if (INFO[gid] && !fresh) return INFO[gid];
    try { INFO[gid] = await call('chat_info', { p_group: gid }); } catch (e) { /* keep the old one */ }
    return INFO[gid];
  }
  async function signImgs() {
    const now = Date.now(), want = [];
    sr.querySelectorAll('img[data-img]').forEach((el) => {
      const p = el.dataset.img, c = IMG[p];
      if (c && c.exp > now) { if (el.getAttribute('src') !== c.url) el.src = c.url; } else if (!want.includes(p)) want.push(p);
    });
    if (!want.length) return;
    const { data } = await sb.storage.from('chat-files').createSignedUrls(want, 3600).catch(() => ({ data: null }));
    (data || []).forEach((x) => { if (x.signedUrl) IMG[x.path] = { url: x.signedUrl, exp: Date.now() + 3300e3 }; });
    sr.querySelectorAll('img[data-img]').forEach((el) => { const c = IMG[el.dataset.img]; if (c && el.getAttribute('src') !== c.url) el.src = c.url; });
  }

  // ---------- text ----------
  function namesRe() {
    const names = (PEOPLE || []).map((p) => esc(p.name)).filter(Boolean).sort((a, b) => b.length - a.length);
    return new RegExp('@(الكل' + (names.length ? '|' + names.map(reEsc).join('|') : '') + ')', 'g');
  }
  let NRE = null;
  function fmtTx(t) {
    let x = esc(t);
    x = x.replace(/\b(R-\d+|T-\d+|[QAN]\d{4}-\d+)\b/g, '<button class="code" data-c="code" data-v="$1">$1</button>');
    const myName = esc(L && L.name);
    x = x.replace(NRE || (NRE = namesRe()), (_, n) => `‏<span class="at${n === myName || n === 'الكل' ? ' me' : ''}">‏@${n}</span>`);
    return x;
  }

  // ---------- open / close ----------
  function open(gid) {
    if (dead) return;
    STK.length = 0; STK.push({ v: 'list' });
    if (gid) STK.push({ v: 'chat', g: Number(gid) });
    U.menu = null; U.conf = false; U.sug = null;
    box.hidden = false; document.body.style.overflow = 'hidden';
    const dk = root.querySelector('.dkr'); if (dk) dk.classList.add('chat-on');
    renderAll();
    people().then(() => { NRE = null; if (top() && top().v === 'chat') refreshChat('keep'); });
    loadList();
    if (gid) loadMsgs(Number(gid));
  }
  function close() {
    saveDraft();
    box.hidden = true; STK.length = 0; U.menu = null; U.conf = false; U.sug = null;
    const dk = root.querySelector('.dkr'); if (dk) dk.classList.remove('chat-on');
    const dov = root.getElementById('ov'); if (!dov || dov.hidden) document.body.style.overflow = '';
    h.onBadge();
  }
  function push(o) { saveDraft(); STK.push(o); U.menu = null; U.conf = false; U.sug = null; renderAll(); }
  function pop() { saveDraft(); STK.pop(); U.menu = null; U.conf = false; U.sug = null; if (!STK.length) return close(); renderAll(); }
  function saveDraft() { const s = top(), ta = $('cTa'); if (s && s.v === 'chat' && ta) U.draft[s.g] = ta.value; }
  function toast(t) { h.toast(t); }

  // ---------- views ----------
  function hdr(title, sub, extra = '') {
    return `<div class="shh"><button class="cb" data-c="back" aria-label="${STK.length > 1 ? 'رجوع' : 'اقفل'}">${ic(STK.length > 1 ? 'back' : 'x')}</button><h3>${title}${sub ? `<small>${sub}</small>` : ''}</h3>${extra}</div>`;
  }
  function renderAll() {
    if (dead || box.hidden) return;
    const s = top(); if (!s) return;
    if (s.v === 'list') sh.innerHTML = vList();
    else if (s.v === 'chat') {
      const g = G(s.g); if (!g) { sh.innerHTML = hdr('الشات') + '<div class="shb"><div class="empty">بنحمّل...</div></div>'; return; }
      sh.innerHTML = vChat(g);
      const ta = $('cTa'); if (ta) { ta.value = U.draft[s.g] || ''; grow(ta); }
      const b = $('cB'); if (b) b.scrollTop = b.scrollHeight;
      signImgs(); markRead(s.g);
    } else if (s.v === 'info') sh.innerHTML = vInfo(s.g);
    else if (s.v === 'seen') sh.innerHTML = vSeen(s.m);
    else if (s.v === 'new' || s.v === 'add') sh.innerHTML = vNew(s);
    else if (s.v === 'hidden') sh.innerHTML = vHidden();
  }
  function vList() {
    if (!L) return hdr('الشات') + '<div class="shb"><div class="empty">بنحمّل...</div></div>';
    const fixed = L.groups.filter((g) => g.kind !== 'custom');
    const cu = L.groups.filter((g) => g.kind === 'custom').sort((a, b) => ((b.last && b.last.id) || 0) - ((a.last && a.last.id) || 0));
    const row = (g) => {
      const l = g.last;
      const pv = l ? (l.del ? 'الرسالة اتمسحت' : (l.me ? 'إنت: ' : (l.who || '') + ': ') + (l.img && !l.body ? '📷 صورة' : l.body || '')) : 'لسه مفيش رسايل';
      return `<button class="gl" data-c="open" data-v="${g.id}"><span class="av ${g.kind === 'ann' ? 'ann' : g.kind === 'custom' ? 'cu' : ''}">${AV[g.kind] || esc(initial(g.name))}</span>
        <span class="t"><span class="n">${esc(g.name)}${g.muted ? '<i>🔕 مكتوم</i>' : ''}<i class="num">${g.n} عضو</i></span><span class="p">${esc(pv)}</span></span>
        <span class="r"><span class="num">${l ? whenShort(T(l.at)) : ''}</span>${g.at ? '<span class="un at">@</span>' : g.unread ? `<span class="un ${g.muted ? 'mu' : ''} num">${g.unread}</span>` : ''}</span></button>`;
    };
    return hdr('الشات', L.groups.length + ' جروب') + `<div class="shb"><div class="sec">الجروبات الثابتة · بتتملى لوحدها بالدور</div>${fixed.map(row).join('')}
      <div class="sec">جروبات اتعملت بالإيد</div>${cu.length ? cu.map(row).join('') : '<p class="mut" style="padding:4px 14px;font-size:13px;margin:0">مفيش جروب إنت فيه.</p>'}
      ${L.grp ? '<button class="newg" data-c="new">＋ جروب جديد</button>' : ''}
      ${L.grp && L.hidden ? `<button class="newg" style="border-color:var(--line);color:var(--muted)" data-c="hidden">الجروبات المخفية · <span class="num">${L.hidden}</span></button>` : ''}</div>`;
  }
  function vHidden() {
    if (!HID) return hdr('الجروبات المخفية') + '<div class="shb"><div class="empty">بنحمّل...</div></div>';
    return hdr('الجروبات المخفية', HID.length + ' جروب') + `<div class="shb pane"><div class="note">الجروب المخفي مش ظاهر لأي حد من أعضائه، ورسايله محفوظة. "رجّعه" بيرجّعه لكل أعضائه زي ما كان.</div>
      ${HID.map((x) => `<div class="mem" style="flex-wrap:wrap"><span class="mini">${esc(initial(x.name))}</span><span class="t">${esc(x.name)}<br><small>خبّاه ${esc(x.by || '—')} · ${dayOf(T(x.at))} · <span class="num">${x.n}</span> عضو · <span class="num">${x.msgs}</span> رسالة</small></span>
        ${U.hconf === x.id ? `<span style="width:100%;display:flex;gap:8px;align-items:center;margin-top:6px"><small class="red" style="flex:1">يتمسح نهائي برسايله؟ مش هيرجع تاني.</small><button class="x" style="color:var(--ink)" data-c="hno">لأ</button><button class="x red" data-c="hdelok" data-v="${x.id}"${U.busy ? ' disabled' : ''}>امسحه</button></span>`
          : `<button class="x" style="color:var(--ink)" data-c="unhide" data-v="${x.id}"${U.busy ? ' disabled' : ''}>رجّعه</button><button class="x red" data-c="hdel" data-v="${x.id}">امسح</button>`}</div>`).join('') || '<p class="mut" style="font-size:13px">مفيش جروبات مخفية.</p>'}</div>`;
  }
  const chatTitle = (g) => `${esc(g.name)}<small class="num">${g.n} عضو${g.muted ? ' · 🔕' : ''}</small>`;
  function vChat(g) {
    return `<div class="shh"><button class="cb" data-c="back" aria-label="رجوع">${ic('back')}</button><h3>${chatTitle(g)}</h3><button class="cb" data-c="info" aria-label="تفاصيل الجروب">${ic('info')}</button></div>
      <div id="cPin">${pinHTML(g)}</div><div class="shb" id="cB"><div class="msgs" id="cMs">${msgsHTML(g)}</div></div>
      ${g.write ? `<div class="cmp" id="cCmp"><div id="cSug"></div><div id="cX">${extraHTML()}</div>
        <div class="row"><label class="cb" aria-label="ابعت صورة" style="cursor:pointer">${ic('clip')}<input type="file" accept="image/jpeg,image/png,image/webp" id="cFile" hidden></label><textarea id="cTa" rows="1" maxlength="4000" placeholder="اكتب رسالة… (@ عشان تنادي حد)"></textarea><button class="send" data-c="send" aria-label="ابعت"${U.busy ? ' disabled' : ''}>${ic('send')}</button></div></div>`
        : '<div class="ro">📢 الإدارة بس اللي بتكتب هنا. إنت بتقرا وتعلّم "شفتها".</div>'}
      <div id="cMenu">${menuHTML(g)}</div>`;
  }
  function pinHTML(g) {
    const d = MS[g.id], p = d && d.pins && d.pins[0];
    return p ? `<button class="pin" data-c="jump" data-v="${p.id}"><b>📌 مثبتة${d.pins.length > 1 ? ' · ' + d.pins.length : ''}</b><span>${esc(p.body || '📷 صورة')}</span></button>` : '';
  }
  function msgsHTML(g) {
    const d = MS[g.id];
    if (!d) return '<div class="empty">بنحمّل...</div>';
    if (!d.msgs.length) return '<p class="mut" style="text-align:center;margin-top:40px">لسه مفيش رسايل. ابدأ إنت.</p>';
    let x = d.more ? '<button class="more" data-c="older">رسايل أقدم</button>' : '', lastDay = '', lastA = null, lastAt = 0;
    const others = Math.max(0, (d.total || g.n) - 1), showAll = g.kind === 'ann' || L.mgmt;
    d.msgs.forEach((m) => {
      const at = T(m.at), dd = dayOf(at);
      if (dd !== lastDay) { x += `<div class="day">${dd}</div>`; lastDay = dd; lastA = null; }
      if (m.sys) { x += `<div class="sys" id="cm${m.id}">${esc(m.who)} ${esc(m.body || '')} · <span class="num">${hm(at)}</span></div>`; lastA = null; return; }
      const mine = m.a === L.me, cont = lastA === m.a && at - lastAt < 5 * 60000; lastA = m.a; lastAt = at;
      const del = !!m.del;
      const delTx = m.del === m.who ? '🚫 الرسالة اتمسحت' : '🚫 اتمسحت بواسطة ' + esc(m.del);
      x += `<div class="m${mine ? ' mine' : ''}${del ? ' del' : ''}" data-m="${m.id}" id="cm${m.id}" role="button" tabindex="0">
        ${!mine && !cont ? `<div class="fr" style="color:${color(m.a)}">${esc(m.who)}<small>${esc(m.role || '')}</small></div>` : ''}
        ${m.rep && !del ? `<button class="q" data-c="jump" data-v="${m.rep.id}"><b>${esc(m.rep.who)}</b><span>${esc(m.rep.body == null ? 'الرسالة اتمسحت' : m.rep.body)}</span></button>` : ''}
        ${m.img && !del ? `<img data-img="${esc(m.img)}" alt="صورة" data-c="img">` : ''}
        ${del ? `<div class="tx">${delTx}</div>` : m.body ? `<div class="tx">${fmtTx(m.body)}</div>` : ''}
        <div class="ft">${m.pin && !del ? '<span class="pinmk">📌 مثبتة</span>' : ''}${!del && (mine || showAll) ? `<button class="seen num" data-c="seen" data-v="${m.id}">شافها ${m.seen} من ${others}</button>` : ''}<span class="num">${hm(at)}</span></div>
        ${g.kind === 'ann' && !mine && !del ? (m.ack ? '<div class="ack"><span class="ok">✓ شفتها</span></div>' : `<div class="ack"><button data-c="ack" data-v="${m.id}">شفتها ✓</button></div>`) : ''}
      </div>`;
    });
    return x;
  }
  const curG = () => { for (let i = STK.length - 1; i >= 0; i--) if (STK[i].g) return STK[i].g; return null; };
  const findMsg = (id) => { const d = MS[curG()]; return d ? d.msgs.find((m) => m.id === id) : null; };
  function extraHTML() {
    let x = '';
    if (U.reply) { const q = findMsg(U.reply); if (q) x += `<div class="rep">↩<span><b>${esc(q.who)}:</b> ${esc(q.body || '📷 صورة')}</span><button class="cb" data-c="noreply" aria-label="إلغاء الرد">${ic('x')}</button></div>`; }
    if (U.img) x += `<div class="att"><img src="${U.imgUrl}" alt=""><span class="mut" style="font-size:12.5px;flex:1">صورة جاهزة تتبعت</span><button class="cb" data-c="noimg" aria-label="شيل الصورة">${ic('x')}</button></div>`;
    return x;
  }
  function menuHTML(g) {
    const m = U.menu && findMsg(U.menu); if (!m) return '';
    const mine = m.a === L.me, del = !!m.del;
    if (U.conf) return `<div class="menu"><div class="cf"><p><b>تمسح الرسالة دي؟</b></p><p class="mut" style="font-size:13px">${mine ? '' : 'دي رسالة ' + esc(m.who) + '. '}هيفضل مكانها "اتمسحت"${mine ? '' : ' بواسطة ' + esc(L.name)}، ومش هترجع تاني.</p><div class="bt"><button class="r" data-c="delok"${U.busy ? ' disabled' : ''}>امسحها</button><button class="g" data-c="menux">رجوع</button></div></div></div>`;
    return `<div class="menu"><div class="mq">${esc(m.who)}: ${esc(del ? 'الرسالة اتمسحت' : m.body || '📷 صورة')}</div>
      ${!del && g.write ? `<button data-c="reply">${ic('reply')}رد</button>` : ''}
      ${!del && m.body ? `<button data-c="copy">${ic('copy')}انسخ</button>` : ''}
      ${!del ? `<button data-c="seen1">${ic('eye')}مين شافها</button>` : ''}
      ${!del && L.mgmt ? `<button data-c="pin">${ic('pin')}${m.pin ? 'شيل التثبيت' : 'ثبّتها فوق الجروب'}</button>` : ''}
      ${!del && (mine || L.mgmt) ? `<button class="red" data-c="del">${ic('del')}امسح${mine ? '' : ' (رسالة ' + esc(m.who) + ')'}</button>` : ''}
      <button data-c="menux">${ic('x')}اقفل</button></div>`;
  }
  // refresh the moving parts of an open chat without touching the text box
  function refreshChat(mode) {
    const s = top(); if (!s || s.v !== 'chat' || box.hidden) return;
    const g = G(s.g), b = $('cB'), ms = $('cMs'); if (!g || !b || !ms) return renderAll();
    const atEnd = b.scrollHeight - b.scrollTop - b.clientHeight < 60, oldH = b.scrollHeight, oldT = b.scrollTop;
    ms.innerHTML = msgsHTML(g);
    const pin = $('cPin'); if (pin) pin.innerHTML = pinHTML(g);
    const x = $('cX'); if (x) x.innerHTML = extraHTML();
    const mn = $('cMenu'); if (mn) mn.innerHTML = menuHTML(g);
    const sd = sr.querySelector('.send'); if (sd) sd.disabled = U.busy;
    if (mode === 'keep') b.scrollTop = oldT + (b.scrollHeight - oldH);
    else if (mode === 'end' || atEnd) b.scrollTop = b.scrollHeight;
    else b.scrollTop = oldT;
    signImgs();
  }
  function vSeen(mid) {
    const list = SEEN[mid], m = findMsg(mid) || {}, g = G(curG());
    if (!list) return hdr('مين شافها') + '<div class="shb"><div class="empty">بنحمّل...</div></div>';
    const yes = list.filter((p) => p.seen), no = list.filter((p) => !p.seen), ann = g && g.kind === 'ann';
    const li = (ps, ok) => ps.map((p) => `<div class="mem"><span class="mini">${esc(initial(p.name))}</span><span class="t">${esc(p.name)}<br><small>${esc(p.role)}</small></span>${ann && ok ? (p.ack ? '<small style="color:var(--ok);font-weight:700">✓ علّم شفتها</small>' : '<small>فتح بس</small>') : ''}</div>`).join('') || '<p class="mut" style="font-size:13px">محدش</p>';
    return hdr('مين شافها', `<span class="num">${yes.length} من ${list.length}</span>`) + `<div class="shb pane"><div class="note">${esc(m.body || '📷 صورة')}</div>
      <div class="sl"><div><h4 style="color:var(--ok)">شافوها · <span class="num">${yes.length}</span></h4>${li(yes, 1)}</div><div><h4 style="color:var(--bad)">لسه · <span class="num">${no.length}</span></h4>${li(no)}</div></div>
      ${ann ? '<p class="mut" style="font-size:12.5px">في جروب الإعلانات: "فتح بس" يعني الرسالة ظهرتله، و"علّم شفتها" يعني داس الزرار.</p>' : ''}</div>`;
  }
  function vInfo(gid) {
    const g = G(gid), d = INFO[gid];
    if (!g || !d) return hdr('تفاصيل الجروب') + '<div class="shb"><div class="empty">بنحمّل...</div></div>';
    const edit = g.kind === 'custom' && L.grp, pins = (MS[gid] && MS[gid].pins) || [];
    return hdr('تفاصيل الجروب', esc(g.name)) + `<div class="shb pane">
      ${edit ? `<h4>اسم الجروب</h4><input class="fld" id="cGname" maxlength="60" value="${esc(U.gname != null ? U.gname : g.name)}"><button class="big" data-c="savename" style="margin-top:8px"${U.busy ? ' disabled' : ''}>احفظ الاسم</button>` : ''}
      <div class="note">${g.kind !== 'custom' ? '🔒 جروب ثابت: ' + RULE[g.kind] + '. أي حد بيتضاف أو بيخرج لوحده لما دوره يتغيّر أو يتوقف. اللي ليه حسابين مربوطين بيظهر مرة واحدة باسمه.' : 'جروب عمله ' + esc(d.by || '—') + '. التيم ليدر فما فوق يقدروا يضيفوا ويشيلوا ويخفوه ويمسحوه.'}</div>
      ${g.kind === 'ann' ? '<div class="note">🔔 الإعلانات مبتتكتمش، وإشعارها بيوصل على طول.</div>' : `<button class="tg" data-c="mute"><span><b>اكتم الجروب ده</b><br><small class="mut">مش هيوصلك إشعار غير لو حد كتب اسمك (@)</small></span><span class="sw ${g.muted ? 'on' : ''}"></span></button>`}
      <h4>📌 الرسايل المثبتة · <span class="num">${pins.length}</span></h4>${pins.map((p) => `<button class="mem" style="width:100%;text-align:start" data-c="jumpto" data-v="${p.id}"><span class="t">${esc(p.body || '📷 صورة')}<br><small>${esc(p.who)} · ${dayOf(T(p.at))}</small></span></button>`).join('') || '<p class="mut" style="font-size:13px">مفيش</p>'}
      <h4>الأعضاء · <span class="num">${d.members.length}</span></h4>${edit ? '<button class="newg" style="margin:4px 0 8px;width:100%" data-c="addmem">＋ ضيف أعضاء</button>' : ''}
      ${d.members.map((p) => `<div class="mem"><span class="mini">${esc(initial(p.name))}</span><span class="t">${esc(p.name)}${p.k === L.me ? ' (إنت)' : ''}<br><small>${esc(p.role)}${g.kind === 'ann' && p.writes ? ' · بيكتب' : ''}</small></span>${edit && p.k !== L.me ? `<button class="x" data-c="rm" data-v="${p.k}"${U.busy ? ' disabled' : ''}>شيله</button>` : ''}</div>`).join('')}
      ${edit ? `<h4>الجروب نفسه</h4>${U.gconf ? `<div class="note">${U.gconf === 'del' ? '<b class="red">يتمسح نهائي برسايله وصوره؟ مش هيرجع تاني.</b>' : '<b>يختفي من عند كل أعضائه؟</b> الرسايل بتفضل محفوظة، وترجّعه من "الجروبات المخفية".'}</div>
        <div style="display:flex;gap:8px"><button class="big" style="background:#fff;color:var(--ink);border:1px solid var(--line);margin-top:4px" data-c="gno">لأ</button><button class="big" style="margin-top:4px${U.gconf === 'del' ? ';background:var(--bad)' : ''}" data-c="${U.gconf === 'del' ? 'gdelok' : 'ghideok'}"${U.busy ? ' disabled' : ''}>${U.gconf === 'del' ? 'امسحه نهائي' : 'اخفيه'}</button></div>`
        : `<button class="tg" data-c="ghide"><span><b>اخفي الجروب</b><br><small class="mut">يختفي من عند الكل والرسايل تفضل محفوظة</small></span></button><button class="tg red" data-c="gdel"><span><b>امسح الجروب نهائي</b><br><small class="mut">برسايله كلها، ومش بيرجع</small></span></button>`}` : ''}</div>`;
  }
  function vNew(s) {
    if (!PEOPLE) return hdr(s.v === 'add' ? 'ضيف أعضاء' : 'جروب جديد') + '<div class="shb"><div class="empty">بنحمّل...</div></div>';
    const d = s.v === 'add' ? INFO[s.g] : null, had = new Set(d ? d.members.map((p) => p.k) : [L.me]);
    const sel = U.pick || (U.pick = new Set(had));
    const rows = ROLE_ORDER.map((r) => { const ps = PEOPLE.filter((p) => p.r === r); return ps.length ? `<h4>${ROLE_T[r]}</h4>` + ps.map((p) => `<label class="ck"><input type="checkbox" data-pick="${p.k}"${sel.has(p.k) ? ' checked' : ''}${p.k === L.me || (d && had.has(p.k)) ? ' disabled' : ''}><span>${esc(p.name)}${p.k === L.me ? ' (إنت)' : ''}${d && had.has(p.k) ? ' <small class="mut">موجود</small>' : ''}${p.role !== ROLE_T[r] ? ` <small class="mut">${esc(p.role)}</small>` : ''}</span></label>`).join('') : ''; }).join('');
    const n = s.v === 'add' ? [...sel].filter((k) => !had.has(k)).length : sel.size;
    return hdr(s.v === 'add' ? 'ضيف أعضاء' : 'جروب جديد', s.v === 'add' && G(s.g) ? esc(G(s.g).name) : '') + `<div class="shb pane">${s.v === 'add' ? '' : `<h4>اسم الجروب</h4><input class="fld" id="cNg" maxlength="60" placeholder="اسم الجروب" value="${esc(U.ngname)}">`}
      ${rows}<button class="big" data-c="${s.v === 'add' ? 'addok' : 'create'}"${U.busy ? ' disabled' : ''}>${s.v === 'add' ? 'ضيفهم' : 'اعمل الجروب'} · <span class="num" id="cPickN">${n}</span></button></div>`;
  }

  // ---------- @ suggestions ----------
  function sugList(q) {
    const d = INFO[curG()], base = d ? d.members : PEOPLE || [];
    const list = base.filter((p) => p.k !== L.me).map((p) => ({ name: p.name, sub: p.role, k: p.k }));
    if (L.mgmt) list.unshift({ name: 'الكل', sub: 'كل اللي في الجروب (للإدارة بس)', k: null });
    return list.filter((x) => x.name.includes(q)).slice(0, 7);
  }
  function sugHTML() { return U.sug ? `<div class="sug">${U.sug.map((x, i) => `<button class="${i === U.sugI ? 'on' : ''}" data-c="sug" data-v="${esc(x.name)}"><span class="mini">${x.k == null ? '@' : esc(initial(x.name))}</span><span>${esc(x.name)}<br><small>${esc(x.sub)}</small></span></button>`).join('')}</div>` : ''; }
  function showSug() { const el = $('cSug'); if (el) el.innerHTML = sugHTML(); }
  function pickSug(name) {
    const ta = $('cTa'); if (!ta) return;
    const p = ta.selectionStart, v = ta.value, b = v.slice(0, p).replace(MENTION, '@' + name + ' ');
    ta.value = b + v.slice(p); U.sug = null; showSug(); ta.focus(); ta.selectionStart = ta.selectionEnd = b.length; U.draft[top().g] = ta.value; grow(ta);
  }
  function grow(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; }

  // ---------- actions ----------
  async function shrink(file) {
    try {
      const bmp = await createImageBitmap(file); const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.82));
    } catch (e) { return file.size <= 3e6 ? file : null; }
  }
  async function send() {
    const s = top(), ta = $('cTa'); if (!s || s.v !== 'chat' || !ta || U.busy) return;
    const body = ta.value.trim();
    if (!body && !U.img) return;
    if (body.includes('@الكل') && !L.mgmt) return toast(CERR.all_mgmt);
    U.busy = true; refreshChat();
    try {
      let img = null;
      if (U.img) {
        const ext = U.img.type === 'image/png' ? 'png' : U.img.type === 'image/webp' ? 'webp' : 'jpg';
        img = 'g' + s.g + '/' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
        const { error } = await sb.storage.from('chat-files').upload(img, U.img, { contentType: U.img.type || 'image/jpeg', upsert: false });
        if (error) throw new Error('bad_img');
      }
      await call('chat_send', { p_group: s.g, p_body: body || null, p_reply: U.reply || null, p_img: img });
      const g = G(s.g);
      ta.value = ''; U.draft[s.g] = ''; grow(ta); U.reply = null; clearImg(); U.sug = null; showSug();
      U.busy = false;
      await loadMsgs(s.g); refreshChat('end');
    } catch (e) { U.busy = false; refreshChat(); toast(errText(e)); }
  }
  function clearImg() { if (U.imgUrl) URL.revokeObjectURL(U.imgUrl); U.img = null; U.imgUrl = null; }
  async function act(fn, args, ok, after) {
    if (U.busy) return; U.busy = true;
    try { await call(fn, args); U.busy = false; if (ok) toast(ok); if (after) await after(); }
    catch (e) { U.busy = false; toast(errText(e)); renderAllOrChat(); }
  }
  function renderAllOrChat() { const s = top(); if (s && s.v === 'chat') refreshChat(); else renderAll(); }
  function jump(id) {
    const el = $('cm' + id);
    if (!el) return toast('الرسالة دي أقدم من اللي ظاهر. دوس "رسايل أقدم".');
    el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('hl'); setTimeout(() => el.classList.remove('hl'), 1400);
  }

  sr.addEventListener('click', async (ev) => {
    if (dead) return;
    const t = ev.target, b = t.closest('[data-c]'), s = top();
    if (!b) {
      const mm = t.closest('[data-m]');
      if (mm && s && s.v === 'chat') { U.menu = Number(mm.dataset.m); U.conf = false; const g = G(s.g); $('cMenu').innerHTML = menuHTML(g); }
      return;
    }
    if (b.disabled) return;
    const c = b.dataset.c, v = b.dataset.v, g = s && s.g ? G(s.g) : null, m = U.menu ? findMsg(U.menu) : null;
    switch (c) {
      case 'close': close(); break;
      case 'back': pop(); break;
      case 'open': push({ v: 'chat', g: Number(v) }); loadMsgs(Number(v)); info(Number(v)); break;
      case 'info': push({ v: 'info', g: s.g }); U.gname = null; U.gconf = null; await info(s.g, true); if (top() && top().v === 'info') renderAll(); break;
      case 'older': { const d = MS[s.g]; if (d && d.msgs.length) loadMsgs(s.g, d.msgs[0].id); break; }
      case 'code': { const done = h.openCode(v); if (done) close(); break; }
      case 'img': { const c0 = IMG[b.dataset.img]; if (c0) window.open(c0.url, '_blank', 'noopener'); break; }
      case 'jump': jump(Number(v)); break;
      case 'jumpto': { const id = Number(v); pop(); setTimeout(() => jump(id), 50); break; }
      case 'seen': case 'seen1': {
        const id = c === 'seen' ? Number(v) : m && m.id; if (!id) break;
        U.menu = null; push({ v: 'seen', m: id });
        try { SEEN[id] = await call('chat_seen', { p_msg: id }) || []; } catch (e) { toast(errText(e)); }
        if (top() && top().v === 'seen' && top().m === id) renderAll();
        break;
      }
      case 'ack': await act('chat_ack', { p_msg: Number(v) }, null, () => loadMsgs(s.g)); break;
      case 'send': send(); break;
      case 'noreply': U.reply = null; refreshChat(); break;
      case 'noimg': clearImg(); refreshChat(); break;
      case 'menux': U.menu = null; U.conf = false; $('cMenu').innerHTML = ''; break;
      case 'reply': if (m) { U.reply = m.id; U.menu = null; refreshChat(); const ta = $('cTa'); if (ta) ta.focus(); } break;
      case 'copy': if (m) { try { await navigator.clipboard.writeText(m.body || ''); toast('اتنسخت'); } catch (e) { toast('مقدرتش أنسخ هنا'); } U.menu = null; $('cMenu').innerHTML = ''; } break;
      case 'pin': if (m) { const on = !m.pin; U.menu = null; await act('chat_pin', { p_msg: m.id, p_on: on }, on ? '📌 اتثبتت فوق الجروب' : 'اتشال التثبيت', () => loadMsgs(s.g)); } break;
      case 'del': U.conf = true; $('cMenu').innerHTML = menuHTML(g); break;
      case 'delok': if (m) { const id = m.id; await act('chat_delete', { p_msg: id }, 'اتمسحت', async () => { U.menu = null; U.conf = false; if (U.reply === id) U.reply = null; await loadMsgs(s.g); refreshChat(); }); } break;
      case 'sug': pickSug(v); break;
      case 'mute': if (g) { const on = !g.muted; await act('chat_mute', { p_group: g.id, p_on: on }, on ? '🔕 اتكتم' : '🔔 رجع الإشعار', async () => { g.muted = on; renderAll(); h.onBadge(); loadList(); }); } break;
      case 'new': U.pick = null; U.ngname = ''; push({ v: 'new' }); if (!PEOPLE) { await people(); renderAll(); } break;
      case 'addmem': U.pick = null; push({ v: 'add', g: s.g }); if (!PEOPLE) { await people(); renderAll(); } break;
      case 'create': {
        const nm = (U.ngname || '').trim(); if (!nm) { toast(CERR.name_required); break; }
        if (U.busy) break; U.busy = true; renderAll();
        try {
          const r = await call('chat_group_save', { p_id: null, p_name: nm, p_add: [...U.pick].filter((k) => k !== L.me), p_remove: [] });
          U.busy = false; await loadList(); STK.length = 1; push({ v: 'chat', g: r.id }); loadMsgs(r.id); info(r.id, true);
        } catch (e) { U.busy = false; renderAll(); toast(errText(e)); }
        break;
      }
      case 'addok': {
        const d = INFO[s.g], had = new Set(d ? d.members.map((p) => p.k) : []), add = [...(U.pick || [])].filter((k) => !had.has(k));
        if (!add.length) { pop(); break; }
        await act('chat_group_save', { p_id: s.g, p_name: null, p_add: add, p_remove: [] }, 'اتضافوا', async () => { const gid = s.g; await info(gid, true); pop(); loadList(); loadMsgs(gid); });
        break;
      }
      case 'rm': { const k = Number(v), gid = s.g; await act('chat_group_save', { p_id: gid, p_name: null, p_add: [], p_remove: [k] }, 'اتشال من الجروب', async () => { await info(gid, true); renderAll(); loadList(); loadMsgs(gid); }); break; }
      case 'savename': { const nm = (U.gname != null ? U.gname : '').trim(), gid = s.g; if (!nm) { toast(CERR.name_required); break; } await act('chat_group_save', { p_id: gid, p_name: nm, p_add: [], p_remove: [] }, 'اتحفظ', async () => { U.gname = null; await loadList(); await info(gid, true); renderAll(); loadMsgs(gid); }); break; }
      case 'ghide': U.gconf = 'hide'; renderAll(); break;
      case 'gdel': U.gconf = 'del'; renderAll(); break;
      case 'gno': U.gconf = null; renderAll(); break;
      case 'ghideok': case 'gdelok': {
        const gid = s.g, del = c === 'gdelok';
        await act(del ? 'chat_group_delete' : 'chat_group_hide', del ? { p_id: gid } : { p_id: gid, p_on: true }, del ? 'الجروب اتمسح' : 'الجروب اتخفى', async () => {
          U.gconf = null; delete MS[gid]; delete INFO[gid]; STK.length = 0; STK.push({ v: 'list' }); await loadList(); renderAll(); h.onBadge();
        });
        break;
      }
      case 'hidden': HID = null; U.hconf = null; push({ v: 'hidden' }); await loadHidden(); break;
      case 'unhide': await act('chat_group_hide', { p_id: Number(v), p_on: false }, 'الجروب رجع لأعضائه', async () => { await loadList(); await loadHidden(); }); break;
      case 'hdel': U.hconf = Number(v); renderAll(); break;
      case 'hno': U.hconf = null; renderAll(); break;
      case 'hdelok': await act('chat_group_delete', { p_id: Number(v) }, 'الجروب اتمسح', async () => { U.hconf = null; await loadList(); await loadHidden(); }); break;
      default: break;
    }
  });
  async function loadHidden() {
    try { HID = await call('chat_hidden') || []; } catch (e) { HID = []; toast(errText(e)); }
    if (top() && top().v === 'hidden') { if (!HID.length && STK.length > 1) { pop(); return; } renderAll(); }
  }
  sr.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'cNg') { U.ngname = t.value; return; }
    if (t.id === 'cGname') { U.gname = t.value; return; }
    if (t.dataset.pick) {
      const k = Number(t.dataset.pick); if (t.checked) U.pick.add(k); else U.pick.delete(k);
      const s = top(), d = s.v === 'add' ? INFO[s.g] : null, had = new Set(d ? d.members.map((p) => p.k) : []);
      const el = $('cPickN'); if (el) el.textContent = s.v === 'add' ? [...U.pick].filter((x) => !had.has(x)).length : U.pick.size;
      return;
    }
    if (t.id !== 'cTa') return;
    grow(t); U.draft[top().g] = t.value;
    const mt = t.value.slice(0, t.selectionStart).match(MENTION);
    U.sug = mt ? sugList(mt[1]) : null; if (U.sug && !U.sug.length) U.sug = null; U.sugI = 0; showSug();
  });
  sr.addEventListener('change', async (ev) => {
    const t = ev.target; if (t.id !== 'cFile') return;
    const f = t.files && t.files[0]; t.value = ''; if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) && !/\.(jpe?g|png|webp|heic)$/i.test(f.name)) return toast('ابعت صورة بس.');
    const bl = await shrink(f); if (!bl) return toast('الصورة كبيرة قوي.');
    clearImg(); U.img = bl; U.imgUrl = URL.createObjectURL(bl); refreshChat();
  });
  sr.addEventListener('keydown', (ev) => {
    const t = ev.target;
    if (t.id === 'cTa') {
      if (U.sug && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) { ev.preventDefault(); U.sugI = (U.sugI + (ev.key === 'ArrowDown' ? 1 : -1) + U.sug.length) % U.sug.length; showSug(); return; }
      if (U.sug && (ev.key === 'Enter' || ev.key === 'Tab')) { ev.preventDefault(); pickSug(U.sug[U.sugI].name); return; }
      if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && !matchMedia('(pointer:coarse)').matches) { ev.preventDefault(); send(); return; }
    }
    if (ev.key === 'Enter' && t.matches && t.matches('[data-m]')) { U.menu = Number(t.dataset.m); U.conf = false; refreshChat(); }
  });
  const onKey = (ev) => {
    if (box.hidden || ev.key !== 'Escape') return;
    ev.stopImmediatePropagation();
    if (U.sug) { U.sug = null; showSug(); } else if (U.menu) { U.menu = null; U.conf = false; refreshChat(); } else pop();
  };
  document.addEventListener('keydown', onKey, true);

  // ---------- polling ----------
  // closed: the list every 30 seconds (for the badge); open: every 4 seconds, and the messages only when the group changed
  let n = 0;
  const timer = setInterval(() => {
    if (dead || document.visibilityState === 'hidden') return;
    n++;
    if (!box.hidden || n % 8 === 0) loadList();
  }, 4000);
  const onVis = () => { if (document.visibilityState === 'visible') { loadList(); const s = top(); if (!box.hidden && s && s.v === 'chat') markRead(s.g); } };
  document.addEventListener('visibilitychange', onVis);
  loadList();

  return {
    open, close, badgeHTML,
    isOpen: () => !box.hidden,
    refresh: loadList,
    destroy() { dead = true; clearInterval(timer); document.removeEventListener('keydown', onKey, true); document.removeEventListener('visibilitychange', onVis); clearImg(); box.remove(); },
  };
}
