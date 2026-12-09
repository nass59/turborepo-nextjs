import { checkExperiment } from "./check.ts";

// Run from an Experiment package: `node ../../packages/trace/src/check-cli.ts`.
const problems = await checkExperiment(process.cwd());

for (const problem of problems) {
	console.error(`✗ ${problem}`);
}

if (problems.length) {
	process.exit(1);
}

console.log("✓ check passed");
