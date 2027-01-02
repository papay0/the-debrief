"use client"

import { Globe, Check } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { localePath, locales, type Locale } from "@/lib/i18n"

const languageNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
}

function getTargetPath(pathname: string, targetLocale: Locale): string {
  const path = pathname.replace(/^\/fr(?=\/|$)/, "").replace(/\/{2,}/g, "/").replace(/\/$/, "") || "/"
  if (path.startsWith("/tags/")) {
    // Tags differ by language. The page advertises only published counterparts.
    const directory = localePath(targetLocale, "/tags")
    const alternate = document.querySelector<HTMLLinkElement>(
      `link[rel="alternate"][hreflang="${targetLocale}"]`
    )
    const alternatePath = alternate && new URL(alternate.href).pathname
    return alternatePath?.startsWith(`${directory}/`) ? alternatePath : directory
  }

  return localePath(targetLocale, path)
}

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          aria-label={locale === "fr" ? "Changer de langue" : "Switch language"}
        >
          <Globe className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[140px]">
        {locales.map((l) => (
          <DropdownMenuItem
            key={l}
            onSelect={() => {
              if (l !== locale) {
                window.location.assign(getTargetPath(window.location.pathname, l))
              }
            }}
            className="flex items-center justify-between gap-3 cursor-pointer"
          >
            <span className={l === locale ? "text-foreground font-medium" : "text-muted-foreground"}>
              {languageNames[l]}
            </span>
            {l === locale && (
              <Check className="h-3.5 w-3.5 text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
