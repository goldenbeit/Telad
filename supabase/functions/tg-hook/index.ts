// The sales group's Telegram bot (2/12). No Claude: the plot text is read by the same rules as the WhatsApp import
// (lib/wa-read.js), and the salesperson checks and completes the data in the desk.
//  - Telegram calls this for every update (header x-telegram-bot-api-secret-token = private.tg_conf.secret):
//    group messages of the chosen sales group are kept in private.tg_msgs; "/start CODE" in a private chat links a member.
//  - The database calls it every minute (_tg_kick, header x-telad-tick = the same secret) once a sender has been quiet
//    for 3 minutes: their messages become plots (the text + its photos) -> _tg_import (pending + verification at the salesperson).
//    The photos are downloaded only then, only the first two of a plot, and kept in both private buckets (team/tg-*.jpg).
//  - The desk (the owner) calls it to connect the bot (setWebhook) and to read the webhook state.
// The bot token is the TELEGRAM_BOT_TOKEN secret (added by the owner); nothing secret is in the code.
import postgres from 'npm:postgres@3.4.4';
// lib/wa-read.js from the public repo, pinned to a commit: change the commit here when that file changes, and redeploy.
import { buildPlots, toRow } from 'https://cdn.jsdelivr.net/gh/goldenbeit/Telad@db60538ab7f6962b3411038f9fd347efba57d908/lib/wa-read.js';

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { max: 1, prepare: false });
const TOKEN = (Deno.env.get('TELEGRAM_BOT_TOKEN') || Deno.env.get('TELEGRAM_TOKEN') || Deno.env.get('BOT_TOKEN') || '').trim();
const BASE = Deno.env.get('SUPABASE_URL')!;
const SRV = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const HOOK = BASE + '/functions/v1/tg-hook';
const QUIET = 3 * 60e3, FORCE = 20 * 60e3;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// deno-lint-ignore no-explicit-any
type Any = any;
async function tg(method: string, body: Any = {}): Promise<Any> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return await r.json();
  } catch (e) { return { ok: false, description: String((e as Error).message || e) }; }
}
const nameOf = (f: Any) => (f ? [f.first_name, f.last_name].filter(Boolean).join(' ') || (f.username ? '@' + f.username : '') : '').slice(0, 60);
const conf = async () => (await sql`select * from private.tg_conf where id = 1`)[0] || null;

// ---------- updates from Telegram ----------
async function onUpdate(u: Any, c: Any) {
  if (u.my_chat_member) {
    const ch = u.my_chat_member.chat;
    if (ch.type === 'group' || ch.type === 'supergroup')
      await sql`insert into private.tg_chats (chat_id, title, member, seen_at) values (${ch.id}, ${ch.title || ''}, ${u.my_chat_member.new_chat_member?.status || ''}, now())
        on conflict (chat_id) do update set title = excluded.title, member = excluded.member, seen_at = now()`;
    return;
  }
  const m = u.message; if (!m) return;
  const ch = m.chat;
  if (ch.type === 'private') return onPrivate(m);
  if (ch.type !== 'group' && ch.type !== 'supergroup') return;
  await sql`insert into private.tg_chats (chat_id, title, seen_at) values (${ch.id}, ${ch.title || ''}, now())
    on conflict (chat_id) do update set title = excluded.title, seen_at = now()`;
  const ours = c && c.group_id != null && String(c.group_id) === String(ch.id);
  // a group that becomes a supergroup gets a new id: follow it
  if (m.migrate_to_chat_id) {
    await sql`insert into private.tg_chats (chat_id, title, member, seen_at) values (${m.migrate_to_chat_id}, ${ch.title || ''}, 'administrator', now()) on conflict (chat_id) do nothing`;
    if (ours) await sql`update private.tg_conf set group_id = ${m.migrate_to_chat_id} where id = 1`;
    return;
  }
  if (!ours || m.from?.is_bot) return;
  const text = String(m.text || m.caption || '');
  let file: string | null = null;
  if (Array.isArray(m.photo) && m.photo.length) file = m.photo[m.photo.length - 1].file_id;
  else if (m.document && /^image\/(jpeg|png|webp)$/.test(m.document.mime_type || '') && (m.document.file_size || 0) < 15e6) file = m.document.file_id;
  if (!text.trim() && !file) return;
  await sql`insert into private.tg_msgs (chat_id, message_id, from_id, from_name, at, text, album, file_id, fwd)
    values (${ch.id}, ${m.message_id}, ${m.from?.id ?? null}, ${nameOf(m.from)}, to_timestamp(${m.date}), ${text.slice(0, 4000)}, ${m.media_group_id || null}, ${file}, ${!!(m.forward_origin || m.forward_date)})
    on conflict (chat_id, message_id) do nothing`;
}

async function onPrivate(m: Any) {
  const t = String(m.text || ''), k = t.match(/^\/start(?:@\w+)?\s+([A-Za-z0-9_-]{8,64})\s*$/);
  let reply = 'البوت ده لفريق تِلاد بس. عشان تربط حسابك: ادخل الداشبورد ودوس "اربط تليجرام".';
  if (k) {
    const [r] = await sql`select public._tg_link(${k[1]}, ${m.from.id}, ${nameOf(m.from)}) as n`;
    reply = r?.n ? `تمام يا ${r.n} ✅\nحسابك على تليجرام اتربط بتِلاد. أي قطعة تنزّلها في جروب السيلز هتنزل عندك في الداشبورد لوحدها.`
      : 'اللينك ده خلص أو مش صح. ادخل الداشبورد ودوس "اربط تليجرام" تاني.';
  }
  await tg('sendMessage', { chat_id: m.chat.id, text: reply });
}

// ---------- every minute: messages -> plots ----------
async function photo(fileId: string): Promise<string | null> {
  const f = await tg('getFile', { file_id: fileId });
  if (!f.ok || !f.result?.file_path) return null;
  const r = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${f.result.file_path}`);
  if (!r.ok) return null;
  const bytes = new Uint8Array(await r.arrayBuffer());
  if (!bytes.length || bytes.length > 15e6) return null;
  const png = /\.png$/i.test(f.result.file_path), webp = /\.webp$/i.test(f.result.file_path);
  const path = `team/tg-${crypto.randomUUID()}.${png ? 'png' : webp ? 'webp' : 'jpg'}`, ct = png ? 'image/png' : webp ? 'image/webp' : 'image/jpeg';
  // both buckets, so the desk can swap the notice and the sketch
  for (const b of ['allocation-letters', 'listing-photos']) {
    const up = await fetch(`${BASE}/storage/v1/object/${b}/${path}`, { method: 'POST', headers: { Authorization: 'Bearer ' + SRV, apikey: SRV, 'Content-Type': ct, 'x-upsert': 'false' }, body: bytes });
    if (!up.ok) return null;
  }
  return path;
}

async function cleanup() {
  // photos deleted in the desk (an ID card…) or never used: removed from storage after an hour
  const dead = await sql`select o.bucket_id, o.name from storage.objects o
    where o.bucket_id in ('listing-photos', 'allocation-letters') and o.name like 'team/tg-%' and o.created_at < now() - interval '1 hour'
      and not exists (select 1 from public.listings l where l.photo_path = o.name)
      and not exists (select 1 from public.listing_private p where p.letter_path = o.name) limit 200`;
  let n = 0;
  for (const b of ['listing-photos', 'allocation-letters']) {
    const names = dead.filter((d: Any) => d.bucket_id === b).map((d: Any) => d.name); if (!names.length) continue;
    const r = await fetch(`${BASE}/storage/v1/object/${b}`, { method: 'DELETE', headers: { Authorization: 'Bearer ' + SRV, apikey: SRV, 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: names }) });
    if (r.ok) n += names.length;
  }
  return n;
}

async function onTick(c: Any) {
  const [{ ok }] = await sql`select pg_try_advisory_lock(771202612) as ok`;
  if (!ok) return { busy: true };
  try {
    const out: Any = { plots: 0, skipped: 0, removed: 0, errors: [] };
    if (c.group_id != null) {
      await sql`update private.tg_msgs set state = 'skip' where state = 'new' and chat_id <> ${c.group_id}`;
      const rows: Any[] = await sql`select * from private.tg_msgs where state = 'new' and chat_id = ${c.group_id} order by at, message_id limit 600`;
      const now = Date.now(), bySender = new Map<string, Any[]>();
      rows.forEach((r) => { const k = String(r.from_id); if (!bySender.has(k)) bySender.set(k, []); bySender.get(k)!.push(r); });
      const picked: Any[] = [];
      bySender.forEach((list) => {
        const newest = Math.max(...list.map((r) => +new Date(r.at))), oldest = Math.min(...list.map((r) => +new Date(r.at)));
        if (now - newest >= QUIET) picked.push(...list);
        else if (now - oldest >= FORCE) picked.push(...list.filter((r) => now - +new Date(r.at) >= QUIET));
      });
      if (picked.length) {
        // one message per text; an album is one message with all its photos
        const msgs: Any[] = [], albums = new Map<string, Any>();
        picked.forEach((r, i) => {
          const att = r.file_id ? ['f:' + r.file_id + '.jpg'] : [];
          if (r.album && albums.has(r.album)) { const a = albums.get(r.album); a.atts.push(...att); if (r.text) a.text = (a.text ? a.text + '\n' : '') + r.text; a.rows.push(r); return; }
          const m = { i, at: new Date(r.at), sender: String(r.from_id), text: r.text || '', atts: att, omitted: 0, fwd: r.fwd, sys: false, deleted: false, rows: [r] };
          msgs.push(m); if (r.album) albums.set(r.album, m);
        });
        const { plots } = buildPlots(msgs, { gapMin: 5 });
        for (const p of plots) {
          try {
            const own = msgs.filter((m) => (m.text && p.text.includes(m.text)) || m.atts.some((a: string) => p.imgs.includes(a)));
            const head = msgs.find((m) => m.i === p.mi) || own[0];
            const textRow = head.rows.find((r: Any) => r.text) || head.rows[0];
            const row: Any = toRow(p);
            row.src_ref = `tg:${textRow.chat_id}:${textRow.message_id}`;
            if (p.letter) row.letter = await photo(p.letter.slice(2, -4));
            if (p.photo) row.photo = await photo(p.photo.slice(2, -4));
            const meta = { from_id: textRow.from_id, from_name: textRow.from_name, sig: p.f.sig || '' };
            // ::text first: a bare ::jsonb makes postgres.js send the JSON text as a JSON string
            const [res] = await sql`select public._tg_import(${JSON.stringify(row)}::text::jsonb, ${JSON.stringify(meta)}::text::jsonb) as r`;
            const lid = res?.r?.listing_id;
            if (lid) {
              const ids = own.flatMap((m) => m.rows.map((r: Any) => r.id));
              await sql`update private.tg_msgs set listing_id = ${lid} where id = any(${ids}::bigint[])`;
              await tg('setMessageReaction', { chat_id: textRow.chat_id, message_id: textRow.message_id, reaction: [{ type: 'emoji', emoji: '👍' }] });
              out.plots++;
            } else out.skipped++;
          } catch (e) { out.errors.push(String((e as Error).message || e).slice(0, 200)); console.error('tg plot', e); }
        }
        const ids = picked.map((r) => r.id);
        await sql`update private.tg_msgs set state = case when listing_id is null then 'skip' else 'done' end where id = any(${ids}::bigint[])`;
      }
    }
    out.removed = await cleanup();
    return out;
  } finally { await sql`select pg_advisory_unlock(771202612)`; }
}

// ---------- the desk (the owner) ----------
async function owner(req: Request): Promise<boolean> {
  const r = await fetch(`${BASE}/auth/v1/user`, { headers: { apikey: ANON, Authorization: req.headers.get('Authorization') || '' } });
  if (!r.ok) return false;
  const u = await r.json();
  const [x] = await sql`select exists (select 1 from public.admins a where a.user_id = ${u.id}) as ok`;
  return !!x?.ok;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  try {
    const c = await conf();
    const hs = req.headers.get('x-telegram-bot-api-secret-token');
    if (hs != null) {
      if (!c || hs !== c.secret) return new Response('no', { status: 401 });
      try { await onUpdate(await req.json(), c); } catch (e) { console.error('tg update', e); }
      return new Response('ok');
    }
    const tk = req.headers.get('x-telad-tick');
    if (tk != null) {
      if (!c || tk !== c.secret) return new Response('no', { status: 401 });
      return json(await onTick(c));
    }
    if (!(await owner(req))) return json({ error: 'not_allowed' }, 403);
    const body = await req.json().catch(() => ({}));
    if (!TOKEN) return json({ error: 'no_token' });
    if (body.a === 'setup') {
      const me = await tg('getMe');
      if (!me.ok) return json({ error: 'bad_token' });
      const secret = c?.secret || Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
      await sql`insert into private.tg_conf (id, secret, bot) values (1, ${secret}, ${me.result.username})
        on conflict (id) do update set bot = excluded.bot`;
      const set = await tg('setWebhook', { url: HOOK, secret_token: secret, allowed_updates: ['message', 'my_chat_member'], drop_pending_updates: true, max_connections: 10 });
      if (!set.ok) return json({ error: 'hook_failed', detail: String(set.description || '').slice(0, 200) });
      await sql`update private.tg_conf set hook_at = now(), hook_by = 'الأدمن' where id = 1`;
      return json({ ok: true, bot: me.result.username });
    }
    if (body.a === 'info') {
      const w = await tg('getWebhookInfo');
      if (!w.ok) return json({ error: 'bad_token' });
      return json({ ok: true, url_ok: w.result.url === HOOK, pending: w.result.pending_update_count || 0,
        last_error: w.result.last_error_message || null, last_error_at: w.result.last_error_date ? new Date(w.result.last_error_date * 1000).toISOString() : null });
    }
    return json({ error: 'bad_action' }, 400);
  } catch (e) {
    console.error('tg-hook', e);
    return json({ error: 'server' }, 500);
  }
});
