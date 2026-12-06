-- 6/12: بنك القطع عند التيم ليدر كمان، زي الويب أدمن (قرار صاحب المشروع):
-- يشوف ويعدّل ويعلّم اتباعت ويخفي وينشر تاني، من غير حذف نهائي (ده لسه _can_listings: الأدمن والسوبر).
create or replace function public._can_plots()
 returns boolean
 language sql
 stable security definer
 set search_path to ''
as $function$ select public.is_admin() or coalesce(public._role() in ('super','web','tl'), false); $function$;
