import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

/**
 * Verifies a user-supplied Anthropic API key.
 *
 * Uses `models.list` — a lightweight authenticated call that confirms the key
 * works without spending any tokens. Validation outcomes return 200 with a
 * `{ valid }` flag; only a missing key is a 4xx.
 */
export async function POST(request: NextRequest) {
  const apiKey = request.headers.get("x-anthropic-key")?.trim();

  if (!apiKey) {
    return NextResponse.json(
      { valid: false, error: "No API key provided." },
      { status: 400 }
    );
  }

  try {
    const client = new Anthropic({ apiKey });
    await client.models.list({ limit: 1 });
    return NextResponse.json({ valid: true });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      return NextResponse.json({
        valid: false,
        error: "Anthropic rejected this key. Double-check that you copied it correctly.",
      });
    }
    if (err instanceof Anthropic.PermissionDeniedError) {
      return NextResponse.json({
        valid: false,
        error: "This key is recognized but doesn't have access to the API.",
      });
    }
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Key validation error:", message);
    return NextResponse.json({
      valid: false,
      error: "Couldn't reach Anthropic to verify the key. Please try again.",
    });
  }
}
