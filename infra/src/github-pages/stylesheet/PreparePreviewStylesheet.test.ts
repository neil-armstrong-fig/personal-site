import {expect, it} from "vitest";

import {preparePreviewStylesheet} from "./PreparePreviewStylesheet";

it("prefixes built font URLs while leaving relative and external assets intact", () => {
  const css =
    '@font-face{src:url(/_astro/font.woff2)}.a{background:url("/photo.jpg")}.b{background:url(icons.png)}' +
    ".c{background:url(//cdn.example/image.png)}";

  expect(preparePreviewStylesheet(css, "/site")).toBe(
    '@font-face{src:url(/site/_astro/font.woff2)}.a{background:url("/site/photo.jpg")}.b{background:url(icons.png)}' +
      ".c{background:url(//cdn.example/image.png)}",
  );
});
