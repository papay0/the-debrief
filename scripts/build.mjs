import { execFileSync } from "node:child_process";
import { copyFile, cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pageViewMode } from "./analytics.mjs";

const mode = await pageViewMode(process.env);
console.log("Optional custom page views", mode);

function build(reader) {
  execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
    stdio: "inherit",
    env: {
      ...process.env,
      READER_BUILD: reader ? "1" : "0",
      NEXT_PUBLIC_SKIP_CUSTOM_VIEWS: mode.startsWith("off-") ? "1" : "0",
    },
  });
}

const destination = "public/edition";
// Both directories are generated. Never re-export a previous edition.
for (const path of [destination, "public/article-images"]) {
  await rm(path, { recursive: true, force: true });
}
await import("./build-images.mjs");
build(true);

// Native links load HTML directly. Do not ship the additional App Router
// flight files, the export's copy of public/, or a second copy of the images.
await cp("out/_next/static", join(destination, "_next/static"), { recursive: true });
await mkdir(join(destination, "search-index"), { recursive: true });
let count = 0;
for (const locale of ["en", "fr"]) {
  const paths = await readdir(join("out", locale), { recursive: true });
  for (const path of [locale + ".html", ...paths.filter(p => p.endsWith(".html")).map(p => join(locale, p))]) {
    const html = await readFile(join("out", path), "utf8");
    const target = join(destination, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, html.replace('<html lang="en"', '<html lang="' + locale + '"'));
    count++;
  }
  await copyFile(join("out/search-index", locale), join(destination, "search-index", locale + ".json"));
}
console.log("Prepared", count, "reader HTML files for static delivery");
build(false);
