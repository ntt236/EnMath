import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Server-side British English (en-GB) TTS audio proxy.
 * Guarantees identical, clear UK pronunciation across ALL browsers/OS/phones
 * instead of relying on inconsistent local browser speechSynthesis voices.
 * Cached aggressively at Vercel Edge CDN + browser for instant 0ms replays.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawText = (searchParams.get("text") ?? "")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const slow = searchParams.get("slow") === "1";

    if (!rawText || rawText.length > 200) {
      return NextResponse.json(
        { error: "Text must be between 1 and 200 characters." },
        { status: 400 }
      );
    }

    const upstreamUrl = new URL("https://translate.google.com/translate_tts");
    upstreamUrl.searchParams.set("ie", "UTF-8");
    upstreamUrl.searchParams.set("tl", "en-GB");
    upstreamUrl.searchParams.set("client", "tw-ob");
    upstreamUrl.searchParams.set("q", rawText);
    if (slow) {
      upstreamUrl.searchParams.set("ttsspeed", "0.24");
    }

    const upstream = await fetch(upstreamUrl.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "audio/mpeg, audio/*;q=0.9, */*;q=0.8",
      },
      cache: "force-cache",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "TTS upstream unavailable." },
        { status: 502 }
      );
    }

    const audioBuffer = await upstream.arrayBuffer();
    if (audioBuffer.byteLength < 128) {
      return NextResponse.json(
        { error: "Empty TTS audio response." },
        { status: 502 }
      );
    }

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control":
          "public, max-age=31536000, s-maxage=31536000, immutable",
        "X-TTS-Accent": "en-GB",
      },
    });
  } catch (err) {
    console.error("[GET /api/tts]", err);
    return NextResponse.json(
      { error: "Failed to synthesize British English audio." },
      { status: 500 }
    );
  }
}
