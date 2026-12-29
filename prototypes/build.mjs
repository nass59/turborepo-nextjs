// Each prototype becomes one html, one js and one css file that open with a double click, no server needed.
import { copyFile, mkdir, readdir } from "node:fs/promises";
import { build } from "esbuild";

const names = (await readdir("src")).filter((name) => /^\d-/.test(name));

await mkdir("dist", { recursive: true });
await build({
	entryPoints: names.map((name) => ({ in: `src/${name}/main.js`, out: name })),
	bundle: true,
	minify: true,
	format: "iife",
	target: "es2022",
	loader: { ".woff2": "dataurl" },
	outdir: "dist",
});
await Promise.all(names.map((name) => copyFile(`src/${name}/index.html`, `dist/${name}.html`)));
console.log(names.map((name) => `dist/${name}.html`).join("\n"));
