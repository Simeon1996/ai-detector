import { NextRequest, NextResponse } from "next/server";

const MAX_PAGES = 6;
const FETCH_TIMEOUT = 8000;

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<header[\s\S]*?<\/header>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s{2,}/g, " ")
    .trim();
}

async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; AIDetector/1.0)" },
    });
  } finally {
    clearTimeout(id);
  }
}

function extractInternalLinks(html: string, baseUrl: URL): string[] {
  const links: string[] = [];
  const regex = /href=["']([^"']+)["']/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    try {
      const resolved = new URL(match[1], baseUrl);
      if (
        resolved.hostname === baseUrl.hostname &&
        (resolved.protocol === "http:" || resolved.protocol === "https:") &&
        !resolved.pathname.match(/\.(jpg|jpeg|png|gif|svg|webp|ico|css|js|pdf|zip|xml|json)$/i)
      ) {
        links.push(resolved.origin + resolved.pathname);
      }
    } catch {
      // invalid URL — skip
    }
  }
  return [...new Set(links)];
}

function extractSitemapUrls(xml: string, baseUrl: URL): string[] {
  const urls: string[] = [];
  const regex = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let match;
  while ((match = regex.exec(xml)) !== null) {
    try {
      const u = new URL(match[1].trim());
      if (u.hostname === baseUrl.hostname) {
        urls.push(u.origin + u.pathname);
      }
    } catch {
      // skip
    }
  }
  return [...new Set(urls)];
}

const SKIP_PATTERN =
  /\/(login|logout|signup|sign-up|register|cart|checkout|account|wp-admin|wp-json|wp-login|admin|api\/|feed|rss|tag\/|category\/|page\/\d)/i;

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required." }, { status: 400 });
    }

    let baseUrl: URL;
    try {
      baseUrl = new URL(url);
      if (!["http:", "https:"].includes(baseUrl.protocol)) throw new Error();
    } catch {
      return NextResponse.json({ error: "Invalid URL." }, { status: 400 });
    }

    // ── Step 1: Discover pages via sitemap ───────────────────────────────────
    let candidateUrls: string[] = [];
    let homepageHtml = "";

    for (const path of ["/sitemap.xml", "/sitemap_index.xml"]) {
      try {
        const res = await fetchWithTimeout(baseUrl.origin + path, FETCH_TIMEOUT);
        if (res.ok) {
          const xml = await res.text();
          const found = extractSitemapUrls(xml, baseUrl);
          if (found.length > 0) {
            candidateUrls = found;
            break;
          }
        }
      } catch {
        // sitemap not available — continue
      }
    }

    // ── Step 2: Fall back to homepage link discovery ─────────────────────────
    if (candidateUrls.length === 0) {
      try {
        const res = await fetchWithTimeout(baseUrl.href, FETCH_TIMEOUT);
        if (!res.ok) {
          return NextResponse.json(
            { error: "Could not fetch the website. Check the URL and try again." },
            { status: 400 }
          );
        }
        homepageHtml = await res.text();
        const discovered = extractInternalLinks(homepageHtml, baseUrl);
        candidateUrls = [baseUrl.origin + baseUrl.pathname, ...discovered];
      } catch {
        return NextResponse.json(
          { error: "Could not reach the website. It may be blocking automated requests." },
          { status: 400 }
        );
      }
    }

    // ── Step 3: Select representative content pages ──────────────────────────
    const homepage = baseUrl.origin + (baseUrl.pathname === "/" ? "" : baseUrl.pathname);
    const filtered = candidateUrls.filter((u) => !SKIP_PATTERN.test(u));

    // Always start with homepage, then pick from the rest
    const selected = [
      homepage,
      ...filtered.filter((u) => u !== homepage),
    ].slice(0, MAX_PAGES);

    // ── Step 4: Fetch all selected pages in parallel ─────────────────────────
    const fetchPage = async (pageUrl: string): Promise<{ url: string; text: string }> => {
      try {
        let html = "";
        if (pageUrl === homepage && homepageHtml) {
          html = homepageHtml;
        } else {
          const res = await fetchWithTimeout(pageUrl, FETCH_TIMEOUT);
          if (!res.ok) return { url: pageUrl, text: "" };
          const ct = res.headers.get("content-type") ?? "";
          if (!ct.includes("text/html")) return { url: pageUrl, text: "" };
          html = await res.text();
        }
        return { url: pageUrl, text: stripHtml(html).slice(0, 1800) };
      } catch {
        return { url: pageUrl, text: "" };
      }
    };

    const pages = await Promise.all(selected.map(fetchPage));
    const valid = pages.filter((p) => p.text.length > 80);

    if (valid.length === 0) {
      return NextResponse.json(
        { error: "Could not extract readable content from the website." },
        { status: 400 }
      );
    }

    const combined = valid
      .map((p, i) => `[PAGE ${i + 1}: ${p.url}]\n${p.text}`)
      .join("\n\n---\n\n");

    return NextResponse.json({
      text: combined,
      pagesScanned: valid.length,
      pageUrls: valid.map((p) => p.url),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Website extraction error:", message);
    return NextResponse.json({ error: "Failed to scan website." }, { status: 500 });
  }
}
