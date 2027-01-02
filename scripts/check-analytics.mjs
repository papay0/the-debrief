import assert from "node:assert/strict";
import { pageViewMode } from "./analytics.mjs";

const env = {
  VERCEL_ENV: "production",
  SUPABASE_URL: "https://example.invalid",
  SUPABASE_SERVICE_ROLE_KEY: "local-test-only",
};

const original = globalThis.fetch;
try {
  assert.equal(await pageViewMode({ VERCEL_ENV: "production" }), "off-unconfigured");
  assert.equal(await pageViewMode({ ...env, VERCEL_ENV: "preview" }), "off-preview");
  assert.equal(await pageViewMode({}), "runtime");
  for (const [status, expected] of [
    [200, "on"], [401, "off-unavailable"], [403, "off-unavailable"],
    [404, "off-unavailable"], [500, "runtime"], [503, "runtime"],
    ["ENOTFOUND", "off-unavailable"], ["ETIMEDOUT", "runtime"],
  ]) {
    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push([init.method, new URL(url).pathname]);
      if (typeof status === "string") throw new Error("fetch failed", { cause: { code: status } });
      return new Response(null, { status });
    };
    assert.equal(await pageViewMode(env), expected, String(status));
    assert.deepEqual(calls, [["HEAD", "/rest/v1/page_views"]]);
  }
} finally {
  globalThis.fetch = original;
}
console.log("Analytics availability, network errors, preview and request methods OK");
