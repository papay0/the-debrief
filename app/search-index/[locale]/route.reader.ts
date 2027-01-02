import { isValidLocale, locales } from "@/lib/i18n";
import { getAllPosts } from "@/lib/posts";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string }> },
) {
  const { locale } = await params;
  if (!isValidLocale(locale)) return new Response(null, { status: 404 });

  const index = getAllPosts(false, locale).map(({ slug, title, description, tags }) => ({
    slug,
    title,
    description,
    tags,
  }));
  return Response.json(index, {
    headers: {
      // The URL stays stable across deploys. Revalidate the browser copy on a new visit.
      "Cache-Control": "public, max-age=0, must-revalidate",
      "X-Robots-Tag": "noindex",
    },
  });
}
