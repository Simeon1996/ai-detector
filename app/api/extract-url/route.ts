import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required." }, { status: 400 });
    }

    // Basic URL validation
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return NextResponse.json({ error: "Invalid URL format." }, { status: 400 });
    }

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return NextResponse.json(
        { error: "Only HTTP and HTTPS URLs are supported." },
        { status: 400 }
      );
    }

    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; AIDetector/1.0; +https://ai-detector.app)",
        Accept: "text/html,application/xhtml+xml,text/plain",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Could not fetch URL: ${res.status} ${res.statusText}` },
        { status: 400 }
      );
    }

    const contentType = res.headers.get("content-type") || "";
    const rawBody = await res.text();

    let text: string;

    if (contentType.includes("text/html")) {
      // Strip scripts, styles, nav, header, footer, then tags
      text = rawBody
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<nav[\s\S]*?<\/nav>/gi, "")
        .replace(/<header[\s\S]*?<\/header>/gi, "")
        .replace(/<footer[\s\S]*?<\/footer>/gi, "")
        .replace(/<aside[\s\S]*?<\/aside>/gi, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s{2,}/g, " ")
        .trim();
    } else {
      text = rawBody.trim();
    }

    if (text.length < 50) {
      return NextResponse.json(
        { error: "Could not extract enough text from this URL." },
        { status: 400 }
      );
    }

    return NextResponse.json({ text: text.slice(0, 10000) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    if (message.includes("timeout") || message.includes("aborted")) {
      return NextResponse.json(
        { error: "Request timed out. The URL took too long to respond." },
        { status: 408 }
      );
    }
    console.error("URL extraction error:", message);
    return NextResponse.json(
      { error: "Failed to fetch the URL. It may be inaccessible." },
      { status: 500 }
    );
  }
}
