/** True when a browser says that another website sent this request. */
export function isCrossSite(request: Request): boolean {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite) {
    return fetchSite === 'cross-site';
  }

  // Older browsers send only Origin. Tools such as curl send neither, and hold no visitor's cookies.
  const origin = request.headers.get('origin');
  if (!origin) {
    return false;
  }
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}
