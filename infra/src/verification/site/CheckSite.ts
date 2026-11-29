import {deepEqual, equal, match, ok} from "node:assert/strict";
import {readdir, readFile} from "node:fs/promises";
import {join, relative, sep} from "node:path";
import {fileURLToPath} from "node:url";

const build = new URL("../../../../webapp/dist/", import.meta.url);
const missingPath = "/__ora-404-probe-we2q24q5";
const productionOrigin = "https://neilarmstrong.dev";

interface RequestOptions {
  accept?: string;
  method?: "GET" | "HEAD";
  redirect?: RequestInit["redirect"];
}

export async function checkSite(origin: string): Promise<void> {
  await waitForRelease(origin, await readFile(new URL("release.json", build), "utf8"));

  // Alternate representations on the same URLs to catch shared cache pollution.
  for (const type of ["text/markdown", "text/html", "text/markdown", "text/html"]) {
    const home = await request(origin, "/", {accept: type});
    const missing = await request(origin, missingPath, {accept: type});
    checkNegotiated(home, 200, type);
    checkNegotiated(missing, 404, type);
    const homeBody = await home.text();
    const missingBody = await missing.text();
    if (type === "text/markdown") {
      match(homeBody, /^# Neil Armstrong\n\nI’m Neil Armstrong/);
      match(homeBody, /\[Contact\]\(https:\/\/neilarmstrong\.dev\/contact\/\)/);
      match(missingBody, /^# Page not found\n\n.{20,}\]\(\/llms\.txt\)/);
    } else {
      match(homeBody, /<!doctype html>/i);
      match(missingBody, /That page has wandered off route\./);
    }
  }

  for (const [route, status] of [
    ["/", 200],
    [missingPath, 404],
  ] as const) {
    const head = await request(origin, route, {accept: "text/markdown", method: "HEAD"});
    checkNegotiated(head, status, "text/markdown");
    equal(await head.text(), "");
  }
  const unacceptable = await request(origin, "/", {accept: "application/json"});
  equal(unacceptable.status, 406);
  equal(unacceptable.headers.get("Vary"), "Accept");
  checkNegotiated(await request(origin, "/", {accept: "text/markdown;q=0, */*;q=0.9"}), 200, "text/html");

  const files = (await readdir(build, {recursive: true, withFileTypes: true}))
    .filter(entry => entry.isFile() && /\.(?:html|md|json|txt|xml)$/.test(entry.name))
    .map(entry => relative(fileURLToPath(build), join(entry.parentPath, entry.name)).split(sep).join("/"));
  for (let index = 0; index < files.length; index += 8) {
    await Promise.all(files.slice(index, index + 8).map(file => checkBuiltRoute(origin, file)));
  }
  const icon = await request(origin, "/favicon.svg", {method: "HEAD"});
  equal(icon.status, 200);
  match(icon.headers.get("Content-Type") ?? "", /^image\/svg\+xml/);
  process.stdout.write(
    `Verified negotiation and ${files.length} built pages and machine-readable files at ${origin}.\n`,
  );

  if (origin === productionOrigin) await checkProductionHosts();
}

async function checkBuiltRoute(origin: string, file: string): Promise<void> {
  const route = `/${file.replace(/(^|\/)index\.html$/, "$1").replace(/^404\.html$/, "404")}`;
  const response = await request(origin, route, {redirect: "manual"});
  equal(response.status, 200, route);
  const type = response.headers.get("Content-Type") ?? "";
  const body = await response.text();
  ok(body.trim().length > 0, route);

  if (file.endsWith(".html")) match(type, /^text\/html/, route);
  if (file.endsWith(".txt")) match(type, /^text\/plain/, route);
  if (file.endsWith(".md")) match(type, /^text\/markdown; charset=utf-8$/i, route);
  if (file.endsWith(".xml")) {
    match(type, /^(?:application|text)\/xml/, route);
    match(body, /<(?:sitemapindex|urlset)\b/, route);
  }
  if (file.endsWith(".json")) {
    match(type, /^application\/json/, route);
    const data: unknown = JSON.parse(body);
    ok(data && typeof data === "object", route);
  }
  if (file === "index.html") {
    match(
      body,
      /"contactPoint":\{"@type":"ContactPoint","contactType":"professional enquiries","url":"https:\/\/neilarmstrong\.dev\/contact\/"\}/,
    );
  }
  if (file === "llms.txt") match(body, /^# Neil Armstrong\n[\s\S]*\n## When to use this site\n/);
  if (file === "blog/index.html") match(body, /\/software\/#blog/);
  if (file.startsWith("naver")) equal(body, await readFile(new URL(file, build), "utf8"));
}

async function waitForRelease(origin: string, release: string): Promise<void> {
  const expected: unknown = JSON.parse(release);
  const url = `/release.json?check=${encodeURIComponent(release.trim())}`;
  for (let attempt = 0; attempt < 10; attempt++) {
    const response = await request(origin, url);
    if (response.ok && (await response.text()).trim() === release.trim()) return;
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  const response = await request(origin, url);
  equal(response.status, 200, "release marker");
  deepEqual(await response.json(), expected, "deployed commit");
}

function checkNegotiated(response: Response, status: number, type: string): void {
  equal(response.status, status, response.url);
  const contentType = response.headers.get("Content-Type")?.toLowerCase() ?? "";
  if (type === "text/html") {
    // Workers Static Assets can omit the charset for HTML, whose head declares UTF-8.
    match(contentType, /^text\/html(?:;\s*charset=utf-8)?$/, response.url);
  } else {
    equal(contentType, `${type}; charset=utf-8`, response.url);
  }
  ok(response.headers.get("Vary")?.toLowerCase().split(/,\s*/).includes("accept"), response.url);
}

function request(origin: string, route: string, options: RequestOptions = {}): Promise<Response> {
  return fetch(new URL(route, origin), {
    method: options.method,
    redirect: options.redirect,
    headers: {Accept: options.accept ?? "*/*"},
    signal: AbortSignal.timeout(8000),
  });
}

async function checkProductionHosts(): Promise<void> {
  for (const origin of ["https://www.neilarmstrong.dev", "http://neilarmstrong.dev"]) {
    const response = await request(origin, "/about/?theme=dark", {redirect: "manual"});
    ok([301, 302, 307, 308].includes(response.status), origin);
    equal(response.headers.get("Location"), `${productionOrigin}/about/?theme=dark`);
  }
  const preflight = await fetch("https://contact.neilarmstrong.dev/", {
    method: "OPTIONS",
    headers: {Origin: productionOrigin, "Access-Control-Request-Method": "POST"},
    signal: AbortSignal.timeout(8000),
  });
  equal(preflight.status, 204);
  equal(preflight.headers.get("Access-Control-Allow-Origin"), productionOrigin);
  for (const host of ["janggi.neilarmstrong.dev", "gunsmith.neilarmstrong.dev"]) {
    const response = await request(`https://${host}`, "/", {method: "HEAD"});
    ok(response.ok, host);
  }
}
