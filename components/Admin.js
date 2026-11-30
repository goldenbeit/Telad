'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { DeskView, Login } from '@/components/Desk';

// /admin: everyone signs in here and lands on the desk (lib/desk-ui.js). The plots, offers, services and
// requests all live in the desk; the old listings dashboard was removed on 15/11.
const ADMIN_DOMAIN = 'admin.telad.app';
const phoneOf = (email) => ((email || '').endsWith('@' + ADMIN_DOMAIN) ? email.split('@')[0] : email);

export default function Admin() {
  const [session, setSession] = useState(undefined);
  const [me, setMe] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Who is signed in. The owner can act as any team member (test mode); desk_me says who they are acting as.
  // 30/11: a phone that slept can come back with an expired sign-in, and the check then fails with 401. That used to
  // show "not on the team". Now a failed check refreshes the sign-in and asks again once; if it still fails, the
  // screen says it couldn't check (me = false), and "not on the team" is only for an account that really isn't.
  const ask = () => Promise.all([supabase.rpc('is_admin'), supabase.rpc('desk_me')]);
  const loadMe = useCallback(async () => {
    let [{ data: adm, error: e1 }, { data: m, error }] = await ask();
    if (e1 || error) {
      try { await supabase.auth.refreshSession(); } catch (x) { /* handled below */ }
      [{ data: adm, error: e1 }, { data: m, error }] = await ask();
    }
    if (adm) setMe(error || !m ? { owner: true, role: 'owner', name: 'الأدمن', id: null, can_act: true } : m);
    else if (e1 || error) setMe(false);
    else setMe(m || null);
  }, []);
  const uid = session ? session.user.id : session;
  // A new sign-in (also right after activating an account) shows "loading" until we know who it is, never the
  // "not on the team" message left from the signed-out state. The check runs on the next tick, outside the auth
  // callback, so it can't get stuck waiting on the sign-in that triggered it.
  useEffect(() => {
    if (!uid) { setMe(uid === null ? null : undefined); return undefined; }
    setMe(undefined);
    const t = setTimeout(loadMe, 0);
    return () => clearTimeout(t);
  }, [uid, loadMe]);

  // If loading takes too long, say so and offer a reload instead of "بنحمّل" forever.
  const loading = session === undefined || (session && me === undefined);
  const [slow, setSlow] = useState(false);
  useEffect(() => { setSlow(false); if (!loading) return undefined; const t = setTimeout(() => setSlow(true), 12000); return () => clearTimeout(t); }, [loading]);
  if (loading) return <main className="ad"><p className="ad-empty">بنحمّل...</p>{slow ? <div className="ad-login"><b>التحميل اتأخر. لو فاتح تِلاد في كذا تاب، اقفلهم وسيب واحد بس.</b><button className="ad-btn" onClick={() => window.location.reload()}>حمّل الصفحة تاني</button></div> : null}</main>;
  if (!session) return <Login />;
  if (me) return <DeskView me={me} onActAs={me.can_act ? loadMe : undefined} />;
  if (me === false) return (
    <main className="ad"><header className="ad-head login"><div className="ad-bar"><span className="ad-brand"><b>تِلاد</b></span></div><p>لوحة الإدارة</p></header><div className="ad-login">
      <b>مقدرناش نتأكد من حسابك دلوقتي. اتأكد إن النت شغال ودوس "حاول تاني".</b>
      <button className="ad-btn" onClick={() => { setMe(undefined); loadMe(); }}>حاول تاني</button>
      <button className="ad-btn" onClick={() => supabase.auth.signOut()}>خروج وادخل تاني</button>
    </div></main>
  );
  return (
    <main className="ad"><header className="ad-head login"><div className="ad-bar"><span className="ad-brand"><b>تِلاد</b></span></div><p>لوحة الإدارة</p></header><div className="ad-login">
      <b>الحساب ده (<span className="num">{phoneOf(session.user.email)}</span>) مش متسجل في الفريق، أو اتوقف.</b>
      <button className="ad-btn" onClick={() => { setMe(undefined); loadMe(); }}>حاول تاني</button>
      <button className="ad-btn" onClick={() => supabase.auth.signOut()}>خروج</button>
    </div></main>
  );
}
