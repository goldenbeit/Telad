// Reads one plot from the sales WhatsApp group with Claude (2/12): the message text plus its photos (the allocation notice
// and the sketch map). Called from the desk ("اقرا بـ Claude" in the WhatsApp import), team lead and above only.
// The key is the project's ANTHROPIC_API_KEY secret (never sent to the browser). A key that is not an Anthropic key (sk-ant-…)
// goes through the reseller the owner chose on 2/12 (mwapi, ANTHROPIC_BASE_URL can change it), knowing the photos pass through it. Each call is checked and logged in the
// database (desk_ai_begin / desk_ai_log), with a daily cap. Nothing is saved from here: the desk shows the result for review.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const MODEL = Deno.env.get('CLAUDE_MODEL') || 'claude-opus-5-5';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const SYSTEM = `You read land plot offers that a sales team posts in a WhatsApp group in Egypt, for plots in New Obour City (العبور الجديدة).
There are only two zones: القادسية (written قاديسيه / القادسيه / قادسية) with districts 8, 9, 10, 12, 17, 20, 22, 23, and الأمل (امل / الامل) with districts 28, 29, 30, 31, 32, 33, 35, 36.
The address goes zone → district (حي) → neighborhood (مجاورة / مج, 1 to 10) → block (بلوك, often a 4-5 digit code like 12428 or 80407) → plot number (قطعة رقم / ق / رقم).
The text is free Egyptian Arabic, with Arabic or Latin digits, labels sometimes on one line and the value on the next.

Areas: the area after legalization (المساحة, usually one of 209, 276, 350, 400, 450, 500 m²) and the original area (أصل المساحة / من أصل).
"قطعه N" without the word رقم is usually the area; "قطعة رقم N" is the plot number.
Money (Egyptian pounds): "مليون 670" = 1,670,000; "2 مليون و 200 الف" = 2,200,000; "820 الف" = 820,000; "1400" after مطلوب = 1,400,000; "1.800.000" = 1,800,000.
- asking_price: what the seller asks for (مطلوب / المطلوب / السعر / سعرها), sometimes a bare money line. A price per square meter (سعر المتر / للمتر) is NOT the asking price: put it in price_per_m2.
- completion (استكمال): the amount still due to the city authority, or paid (مدفوع / خالص / لا يوجد استكمال).
- waiver fee (تنازل). Installments (أقساط, sometimes called شيكات): the value of one installment and how many are left (قسطين = 2, 3 / ثلاث / تلات = 3); "خالصة أقساط" = none left.
- received (مستلمة / محضر استلام) or not (غير مستلمة). party: مالك = the owner posts it, وسيط = a broker.
- The last short line is usually the salesperson's signature (e.g. "ا يمنى", "د.تسبيح"): it is not the seller.

Photos: classify each one: allocation_notice (إخطار / جواب تخصيص: an official city document), receipt_notice (محضر / إخطار استلام), map (a sketch, plan or map of the plot), or other.
From an allocation or receipt notice read only: zone, district, neighborhood, block, plot number, area, allocation date. Never copy a person's name or national ID number.

Rules:
- Return null for anything that is not written. Never guess or invent a value.
- The notice is the reference for the address and the area; the text is the reference for prices, installments and features.
- When the text and a notice disagree on the address or the area, give both values and list the difference in conflicts; do not choose.
- If the message is not a plot offer at all, set is_listing to false.
- notes: one short line in Egyptian Arabic for anything the team should check, or null.`;

const S = { anyOf: [{ type: 'string' }, { type: 'null' }] }, I = { anyOf: [{ type: 'integer' }, { type: 'null' }] }, B = { anyOf: [{ type: 'boolean' }, { type: 'null' }] };
const obj = (props: Record<string, unknown>) => ({ type: 'object', properties: props, required: Object.keys(props), additionalProperties: false });
const ADDR = { zone: { anyOf: [{ type: 'string', enum: ['القادسية', 'الأمل'] }, { type: 'null' }] }, district: I, neighborhood: I, block: S, plot_number: S };
const SCHEMA = obj({
  is_listing: { type: 'boolean' },
  images: { type: 'array', items: obj({ index: { type: 'integer' }, kind: { type: 'string', enum: ['allocation_notice', 'receipt_notice', 'map', 'other'] } }) },
  notice: obj({ ...ADDR, area_m2: I, allocation_date: S }),
  text: obj({ ...ADDR, area_final: I, area_orig: I, asking_price: I, price_per_m2: I, completion_amount: I, completion_paid: B, waiver: I,
    installment_value: I, installments_left: I, received: B, party: { anyOf: [{ type: 'string', enum: ['مالك', 'وسيط'] }, { type: 'null' }] }, seller_phone: S }),
  conflicts: { type: 'array', items: obj({ field: { type: 'string' }, text_value: S, notice_value: S }) },
  map_note: S,
  notes: S,
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const auth = req.headers.get('Authorization') || '';
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const gate = await db.rpc('desk_ai_begin');
  if (gate.error) return json({ error: gate.error.message.includes('ai_daily_cap') ? 'ai_daily_cap' : 'not_allowed' }, 403);
  const key = (Deno.env.get('ANTHROPIC_API_KEY') || '').trim();
  if (!key) return json({ error: 'no_key' }, 500);

  let body: { text?: string; images?: { data: string; media_type: string }[] };
  try { body = await req.json(); } catch { return json({ error: 'bad_body' }, 400); }
  const text = String(body.text || '').slice(0, 4000);
  const imgs = (body.images || []).slice(0, 4).filter((x) => x && typeof x.data === 'string' && /^image\/(jpeg|png|webp)$/.test(x.media_type) && x.data.length < 3_000_000);
  if (!text && !imgs.length) return json({ error: 'empty' }, 400);

  // deno-lint-ignore no-explicit-any
  const content: any[] = [];
  imgs.forEach((x, i) => {
    content.push({ type: 'text', text: `Photo ${i}:` });
    content.push({ type: 'image', source: { type: 'base64', media_type: x.media_type as 'image/jpeg', data: x.data } });
  });
  content.push({ type: 'text', text: `The message text:\n<message>\n${text || '(no text, photos only)'}\n</message>` });

  const direct = key.startsWith('sk-ant-');
  // deno-lint-ignore no-explicit-any
  const log = (ok: boolean, u: any, note: string, model = MODEL) =>
    db.rpc('desk_ai_log', { p: { model, input: u?.input_tokens ?? 0, output: u?.output_tokens ?? 0, cache_read: u?.cache_read_input_tokens ?? 0, cache_write: u?.cache_creation_input_tokens ?? 0, ok, note } });
  try {
    // the reseller takes the key as x-api-key or as a Bearer token: send both
    const client = direct ? new Anthropic({ apiKey: key })
      : new Anthropic({ apiKey: key, baseURL: (Deno.env.get('ANTHROPIC_BASE_URL') || 'https://api.mwapi.dev').trim(), defaultHeaders: { Authorization: 'Bearer ' + key } });
    // deno-lint-ignore no-explicit-any
    const base: any = { model: MODEL, max_tokens: 16000, system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }], messages: [{ role: 'user', content }] };
    // A reseller may not accept every API option: try the full request, then without the beta extras, then plain JSON in the prompt.
    const tries = [
      () => client.beta.messages.create({ ...base, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } } }),
      () => client.messages.create({ ...base, output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } } }),
      () => client.messages.create({ ...base, messages: [{ role: 'user', content: [...content, { type: 'text', text: 'Reply with one JSON object only, no other text, exactly in this JSON schema:\n' + JSON.stringify(SCHEMA) }] }] }),
    ];
    // deno-lint-ignore no-explicit-any
    let r: any = null, last: unknown = null;
    for (const [i, go] of tries.entries()) {
      try { r = await go(); break; } catch (e) {
        last = e;
        if (!(e instanceof Anthropic.APIError && e.status === 400) || i === tries.length - 1) throw e;
      }
    }
    if (!r) throw last;
    if (r.stop_reason === 'refusal') { await log(false, r.usage, 'refusal', r.model); return json({ error: 'refusal' }, 422); }
    if (r.stop_reason === 'max_tokens') { await log(false, r.usage, 'max_tokens', r.model); return json({ error: 'too_long' }, 422); }
    // deno-lint-ignore no-explicit-any
    const t: any = r.content.find((b: any) => b.type === 'text');
    let out: unknown = null;
    try { const m = t ? String(t.text).match(/\{[\s\S]*\}/) : null; out = m ? JSON.parse(m[0]) : null; } catch { out = null; }
    await log(!!out, r.usage, out ? '' : 'bad_json', r.model);
    if (!out) return json({ error: 'bad_json' }, 502);
    return json({ ok: true, out, model: r.model, usage: { input: r.usage.input_tokens, output: r.usage.output_tokens, cache_read: r.usage.cache_read_input_tokens ?? 0 } });
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status ?? 500 : 500;
    await log(false, null, ('api_error ' + status + ' ' + String((e as Error)?.message || '')).slice(0, 200));
    return json({ error: status === 401 ? 'bad_key' : status === 429 ? 'busy' : 'api_error', status }, 502);
  }
});
