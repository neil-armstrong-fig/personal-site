import {Scope} from "alchemy";
import * as cloudflare from "alchemy/cloudflare";
import {expect, it, vi} from "vitest";

import {buildWebappWorker} from "./BuildWebappWorker";

vi.mock("alchemy/cloudflare", async importOriginal => ({
  ...(await importOriginal<typeof cloudflare>()),
  Worker: vi.fn(),
}));

it("deploys the tested static build and invokes the Worker first on the homepage", async () => {
  const scope = new Scope({scopeName: "test", stage: "test", phase: "up", parent: null, noTrack: true});
  vi.mocked(cloudflare.Worker, {partial: true}).mockResolvedValue({name: "personal-site-webapp"});

  await scope.run(buildWebappWorker);

  expect(cloudflare.Worker).toHaveBeenCalledExactlyOnceWith(
    "webapp",
    expect.objectContaining({
      name: "personal-site-webapp",
      entrypoint: expect.stringMatching(/\/infra\/src\/webapp-worker\/SiteWorker\.ts$/),
      compatibilityFlags: ["assets_navigation_has_no_effect"],
      url: false,
      previewSubdomains: false,
      assets: {run_worker_first: ["/"], html_handling: "auto-trailing-slash", not_found_handling: "none"},
      bindings: {ASSETS: {type: "assets", path: expect.stringMatching(/\/webapp\/dist$/)}},
    }),
  );
  expect(vi.mocked(cloudflare.Worker).mock.lastCall?.[1]).not.toHaveProperty("domains");
});
