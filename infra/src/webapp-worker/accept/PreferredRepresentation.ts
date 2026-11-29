const mediaTypes = ["text/html", "text/markdown"] as const;
type MediaType = (typeof mediaTypes)[number];
const [htmlType, markdownType] = mediaTypes;

interface MediaRange {
  type: string;
  quality: number;
  charset?: string;
  position: number;
}

interface Match {
  range: MediaRange;
  specificity: number;
}

export function preferredRepresentation(accept: string | null): MediaType | undefined {
  if (!accept?.trim()) return htmlType;

  const ranges = (accept.match(/(?:[^",]|"(?:[^"\\]|\\.)*")+/g) ?? []).flatMap(parseRange);
  const html = bestMatch(htmlType, ranges);
  const markdown = bestMatch(markdownType, ranges);

  // A wildcard alone never opts a client into Markdown.
  if (markdown?.range.type === markdownType && markdown.range.quality > 0) {
    if (!html || comparePreference(markdown, html) > 0) return markdownType;
  }
  if (html && html.range.quality > 0) return htmlType;
  return undefined;
}

function parseRange(value: string, position: number): MediaRange[] {
  const [type, ...parameters] = (value.match(/(?:[^";]|"(?:[^"\\]|\\.)*")+/g) ?? []).map(part => part.trim());
  if (!type) return [];

  const range: MediaRange = {type: type.toLowerCase(), quality: 1, position};
  for (const parameter of parameters) {
    if (!parameter) continue;
    const match = /^(q|charset)=(.*)$/i.exec(parameter);
    if (!match) return [];

    const [, name, content = ""] = match;
    if (name?.toLowerCase() === "q") {
      if (!/^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(content)) return [];
      range.quality = Number(content);
    } else {
      range.charset = content
        .replace(/^"(.*)"$/, "$1")
        .replace(/\\(.)/g, "$1")
        .toLowerCase();
    }
  }
  return [range];
}

function bestMatch(type: MediaType, ranges: readonly MediaRange[]): Match | undefined {
  let best: Match | undefined;
  for (const range of ranges) {
    if (range.charset !== undefined && range.charset !== "utf-8") continue;
    const typeSpecificity = matchType(type, range.type);
    if (typeSpecificity === undefined) continue;

    const match = {range, specificity: typeSpecificity + Number(range.charset !== undefined)};
    if (!best || match.specificity > best.specificity) best = match;
  }
  return best;
}

function matchType(type: MediaType, range: string): number | undefined {
  if (range === type) return 4;
  if (range === "text/*") return 2;
  if (range === "*/*") return 0;
  return undefined;
}

function comparePreference(first: Match, second: Match): number {
  return (
    first.range.quality - second.range.quality ||
    first.specificity - second.specificity ||
    second.range.position - first.range.position
  );
}
