// Probe the existing event table once per production deployment. HEAD reads no
// rows and creates no page views. Never include a key, URL or error in output.
export async function pageViewMode(env) {
  if (env.VERCEL_ENV === "preview") return "off-preview";
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = env;
  if (!env.VERCEL_ENV) return "runtime"; // Local Next.js can load .env files later.
  if (!url || !key) return "off-unconfigured";
  try {
    const target = new URL(url.endsWith("/") ? url : url + "/");
    if (target.protocol !== "https:") return "runtime";
    const endpoint = new URL("rest/v1/page_views?select=slug&limit=1", target);
    const response = await fetch(endpoint, {
      method: "HEAD",
      headers: { apikey: key, Authorization: "Bearer " + key },
      redirect: "error",
      signal: AbortSignal.timeout(3000),
    });
    if (response.ok) return "on";
    if ([401, 403, 404, 410].includes(response.status)) return "off-unavailable";
  } catch (error) {
    if (error?.cause?.code === "ENOTFOUND") return "off-unavailable";
    // A temporary connection failure should not disable analytics for a deployment.
  }
  return "runtime";
}
