-- 4/12 (owner said "نفذ"): numbers are written with dots everywhere (2.345.116), notifications included.
-- Patch only the to_char calls in the two functions that format money, so nothing else in them changes.
do $m$
declare f text; d text; n int;
begin
  foreach f in array array['_listings_band', '_listing_pub_notify'] loop
    select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = f;
    n := (length(d) - length(replace(d, '''FM999,999,999'')', ''))) / length('''FM999,999,999'')');
    if n = 0 then raise exception '% has no money format', f; end if;
    d := regexp_replace(d, 'to_char\(([a-z_.]+), ''FM999,999,999''\)', 'replace(to_char(\1, ''FM999,999,999''), '','', ''.'')', 'g');
    if (length(d) - length(replace(d, 'replace(to_char(', ''))) / length('replace(to_char(') <> n then raise exception '% patch count mismatch', f; end if;
    execute d;
  end loop;
end $m$;
