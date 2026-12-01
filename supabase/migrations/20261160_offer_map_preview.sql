-- فورم "اعرض قطعتك" (1/12): ملخص القطعة (الكوبون) فيه خريطة مصغرة لمكانها على المخطط قبل الإرسال.
-- الدالة مفتوحة للزوار وبترجّع الرسمة بس (من غير أي رقم قطعة أو بلوك)، ولو التطابق مش مظبوط بترجّع null.
-- حماية من سحب رسومات المخطط: حد أقصى 200 سؤال في الساعة للموقع كله، وبعده الكوبون بيظهر من غير خريطة.
create table if not exists public.map_preview_log (at timestamptz not null default now());
create index if not exists map_preview_log_at on public.map_preview_log (at);
alter table public.map_preview_log enable row level security;
revoke all on public.map_preview_log from public, anon, authenticated;

create or replace function public.offer_map_preview(p jsonb) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare v_d int; v_n int; v_a numeric; v_b text; v_p text; c int; r public.plot_map;
begin
  begin
    v_d := nullif(p->>'d', '')::int; v_n := nullif(p->>'nb', '')::int; v_a := nullif(p->>'area', '')::numeric;
  exception when others then return null; end;
  v_b := left(coalesce(p->>'block', ''), 40); v_p := left(coalesce(p->>'plot', ''), 40);
  if v_d is null or v_n is null or btrim(v_p) = '' or btrim(v_b) = '' then return null; end if;
  if (select count(*) from public.map_preview_log where at > now() - interval '1 hour') >= 200 then return null; end if;
  insert into public.map_preview_log default values;
  if random() < 0.02 then delete from public.map_preview_log where at < now() - interval '1 day'; end if;
  select count(*) into c from public._map_find(v_d, v_n, v_b, v_p);
  if c <> 1 then return null; end if;
  select * into r from public._map_find(v_d, v_n, v_b, v_p);
  if r.status = 'تحتاج مراجعة' then return null; end if;
  if v_a > 0 and r.area > 0 and abs(v_a - r.area) / r.area > 0.10 then return null; end if;
  return public._map_svg(r.district, r.nb, r.block_no, r.plot_no);
end $$;
revoke all on function public.offer_map_preview(jsonb) from public;
grant execute on function public.offer_map_preview(jsonb) to anon, authenticated;
