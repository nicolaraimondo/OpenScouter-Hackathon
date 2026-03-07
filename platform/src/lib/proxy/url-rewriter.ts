/**
 * URL Rewriter — Resolves and rewrites URLs to route through the proxy.
 *
 * Handles: relative paths, protocol-relative URLs, absolute URLs, data URIs, blob URIs.
 * Generates proxy URLs like /api/proxy/asset?url=<encoded>&session_id=<id>&token=<tok>
 */

/**
 * Resolve a potentially relative URL against a base URL.
 * Returns null for data:, blob:, javascript:, mailto:, tel:, and fragment-only URLs.
 */
export function resolveUrl(href: string, baseUrl: string): string | null {
  const trimmed = href.trim();

  // Skip non-HTTP schemes and empty values
  if (
    !trimmed ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("javascript:") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:") ||
    trimmed.startsWith("#")
  ) {
    return null;
  }

  try {
    // Handle protocol-relative URLs (//cdn.example.com/...)
    if (trimmed.startsWith("//")) {
      return new URL(`https:${trimmed}`).href;
    }

    // Absolute URL
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      return new URL(trimmed).href;
    }

    // Relative URL — resolve against base
    return new URL(trimmed, baseUrl).href;
  } catch {
    return null;
  }
}

/**
 * Convert an absolute URL into a proxy asset URL.
 */
export function toProxyAssetUrl(
  absoluteUrl: string,
  sessionId: string,
  token: string
): string {
  const encoded = encodeURIComponent(absoluteUrl);
  return `/api/proxy/asset?url=${encoded}&session_id=${sessionId}&token=${token}`;
}

/**
 * Convert an absolute URL into a proxy page URL (for navigating HTML pages within iframe).
 */
export function toProxyPageUrl(
  absoluteUrl: string,
  sessionId: string,
  token: string
): string {
  const encoded = encodeURIComponent(absoluteUrl);
  return `/api/proxy?url=${encoded}&session_id=${sessionId}&token=${token}`;
}

/**
 * Check if a URL belongs to the same domain as the target.
 */
export function isSameDomain(url: string, targetUrl: string): boolean {
  try {
    const urlHost = new URL(url).hostname;
    const targetHost = new URL(targetUrl).hostname;
    // Allow same domain and subdomains
    return urlHost === targetHost || urlHost.endsWith(`.${targetHost}`);
  } catch {
    return false;
  }
}

/**
 * Extract the base URL (origin + path up to last /) from a full URL.
 * Used for resolving relative URLs in CSS files.
 */
export function getBaseUrl(fullUrl: string): string {
  try {
    const url = new URL(fullUrl);
    const pathParts = url.pathname.split("/");
    pathParts.pop(); // Remove filename
    url.pathname = pathParts.join("/") + "/";
    return url.href;
  } catch {
    return fullUrl;
  }
}
