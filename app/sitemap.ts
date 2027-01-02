import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";
import { locales, localePath } from "@/lib/i18n";
import { getAllPosts } from "@/lib/posts";
import { countTags, tagPath } from "@/lib/tags";

// The topic directory links to all tags, including those with only one or two articles.
const MIN_ARTICLES_IN_SITEMAP_TOPIC = 3;

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  // Content has publication dates but no reliable modification times. Omit
  // lastmod instead of telling crawlers that every URL changes on each build.
  for (const locale of locales) {
    const posts = getAllPosts(false, locale);
    entries.push({
      url: SITE_URL + localePath(locale, ""),
      priority: 1,
    });
    for (const post of posts) {
      entries.push({
        url: SITE_URL + localePath(locale, `/posts/${encodeURIComponent(post.slug)}`),
        priority: 0.8,
      });
    }
    entries.push({
      url: SITE_URL + localePath(locale, "/tags"),
      priority: 0.6,
    });
    for (const [tag, count] of countTags(posts)) {
      if (count < MIN_ARTICLES_IN_SITEMAP_TOPIC) continue;
      entries.push({ url: SITE_URL + tagPath(locale, tag), priority: 0.5 });
    }
  }

  return entries;
}
