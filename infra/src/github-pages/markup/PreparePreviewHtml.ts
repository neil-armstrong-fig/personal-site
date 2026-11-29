const startTag = /<[a-z][\w:-]*(?:"[^"]*"|'[^']*'|[^"'<>])*?>/gi;
const localUrlAttribute = /(\s(?:href|src|poster|data-poster|data-routes-url)=["'])\/(?!\/)/gi;
const srcsetAttribute = /(\ssrcset=)(["'])(.*?)\2/gi;
const refreshUrl = /(\scontent=["']\d+;\s*url=)\/(?!\/)/i;
const noindex = /<meta\s+name="robots"\s+content="[^"]*\bnoindex\b[^"]*"/i;

export function preparePreviewHtml(html: string, basePath: string): string {
  const withPaths = html.replace(startTag, tag => {
    let result = tag.replace(localUrlAttribute, `$1${basePath}/`);
    result = result.replace(
      srcsetAttribute,
      (_match, attribute: string, quote: string, candidates: string) =>
        `${attribute}${quote}${candidates.replace(/(^|,\s*)\/(?!\/)/g, `$1${basePath}/`)}${quote}`,
    );
    if (/^<meta\b/i.test(tag) && /\shttp-equiv=["']refresh["']/i.test(tag)) {
      result = result.replace(refreshUrl, `$1${basePath}/`);
    }
    return result;
  });

  if (noindex.test(withPaths)) return withPaths;
  return withPaths.replace("</head>", '<meta name="robots" content="noindex"></head>');
}
