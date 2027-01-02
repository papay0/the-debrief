import { Badge } from "@/components/ui/badge"
import { localePath, type Locale } from "@/lib/i18n"
import { tagDirectoryTitle, tagPath } from "@/lib/tags"

interface TagFilterProps {
  tags: string[]
  activeTag: string
  locale: Locale
}

export function TagFilter({ tags, activeTag, locale }: TagFilterProps) {
  return (
    <nav aria-label={locale === "fr" ? "Thèmes" : "Topics"} className="flex flex-wrap items-center gap-2">
      {tags.map((tag) => (
        <a
          key={tag}
          href={tagPath(locale, tag)}
          aria-current={activeTag === tag ? "page" : undefined}
        >
          <Badge
            variant={activeTag === tag ? "default" : "outline"}
            className="rounded-sm py-1 text-xs transition-colors hover:border-primary sm:text-sm"
          >
            {tag}
          </Badge>
        </a>
      ))}
      <a
        href={localePath(locale, "/tags")}
        className="px-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        {tagDirectoryTitle(locale)} <span aria-hidden="true">→</span>
      </a>
    </nav>
  )
}
