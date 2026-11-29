import {expect, it} from "vitest";

import {preparePreviewHtml} from "./PreparePreviewHtml";

it("keeps navigation and built assets under the Pages project path", () => {
  const html = '<a href="/">Home</a><a href="/software/#blog">Blog</a><script src="/_astro/app.js"></script>';

  expect(preparePreviewHtml(html, "/site-fork")).toBe(
    '<a href="/site-fork/">Home</a><a href="/site-fork/software/#blog">Blog</a><script src="/site-fork/_astro/app.js"></script>',
  );
});

it("rewrites responsive imagery, deferred video posters and map data URLs", () => {
  const html =
    '<img srcset="/small.webp 1x, /large.webp 2x"><video data-poster="/poster.webp" poster="/fallback.webp"></video>' +
    '<section data-routes-url="/cycling/a/routes.json"></section>';

  expect(preparePreviewHtml(html, "/site")).toBe(
    '<img srcset="/site/small.webp 1x, /site/large.webp 2x"><video data-poster="/site/poster.webp" poster="/site/fallback.webp"></video>' +
      '<section data-routes-url="/site/cycling/a/routes.json"></section>',
  );
});

it("leaves absolute, protocol-relative and in-page references intact", () => {
  const html =
    '<link rel="canonical" href="https://neilarmstrong.dev/"><img src="//cdn.example/image.png">' +
    '<a href="#section">Go</a><a href="mailto:person@example.com">Email</a>';

  expect(preparePreviewHtml(html, "/site")).toBe(html);
});

it("prefixes Astro's redirect while keeping the production canonical and adding noindex", () => {
  const html =
    '<head><meta http-equiv="refresh" content="0;url=/software/#blog"><link rel="canonical" href="https://neilarmstrong.dev/software/#blog"></head>';

  const preview = preparePreviewHtml(html, "/site");

  expect(preview).toContain('content="0;url=/site/software/#blog"');
  expect(preview).toContain('href="https://neilarmstrong.dev/software/#blog"');
  expect(preview).toContain('<meta name="robots" content="noindex">');
});

it("supports root deployments and preserves existing noindex directives", () => {
  const html = '<head><meta name="robots" content="noindex, nofollow"></head><a href="/about/">About</a>';

  expect(preparePreviewHtml(html, "")).toBe(html);
});
