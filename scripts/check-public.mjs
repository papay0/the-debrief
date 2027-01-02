// Run against the local production build with npm start -- -H localhost.
// This walks the entire archive, so deliberately keep it off the live site.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import matter from "gray-matter";

const origin = new URL("http://localhost:" + (process.env.PORT || 3000));
async function get(path, status = 200) {
  const url = new URL(path, origin);
  assert.equal(url.origin, origin.origin);
  const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, status, path);
  if (status === 200 && path.startsWith("/search-index/")) {
    assert.match(response.headers.get("content-type"), /application\/json/);
    assert.equal(response.headers.get("x-robots-tag"), "noindex");
  }
  if (status === 200 && (path === "/" || /^\/(fr|tags|page|posts)(\/|$)/.test(path))) {
    assert.equal(response.headers.get("x-robots-tag"), null, "Accidental noindex " + path);
    assert.match(response.headers.get("content-type"), /text\/html/);
    const html = await response.text();
    const lang = /^\/fr(\/|$)/.test(path) ? "fr" : "en";
    assert(html.includes('<html lang="' + lang + '"'), path);
    assert(html.includes("/edition/_next/static/"), "Missing reader assets " + path);
    assert(!html.includes("/_next/image?"), "Unexpected image optimizer request " + path);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(new URL(canonical.replaceAll("&#x27;", "'")).pathname, path, "Canonical path " + path);
    return html;
  }
  return response.text();
}

async function sources(locale) {
  const result = new Map();
  const dir = "content/posts/" + locale;
  for (const name of await readdir(dir)) {
    if (!/\.mdx?$/.test(name)) continue;
    const { data } = matter(await readFile(dir + "/" + name, "utf8"));
    if (!data.draft) result.set(name.replace(/\.mdx?$/, ""), data);
  }
  return result;
}

const prerender = JSON.parse(await readFile(".next/prerender-manifest.json", "utf8"));
assert(!Object.keys(prerender.routes).some(path => /^\/(en|fr|search-index)(\/|$)/.test(path)),
  "Reader pages must be static files outside the backend prerender cache");

const en = await sources("en");
const locales = { en, fr: new Map([...en, ...await sources("fr")]) };
const sitemap = await get("/sitemap.xml");
assert(!sitemap.includes("<lastmod>"), "Do not give every page a new timestamp on each build");
const urls = new Set([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, u]) => new URL(u).pathname));
for (const [locale, posts] of Object.entries(locales)) {
  const root = locale === "fr" ? "/fr" : "";
  const index = JSON.parse(await get("/search-index/" + locale));
  assert.equal(index.length, posts.size);
  assert.deepEqual(new Set(index.map((p) => p.slug)), new Set(posts.keys()));
  const tags = new Set();
  for (const { slug, title, description, tags: labels } of index) {
    const source = posts.get(slug);
    assert.deepEqual([title, description, labels], [source.title, source.description || "", source.tags || []]);
    for (const tag of labels) tags.add(tag);
  }

  const listed = [];
  for (let page = 1; page <= posts.size + 1; page++) {
    const html = await get(page === 1 ? root || "/" : root + "/page/" + page);
    const links = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map(([, href]) => href);
    const articles = links.filter((href) => href.startsWith(root + "/posts/"));
    assert(articles.length <= 12, "Unbounded home page");
    listed.push(...articles.map((href) => href.split("/").pop()));
    if (!links.includes(root + "/page/" + (page + 1))) break;
  }
  assert.deepEqual(listed, index.map((p) => p.slug), "Missing, duplicate or out of order articles");
  const directory = await get(root + "/tags");
  const tasks = [];
  for (const slug of posts.keys()) {
    const path = root + "/posts/" + slug;
    assert(urls.has(path), "Missing sitemap entry " + path);
    tasks.push(async () => assert.match(await get(path), /<article[ >]/, path));
  }
  for (const tag of tags) {
    const path = root + "/tags/" + encodeURIComponent(tag);
    assert(directory.replaceAll("&#x27;", "'").includes('href="' + path + '"'), "Missing topic " + path);
    tasks.push(async () => {
      const html = await get(path);
      assert.match(html, /<h1[ >]/, path);
      assert.equal((html.match(/<article[ >]/g) || []).length,
        index.filter((post) => post.tags.includes(tag)).length, path);
    });
  }
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (tasks.length) await tasks.pop()();
  }));
  console.log(locale, posts.size, "articles,", tags.size, "topic pages OK");
}
for (const path of ["/page/999999", "/posts/nonexistent-test-slug", "/fr/tags/nonexistent-test-tag", "/search-index/de"]) {
  await get(path, 404);
}
const redirect = await fetch(new URL("/en/posts/test?source=alias", origin), { redirect: "manual" });
assert([307, 308].includes(redirect.status));
assert.equal(new URL(redirect.headers.get("location"), origin).href, origin.href + "posts/test?source=alias");
for (const path of ["/robots.txt", "/icon.svg", "/admin", "/admin/analytics", "/admin/content-generator", "/admin/instagram"]) await get(path);
console.log("Aliases, missing routes, search, archive pagination, sitemap, public assets and admin pages OK");
