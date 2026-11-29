import {spawn} from "node:child_process";
import {once} from "node:events";

import {checkSite} from "@src/verification/site/CheckSite";

const worker = spawn("pnpm", ["run", "preview", "--ip", "127.0.0.1", "--port", "0", "--inspector-port", "0"], {
  detached: true,
  env: {...process.env, WRANGLER_SEND_METRICS: "false"},
  stdio: ["ignore", "pipe", "pipe"],
});
const closed = once(worker, "close");

try {
  const origin = await new Promise<string>((resolve, reject) => {
    let output = "";
    const timer = setTimeout(() => reject(new Error(`Wrangler did not start.\n${output}`)), 30_000);
    const onData = (chunk: Buffer): void => {
      output += chunk.toString();
      const readyUrl = /Ready on (http:\/\/127\.0\.0\.1:\d+)/.exec(output)?.[1];
      if (readyUrl) {
        clearTimeout(timer);
        resolve(readyUrl);
      }
    };
    worker.stdout.on("data", onData);
    worker.stderr.on("data", onData);
    worker.once("close", code => {
      clearTimeout(timer);
      reject(new Error(`Wrangler exited with code ${code}.\n${output}`));
    });
    worker.once("error", error => {
      clearTimeout(timer);
      reject(error);
    });
  });
  await checkSite(origin);
} finally {
  if (worker.pid && worker.exitCode === null && worker.signalCode === null) process.kill(-worker.pid, "SIGTERM");
  await closed;
}
