import type { APIRoute } from 'astro';
import { SITE_CONFIG } from '../lib/config';

export const GET: APIRoute = () => {
  const urls = [
    { loc: `${SITE_CONFIG.siteUrl}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_CONFIG.siteUrl}/privacy`, changefreq: 'yearly', priority: '0.3' },
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
