import { NextRequest, NextResponse } from "next/server";
import { getAnalyticsClient } from "@/lib/supabase";

const ROW_LIMIT = 1000;
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest) {
  const period = request.nextUrl.searchParams.get("period") ?? "30d";

  if (!["7d", "30d", "all"].includes(period)) {
    return NextResponse.json({ error: "Invalid period" }, { status: 400, headers });
  }

  try {
    const data = await loadAnalytics(period, request.signal);
    return NextResponse.json(data, { headers });
  } catch {
    return NextResponse.json(
      { error: "Analytics unavailable" },
      { status: 503, headers }
    );
  }
}

async function loadAnalytics(period: string, requestSignal: AbortSignal) {
  const supabase = getAnalyticsClient();
  const signal = AbortSignal.any([requestSignal, AbortSignal.timeout(3000)]);
  const totals = supabase
    .from("page_view_counts")
    .select("slug, locale, page_type, view_count")
    .order("view_count", { ascending: false })
    .limit(ROW_LIMIT);
  // Prioritize recent views when the selected period exceeds the row limit.
  let events = supabase
    .from("page_views")
    .select("slug, locale, created_at")
    .order("created_at", { ascending: false })
    .limit(ROW_LIMIT);
  if (period !== "all") {
    const days = period === "7d" ? 7 : 30;
    const from = new Date(Date.now() - days * 86400000).toISOString();
    events = events.gte("created_at", from);
  }

  const [{ data: counts }, { data: rawDaily }] = await Promise.all([
    totals.abortSignal(signal).retry(false).throwOnError(),
    events.abortSignal(signal).retry(false).throwOnError(),
  ]);
  if (!Array.isArray(counts) || !Array.isArray(rawDaily)) {
    throw new Error("Missing analytics data");
  }
  rawDaily.reverse();

  // Aggregate daily counts in JS
  const dailyMap = new Map<string, number>();
  for (const row of rawDaily) {
    const day = row.created_at.slice(0, 10);
    dailyMap.set(day, (dailyMap.get(day) ?? 0) + 1);
  }
  const daily = Array.from(dailyMap.entries()).map(([date, views]) => ({
    date,
    views,
  }));

  // Per-article daily breakdown for the detail view
  const articleDailyMap = new Map<string, Map<string, number>>();
  for (const row of rawDaily) {
    const key = `${row.slug}::${row.locale}`;
    const day = row.created_at.slice(0, 10);
    if (!articleDailyMap.has(key)) articleDailyMap.set(key, new Map());
    const dayMap = articleDailyMap.get(key)!;
    dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
  }
  const articleDaily = Array.from(articleDailyMap.entries()).map(
    ([key, dayMap]) => {
      const [slug, locale] = key.split("::");
      return {
        slug,
        locale,
        days: Array.from(dayMap.entries()).map(([date, views]) => ({
          date,
          views,
        })),
      };
    }
  );

  return {
    counts,
    daily,
    articleDaily,
    totalsLimited: counts.length === ROW_LIMIT,
    dailyLimited: rawDaily.length === ROW_LIMIT,
  };
}
