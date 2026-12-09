import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";

// Bundles src/ into dist/index.js. The pause stands in for a real compiler on a bigger package.
const files = await readdir("src");
const code = await Promise.all(files.map((file) => readFile(`src/${file}`, "utf8")));
await new Promise((resolve) => setTimeout(resolve, 1000));
await mkdir("dist", { recursive: true });
await writeFile("dist/index.js", code.join("\n"));
console.log(`built ${files.length} file(s) into dist/index.js`);
