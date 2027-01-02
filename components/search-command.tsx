"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight } from "lucide-react";
import { localePath, t, type Locale } from "@/lib/i18n";
import type { PostMetadata } from "@/lib/posts";

type SearchPost = Pick<PostMetadata, "slug" | "title" | "description" | "tags">;
type SearchIndex = SearchPost[] | "loading" | "error" | null;

function isSearchIndex(data: unknown): data is SearchPost[] {
  return Array.isArray(data) && data.every((post) =>
    typeof post?.slug === "string" &&
    typeof post.title === "string" &&
    typeof post.description === "string" &&
    Array.isArray(post.tags) &&
    post.tags.every((tag: unknown) => typeof tag === "string")
  );
}

const translations = {
  en: {
    placeholder: "What are you looking for?",
    loading: "Loading articles…",
    error: "Couldn’t load the articles.",
    retry: "Try again",
    empty: "No articles match your search.",
    hint: "Try a different keyword or browse the homepage.",
    navigate: "Navigate",
    select: "Select",
    close: "Close",
  },
  fr: {
    placeholder: "Que recherchez-vous ?",
    loading: "Chargement des articles…",
    error: "Impossible de charger les articles.",
    retry: "Réessayer",
    empty: "Aucun article ne correspond.",
    hint: "Essayez un autre mot-clé ou parcourez la page d'accueil.",
    navigate: "Naviguer",
    select: "Sélectionner",
    close: "Fermer",
  },
};

export function SearchCommand({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState<SearchIndex>(null);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const listId = useId();
  const router = useRouter();
  const strings = translations[locale];
  const title = t(locale, "search.title");

  // Keep the index across opens and page navigations within this locale's layout.
  const loadIndex = useCallback(async () => {
    setIndex("loading");
    try {
      const response = await fetch(`/search-index/${locale}`, {
        signal: AbortSignal.timeout?.(15000),
      });
      if (!response.ok) throw new Error("Search index unavailable");
      const data: unknown = await response.json();
      if (!isSearchIndex(data)) throw new Error("Invalid search index");
      setIndex(data);
    } catch {
      setIndex("error");
    }
  }, [locale]);

  const handleOpen = useCallback(() => {
    setOpen(true);
    setQuery("");
    setSelectedIndex(0);
    if (index === null || index === "error") void loadIndex();
  }, [index, loadIndex]);

  const handleClose = useCallback(() => {
    dialogRef.current?.close();
    setOpen(false);
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (e.repeat) return;
        if (open) handleClose();
        else handleOpen();
      }
    };
    document.addEventListener("keydown", down);
    const trigger = document.querySelector("[data-search-trigger]");
    trigger?.addEventListener("click", handleOpen);
    return () => {
      document.removeEventListener("keydown", down);
      trigger?.removeEventListener("click", handleOpen);
    };
  }, [open, handleOpen, handleClose]);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    inputRef.current?.focus();
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  const posts = Array.isArray(index) ? index : [];
  const filtered = q
    ? posts.filter((post) =>
        post.title.toLowerCase().includes(q) ||
        post.description.toLowerCase().includes(q) ||
        post.tags.some((tag) => tag.toLowerCase().includes(q))
      )
    : posts;
  const activeId = filtered[selectedIndex] ? `${listId}-${selectedIndex}` : undefined;

  useEffect(() => {
    if (open && activeId) {
      document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
    }
  }, [open, activeId, query]);

  const handleSelect = (slug: string) => {
    handleClose();
    router.push(localePath(locale, `/posts/${slug}`));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || !filtered.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter" && filtered[selectedIndex]) {
      e.preventDefault();
      handleSelect(filtered[selectedIndex].slug);
    }
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      lang={locale}
      aria-label={title}
      onCancel={handleClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl bg-background text-foreground p-0 shadow-2xl shadow-foreground/8 ring-1 ring-border backdrop:bg-foreground/8 backdrop:backdrop-blur-md"
    >
      <div>
        <div className="flex items-center gap-3 px-5 h-14 border-b border-border/60">
          <Search className="w-[18px] h-[18px] text-muted-foreground/70 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label={title}
            aria-autocomplete="list"
            aria-expanded={filtered.length > 0}
            aria-controls={listId}
            aria-activedescendant={activeId}
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={strings.placeholder}
            className="flex-1 min-w-0 bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
          />
          <button
            type="button"
            aria-label={strings.close}
            onClick={handleClose}
            className="shrink-0 p-1 rounded-md text-muted-foreground/50 hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div role="status" className="text-center text-sm text-muted-foreground">
          {index === "loading" && <p className="px-5 py-10">{strings.loading}</p>}
          {index === "error" && (
            <div className="px-5 py-10">
              <p>{strings.error}</p>
              <button
                type="button"
                className="mt-2 cursor-pointer text-foreground underline"
                onClick={() => {
                  inputRef.current?.focus();
                  void loadIndex();
                }}
              >
                {strings.retry}
              </button>
            </div>
          )}
          {Array.isArray(index) && (filtered.length ? (
            <span className="sr-only">{t(locale, "search.group")} {filtered.length}</span>
          ) : (
            <div className="px-5 py-10">
              <p>{strings.empty}</p>
              <p className="text-muted-foreground/50 text-xs mt-1">{strings.hint}</p>
            </div>
          ))}
        </div>
        <div
          id={listId}
          role="listbox"
          aria-label={t(locale, "search.group")}
          hidden={!filtered.length}
          className="max-h-[48vh] overflow-y-auto py-1.5"
        >
          {filtered.map((post, i) => (
            <div
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === selectedIndex}
              key={post.slug}
              onClick={() => handleSelect(post.slug)}
              onMouseMove={() => setSelectedIndex(i)}
              className={`w-full text-left px-5 py-3.5 flex items-center gap-3 transition-colors duration-100 cursor-pointer ${
                i === selectedIndex ? "bg-primary/[0.07]" : ""
              }`}
            >
              <div className="flex-1 min-w-0">
                <div className="font-serif font-semibold text-[15px] text-foreground leading-snug truncate">
                  {post.title}
                </div>
                <div className="text-[13px] text-muted-foreground mt-0.5 truncate">
                  {post.description}
                </div>
              </div>
              <ArrowRight
                className={`w-3.5 h-3.5 shrink-0 transition-all duration-150 ${
                  i === selectedIndex ? "text-primary opacity-100" : "opacity-0"
                }`}
              />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-3 px-5 py-2.5 border-t border-border/40 text-[11px] text-muted-foreground/50">
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-px rounded bg-muted/60 font-mono text-[10px]">
              &uarr;&darr;
            </kbd>
            {strings.navigate}
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-px rounded bg-muted/60 font-mono text-[10px]">
              &crarr;
            </kbd>
            {strings.select}
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1 py-px rounded bg-muted/60 font-mono text-[10px]">
              esc
            </kbd>
            {strings.close}
          </span>
        </div>
      </div>
    </dialog>
  );
}
