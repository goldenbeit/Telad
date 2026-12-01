// sitemap.xml (25/11): the home page, the areas, the districts that have plots, and every published plot.
import { getPlots, ZONES, SITE, plotPath } from '@/lib/public-data';

export const revalidate = 300;

export default async function sitemap() {
  // 1/12 (SEO audit): lastmod is the real last change: a plot's own, and for an area or district the latest of its plots.
  const plots = await getPlots(), now = new Date();
  const at = (l) => (l.length ? new Date(Math.max(...l.map((p) => Date.parse(p.mod) || 0))) : now);
  const inD = (z, d) => plots.filter((p) => p.zone === z.name && (d ? p.alloc && p.district === d : !p.alloc));
  const out = [{ url: SITE, lastModified: at(plots), changeFrequency: 'daily', priority: 1 }];
  ZONES.forEach((z) => {
    out.push({ url: `${SITE}/${z.slug}`, lastModified: at(plots.filter((p) => p.zone === z.name)), changeFrequency: 'daily', priority: 0.8 });
    [...z.districts, null].forEach((d) => { const l = inD(z, d); if (l.length) out.push({ url: `${SITE}/${z.slug}/${d || 'unallocated'}`, lastModified: at(l), changeFrequency: 'daily', priority: 0.7 }); });
  });
  plots.forEach((p) => out.push({ url: SITE + plotPath(p), lastModified: p.mod ? new Date(p.mod) : now, changeFrequency: 'weekly', priority: 0.6 }));
  return out;
}
