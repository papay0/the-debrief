import { notFound } from "next/navigation"
import { ArticleArchive } from "@/components/article-archive"
import { archivePath, PAGE_SIZE } from "@/lib/archive"
import { SITE_URL } from "@/lib/config"
import { isValidLocale } from "@/lib/i18n"
import { getAllPosts } from "@/lib/posts"

export const dynamicParams = false

export function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isValidLocale(params.locale)) return []
  const pages = Math.ceil(getAllPosts(false, params.locale).length / PAGE_SIZE)
  return Array.from({ length: Math.max(0, pages - 1) }, (_, index) => ({ number: String(index + 2) }))
}

type Props = { params: Promise<{ locale: string; number: string }> }

export async function generateMetadata({ params }: Props) {
  const { locale, number } = await params
  if (!isValidLocale(locale)) notFound()
  return {
    title: `Archives · Page ${number}`,
    alternates: { canonical: SITE_URL + archivePath(locale, Number(number)) },
  }
}

export default async function ArchivePage({ params }: Props) {
  const { locale, number } = await params
  if (!isValidLocale(locale) || !/^[1-9]\d*$/.test(number) || Number(number) < 2) notFound()
  return <ArticleArchive locale={locale} page={Number(number)} />
}
