import { localePath, type Locale } from "@/lib/i18n"

export const PAGE_SIZE = 12

export function archivePath(locale: Locale, page: number) {
  if (page === 1) return locale === "fr" ? "/fr" : "/"
  return localePath(locale, `/page/${page}`)
}
