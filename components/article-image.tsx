import type { ComponentPropsWithoutRef } from "react";

export interface ArticleImageAsset {
  width: number;
  height: number;
  srcSet: string;
}

type Props = ComponentPropsWithoutRef<"img"> & {
  asset?: ArticleImageAsset;
};

// The browser chooses one static WebP. The original remains available to
// browsers without WebP support, and to local builds without a manifest.
export function ArticleImage({ asset, sizes, alt, ...props }: Props) {
  return (
    <picture className="contents">
      {asset && (
        <source
          type="image/webp"
          srcSet={asset.srcSet}
          sizes={sizes ?? "(min-width: 672px) 624px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"}
        />
      )}
      <img
        loading="lazy"
        decoding="async"
        width={asset?.width}
        height={asset?.height}
        alt={alt ?? ""}
        {...props}
      />
    </picture>
  );
}
