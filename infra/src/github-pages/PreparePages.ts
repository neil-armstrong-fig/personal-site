import {cp, readFile, readdir, rm, writeFile} from "node:fs/promises";
import {basename, dirname, join, resolve} from "node:path";

import {preparePreviewHtml} from "./markup/PreparePreviewHtml.ts";
import {preparePreviewStylesheet} from "./stylesheet/PreparePreviewStylesheet.ts";

const basePath = process.env["PAGES_BASE_PATH"] ?? "";
if (!/^(?:\/[\w.-]+)?$/.test(basePath)) {
  throw new Error("PAGES_BASE_PATH must be empty or a single GitHub Pages repository path.");
}

const build = resolve(import.meta.dirname, "../../../webapp/dist");
const preview = resolve(import.meta.dirname, "../../dist/pages");
const edgeConfiguration = new Set(["_headers", "_redirects"]);

await rm(preview, {recursive: true, force: true});
await cp(build, preview, {
  recursive: true,
  filter: source => dirname(source) !== build || !edgeConfiguration.has(basename(source)),
});

for (const entry of await readdir(preview, {recursive: true, withFileTypes: true})) {
  if (!entry.isFile() || !/\.(?:html|css)$/.test(entry.name)) continue;
  const file = join(entry.parentPath, entry.name);
  const original = await readFile(file, "utf8");
  if (entry.name.endsWith(".html")) {
    await writeFile(file, preparePreviewHtml(original, basePath));
  } else {
    await writeFile(file, preparePreviewStylesheet(original, basePath));
  }
}
