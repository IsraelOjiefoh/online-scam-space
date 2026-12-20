export type AmazonClickLocation =
  | 'header'
  | 'hero'
  | 'family_section'
  | 'footer'
  | 'thank_you'
  | 'mobile_sticky';

export interface TrackingParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  fbclid?: string;
}

const TRACKING_STORAGE_KEY = 'oss_tracking_params_v1';
const LEAD_FIRED_STORAGE_KEY = 'oss_meta_lead_fired_v1';

const TRACKED_KEYS: readonly (keyof TrackingParams)[] = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
] as const;

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Parses UTM parameters and fbclid from the current URL and persists them in sessionStorage.
 * Existing stored values are preserved unless overwritten by new URL params.
 */
export function captureTrackingParams(): TrackingParams {
  if (typeof window === 'undefined') return {};

  const existing = getTrackingParams();
  const urlParams = new URLSearchParams(window.location.search);
  const merged: TrackingParams = { ...existing };

  let hasUpdates = false;
  for (const key of TRACKED_KEYS) {
    const value = urlParams.get(key)?.trim();
    if (value) {
      merged[key] = value.slice(0, 200);
      hasUpdates = true;
    }
  }

  if (hasUpdates) {
    try {
      window.sessionStorage.setItem(TRACKING_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage errors in restricted/private browsing contexts
    }
  }

  return merged;
}

/**
 * Reads persisted UTM parameters and fbclid from sessionStorage.
 */
export function getTrackingParams(): TrackingParams {
  if (typeof window === 'undefined') return {};

  try {
    const raw = window.sessionStorage.getItem(TRACKING_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: TrackingParams = {};
    for (const key of TRACKED_KEYS) {
      const val = parsed[key];
      if (typeof val === 'string' && val.trim().length > 0) {
        clean[key] = val.trim();
      }
    }
    return clean;
  } catch {
    return {};
  }
}

/**
 * Fires Meta Pixel Lead event once per browser session on /thank-you
 * so page refreshes never inflate Meta Ads conversion counts.
 */
export function trackLeadOnce(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    if (window.sessionStorage.getItem(LEAD_FIRED_STORAGE_KEY) === '1') {
      return false;
    }
    window.sessionStorage.setItem(LEAD_FIRED_STORAGE_KEY, '1');
  } catch {
    // Proceed even if sessionStorage is unavailable
  }

  if (typeof window.fbq === 'function') {
    window.fbq('track', 'Lead', {
      content_name: '60-Second Scam Checklist + Chapter 1',
      content_category: 'Book Lead Magnet',
    });
  }

  if (typeof window.gtag === 'function') {
    window.gtag('event', 'generate_lead', {
      event_category: 'funnel',
      event_label: 'scam_checklist_chapter_1',
    });
  }

  return true;
}

/**
 * Fires Meta Pixel InitiateCheckout (standard) + AmazonClick (custom) events
 * with the exact CTA location before opening Amazon.
 */
export function trackAmazonClick(location: AmazonClickLocation): void {
  if (typeof window === 'undefined') return;

  if (typeof window.fbq === 'function') {
    window.fbq('track', 'InitiateCheckout', {
      content_name: 'The Online Scam Space',
      content_category: 'Kindle Book',
      location,
    });
    window.fbq('trackCustom', 'AmazonClick', {
      location,
    });
  }

  if (typeof window.gtag === 'function') {
    window.gtag('event', 'amazon_click', {
      event_category: 'outbound',
      event_label: location,
    });
  }
}

/**
 * Attaches click listeners to all elements with [data-amazon-location].
 */
export function bindAmazonClickTracking(): void {
  if (typeof document === 'undefined') return;

  const links = document.querySelectorAll<HTMLElement>('[data-amazon-location]');
  links.forEach((el) => {
    if (el.dataset.trackingBound === 'true') return;
    el.dataset.trackingBound = 'true';

    el.addEventListener('click', () => {
      const location = (el.dataset.amazonLocation || 'hero') as AmazonClickLocation;
      trackAmazonClick(location);
    });
  });
}
