import {resolve} from "node:path";

import {Assets, Worker} from "alchemy/cloudflare";
import config from "#wrangler" with {type: "json"};

export async function buildWebappWorker(): ReturnType<typeof Worker> {
  const infraDirectory = resolve(import.meta.dirname, "../..");
  const {directory, binding, ...assets} = config.assets;
  if (assets.html_handling !== "auto-trailing-slash" || assets.not_found_handling !== "none") {
    throw new Error("The site requires canonical directory URLs and Worker handling of missing assets.");
  }
  return Worker("webapp", {
    name: config.name,
    entrypoint: resolve(infraDirectory, config.main),
    compatibilityDate: config.compatibility_date,
    compatibilityFlags: config.compatibility_flags,
    url: config.workers_dev,
    previewSubdomains: config.preview_urls,
    observability: config.observability,
    assets: {...assets, html_handling: assets.html_handling, not_found_handling: assets.not_found_handling},
    bindings: {[binding]: await Assets({path: resolve(infraDirectory, directory)})},
  });
}
