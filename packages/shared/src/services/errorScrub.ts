/**
 * Strips personal data from an error report before it leaves the phone (Phase 32.1):
 * no user, no names, no phone numbers, no locations, no request bodies or query strings.
 * Kept free of the Sentry SDK so it can be unit-tested.
 */

/** Philippine mobile numbers in the forms people and the API write them. */
const PHONE = /(?:\+?63|\b0)9\d{2}[\s-]?\d{3}[\s-]?\d{4}\b/g;
/** Decimal coordinates with 4+ decimals (about 10 m), e.g. 14.5995 or -121.98431. */
const COORD = /-?\b\d{1,3}\.\d{4,}\b/g;

export function scrubText(text: string): string;
export function scrubText(text: string | undefined): string | undefined;
export function scrubText(text: string | undefined): string | undefined {
  return text?.replace(PHONE, '[phone]').replace(COORD, '[coord]');
}

/** Drops the query string, which can carry coordinates or a phone number. */
export function scrubUrl(url: string | undefined): string | undefined {
  return url ? scrubText(url.split('?')[0]) : url;
}

interface Breadcrumb {
  category?: string;
  message?: string;
  data?: Record<string, unknown>;
}

/** Only the keys this module touches; the rest of a Sentry event passes through unchanged. */
export interface ScrubbableEvent {
  message?: string;
  user?: unknown;
  extra?: unknown;
  request?: { url?: string };
  contexts?: { device?: { name?: unknown } };
  exception?: { values?: { value?: string }[] };
  breadcrumbs?: Breadcrumb[];
}

export function scrubBreadcrumb<T extends Breadcrumb>(crumb: T): T {
  const data = crumb.data && typeof crumb.data.url === 'string'
    ? { url: scrubUrl(crumb.data.url), method: crumb.data.method, status_code: crumb.data.status_code }
    : undefined;
  return { ...crumb, message: scrubText(crumb.message), data };
}

export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  const out: T = { ...event, message: scrubText(event.message) };
  delete out.user;
  delete out.extra;
  if (out.request) out.request = { url: scrubUrl(out.request.url) };
  if (out.contexts?.device) {
    // The device name is often the owner's name ("Juan's phone").
    const { name: _name, ...device } = out.contexts.device;
    out.contexts = { ...out.contexts, device };
  }
  if (out.exception?.values) {
    out.exception = { ...out.exception, values: out.exception.values.map((v) => ({ ...v, value: scrubText(v.value) })) };
  }
  if (out.breadcrumbs) out.breadcrumbs = out.breadcrumbs.map(scrubBreadcrumb);
  return out;
}
