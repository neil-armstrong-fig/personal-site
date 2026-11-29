import alchemy from "alchemy";
import {CloudflareStateStore} from "alchemy/state";

import {buildWebappWorker} from "@src/webapp-worker/BuildWebappWorker";

const required = ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID", "ALCHEMY_PASSWORD", "ALCHEMY_STATE_TOKEN"] as const;
const missing = required.filter(name => !process.env[name]?.trim());
if (missing.length > 0) throw new Error(`Missing deployment environment: ${missing.join(", ")}`);

const app = await alchemy("personal-site", {
  password: process.env["ALCHEMY_PASSWORD"],
  noTrack: true,
  stateStore: scope => new CloudflareStateStore(scope, {scriptName: "personal-site-alchemy-state"}),
});

await buildWebappWorker();
await app.finalize();
