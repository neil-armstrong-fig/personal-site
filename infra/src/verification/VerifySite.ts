import {checkSite} from "@src/verification/site/CheckSite";

const origin = process.argv[2];
if (!origin) throw new Error("Provide the site origin as the first argument.");
await checkSite(new URL(origin).origin);
