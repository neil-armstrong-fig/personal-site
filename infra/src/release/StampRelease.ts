import {execFileSync} from "node:child_process";
import {writeFile} from "node:fs/promises";

const commit = execFileSync("git", ["rev-parse", "HEAD"], {encoding: "utf8"}).trim();
await writeFile(new URL("../../../webapp/dist/release.json", import.meta.url), `${JSON.stringify({commit})}\n`);
