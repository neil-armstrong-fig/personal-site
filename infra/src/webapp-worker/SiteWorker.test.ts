import {expect, it, vi} from "vitest";

import siteWorker from "./SiteWorker";

const origin = "https://neilarmstrong.dev";
const missing = "/nested/missing.txt";

async function assetResponse(request: Request): Promise<Response> {
  const pathname = new URL(request.url).pathname;
  const headers = {"Content-Type": "text/html; charset=utf-8", Vary: "Accept-Encoding"};
  if (pathname === "/index.md") {
    if (request.headers.get("If-None-Match") === '"markdown"') {
      return new Response(null, {status: 304, headers: {ETag: '"markdown"'}});
    }
    return new Response(request.method === "HEAD" ? null : "# Homepage", {headers: {ETag: '"markdown"'}});
  }
  if (pathname === missing) return new Response(null, {status: 404});
  if (pathname === "/404") return new Response("<h1>Missing</h1>", {headers});
  return new Response("<h1>Homepage</h1>", {headers});
}

it.each([
  ["text/markdown", "text/markdown", 200],
  ["text/html", "text/html", 200],
  ["*/*", "text/html", 200],
  ["text/*", "text/html", 200],
  ["", "text/html", 200],
  ['text/html;q=0.2, TEXT/MARKDOWN;CHARSET="UTF-8"', "text/markdown", 200],
  ["text/markdown;q=0.2, text/html;q=0.8", "text/html", 200],
  ["text/markdown;q=0, */*;q=0.9", "text/html", 200],
  ["text/html;q=0, text/*;q=0.9", null, 406],
  ["text/html;q=0, text/markdown", "text/markdown", 200],
  ["text/html;q=0, text/markdown;charset=latin1", null, 406],
  ['text/markdown;profile="a,b;c", text/html', "text/html", 200],
  ["application/json", null, 406],
])("negotiates homepage Accept %s", async (accept, type, status) => {
  const response = await siteWorker.fetch(new Request(origin, {headers: {Accept: accept}}), {
    ASSETS: {fetch: vi.fn(assetResponse)},
  });
  expect(response.status).toBe(status);
  expect(response.headers.get("Content-Type")?.split(";")[0] ?? null).toBe(type);
  expect(response.headers.get("Vary")).toMatch(/\bAccept\b/);
  if (type === "text/html") expect(response.headers.get("Vary")).toBe("Accept-Encoding, Accept");
  if (type === "text/markdown") expect(await response.text()).toBe("# Homepage");
});

it("keeps the missing path's status and offers a Markdown recovery link", async () => {
  const response = await siteWorker.fetch(new Request(origin + missing, {headers: {Accept: "text/markdown"}}), {
    ASSETS: {fetch: vi.fn(assetResponse)},
  });
  expect(response.status).toBe(404);
  expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
  expect(response.headers.get("Vary")).toBe("Accept");
  expect(await response.text()).toMatch(/^# Page not found\n\n.{20,}\]\(\/llms\.txt\)/);
});

it("preserves the custom HTML 404 and returns an empty 404 when both types are excluded", async () => {
  const environment = {ASSETS: {fetch: vi.fn(assetResponse)}};
  const html = await siteWorker.fetch(new Request(origin + missing), environment);
  const empty = await siteWorker.fetch(
    new Request(origin + missing, {headers: {Accept: "text/html;q=0, text/markdown;q=0"}}),
    environment,
  );
  expect(html.status).toBe(404);
  expect(await html.text()).toBe("<h1>Missing</h1>");
  expect(html.headers.get("Vary")).toBe("Accept-Encoding, Accept");
  expect(empty.status).toBe(404);
  expect(await empty.text()).toBe("");
});

it.each([
  ["/", 200],
  [missing, 404],
])("returns matching Markdown headers without a HEAD body for %s", async (path, status) => {
  const response = await siteWorker.fetch(
    new Request(origin + path, {method: "HEAD", headers: {Accept: "text/markdown"}}),
    {
      ASSETS: {fetch: vi.fn(assetResponse)},
    },
  );
  expect(response.status).toBe(status);
  expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
  expect(await response.text()).toBe("");
});

it("retains the selected asset validator and Vary on a conditional request", async () => {
  const response = await siteWorker.fetch(
    new Request(origin, {headers: {Accept: "text/markdown", "If-None-Match": '"markdown"'}}),
    {ASSETS: {fetch: vi.fn(assetResponse)}},
  );
  expect(response.status).toBe(304);
  expect(response.headers.get("ETag")).toBe('"markdown"');
  expect(response.headers.get("Vary")).toBe("Accept");
});

it("leaves existing non-homepage asset responses alone", async () => {
  const asset = new Response("User-agent: *", {headers: {"Content-Type": "text/plain"}});
  const response = await siteWorker.fetch(new Request(origin + "/robots.txt", {headers: {Accept: "text/markdown"}}), {
    ASSETS: {fetch: vi.fn().mockResolvedValue(asset)},
  });
  expect(response).toBe(asset);
});
