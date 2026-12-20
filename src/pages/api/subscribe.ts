import type { APIRoute } from 'astro';

export const prerender = false;

interface SubscribePayload {
  email: string;
  firstName?: string;
  website?: string; // Honeypot field (should always be empty)
  sourceLocation?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  fbclid?: string;
}

interface NormalizedSubscriber {
  email: string;
  firstName: string;
  sourceLocation: string;
  utms: {
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    utm_term?: string;
    utm_content?: string;
    fbclid?: string;
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getEnv(key: string): string {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  const fromProcess = proc?.env?.[key];
  const fromMeta = (import.meta.env as Record<string, string | undefined>)[key];
  return (fromProcess ?? fromMeta ?? '').trim();
}

function isPlaceholder(value: string): boolean {
  if (!value) return true;
  const lower = value.toLowerCase();
  return (
    lower.includes('your_api_key') ||
    lower.includes('your_list_id') ||
    lower.includes('placeholder')
  );
}

function sanitizeString(value: unknown, maxLen = 160): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/[\r\n\t]+/g, ' ').slice(0, maxLen);
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

async function subscribeViaBrevo(
  subscriber: NormalizedSubscriber,
  apiKey: string,
  listId: string
): Promise<void> {
  const numericListId = Number.parseInt(listId, 10);
  const listIds = Number.isFinite(numericListId) ? [numericListId] : undefined;

  const fullAttributes: Record<string, string> = {};
  if (subscriber.firstName) fullAttributes.FIRSTNAME = subscriber.firstName;
  if (subscriber.utms.utm_source) fullAttributes.UTM_SOURCE = subscriber.utms.utm_source;
  if (subscriber.utms.utm_medium) fullAttributes.UTM_MEDIUM = subscriber.utms.utm_medium;
  if (subscriber.utms.utm_campaign) fullAttributes.UTM_CAMPAIGN = subscriber.utms.utm_campaign;
  if (subscriber.utms.utm_content) fullAttributes.UTM_CONTENT = subscriber.utms.utm_content;
  if (subscriber.utms.fbclid) fullAttributes.FBCLID = subscriber.utms.fbclid;

  const sendContact = (attributes: Record<string, string>) =>
    fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email: subscriber.email,
        updateEnabled: true,
        listIds,
        attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
      }),
    });

  let res = await sendContact(fullAttributes);

  // If optional custom UTM attributes don't exist yet in Brevo, retry with FIRSTNAME only so the lead is never lost
  if (!res.ok && res.status === 400 && Object.keys(fullAttributes).length > 1) {
    const basicAttributes: Record<string, string> = {};
    if (subscriber.firstName) basicAttributes.FIRSTNAME = subscriber.firstName;
    res = await sendContact(basicAttributes);
  }

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Brevo API error (${res.status}): ${errorText}`);
  }
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const contentType = request.headers.get('content-type') || '';
    let payload: SubscribePayload;

    if (contentType.includes('application/json')) {
      payload = (await request.json()) as SubscribePayload;
    } else if (
      contentType.includes('application/x-www-form-urlencoded') ||
      contentType.includes('multipart/form-data')
    ) {
      const formData = await request.formData();
      payload = {
        email: String(formData.get('email') ?? ''),
        firstName: String(formData.get('firstName') ?? ''),
        website: String(formData.get('website') ?? ''),
        sourceLocation: String(formData.get('sourceLocation') ?? ''),
        utm_source: String(formData.get('utm_source') ?? ''),
        utm_medium: String(formData.get('utm_medium') ?? ''),
        utm_campaign: String(formData.get('utm_campaign') ?? ''),
        utm_term: String(formData.get('utm_term') ?? ''),
        utm_content: String(formData.get('utm_content') ?? ''),
        fbclid: String(formData.get('fbclid') ?? ''),
      };
    } else {
      return jsonResponse({ success: false, error: 'Unsupported content type.' }, 415);
    }

    // Honeypot spam trap: silently pretend success so bots do not retry
    if (sanitizeString(payload.website).length > 0) {
      return jsonResponse({ success: true }, 200);
    }

    const email = sanitizeString(payload.email, 254).toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
      return jsonResponse(
        { success: false, error: 'Please enter a valid email address.' },
        400
      );
    }

    const subscriber: NormalizedSubscriber = {
      email,
      firstName: sanitizeString(payload.firstName, 80),
      sourceLocation: sanitizeString(payload.sourceLocation, 60) || 'landing_page',
      utms: {
        utm_source: sanitizeString(payload.utm_source, 120) || undefined,
        utm_medium: sanitizeString(payload.utm_medium, 120) || undefined,
        utm_campaign: sanitizeString(payload.utm_campaign, 120) || undefined,
        utm_term: sanitizeString(payload.utm_term, 120) || undefined,
        utm_content: sanitizeString(payload.utm_content, 120) || undefined,
        fbclid: sanitizeString(payload.fbclid, 200) || undefined,
      },
    };

    const apiKey = getEnv('EMAIL_API_KEY');
    const listId = getEnv('EMAIL_LIST_ID');

    // Safe local/dev fallback when API key is still a placeholder
    if (isPlaceholder(apiKey)) {
      console.info('[api/subscribe] Dev fallback mode (EMAIL_API_KEY not configured):', {
        email: subscriber.email,
        firstName: subscriber.firstName || '(none)',
        sourceLocation: subscriber.sourceLocation,
        utms: subscriber.utms,
      });
      return jsonResponse({ success: true }, 200);
    }

    await subscribeViaBrevo(subscriber, apiKey, listId);

    return jsonResponse({ success: true }, 200);
  } catch (err) {
    console.error('[api/subscribe] Subscription failed:', err);
    return jsonResponse(
      {
        success: false,
        error: 'Something went wrong while sending your checklist. Please try again in a moment.',
      },
      500
    );
  }
};
