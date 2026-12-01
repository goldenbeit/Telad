'use client';
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';

// lib/market-ui.js builds the whole public page inside #telad-root and handles every interaction.
let mounted = false;

export default function Market() {
  useEffect(() => {
    if (mounted) return;
    mounted = true;
    import('@/lib/market-ui').then((m) => m.mount(supabase, document.getElementById('telad-root')));
  }, []);
  // 1/12 (SEO audit): the home page's main heading is in the HTML from the server, so search engines read it at once.
  // A browser that runs scripts hides it (html.js-site) and market-ui replaces the whole root with the live site,
  // which has the same heading: there is one h1 at any moment.
  return (
    <div id="telad-root">
      <header className="band ssr-band"><h1>العقار <em>قرارٌ</em> لا صفقةٌ</h1><p>أراضي التقنين في القادسية والأمل، وحلول عقارية متكاملة.</p></header>
    </div>
  );
}
