import type { APIRoute } from 'astro';
import { SITE_CONFIG } from '../lib/config';

export const GET: APIRoute = () => {
  const body = `User-agent: *
Allow: /
Disallow: /thank-you
Disallow: /api/

Sitemap: ${SITE_CONFIG.siteUrl}/sitemap.xml
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
