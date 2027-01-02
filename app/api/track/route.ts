import { NextResponse } from "next/server";
import { z } from "zod";
import { getAnalyticsClient } from "@/lib/supabase";

const schema = z.object({
  slug: z.string().trim().min(1).max(200),
  locale: z.enum(["en", "fr"]),
  pageType: z.enum(["post", "landing", "tag"]),
});

// Best-effort backoff within this function instance. No shared store or extra requests.
const BACKOFF_SECONDS = 60;
let retryAt = 0;

function unavailable() {
  return new NextResponse(null, {
    status: 503,
    headers: { "Retry-After": String(BACKOFF_SECONDS), "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return new NextResponse(null, { status: 403 });
  }
  if (Number(request.headers.get("content-length")) > 2048) {
    return new NextResponse(null, { status: 413 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (Date.now() < retryAt) return unavailable();

  try {
    const { slug, locale, pageType } = parsed.data;
    await getAnalyticsClient()
      .from("page_views")
      .insert({ slug, locale, page_type: pageType })
      .abortSignal(AbortSignal.timeout(2000))
      .retry(false)
      .throwOnError();

    return new NextResponse(null, { status: 204 });
  } catch {
    retryAt = Date.now() + BACKOFF_SECONDS * 1000;
    return unavailable();
  }
}
