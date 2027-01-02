<div align="center">

# The Debrief

**AI news, explained simply.**

[the-debrief.ai](https://the-debrief.ai)

</div>

---

AI moves fast. Every week brings a new model, a new benchmark, a new claim that changes everything.

Most coverage assumes you already know what a transformer is, what RLHF means, or why a new context window matters. **The Debrief doesn't.**

We take the biggest stories in AI and break them down — clearly, honestly, without the hype. Whether you're a developer trying to keep up, a founder evaluating tools, or just someone curious about where this is all heading, this is your weekly read.

---

> *"If you can't explain it simply, you don't understand it well enough."*

---

### What you'll find here

**Deep explainers** — New models, tools, and breakthroughs unpacked in plain language.

**Honest comparisons** — Side-by-side looks at what actually works and what's just marketing.

**The bigger picture** — What these changes mean for how we build, create, and work.

---

<div align="center">

Open source. No ads. No fluff.

**[Read the latest &rarr;](https://the-debrief.ai)**

</div>

## Development and publishing

Use Node.js 22+ and `npm ci`. Start the whole site with `npm run dev`. Keep editing posts in `content/posts/{en,fr}`. Publishing a change requires a deployment.

Run **`npm run build`** for production, including on Vercel. It generates responsive article images and runs Next.js twice.

1. Routes ending in `.reader.tsx` or `.reader.ts` export both languages. The build stages HTML, hashed browser assets and search JSON in `public/edition/`. Public navigation uses ordinary anchors because only HTML is deployed for each page. Avoid adding `next/link` or router navigation to these pages.
2. The normal Next.js build serves the static files through the public URL rewrites in `next.config.ts`. It keeps the admin screens, API routes, sitemap, robots and icon. The root layout and error page use `.shared.tsx` to participate in both builds.

Never commit the generated directories. Only hashed assets get long-lived browser caching. Keep the HTML and search index URLs revalidating so new deployments appear without clearing a browser cache.

Start the production build with `npm start -- -H localhost`, then run `npm run check:public` from a second terminal. The test only runs against localhost. It walks the entire archive and checks pagination, search, topic counts, canonical paths, locale aliases, missing pages, sitemap and admin screens. Use a case-sensitive filesystem for production builds and tests because some published topic names differ only by case.

### Optional page views

Vercel Web Analytics and the custom Supabase dashboard are independent. Production builds issue one read-only HEAD request to the existing `page_views` table. Missing credentials, an unresolvable project or a denied/missing table disable custom tracking for that deployment. A temporary failure keeps the runtime retries with backoff. Previews skip custom writes. After restoring Supabase or updating its server-only credentials, redeploy and check the build line `Optional custom page views` and the admin analytics screen.
