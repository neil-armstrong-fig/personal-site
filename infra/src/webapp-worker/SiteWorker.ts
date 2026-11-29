import {preferredRepresentation} from "@src/webapp-worker/accept/PreferredRepresentation";

interface AssetBinding {
  fetch(request: Request): Promise<Response>;
}

interface Environment {
  ASSETS: AssetBinding;
}

const markdownContentType = "text/markdown; charset=utf-8";
const notFoundMarkdown =
  "# Page not found\n\nThis page may have moved, or the address may be mistyped. See the [site index](/llms.txt) to find another page.\n";

export default {
  async fetch(request: Request, {ASSETS}: Environment): Promise<Response> {
    if (request.method !== "GET" && request.method !== "HEAD") return ASSETS.fetch(request);
    if (new URL(request.url).pathname === "/") return serveHomepage(request, ASSETS);

    const response = await ASSETS.fetch(request);
    if (response.status === 404) return serveNotFound(request, ASSETS);
    return response;
  },
};

async function serveHomepage(request: Request, assets: AssetBinding): Promise<Response> {
  const representation = preferredRepresentation(request.headers.get("Accept"));
  if (!representation) return varyByAccept(new Response(null, {status: 406}));
  if (representation === "text/html") return varyByAccept(await assets.fetch(request));

  const assetRequest = new Request(new URL("/index.md", request.url), request);
  assetRequest.headers.delete("Range");
  assetRequest.headers.delete("If-Range");
  const markdown = await assets.fetch(assetRequest);
  if (markdown.status === 404) return varyByAccept(new Response(null, {status: 500}));
  const response = varyByAccept(markdown);
  if (response.ok || response.status === 304) response.headers.set("Content-Type", markdownContentType);
  return response;
}

async function serveNotFound(request: Request, assets: AssetBinding): Promise<Response> {
  const representation = preferredRepresentation(request.headers.get("Accept"));
  if (representation === "text/html") {
    const page = await assets.fetch(new Request(new URL("/404", request.url), {method: request.method}));
    const headers = new Headers(page.headers);
    headers.delete("ETag");
    headers.delete("Last-Modified");
    return varyByAccept(new Response(page.body, {status: 404, headers}));
  }
  if (!representation) return varyByAccept(new Response(null, {status: 404}));

  let body: string | null = notFoundMarkdown;
  if (request.method === "HEAD") body = null;
  return varyByAccept(
    new Response(body, {status: 404, headers: {"Content-Type": markdownContentType, "X-Robots-Tag": "noindex"}}),
  );
}

function varyByAccept(response: Response): Response {
  const result = new Response(response.body, response);
  const vary =
    result.headers
      .get("Vary")
      ?.split(",")
      .map(name => name.trim().toLowerCase()) ?? [];
  if (!vary.includes("accept") && !vary.includes("*")) result.headers.append("Vary", "Accept");
  result.headers.set("Cloudflare-CDN-Cache-Control", "no-store");
  return result;
}
