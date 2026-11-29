import {expect, it} from "vitest";

import {sitemapSourcesOf} from "./SitemapSources";

it("dates the home page by the page and everything it lists", () => {
  expect(sitemapSourcesOf("/")).toEqual([
    "src/pages/index.astro",
    "src/pages/_components",
    "src/content/project/entries",
    "src/content/professional-case-study/entries",
    "src/content/blog/entries",
    "src/content/trip/entries",
  ]);
});

it("does not date the blog index, which is only a redirect to the software page", () => {
  expect(() => sitemapSourcesOf("/blog/")).toThrow("SitemapSources does not know");
});

it("dates a blog post by its route, the shared layout and card, and its own entry", () => {
  expect(sitemapSourcesOf("/blog/fuzzy-frontend/")).toEqual([
    "src/pages/blog/[slug].astro",
    "src/pages/blog/_components",
    "src/pages/_components/article-layout",
    "src/pages/_components/blog-post-card",
    "src/pages/_components/blog-post-date",
    "src/content/blog/entries/fuzzy-frontend",
  ]);
});

it("dates a standalone page by its own folder", () => {
  expect(sitemapSourcesOf("/about/")).toEqual(["src/pages/about"]);
  expect(sitemapSourcesOf("/contact/")).toEqual(["src/pages/contact"]);
  expect(sitemapSourcesOf("/privacy/")).toEqual(["src/pages/privacy"]);
});

it("dates the software index by the page, the section rail, the card rail and the entries it lists, blog posts included", () => {
  expect(sitemapSourcesOf("/software/")).toEqual([
    "src/pages/software/index.astro",
    "src/pages/software/_components",
    "src/pages/_components/section-nav",
    "src/pages/_components/card-rail",
    "src/pages/_components/blog-post-card",
    "src/pages/_components/blog-post-date",
    "src/pages/_components/software-archive-link",
    "src/content/project/entries",
    "src/content/professional-case-study/entries",
    "src/content/blog/entries",
  ]);
});

it("dates a software page by its route, the shared layout and whichever entry carries its slug", () => {
  expect(sitemapSourcesOf("/software/janggi/")).toEqual([
    "src/pages/software/[slug].astro",
    "src/pages/software/_components",
    "src/pages/_components/article-layout",
    "src/content/project/entries/janggi",
    "src/content/professional-case-study/entries/janggi",
  ]);
});

it.each([
  ["opinions", "src/pages/_components/blog-post-card", "src/content/blog/entries"],
  [
    "case-studies",
    "src/pages/software/_components/professional-case-study-card",
    "src/content/professional-case-study/entries",
  ],
  ["open-source", "src/pages/software/_components/project-card", "src/content/project/entries"],
])("dates the %s archive by its route, shared components, and collection", (archive, card, entries) => {
  const sources = sitemapSourcesOf(`/software/archive/${archive}/`);

  expect(sources).toContain(`src/pages/software/archive/${archive}/index.astro`);
  expect(sources).toContain("src/pages/software/archive/_components");
  expect(sources).toContain(card);
  expect(sources.filter(source => source.startsWith("src/content/"))).toEqual([entries]);
});

it("dates the cycling index by the page and the trips it lists", () => {
  expect(sitemapSourcesOf("/cycling/")).toEqual([
    "src/pages/cycling/index.astro",
    "src/pages/cycling/_components",
    "src/content/trip/entries",
  ]);
});

it("dates a trip by its route and its own entry", () => {
  expect(sitemapSourcesOf("/cycling/porto-to-faro/")).toEqual([
    "src/pages/cycling/[slug].astro",
    "src/pages/cycling/_components",
    "src/content/trip/entries/porto-to-faro",
  ]);
});

it("dates a chapter by the chapter route and the entry of the trip it belongs to", () => {
  expect(sitemapSourcesOf("/cycling/tokyo-to-seoul/into-seoul/")).toEqual([
    "src/pages/cycling/[slug]/[chapter].astro",
    "src/pages/cycling/_components",
    "src/content/trip/entries/tokyo-to-seoul",
  ]);
});

it("refuses a page it does not know how to date, rather than guess a date", () => {
  expect(() => sitemapSourcesOf("/shop/")).toThrow("/shop/");
  expect(() => sitemapSourcesOf("/cycling/a/b/c/")).toThrow("/cycling/a/b/c/");
  expect(() => sitemapSourcesOf("/software/archive/other/")).toThrow("/software/archive/other/");
});
