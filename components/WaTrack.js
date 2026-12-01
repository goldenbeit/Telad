'use client';
// صفحات SEO (25/11): أي دوسة على لينك واتساب عليه data-wl بتتسجّل في تبويب "واتساب" في الداشبورد.
import { useEffect } from 'react';
import { waFromLink } from '@/lib/wa-log';
import { statVisit, stat } from '@/lib/stat-log';
export default function WaTrack() {
  useEffect(() => {
    statVisit(); // the plot and area pages count as a visit too (30/11, الإحصائيات)
    // GA events like the site's (1/12): sent once the GA script has set up gtag (it loads after the page)
    const ga = (...args) => { let n = 0; const go = () => { if (typeof window.gtag === 'function') window.gtag(...args); else if (n++ < 25) setTimeout(go, 200); }; go(); };
    const pc = location.pathname.match(/^\/plot\/([A-Z]\d{4}-\d+)$/); if (pc) { stat('plot', pc[1]); ga('event', 'view_plot', { plot_code: pc[1], page_type: 'plot_page' }); }
    const h = (e) => { const a = e.target.closest && e.target.closest('a[data-wl]'); if (a) { waFromLink(a); stat('wa'); ga('event', 'contact_whatsapp', { place: 'seo_page' }); } };
    document.addEventListener('click', h);
    return () => document.removeEventListener('click', h);
  }, []);
  return null;
}
