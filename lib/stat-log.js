// تبويب "الإحصائيات" (30/11): عدّاد بتاعنا للزوار والتفاعل. رقم جهاز عشوائي في localStorage (مش اسم ولا رقم ولا IP)،
// وزيارة واحدة لكل جلسة (sessionStorage). keepalive عشان الطلب يكمّل لو الصفحة اتقفلت. أي خطأ بيتجاهل.
const URL0 = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://xvxwvkxashwizafetltl.supabase.co';
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_IvPIAv7VG6W-dN31SIhTBw_yLn_hqIe';
let VID = null, RET = false;
function vid() {
  if (VID) return VID;
  try {
    VID = localStorage.getItem('telad.vid');
    RET = !!VID;
    if (!VID) { VID = (Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/[^a-z0-9]/g, '').slice(0, 20); localStorage.setItem('telad.vid', VID); }
  } catch (e) { VID = VID || 'nostore' + Math.random().toString(36).slice(2, 10); }
  return VID;
}
function send(p) {
  try {
    fetch(`${URL0}/rest/v1/rpc/stat_log`, { method: 'POST', keepalive: true,
      headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p }) }).catch(() => {});
  } catch (e) { /* never in the visitor's way */ }
}
const srcOf = () => {
  try {
    const q = new URLSearchParams(location.search), u = (q.get('utm_source') || '').toLowerCase(), r = (document.referrer || '').toLowerCase();
    const s = u || r;
    if (!s) return 'direct';
    if (/google|bing|yahoo|duckduckgo|yandex|search/.test(s)) return 'search';
    if (/whatsapp|wa\.me/.test(s)) return 'whatsapp';
    if (/facebook|fb\.|instagram|tiktok|twitter|x\.com|t\.co|linkedin|snapchat|youtube/.test(s)) return 'social';
    if (r && new URL(document.referrer).host === location.host) return 'direct';
    return 'other';
  } catch (e) { return 'direct'; }
};
const devOf = () => { try { return matchMedia('(max-width: 820px)').matches ? 'm' : 'd'; } catch (e) { return 'm'; } };
// one visit per browser session
export function statVisit() {
  try { if (sessionStorage.getItem('telad.visit')) return; sessionStorage.setItem('telad.visit', '1'); } catch (e) { /* count it anyway */ }
  const v = vid();
  send({ vid: v, ev: 'visit', src: srcOf(), dev: devOf(), ret: RET });
}
// the device id, sent with a request from the site so the desk can show the visitor's journey (2/12)
export function statVid() { try { return vid(); } catch (e) { return null; } }
export function stat(ev, ref) { send({ vid: vid(), ev, ref: ref == null ? null : String(ref).slice(0, 40) }); }
