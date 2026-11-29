-- خريطة القطعة (29/11): سهم الميزة البعيدة لو على اليمين أو الشمال كان في نص الكادر وبيغطي القطعة أو عرض الشارع،
-- فبقى تحت على الحافة في نفس الناحية. Patch على _map_svg + إعادة رسم الخرايط اللي فيها سهم.
do $p$
declare d text; a text := 'else px := case when fpx > 0 then R - 24 else -R + 24 end; py := 0; end if;';
begin
  d := pg_get_functiondef('public._map_svg(integer,integer,integer,text)'::regprocedure);
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'patch target not found once'; end if;
  execute replace(d, a, 'else px := case when fpx > 0 then R - 24 else -R + 24 end; py := R - 8.5; end if;');
end $p$;
revoke all on function public._map_svg(integer, integer, integer, text) from public, anon, authenticated;

do $r$
declare l record; v_plot text; m public.plot_map; v_svg text;
begin
  for l in select ls.id, ls.district, ls.neighborhood, ls.block from public.listings ls join public.listing_map_svg s on s.listing_id = ls.id
      where ls.map_state = 'card' and (s.svg like '%→%' or s.svg like '%←%') loop
    select plot_number into v_plot from public.listing_private where listing_id = l.id;
    select * into m from public._map_find(l.district, l.neighborhood, l.block, v_plot) limit 1;
    begin
      v_svg := case when m.plot_no is not null then public._map_svg(m.district, m.nb, m.block_no, m.plot_no) end;
    exception when others then v_svg := null;
    end;
    if v_svg is not null then update public.listing_map_svg set svg = v_svg where listing_id = l.id; end if;
  end loop;
end $r$;
