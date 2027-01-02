import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleList } from "@/components/article-list";
import { PageViewTracker } from "@/components/page-view-tracker";
import { TagFilter } from "@/components/tag-filter";
import { isValidLocale, localePath, locales, t } from "@/lib/i18n";
import { getAllPosts, getAllTags } from "@/lib/posts";
import { highlightedTags, tagPath } from "@/lib/tags";

export const dynamicParams = false;

// The parent layout already generates each locale. Keep every existing tag URL.
export function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isValidLocale(params.locale)) return [];
  return getAllTags(false, params.locale).map((tag) => ({ tag }));
}

type Props = { params: Promise<{ locale: string; tag: string }> };

async function resolveParams(params: Props["params"]) {
  const { locale, tag } = await params;
  if (!isValidLocale(locale)) notFound();
  return { locale, tag: decodeURIComponent(tag) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, tag } = await resolveParams(params);
  return {
    title: t(locale, "tags.postsTagged", { tag }),
    description: t(locale, "tags.postsTaggedDesc", { tag }),
    alternates: {
      canonical: tagPath(locale, tag),
      languages: Object.fromEntries(
        locales.filter((l) => getAllTags(false, l).includes(tag)).map((l) => [l, tagPath(l, tag)])
      ),
    },
  };
}

export default async function TagPage({ params }: Props) {
  const { locale, tag } = await resolveParams(params);
  const allPosts = getAllPosts(false, locale);
  const posts = allPosts.filter((post) => post.tags.includes(tag));
  if (!posts.length) notFound();

  return (
    <>
      <PageViewTracker slug={tag} locale={locale} pageType="tag" />
      <div className="mx-auto max-w-2xl px-4 sm:px-6 pt-8 sm:pt-14 pb-16 sm:pb-20">
        <TagFilter tags={highlightedTags(allPosts, locale)} activeTag={tag} locale={locale} />
        <div className="mt-8 flex items-baseline justify-between gap-4 border-b border-border pb-4">
          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{tag}</h1>
          <span className="shrink-0 text-sm text-muted-foreground">
            {posts.length} {t(locale, posts.length === 1 ? "tags.article" : "tags.articles")}
          </span>
        </div>
        <ArticleList posts={posts} locale={locale} />
        <a
          href={localePath(locale, "/")}
          className="mt-6 inline-block text-sm text-muted-foreground hover:text-foreground"
        >
          <span aria-hidden="true">←</span> {t(locale, "posts.back")}
        </a>
      </div>
    </>
  );
}
