import { localePath, type Locale } from "@/lib/i18n";
import type { PostMetadata } from "@/lib/posts";

export function tagPath(locale: Locale, tag: string) {
  return localePath(locale, `/tags/${encodeURIComponent(tag)}`);
}

export function tagDirectoryTitle(locale: Locale) {
  return locale === "fr" ? "Tous les thèmes" : "All topics";
}

// Count each article once per topic, even if its front matter repeats a tag.
export function countTags(posts: readonly PostMetadata[]) {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of new Set(post.tags)) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return counts;
}

export function highlightedTags(posts: readonly PostMetadata[], locale: Locale) {
  return Array.from(countTags(posts))
    .sort(([a, aCount], [b, bCount]) => bCount - aCount || a.localeCompare(b, locale))
    .slice(0, 8)
    .map(([tag]) => tag);
}
