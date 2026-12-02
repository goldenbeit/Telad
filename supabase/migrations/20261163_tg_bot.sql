-- بوت تليجرام لجروب السيلز (2/12، بـ"نفذ" من صاحب المشروع). من غير Claude.
-- البيان اللي بينزل في الجروب بصوره ← Edge Function tg-hook بتحفظه ← كل دقيقة بتجمّع البيان مع صوره وتقراه بنفس قواعد
-- رفع الواتساب (lib/wa-read.js) ← _tg_import تنزّل القطعة pending + توثيق عند السيلز اللي نزّلها (48 ساعة)، أو التيم ليدر لو مش معروف.
-- رفع الواتساب زي ما هو.

alter table public.staff add column if not exists tg_id bigint unique, add column if not exists tg_name text;

-- the bot settings: the secret Telegram sends with every update (and the tick), the bot name, the sales group
create table if not exists private.tg_conf (
  id int primary key default 1 check (id = 1), secret text not null, bot text, hook_at timestamptz, hook_by text,
  group_id bigint, group_title text, group_at timestamptz, group_by text);
-- the groups the bot was added to (the owner picks the sales group from these)
create table if not exists private.tg_chats (chat_id bigint primary key, title text, member text, seen_at timestamptz not null default now());
-- one-time codes behind "اربط تليجرام"
create table if not exists private.tg_links (code text primary key, staff_id bigint not null, expires timestamptz not null);
-- the messages of the sales group, until they are read into plots
create table if not exists private.tg_msgs (
  id bigserial primary key, chat_id bigint not null, message_id bigint not null, from_id bigint, from_name text, at timestamptz not null,
  text text not null default '', album text, file_id text, fwd boolean not null default false,
  state text not null default 'new' check (state in ('new', 'done', 'skip')), listing_id bigint, unique (chat_id, message_id));
create index if not exists tg_msgs_new on private.tg_msgs (chat_id, at) where state = 'new';
revoke all on private.tg_conf, private.tg_chats, private.tg_links, private.tg_msgs from public, anon, authenticated;

-- the source of a plot read from Telegram
do $p$
declare d text := pg_get_functiondef('public._imp_listing(jsonb)'::regprocedure);
  a text := $a$|| case when j ->> 'src_ref' like 'wa:%' then jsonb_build_object('via', 'whatsapp') else '{}'::jsonb end;$a$;
begin
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception '_imp_listing patch'; end if;
  execute replace(d, a, $b$|| case when j ->> 'src_ref' like 'wa:%' then jsonb_build_object('via', 'whatsapp') when j ->> 'src_ref' like 'tg:%' then jsonb_build_object('via', 'telegram') else '{}'::jsonb end;$b$);
end $p$;

-- One plot from the group -> a pending listing + a verification at the salesperson who posted it (or the team lead).
-- Called by the tg-hook function only (database connection), never from the browser.
create or replace function public._tg_import(p_row jsonb, p_meta jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_imp bigint; l public.listings; lid bigint; ph text; rid bigint; v_sid bigint; v_st public.staff; v_post public.staff;
  v_owner text; v_miss text[]; v_dup jsonb; v_name text; v_code text; v_plot text := nullif(btrim(p_row ->> 'plot'), '');
  v_from text := coalesce(nullif(left(btrim(p_meta ->> 'from_name'), 60), ''), 'مش معروف');
begin
  if p_row ->> 'src_ref' not like 'tg:%' then raise exception 'bad_src'; end if;
  if exists (select 1 from public.listing_private p where p.src_ref = p_row ->> 'src_ref') then return jsonb_build_object('skip', 'seen'); end if;
  -- one source per Cairo day: "تليجرام · 02/12"
  v_name := 'تليجرام · ' || to_char(now() at time zone 'Africa/Cairo', 'DD/MM');
  select i.id into v_imp from public.listing_imports i where i.src = 'tg' and i.name = v_name and i.created_at > now() - interval '2 days' order by i.id desc limit 1;
  if v_imp is null then
    insert into public.listing_imports (name, dest, by_name, src) values (v_name, 'sales', 'بوت تليجرام', 'tg') returning id into v_imp;
  end if;
  -- the salesperson: the linked Telegram account (a supervisor with a senior account -> the senior), else the signature
  select * into v_post from public.staff s where s.tg_id = (p_meta ->> 'from_id')::bigint and s.active;
  if v_post.id is not null then
    if v_post.role in ('senior', 'junior') then v_sid := v_post.id;
    else select a.id into v_sid from public.staff a where a.id = v_post.alt_id and a.active and a.role in ('senior', 'junior'); end if;
  end if;
  if v_sid is null then v_sid := public._wa_sales(null, p_meta ->> 'sig'); end if;

  l := public._imp_listing(p_row); ph := public._imp_phone(p_row ->> 'phone');
  v_owner := coalesce(left(nullif(btrim(p_row ->> 'owner'), ''), 80), 'غير مذكور');
  -- maybe the same plot as one we have (the same rule as the sheet check)
  v_dup := (select jsonb_agg(distinct l2.code) from public.listings l2 join public.listing_private p2 on p2.listing_id = l2.id
    where ph is not null and p2.phone = ph and l2.state <> 'rejected'
      and ((v_plot is not null and btrim(p2.plot_number) = v_plot and (l2.block is null or l.block is null or l2.block = l.block))
        or (l.paid is not null and l2.paid = l.paid and coalesce(l2.area_final, l2.area_orig) = coalesce(l.area_final, l.area_orig))));

  insert into public.listings (zone, district, neighborhood, block, area_orig, area_final, allocated, stage, paid, price, inst_left, pay, description, state, missing, import_id)
    values (l.zone, l.district, l.neighborhood, l.block, l.area_orig, l.area_final, l.allocated, l.stage, l.paid, l.price, l.inst_left, l.pay, l.description, 'pending', array['المساحة'], v_imp)
    returning id into lid;
  update public.listings set code = case zone when 'القادسية' then 'Q' when 'الأمل' then 'A' else 'N' end
    || to_char(now() at time zone 'Africa/Cairo', 'YYMM') || '-' || id where id = lid returning code into v_code;
  insert into public.listing_private (listing_id, owner_name, phone, phone2, plot_number, src_ref, letter_path)
    values (lid, v_owner, ph, coalesce(v_post.phone, (select s.phone from public.staff s where s.id = v_sid)), left(v_plot, 40), left(p_row ->> 'src_ref', 200),
      (select o.name from storage.objects o where o.bucket_id = 'allocation-letters' and o.name = p_row ->> 'letter' and o.name like 'team/%'));
  update public.listings set photo_path = (select o.name from storage.objects o where o.bucket_id = 'listing-photos' and o.name = p_row ->> 'photo' and o.name like 'team/%')
    where id = lid and p_row ->> 'photo' like 'team/%';
  v_miss := public._listing_missing(lid);
  update public.listings set missing = v_miss where id = lid;

  if v_sid is not null then
    select * into v_st from public.staff where id = v_sid;
    insert into public.requests (kind, listing_id, name, phone, zone, district, stage, tl_mode, sales_id, batch)
      values ('verify', lid, v_owner, ph, l.zone, l.district, 'sales', 'confirm', v_sid, 'imp-' || v_imp) returning id into rid;
    insert into public.request_legs (request_id, staff_id, role, kind, due_at) values (rid, v_sid, v_st.role, 't', now() + interval '48 hours');
    insert into public.request_events (request_id, body) values (rid, 'نزلت من جروب تليجرام · نزّلها ' || v_from || ' · المهلة 48 ساعة');
    perform public._notify(array[coalesce(v_st.user_id, public._staff_uid(v_st.id))], rid, 'نزلتلك قطعة من تليجرام ' || v_code || '. كمّل بياناتها خلال 48 ساعة.');
  else
    -- (a batch when there is no seller phone, like the sheet import: the request needs a phone or a batch)
    insert into public.requests (kind, listing_id, name, phone, zone, district, stage, tl_mode, batch)
      values ('verify', lid, v_owner, ph, l.zone, l.district, 'tl', 'confirm', case when ph is null then 'imp-' || v_imp end) returning id into rid;
    insert into public.request_legs (request_id, role, due_at) values (rid, 'tl', now() + interval '1 day');
    insert into public.request_events (request_id, body) values (rid, 'نزلت من جروب تليجرام · نزّلها ' || v_from || ' (مش مربوط بحد في الفريق) · وزّعها');
    perform public._notify(public._users_of('tl'), rid, 'نزلت قطعة من تليجرام ' || v_code || ' ومش معروف مين السيلز بتاعها. وزّعها من "التوثيق".');
  end if;
  if v_dup is not null then
    insert into public.request_events (request_id, body) values (rid, 'ممكن تكون مكررة مع: ' || (select string_agg(x, '، ') from jsonb_array_elements_text(v_dup) x));
  end if;

  update public.listing_imports i set
    total = (select count(*) from public.listings x where x.import_id = v_imp),
    to_tl = i.to_tl + case when v_sid is null then 1 else 0 end,
    to_sales = i.to_sales + case when v_sid is null then 0 else 1 end
  where i.id = v_imp;
  return jsonb_build_object('listing_id', lid, 'code', v_code, 'sales_id', v_sid, 'dup', v_dup);
end $$;
revoke execute on function public._tg_import(jsonb, jsonb) from public, anon, authenticated;

-- "/start CODE" in a private chat with the bot: link that Telegram account to the member who made the code
create or replace function public._tg_link(p_code text, p_tg bigint, p_name text) returns text language plpgsql security definer set search_path = '' as $$
declare v_staff bigint; v_nm text;
begin
  select k.staff_id into v_staff from private.tg_links k where k.code = p_code and k.expires > now();
  if v_staff is null then return null; end if;
  update public.staff set tg_id = null, tg_name = null where tg_id = p_tg and id <> v_staff;
  update public.staff set tg_id = p_tg, tg_name = left(p_name, 60) where id = v_staff and active returning name into v_nm;
  update private.tg_links set expires = now() where staff_id = v_staff;
  return v_nm;
end $$;
revoke execute on function public._tg_link(text, bigint, text) from public, anon, authenticated;

-- the desk: my link (any member)
create or replace function public.desk_tg_me() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('bot', (select c.bot from private.tg_conf c where c.hook_at is not null and c.group_id is not null),
    'staff', (public._me()).id is not null, 'linked', (public._me()).tg_id is not null, 'tg_name', (public._me()).tg_name)
  where public._is_team(); $$;
revoke execute on function public.desk_tg_me() from public, anon;
grant execute on function public.desk_tg_me() to authenticated;

create or replace function public.desk_tg_link() returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_me public.staff := public._me(); v_code text := replace(gen_random_uuid()::text, '-', ''); v_bot text;
begin
  if v_me.id is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  select c.bot into v_bot from private.tg_conf c where c.hook_at is not null;
  if v_bot is null then raise exception 'tg_off'; end if;
  update private.tg_links set expires = now() where staff_id = v_me.id and expires > now();
  insert into private.tg_links (code, staff_id, expires) values (v_code, v_me.id, now() + interval '1 hour');
  return jsonb_build_object('bot', v_bot, 'code', v_code);
end $$;
revoke execute on function public.desk_tg_link() from public, anon;
grant execute on function public.desk_tg_link() to authenticated;

-- the desk: the bot card in "رفع شيت" (team lead and above; the group list for the owner)
create or replace function public.desk_tg_status() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c private.tg_conf; v_day date := (now() at time zone 'Africa/Cairo')::date;
begin
  if not public._can_price_review() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into c from private.tg_conf where id = 1;
  return jsonb_build_object('bot', c.bot, 'hooked', c.hook_at is not null, 'hook_at', c.hook_at, 'group_id', c.group_id, 'group_title', c.group_title,
    'owner', public.is_admin(),
    'chats', case when public.is_admin() then (select coalesce(jsonb_agg(jsonb_build_object('id', x.chat_id, 'title', x.title, 'member', x.member, 'at', x.seen_at) order by x.seen_at desc), '[]'::jsonb) from private.tg_chats x) end,
    'last_at', (select max(m.at) from private.tg_msgs m where m.chat_id = c.group_id),
    'waiting', (select count(*) from private.tg_msgs m where m.chat_id = c.group_id and m.state = 'new'),
    'today', (select count(*) from public.listings l join public.listing_imports i on i.id = l.import_id where i.src = 'tg' and (l.created_at at time zone 'Africa/Cairo')::date = v_day),
    'linked', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'role', s.role) order by s.name), '[]'::jsonb) from public.staff s where s.active and s.tg_id is not null),
    'unlinked', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'role', s.role) order by s.name), '[]'::jsonb) from public.staff s
      where s.active and s.tg_id is null and s.role in ('senior', 'junior', 'sup') and not exists (select 1 from public.staff a where a.id = s.alt_id and a.tg_id is not null)),
    'strangers', (select coalesce(jsonb_agg(distinct m.from_name), '[]'::jsonb) from private.tg_msgs m
      where m.chat_id = c.group_id and m.listing_id is not null and m.at > now() - interval '7 days' and not exists (select 1 from public.staff s where s.tg_id = m.from_id)));
end $$;
revoke execute on function public.desk_tg_status() from public, anon;
grant execute on function public.desk_tg_status() to authenticated;

-- the owner picks the sales group (null = stop reading any group)
create or replace function public.desk_tg_group(p_chat bigint) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_chat is not null and not exists (select 1 from private.tg_chats x where x.chat_id = p_chat) then raise exception 'not_found'; end if;
  update private.tg_conf set group_id = p_chat, group_title = (select x.title from private.tg_chats x where x.chat_id = p_chat), group_at = now(), group_by = public._actor() where id = 1;
  if not found then raise exception 'tg_off'; end if;
end $$;
revoke execute on function public.desk_tg_group(bigint) from public, anon;
grant execute on function public.desk_tg_group(bigint) to authenticated;

-- Inside a plot: delete a wrong photo (an ID card…) or swap the two. Who may: like uploading them (desk_set_files).
-- The photos from Telegram are kept in both buckets, so they can swap; the deleted ones are removed from storage by the bot's tick.
create or replace function public.desk_plot_files(p_listing bigint, p_a text) returns void language plpgsql security definer set search_path = '' as $$
declare v_ph text; v_lt text; v_msg text;
begin
  if not (public._can_plots() or public._can_edit_offer(p_listing)) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select l.photo_path, p.letter_path into v_ph, v_lt from public.listings l left join public.listing_private p on p.listing_id = l.id where l.id = p_listing;
  if not found then raise exception 'listing_not_found' using errcode = '22023'; end if;
  if p_a = 'del_photo' and v_ph is not null then
    update public.listings set photo_path = null where id = p_listing; v_msg := 'مسح صورة القطعة';
  elsif p_a = 'del_letter' and v_lt is not null then
    update public.listing_private set letter_path = null where listing_id = p_listing; v_msg := 'مسح خطاب التخصيص';
  elsif p_a = 'swap' and (v_ph is not null or v_lt is not null) then
    if (v_ph is not null and not exists (select 1 from storage.objects o where o.bucket_id = 'allocation-letters' and o.name = v_ph))
       or (v_lt is not null and not exists (select 1 from storage.objects o where o.bucket_id = 'listing-photos' and o.name = v_lt)) then
      raise exception 'no_swap'; end if;
    update public.listings set photo_path = v_lt where id = p_listing;
    update public.listing_private set letter_path = v_ph where listing_id = p_listing;
    v_msg := 'بدّل صورة القطعة وخطاب التخصيص';
  else raise exception 'invalid_action'; end if;
  perform public._event(r.id, v_msg) from public.requests r where r.listing_id = p_listing and r.stage <> 'closed';
end $$;
revoke execute on function public.desk_plot_files(bigint, text) from public, anon;
grant execute on function public.desk_plot_files(bigint, text) to authenticated;

-- every minute: wake the bot when a sender has been quiet for 3 minutes (their plots are complete), and every 30 minutes for the cleanup
create or replace function public._tg_kick() returns void language plpgsql security definer set search_path = '' as $$
declare c private.tg_conf;
begin
  select * into c from private.tg_conf where id = 1;
  if c.hook_at is null then return; end if;
  if exists (select 1 from private.tg_msgs m where m.state = 'new' and m.at < now() - interval '3 minutes') or extract(minute from now())::int % 30 = 0 then
    perform net.http_post(url := 'https://xvxwvkxashwizafetltl.supabase.co/functions/v1/tg-hook',
      body := '{"a":"tick"}'::jsonb, headers := jsonb_build_object('Content-Type', 'application/json', 'x-telad-tick', c.secret), timeout_milliseconds := 60000);
  end if;
end $$;
revoke execute on function public._tg_kick() from public, anon, authenticated;
select cron.schedule('telad-tg-tick', '* * * * *', 'select public._tg_kick()');
