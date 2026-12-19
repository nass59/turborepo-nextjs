import { mkdir, writeFile } from "node:fs/promises";
import escape from "escape-html";

// Builds the page, stamped with the Node.js and pnpm that ran the build.
// pnpm names itself in npm_config_user_agent, like "pnpm/10.18.0 npm/? node/v24.24.0 linux x64".
const pnpm = /pnpm\/(\S+)/.exec(process.env.npm_config_user_agent ?? "")?.[1] ?? "none";
const stamp = `built with node ${process.version} and pnpm ${pnpm}`;
await mkdir("dist", { recursive: true });
await writeFile("dist/index.html", `<p>${escape(stamp)}</p>\n`);
console.log(stamp);
