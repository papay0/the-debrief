import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageViewTracker } from "@/components/page-view-tracker";
import { isValidLocale, localePath, t } from "@/lib/i18n";
import { getAllPosts } from "@/lib/posts";
import { countTags, tagDirectoryTitle, tagPath } from "@/lib/tags";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  return {
    title: tagDirectoryTitle(locale),
    alternates: {
      canonical: localePath(locale, "/tags"),
      languages: { en: "/tags", fr: "/fr/tags" },
    },
  };
}

export default async function TagDirectory({ params }: Props) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const tags = Array.from(countTags(getAllPosts(false, locale)))
    .sort(([a], [b]) => a.localeCompare(b, locale));

  return (
    <div className="mx-auto max-w-2xl px-4 pt-8 pb-16 sm:px-6 sm:pt-14 sm:pb-20">
      <PageViewTracker slug="_directory" pageType="tag" locale={locale} />
      <Link
        href={localePath(locale, "/")}
        prefetch={false}
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        <span aria-hidden="true">←</span> {t(locale, "posts.back")}
      </Link>
      <h1 className="mt-4 mb-8 font-serif text-3xl font-semibold sm:text-4xl">
        {tagDirectoryTitle(locale)}
      </h1>
      <ul className="gap-x-8 sm:columns-2">
        {tags.map(([tag, count]) => (
          <li key={tag} className="break-inside-avoid border-b border-border">
            <Link
              href={tagPath(locale, tag)}
              prefetch={false}
              className="flex items-baseline justify-between gap-3 py-3 hover:text-primary"
            >
              <span>{tag}</span>
              <span className="text-sm text-muted-foreground tabular-nums">
                {count}
                <span className="sr-only"> {t(locale, count === 1 ? "tags.article" : "tags.articles")}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
