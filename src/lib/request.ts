import { emailForHost, siteUrl } from "./site";

/** Server-only helpers that read and sanitize the incoming request headers. */

const VALID_HOST = /^[a-z0-9.-]+(?::\d{1,5})?$/i;

function sanitizeHost(raw: string | null | undefined) {
  if (!raw) return null;
  // Take the first entry if a proxy chain sends comma-separated values.
  const first = raw.split(",")[0]?.trim();
  if (!first || !VALID_HOST.test(first)) return null;
  return first;
}

export function requestHost(request: Request) {
  return sanitizeHost(request.headers.get("x-forwarded-host") ?? request.headers.get("host"));
}

/**
 * Origin the page was requested on (localhost in dev, a Netlify deploy preview
 * URL, or one of the production domains), falling back to the primary site URL.
 */
export function requestOrigin(request: Request) {
  const host = requestHost(request);
  if (!host) return siteUrl;
  const rawProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const proto = rawProto === "http" || rawProto === "https" ? rawProto : isLocal ? "http" : "https";
  return `${proto}://${host}`;
}

/** Contact email matching the domain the site was served from. */
export function requestEmail(request: Request) {
  return emailForHost(requestHost(request));
}
