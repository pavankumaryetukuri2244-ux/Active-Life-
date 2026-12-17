export const BACKEND_UNREACHABLE_MESSAGE = 'Backend server unreachable. Please try again.';

/**
 * Normalizes backend/HTTP error strings so internal API URLs and raw Angular
 * "Http failure response for ..." diagnostics are never shown to users.
 */
export function sanitizeApiErrorMessage(
  rawMessage: any,
  status?: number,
  fallback: string = BACKEND_UNREACHABLE_MESSAGE
): string {
  if (status === 0 || status === 502 || status === 503 || status === 504) {
    return BACKEND_UNREACHABLE_MESSAGE;
  }

  const raw = rawMessage == null ? '' : String(rawMessage).trim();
  if (!raw) {
    return status != null && status >= 500 ? BACKEND_UNREACHABLE_MESSAGE : fallback;
  }

  const lower = raw.toLowerCase();
  const isRawTransportError =
    lower.includes('http failure response for') ||
    lower.includes('unknown error') ||
    lower.includes('<!doctype') ||
    lower.includes('<html');

  if (isRawTransportError) {
    return status != null && status >= 500 ? BACKEND_UNREACHABLE_MESSAGE : fallback;
  }

  const cleaned = raw
    .replace(/https?:\/\/[^\s"'<>)]+/gi, '')
    .replace(/\/(?:doctorservice|userservice|healthappadmin|healthappdashboard|api)\/[^\s"'<>)]*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!cleaned || /^[:\-.,()\s]+$/.test(cleaned)) {
    return status != null && status >= 500 ? BACKEND_UNREACHABLE_MESSAGE : fallback;
  }

  return cleaned;
}
