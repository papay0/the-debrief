import Link from "next/link"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { notFound } from "next/navigation"
import { ArticleList } from "@/components/article-list"
import { PageViewTracker } from "@/components/page-view-tracker"
import { archivePath, PAGE_SIZE } from "@/lib/archive"
import { localePath, type Locale } from "@/lib/i18n"
import { getAllPosts } from "@/lib/posts"
import { tagDirectoryTitle } from "@/lib/tags"

export function ArticleArchive({ locale, page }: { locale: Locale; page: number }) {
  const posts = getAllPosts(false, locale)
  const pages = Math.max(1, Math.ceil(posts.length / PAGE_SIZE))
  if (!Number.isSafeInteger(page) || page < 1 || page > pages) notFound()
  const start = (page - 1) * PAGE_SIZE
  const fr = locale === "fr"

  return (
    <>
      <PageViewTracker slug={page === 1 ? "_landing" : `_page_${page}`} locale={locale} pageType="landing" />
      <div className="mx-auto max-w-2xl px-4 sm:px-6 pt-8 sm:pt-14 pb-16 sm:pb-20">
        {page > 1 && <h1 className="font-serif font-semibold text-2xl">Archives · {page} / {pages}</h1>}
        <ArticleList posts={posts.slice(start, start + PAGE_SIZE)} locale={locale} showFeatured={page === 1} />
        <nav className="mt-8 flex items-center justify-between gap-3 text-sm font-medium" aria-label="Archives">
          {page > 1 && (
            <Link prefetch={false} rel="prev" href={archivePath(locale, page - 1)}
              className="flex items-center gap-1 hover:underline">
              <ArrowLeft className="size-4" aria-hidden />{fr ? "Plus récents" : "Newer"}
            </Link>
          )}
          <Link prefetch={false} href={localePath(locale, "/tags")} className="text-muted-foreground hover:underline">
            {tagDirectoryTitle(locale)}
          </Link>
          {page < pages && (
            <Link prefetch={false} rel="next" href={archivePath(locale, page + 1)}
              className="flex items-center gap-1 hover:underline">
              {fr ? "Plus anciens" : "Older"}<ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </nav>
      </div>
    </>
  )
}
