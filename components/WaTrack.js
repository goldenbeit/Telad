'use client';
// صفحات SEO (25/11): أي دوسة على لينك واتساب عليه data-wl بتتسجّل في تبويب "واتساب" في الداشبورد.
import { useEffect } from 'react';
import { waFromLink } from '@/lib/wa-log';
import { statVisit, stat } from '@/lib/stat-log';
export default function WaTrack() {
  useEffect(() => {
    statVisit(); // the plot and area pages count as a visit too (30/11, الإحصائيات)
    const pc = location.pathname.match(/^\/plot\/([A-Z]\d{4}-\d+)$/); if (pc) stat('plot', pc[1]);
    const h = (e) => { const a = e.target.closest && e.target.closest('a[data-wl]'); if (a) { waFromLink(a); stat('wa'); } };
    document.addEventListener('click', h);
    return () => document.removeEventListener('click', h);
  }, []);
  return null;
}
