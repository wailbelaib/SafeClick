import { NextResponse } from "next/server";
import { analyzeUrl, validateSubmittedUrl } from "@/lib/url-scanner";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const MAX_BODY_BYTES = 4096;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`scan:${ip}`, 30, 60_000);

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many scan requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) }
      }
    );
  }

  try {
    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request payload is too large." },
        { status: 413 }
      );
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: "Invalid request format." },
        { status: 400 }
      );
    }

    const urlValue =
      payload && typeof payload === "object" && "url" in payload
        ? (payload as { url?: unknown }).url
        : undefined;

    const validation = validateSubmittedUrl(urlValue);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const result = analyzeUrl(validation.parsed, validation.raw);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "We couldn’t complete that scan right now. Please try again." },
      { status: 500 }
    );
  }
}
