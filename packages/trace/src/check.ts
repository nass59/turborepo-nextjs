import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";
import {
	type Experiment,
	parseTrace,
	type Prerequisite,
	resolveSteps,
	type Shipped,
	type Step,
} from "./index.ts";
import { writingProblems } from "./writing.ts";

const FRAMEWORKS = ["next", "turbo", "ai"];
const INTRO_MAX = 240;

/**
 * Load an Experiment package: its definition, Reference Trace, Demo code, and the Tested On
 * versions its Reference Trace was recorded with.
 */
export async function loadExperiment(dir: string) {
	const experiment = await importExperiment(dir);
	const trace = parseTrace(
		JSON.parse(readFileSync(join(dir, "reference-trace.json"), "utf8")),
		experiment.vocabulary,
	);
	const code = readFileSync(join(dir, experiment.code), "utf8");

	return { experiment, trace, code, testedOn: trace.testedOn ?? {} };
}

async function importExperiment(dir: string): Promise<Experiment> {
	return (await import(pathToFileURL(join(dir, "experiment.ts")).href)).default;
}

/** The Analogy place of every other Experiment next to `dir`. */
async function otherPlaces(dir: string): Promise<{ slug: string; place: string }[]> {
	const root = dirname(dir);
	const slugs = readdirSync(root, { withFileTypes: true })
		.filter((d) => d.isDirectory() && d.name !== basename(dir))
		.filter((d) => existsSync(join(root, d.name, "experiment.ts")))
		.map((d) => d.name);

	return Promise.all(
		slugs.map(async (slug) => ({
			slug,
			place: (await importExperiment(join(root, slug))).analogy.place,
		})),
	);
}

/** The Experiment that already uses `place`, compared case-insensitively. O(n) in Experiments. */
export function placeTakenBy(
	place: string,
	others: { slug: string; place: string }[],
): string | undefined {
	const key = place.trim().toLowerCase();

	return others.find((other) => other.place.trim().toLowerCase() === key)?.slug;
}

/** The installed version of each framework the Experiment package depends on. */
export function testedOn(dir: string): Record<string, string> {
	const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
	const deps = { ...pkg.dependencies, ...pkg.devDependencies };
	const require = createRequire(join(dir, "package.json"));
	const versions: Record<string, string> = {};

	for (const name of FRAMEWORKS.filter((f) => f in deps)) {
		versions[name] = JSON.parse(
			readFileSync(require.resolve(`${name}/package.json`), "utf8"),
		).version;
	}

	if (Object.keys(versions).length === 0) {
		throw new Error(`Tested On is empty: depend on one of ${FRAMEWORKS.join(", ")}`);
	}

	return versions;
}

/** Every id more than one Step uses. O(n) in Steps. */
export function duplicateStepIds(steps: Pick<Step, "id">[]): string[] {
	const seen = new Set<string>();
	const repeated = new Set<string>();

	for (const { id } of steps) {
		(seen.has(id) ? repeated : seen).add(id);
	}

	return [...repeated];
}

/** Whether the Reference Trace was recorded with the framework versions installed now. */
export function testedOnProblems(
	recorded: Record<string, string> | undefined,
	installed: Record<string, string>,
): string[] {
	if (!recorded) {
		return ["Reference Trace has no Tested On: run `record` to re-record it"];
	}

	return Object.entries(installed)
		.filter(([name, version]) => recorded[name] !== version)
		.map(
			([name, version]) =>
				`Reference Trace was recorded with ${name}@${recorded[name] ?? "nothing"}, but ${name}@${version} is installed: run \`record\` again`,
		);
}

/** One hash of the Demo's files, by path and content, whatever order they come in. O(n log n) in files. */
export function hashFiles(files: { path: string; text: string }[]): string {
	const hash = createHash("sha256");

	for (const { path, text } of [...files].sort((a, b) => (a.path < b.path ? -1 : 1))) {
		hash.update(`${path}\0${text}\0`);
	}

	return hash.digest("hex").slice(0, 16);
}

/** The Demo's files and folders: the ones the Experiment lists, else the folder (or file) its code lives in. */
export function demoPaths(experiment: Pick<Experiment, "code" | "demo">): string[] {
	return experiment.demo ?? [normalize(experiment.code).split("/")[0] as string];
}

/**
 * The hash of every file of the Demo that git tracks or would track, so build output and
 * `node_modules` stay out. Any edit, even a comment, changes it: a Demo file can be a task input,
 * and some Traces record the task hashes.
 */
export function demoHash(dir: string, experiment: Pick<Experiment, "code" | "demo">): string {
	// -z: unquoted paths, so a non-ASCII file name is read rather than silently dropped.
	const paths = execFileSync(
		"git",
		["ls-files", "-z", "-co", "--exclude-standard", "--", ...demoPaths(experiment)],
		{ cwd: dir, encoding: "utf8" },
	)
		.split("\0")
		.filter((path) => path && existsSync(join(dir, path)));

	return hashFiles(paths.map((path) => ({ path, text: readFileSync(join(dir, path), "utf8") })));
}

/** Whether the Reference Trace was recorded from the Demo as it is now. */
export function demoHashProblems(recorded: string | undefined, current: string): string[] {
	if (recorded === current) {
		return [];
	}

	return [
		recorded
			? "The Demo changed since the Reference Trace was recorded: run `record` again and re-shoot the thumbnails"
			: "Reference Trace has no Demo hash: run `record` to re-record it",
	];
}

/**
 * What is wrong with a Source link, if anything. One that cannot be reached at all blocks only CI: the factory runs
 * the checks with no network, and CI runs them again on every pull request.
 */
export async function sourceProblems(url: string, ci: boolean): Promise<string[]> {
	try {
		const { status } = await fetch(url, {
			redirect: "follow",
			signal: AbortSignal.timeout(15_000),
		});

		return status === 200 ? [] : [`Source ${url} returned ${status}`];
	} catch (error) {
		const problem = `Source ${url} could not be reached: ${error instanceof Error ? error.message : String(error)}`;

		if (ci) {
			return [problem];
		}

		console.warn(`! ${problem}. CI checks it again`);

		return [];
	}
}

/** Shipped must be a real ISO date, so "New" (shipped in the last three months) can be worked out. */
export function shippedProblems(shipped: Shipped | undefined): string[] {
	const date = shipped?.date ?? "";
	const time = Date.parse(date);
	const valid =
		/^\d{4}-\d{2}-\d{2}$/.test(date) &&
		!Number.isNaN(time) &&
		new Date(time).toISOString().startsWith(date);

	return valid
		? []
		: [
				"Shipped needs the date the feature first reached the public, as YYYY-MM-DD, from its Sources",
			];
}

/** A Prerequisite may point to another Experiment: it must name one that exists, by slug. */
export function prerequisiteProblems(
	prerequisite: Prerequisite | undefined,
	slugs: string[],
): string[] {
	const slug = prerequisite?.experiment;

	return slug === undefined || slugs.includes(slug)
		? []
		: [`Prerequisite: no Experiment has the slug "${slug}"`];
}

// A wait with a literal duration anywhere in the call: `wait(600)`, `setTimeout(() => done(), 600)`,
// Go's `time.Sleep(600 * time.Millisecond)`, `wait(1_000)`, `wait(1e3)`. `wait(ms)` has no number, so a helper passes.
// ponytail: one line at a time, so a call wrapped over lines passes; scan whole calls if Demos wrap them.
const WAIT = /\b(setTimeout|wait|sleep)\(.*\b\d[\d_]*(?:e\d+)?\b/i;

const STAND_IN = /\/\/.*stands in for /;

/**
 * The lines of one Demo file that wait a fixed time without saying what they stand in for (CONTEXT.md:
 * Stand-in). The `// stands in for` comment ends the line, or sits in the comment block right above it
 * (only comments or blank lines in between). O(lines²) at worst; Demo files are a few dozen lines.
 */
export function unmarkedWaits(text: string): number[] {
	const lines = text.split("\n");

	return lines.flatMap((line, i) => {
		if (!WAIT.test(line) || STAND_IN.test(line)) {
			return [];
		}

		let j = i - 1;

		while (j >= 0 && (lines[j]?.trim() === "" || lines[j]?.trim().startsWith("//"))) {
			if (STAND_IN.test(lines[j] as string)) {
				return [];
			}

			j--;
		}

		return [i + 1];
	});
}

const SKIP = new Set(["node_modules", ".next", "dist", ".turbo"]);

/** Every code file of the Demo. */
function demoFiles(dir: string, experiment: Experiment): string[] {
	const walk = (path: string): string[] => {
		if (statSync(path).isDirectory()) {
			return readdirSync(path)
				.filter((name) => !SKIP.has(name))
				.flatMap((name) => walk(join(path, name)));
		}

		return /\.(m?[jt]sx?|go)$/.test(path) ? [path] : [];
	};

	return demoPaths(experiment).flatMap((path) => walk(join(dir, path)));
}

/** Every problem that should block an Experiment from merging. Empty means it passes. */
export async function checkExperiment(dir: string): Promise<string[]> {
	const problems: string[] = [];
	const { experiment, trace, code } = await loadExperiment(dir);

	try {
		resolveSteps(experiment.steps, trace, experiment.vocabulary, experiment.runStart);
	} catch (error) {
		problems.push(`Reference Trace: ${error instanceof Error ? error.message : String(error)}`);
	}

	problems.push(...testedOnProblems(trace.testedOn, testedOn(dir)));
	problems.push(...demoHashProblems(trace.demoHash, demoHash(dir, experiment)));

	// The homepage card and the Open Graph image (#254).
	for (const file of ["thumbnail.png", "thumbnail-dark.png"]) {
		if (!existsSync(join(dir, file))) {
			problems.push(`${file} is missing: run \`node scripts/thumbnails.ts <slug>\` in apps/web`);
		}
	}

	problems.push(...shippedProblems(experiment.shipped));

	for (const id of duplicateStepIds(experiment.steps)) {
		problems.push(`Steps: more than one Step has the id "${id}"`);
	}

	// ponytail: a character cap, so the intro stays readable at a glance; the Steps carry the detail.
	if (experiment.intro.length > INTRO_MAX) {
		problems.push(`Intro is ${experiment.intro.length} characters, keep it under ${INTRO_MAX}`);
	}

	problems.push(...writingProblems(experiment));

	const others = await otherPlaces(dir);
	const takenBy = placeTakenBy(experiment.analogy.place, others);

	if (takenBy) {
		problems.push(
			`Analogy: "${experiment.analogy.place}" is the place of both ${basename(dir)} and ${takenBy}, pick another`,
		);
	}

	for (const file of demoFiles(dir, experiment)) {
		for (const line of unmarkedWaits(readFileSync(file, "utf8"))) {
			problems.push(
				`${file.slice(dir.length + 1)}:${line} waits a fixed time: add \`// stands in for <the service>\``,
			);
		}
	}

	problems.push(
		...prerequisiteProblems(
			experiment.prerequisite,
			others.map((o) => o.slug),
		),
	);

	const lineCount = code.split("\n").length;
	experiment.steps.forEach((step, n) => {
		const outside = step.lines.filter((l) => l < 1 || l > lineCount);

		if (outside.length) {
			problems.push(`Step ${n + 1}: lines ${outside.join(", ")} are outside ${experiment.code}`);
		}
	});
	await Promise.all(
		[
			...experiment.sources,
			...experiment.steps.flatMap((s) => s.docs ?? []),
			...(experiment.takeaway
				? [experiment.takeaway.useWhen.source, experiment.takeaway.notWhen.source]
				: []),
		].map(async ({ url }) => {
			problems.push(...(await sourceProblems(url, Boolean(process.env.CI))));
		}),
	);
	console.log(
		`Tested On: ${Object.entries(trace.testedOn ?? {})
			.map(([n, v]) => `${n}@${v}`)
			.join(", ")}`,
	);

	return problems;
}
