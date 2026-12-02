-- 2/12 (طلب صاحب المشروع): المجاورة والبلوك للداشبورد بس، ومش بيظهروا للزائر على الموقع.
-- الموقع (market-ui.js و public-data.js) بطّل يقراهم الأول، وبعدين اتشالت صلاحية قرايتهم من الجدول.
revoke select (neighborhood, block) on public.listings from anon, authenticated;
