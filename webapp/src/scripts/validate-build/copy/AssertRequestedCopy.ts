import {assertContains} from "@src/scripts/validate-build/html/AssertContains";

type ExpectedCopyByRoute = Record<string, readonly string[]>;

export function assertRequestedCopy(html: string, route: string): void {
  const expectedByRoute: ExpectedCopyByRoute = {
    "/": [
      "London / Belfast",
      "I’m Neil Armstrong, a software architect based in London",
      "Products and systems I’ve delivered",
      "Reinventing audio installation software",
      "Build it again, but better",
      "Projects built in the open",
      "Read Tokyo to Seoul",
      "Building something new, or changing something difficult?",
    ],
    "/about/": [
      "<h1>About Neil Armstrong</h1>",
      "I’m a software architect and developer based in London",
      "London / Belfast, United Kingdom",
      "cross-functional teams",
      "domain-specific languages",
      "New products, fast",
      "Legacy and migration",
      "Key facts",
      "How I work",
      "Frequently asked questions",
      "Did you work at Instil?",
      // Only the visible About paragraph emits an href. The Person JSON-LD names Instil on every page, so a name check
      // here would pass without the paragraph.
      'href="https://www.linkedin.com/company/instilhq"',
      '"@type":"FAQPage"',
    ],
    "/bc/": [">London / Belfast</p>"],
    "/contact/": ["I’m based in London and I’m open to relocation.", "I have the right to work in the UK and the EU."],
    "/cycling/": ["Pedals instead of pull requests"],
    "/software/": [
      "Software architecture and engineering",
      "I’m Neil Armstrong, a software architect and developer based in London",
      "What I have delivered",
      "Build it again, but better",
      "What sets me apart",
      "Make the idea real early",
      "Tests enable change",
      '"@type":"CollectionPage"',
    ],
  };

  for (const expected of expectedByRoute[route] ?? []) {
    assertContains(html, expected, route);
  }

  if (route === "/" && html.includes("Software with clear boundaries and lasting value")) {
    throw new Error(`${route} still contains the retired homepage heading.`);
  }

  if (route === "/" && html.includes("Got a system nobody dares touch?")) {
    throw new Error(`${route} still contains the legacy-only conversation heading.`);
  }

  if (route === "/software/build-it-again-better/" && html.includes('"@type":"SoftwareSourceCode"')) {
    throw new Error(`${route} must not claim SoftwareSourceCode structured data for professional work.`);
  }

  if (route === "/software/build-it-again-better/" && !html.includes('"@type":"Article"')) {
    throw new Error(`${route} must describe professional work as an Article.`);
  }
}
