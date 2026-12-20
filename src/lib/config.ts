const cleanEnv = (value: string | undefined, fallback: string): string => {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback;
};

export const SITE_CONFIG = {
  bookTitle: "The Online Scam Space: The Do's and Don'ts of Staying Safe Online",
  bookShortTitle: 'The Online Scam Space',
  bookSubtitle: "The Do's and Don'ts of Staying Safe Online",
  authorName: 'Vaughan Proctor-Parker',
  siteUrl: cleanEnv(import.meta.env.PUBLIC_SITE_URL, 'https://yourdomain.com').replace(/\/$/, ''),
  amazonUrl: cleanEnv(
    import.meta.env.PUBLIC_AMAZON_URL,
    'https://www.amazon.com/dp/PLACEHOLDER_ASIN?tag=placeholder'
  ),
  authorAmazonUrl: cleanEnv(
    import.meta.env.PUBLIC_AUTHOR_AMAZON_URL,
    'https://www.amazon.com/Vaughan-Proctor-Parker/e/B0HT92TSY4/ref=dp_byline_cont_ebooks_1'
  ),
  contactEmail: cleanEnv(import.meta.env.PUBLIC_CONTACT_EMAIL, 'hello@yourdomain.com'),
  metaPixelId: cleanEnv(import.meta.env.PUBLIC_META_PIXEL_ID, ''),
  ga4Id: cleanEnv(import.meta.env.PUBLIC_GA4_ID, ''),
  googleSiteVerification: cleanEnv(import.meta.env.PUBLIC_GOOGLE_SITE_VERIFICATION, ''),
  checklistPdfPath: '/assets/scam-checklist.pdf',
  bookCoverPath: '/assets/book-cover.jpg',
  ogImagePath: '/assets/book-cover.jpg',
} as const;

export function isConfiguredPixelId(id: string): boolean {
  if (!id) return false;
  const upper = id.toUpperCase();
  return !upper.includes('YOUR_') && !upper.includes('PLACEHOLDER') && /^\d{6,20}$/.test(id);
}

export function isConfiguredGa4Id(id: string): boolean {
  if (!id) return false;
  const upper = id.toUpperCase();
  return !upper.includes('XXXX') && !upper.includes('PLACEHOLDER') && /^G-[A-Z0-9]+$/i.test(id);
}
