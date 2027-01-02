import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import { ArticleImage, type ArticleImageAsset } from "./article-image";
import { ImageGrid } from "./image-grid";

// Only send the relevant image data across the client boundary for galleries.
const assets: Record<string, ArticleImageAsset> = JSON.parse(process.env.ARTICLE_IMAGES || "{}");

const components = {
  img: (props: React.ComponentPropsWithoutRef<"img">) => (
    <ArticleImage {...props} asset={typeof props.src === "string" ? assets[props.src] : undefined} />
  ),
  ImageGrid: ({ images, cols }: { images: string[]; cols?: 2 | 3 }) => (
    <ImageGrid images={images} cols={cols} assets={images.map((src) => assets[src])} />
  ),
  a: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
    if (props.className?.includes("anchor")) {
      return <span {...props} />;
    }
    const href = props.href || "";
    if (href.startsWith("http")) {
      return <a {...props} target="_blank" rel="noopener noreferrer" />;
    }
    return <a {...props} href={href} />;
  },
  table: (props: React.HTMLAttributes<HTMLTableElement>) => (
    <div className="table-wrapper">
      <table {...props} />
    </div>
  ),
};

interface MDXContentProps {
  source: string;
}

export function MDXContent({ source }: MDXContentProps) {
  return (
    <div className="prose-debrief">
      <MDXRemote
        source={source}
        components={components}
        options={{
          mdxOptions: {
            remarkPlugins: [remarkGfm],
            rehypePlugins: [rehypeSlug, rehypeAutolinkHeadings],
          },
          blockJS: false,
        }}
      />
    </div>
  );
}
