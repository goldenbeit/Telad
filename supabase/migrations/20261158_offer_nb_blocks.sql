-- فورم "اعرض قطعتك" (1/12): البلوك إجباري في المجاورات اللي فيها بلوكات في المخطط.
-- الدالة بترجّع لكل حي|مجاورة في المخطط هل فيها أكتر من بلوك، ومفيش غير كده (لا أرقام قطع ولا بلوكات).
create or replace function public.offer_nb_blocks() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(district || '|' || nb, n > 1), '{}'::jsonb)
  from (select district, nb, count(distinct block_no) n from public.plot_map where nb is not null group by 1, 2) s;
$$;
revoke all on function public.offer_nb_blocks() from public;
grant execute on function public.offer_nb_blocks() to anon, authenticated;
