// Generate only the variants used by published articles, once before next build.
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import matter from "gray-matter";
import sharp from "sharp";

const output = "public/article-images";
const manifest = {};
const posts = [];
for (const name of await readdir("content/posts", { recursive: true })) {
  if (!/\.mdx?$/i.test(name)) continue;
  const { data, content } = matter(await readFile(join("content/posts", name), "utf8"));
  if (!data.draft) posts.push(content);
}

// Inspect the files on disk instead of using paths from MDX as file names.
const articles = posts.join("\n");
const inline = articles.replace(/<ImageGrid\b[^>]*>/g, "");
await mkdir(output, { recursive: true });
let totalBytes = 0;
for (const entry of await readdir("public/images", { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(jpe?g|png)$/i.test(entry.name)) continue;
  const path = join(entry.parentPath, entry.name);
  const src = "/" + relative("public", path).split(sep).join("/");
  if (!articles.includes(src)) continue;

  const original = await readFile(path);
  const image = sharp(original);
  const metadata = await image.metadata();
  if (metadata.pages > 1) continue; // Preserve animations.
  const { width, height } = metadata.autoOrient;
  // The text column is 624px wide. Galleries have at least two columns
  // and display the original on demand in the lightbox.
  const targets = inline.includes(src) ? [640, 1248] : [320, 640];
  const variants = [];
  let previousWidth = 0;
  let bytes = 0;
  for (const target of targets) {
    const size = Math.min(target, width);
    if (size < previousWidth * 1.25) continue;
    const buffer = await image.clone().autoOrient()
      .resize({ width: size, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    // Bound the extra storage per original. Keep smaller sources unchanged.
    if (bytes + buffer.length > original.length / 2) break;
    const hash = createHash("sha256").update(buffer).digest("hex").slice(0, 20);
    const filename = `${hash}.webp`;
    await writeFile(join(output, filename), buffer);
    variants.push(`/article-images/${filename} ${size}w`);
    bytes += buffer.length;
    previousWidth = size;
  }
  if (variants.length) manifest[src] = { width, height, srcSet: variants.join(", ") };
  totalBytes += bytes;
}

await writeFile(join(output, "manifest.json"), JSON.stringify(manifest));
console.log(`Prepared responsive images for ${Object.keys(manifest).length} originals (${totalBytes} bytes)`);
