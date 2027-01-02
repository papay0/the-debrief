import { notFound } from "next/navigation"
import { ArticleArchive } from "@/components/article-archive"
import { isValidLocale } from "@/lib/i18n"

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isValidLocale(locale)) notFound()
  return <ArticleArchive locale={locale} page={1} />
}
