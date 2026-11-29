export function preparePreviewStylesheet(css: string, basePath: string): string {
  return css.replace(/(\burl\(\s*["']?)\/(?!\/)/gi, `$1${basePath}/`);
}
