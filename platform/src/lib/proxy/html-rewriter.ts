/**
 * HTML Rewriter — Rewrites HTML to route through the OpenScouter proxy.
 *
 * 1. Rewrites URLs in <a href>, <img src>, <script src>, <link href>,
 *    <form action>, <source src/srcset>, <video/audio src>, <iframe src>
 * 2. Rewrites CSS url() in inline styles and <style> blocks
 * 3. Injects the os-tracker.js script before </body>
 * 4. Injects a <base> tag to help the browser resolve any missed URLs
 *
 * Uses regex-based replacement (no DOM parser dependency) for performance.
 */

import {
  resolveUrl,
  toProxyAssetUrl,
  toProxyPageUrl,
  getBaseUrl,
} from "./url-rewriter";

interface RewriteOptions {
  /** The original URL of the fetched page */
  pageUrl: string;
  /** Session ID for proxy auth */
  sessionId: string;
  /** Session token for proxy auth */
  token: string;
  /** The root target URL domain (for link navigation) */
  targetDomain: string;
}

/**
 * Rewrite an HTML string so all resources route through the proxy.
 */
export function rewriteHtml(html: string, options: RewriteOptions): string {
  const { pageUrl, sessionId, token, targetDomain } = options;
  const baseUrl = getBaseUrl(pageUrl);

  let result = html;

  // 1. Inject <base> tag after <head> to catch any missed relative URLs
  // (This is a fallback — we still explicitly rewrite known attributes)
  result = result.replace(
    /(<head[^>]*>)/i,
    `$1\n<base href="${baseUrl}">`
  );

  // 2. Rewrite src attributes (img, script, video, audio, source, iframe)
  result = rewriteAttribute(result, "src", baseUrl, sessionId, token);

  // 3. Rewrite href attributes (a, link)
  result = rewriteHrefAttribute(result, baseUrl, sessionId, token, targetDomain);

  // 4. Rewrite action attributes (form)
  result = rewriteAttribute(result, "action", baseUrl, sessionId, token);

  // 5. Rewrite srcset attributes (img, source)
  result = rewriteSrcsetAttribute(result, baseUrl, sessionId, token);

  // 6. Rewrite CSS url() in <style> blocks
  result = rewriteStyleBlocks(result, baseUrl, sessionId, token);

  // 7. Rewrite CSS url() in inline style attributes
  result = rewriteInlineStyles(result, baseUrl, sessionId, token);

  // 8. Inject os-tracker.js before </body>
  const trackerScript = `
<script>
  window.__OS_SESSION_ID__ = "${sessionId}";
  window.__OS_TOKEN__ = "${token}";
  window.__OS_TARGET_DOMAIN__ = "${targetDomain}";
</script>
<script src="/os-tracker.js"></script>`;

  if (result.includes("</body>")) {
    result = result.replace("</body>", `${trackerScript}\n</body>`);
  } else {
    // No </body> — append at end
    result += trackerScript;
  }

  return result;
}

/**
 * Rewrite CSS content (from <style> tags or external stylesheets).
 */
export function rewriteCss(
  css: string,
  cssUrl: string,
  sessionId: string,
  token: string
): string {
  const baseUrl = getBaseUrl(cssUrl);
  return rewriteCssUrls(css, baseUrl, sessionId, token);
}

// ─── Internal helpers ───

function rewriteAttribute(
  html: string,
  attr: string,
  baseUrl: string,
  sessionId: string,
  token: string,
): string {
  // Match attr="value" or attr='value'
  const regex = new RegExp(
    `(${attr})\\s*=\\s*(["'])([^"']*?)\\2`,
    "gi"
  );

  return html.replace(regex, (_match, attrName, quote, value) => {
    const resolved = resolveUrl(value, baseUrl);
    if (!resolved) return `${attrName}=${quote}${value}${quote}`;

    // For <a href> links to same domain, use page proxy (navigable)
    // For other assets, use asset proxy
    const proxyUrl = toProxyAssetUrl(resolved, sessionId, token);
    return `${attrName}=${quote}${proxyUrl}${quote}`;
  });
}

function rewriteHrefAttribute(
  html: string,
  baseUrl: string,
  sessionId: string,
  token: string,
  targetDomain: string
): string {
  // Match href="value" with preceding tag context
  const regex = /(<(?:a|area)\b[^>]*?)href\s*=\s*(["'])([^"']*?)\2/gi;

  const linkResult = html.replace(regex, (_match, prefix, quote, value) => {
    const resolved = resolveUrl(value, baseUrl);
    if (!resolved) return `${prefix}href=${quote}${value}${quote}`;

    // Links to pages on same domain → route through page proxy
    try {
      const urlHost = new URL(resolved).hostname;
      if (
        urlHost === targetDomain ||
        urlHost.endsWith(`.${targetDomain}`)
      ) {
        const proxyUrl = toProxyPageUrl(resolved, sessionId, token);
        return `${prefix}href=${quote}${proxyUrl}${quote}`;
      }
    } catch {
      // Fall through
    }

    // External links → open in new tab (don't proxy)
    return `${prefix}href=${quote}${resolved}${quote} target="_blank" rel="noopener noreferrer"`;
  });

  // Rewrite <link> href (stylesheets, icons) — always asset proxy
  const linkTagRegex = /(<link\b[^>]*?)href\s*=\s*(["'])([^"']*?)\2/gi;

  return linkResult.replace(linkTagRegex, (_match, prefix, quote, value) => {
    // Skip if already rewritten (starts with /api/proxy)
    if (value.startsWith("/api/proxy")) return _match;

    const resolved = resolveUrl(value, baseUrl);
    if (!resolved) return `${prefix}href=${quote}${value}${quote}`;

    const proxyUrl = toProxyAssetUrl(resolved, sessionId, token);
    return `${prefix}href=${quote}${proxyUrl}${quote}`;
  });
}

function rewriteSrcsetAttribute(
  html: string,
  baseUrl: string,
  sessionId: string,
  token: string
): string {
  const regex = /srcset\s*=\s*(["'])([^"']*?)\1/gi;

  return html.replace(regex, (_match, quote, value) => {
    const parts = value.split(",").map((part: string) => {
      const pieces = part.trim().split(/\s+/);
      if (pieces.length === 0) return part;
      const url = pieces[0];
      const resolved = resolveUrl(url, baseUrl);
      if (!resolved) return part;
      pieces[0] = toProxyAssetUrl(resolved, sessionId, token);
      return pieces.join(" ");
    });
    return `srcset=${quote}${parts.join(", ")}${quote}`;
  });
}

function rewriteStyleBlocks(
  html: string,
  baseUrl: string,
  sessionId: string,
  token: string
): string {
  return html.replace(
    /(<style[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_match, open, css, close) => {
      return `${open}${rewriteCssUrls(css, baseUrl, sessionId, token)}${close}`;
    }
  );
}

function rewriteInlineStyles(
  html: string,
  baseUrl: string,
  sessionId: string,
  token: string
): string {
  return html.replace(
    /style\s*=\s*(["'])([\s\S]*?)\1/gi,
    (_match, quote, css) => {
      return `style=${quote}${rewriteCssUrls(css, baseUrl, sessionId, token)}${quote}`;
    }
  );
}

function rewriteCssUrls(
  css: string,
  baseUrl: string,
  sessionId: string,
  token: string
): string {
  // Match url("..."), url('...'), url(...)
  return css.replace(
    /url\(\s*(["']?)([^"')]+?)\1\s*\)/gi,
    (_match, quote, value) => {
      const resolved = resolveUrl(value, baseUrl);
      if (!resolved) return _match;
      const proxyUrl = toProxyAssetUrl(resolved, sessionId, token);
      return `url(${quote}${proxyUrl}${quote})`;
    }
  );
}
