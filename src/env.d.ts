/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SITE_URL?: string;
  readonly PUBLIC_AMAZON_URL?: string;
  readonly PUBLIC_AUTHOR_AMAZON_URL?: string;
  readonly PUBLIC_CONTACT_EMAIL?: string;
  readonly PUBLIC_META_PIXEL_ID?: string;
  readonly PUBLIC_GA4_ID?: string;
  readonly PUBLIC_GOOGLE_SITE_VERIFICATION?: string;
  readonly EMAIL_API_KEY?: string;
  readonly EMAIL_LIST_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
