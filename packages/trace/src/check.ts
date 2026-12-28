import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join, normalize, relative } from "node:path";
import { pathToFileURL } from "node:url";
import {
	type AnyExperiment,
	type CodeComparison,
	type Experiment,
	type HandsOnExperiment,
	parseTrace,
	type Prerequisite,
	type Shipped,
	type Trace,
} from "./index.ts";
import { stepsLinks, stepsProblems } from "./steps-check.ts";
import { sharedWritingProblems } from "./writing.ts";

const FRAMEWORKS = ["next", "turbo", "ai"];
const INTRO_MAX = 240;

/** The folder of a package that holds a version not live yet: checked like the live one, listed nowhere. */
const PREVIEW = "preview";

type Loaded = { trace?: Trace; testedOn: Record<string, string> };
export type LoadedSteps = Loaded & { experiment: Experiment; trace: Trace; code: string };
export type LoadedHandsOn = Loaded & { experiment: HandsOnExperiment; code: CodeComparison };

/**
 * Load an Experiment from its folder: its definition, Reference Trace, Demo code, and the Tested On
 * versions its Reference Trace was recorded with. Throws if a file is missing, except the Reference
 * Trace of a Hands-on Experiment, which `check` asks for once the Experiment is live.
 */
export async function loadExperiment(dir: string): Promise<LoadedSteps | LoadedHandsOn> {
	const experiment = await importExperiment(dir);
	const read = (file: string) => readFileSync(join(dir, file), "utf8");
	const readTrace = () =>
		parseTrace(JSON.parse(read("reference-trace.json")), experiment.vocabulary);

	if (experiment.format === "hands-on") {
		const { before, after } = experiment.code;
		const trace = existsSync(join(dir, "reference-trace.json")) ? readTrace() : undefined;
		const code = { before: read(before), after: read(after) };

		return { experiment, trace, code, testedOn: trace?.testedOn ?? {} };
	}

	const trace = readTrace();

	return { experiment, trace, code: read(experiment.code), testedOn: trace.testedOn ?? {} };
}

/** Whether `dir`, a package or its preview folder, holds a version of an Experiment. A new one starts with only a preview. */
export const hasVersion = (dir: string) => existsSync(join(dir, "experiment.ts"));

/** The folder of the package's unlisted new version, or undefined if it has none. */
export function previewDir(dir: string): string | undefined {
	const preview = join(dir, PREVIEW);

	return hasVersion(preview) ? preview : undefined;
}

async function importExperiment(dir: string): Promise<AnyExperiment> {
	return (await import(pathToFileURL(join(dir, "experiment.ts")).href)).default;
}

/** Every other Experiment next to `dir`, with its Analogy's place if it has one. */
async function otherExperiments(dir: string): Promise<{ slug: string; place?: string }[]> {
	const root = dirname(dir);
	const slugs = readdirSync(root, { withFileTypes: true })
		.filter((d) => d.isDirectory() && d.name !== basename(dir))
		.filter((d) => existsSync(join(root, d.name, "experiment.ts")))
		.map((d) => d.name);

	return Promise.all(
		slugs.map(async (slug) => {
			const experiment = await importExperiment(join(root, slug));

			return {
				slug,
				place: experiment.format === "hands-on" ? undefined : experiment.analogy.place,
			};
		}),
	);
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

type DemoFiles = { code: string | CodeComparison; demo?: string[] };

/** The Demo's files and folders: the ones the Experiment lists, else the folder (or file) each code file lives in. */
export function demoPaths({ code, demo }: DemoFiles): string[] {
	const files = typeof code === "string" ? [code] : [code.before, code.after];
	const folders = files.map((file) => normalize(file).split("/")[0] as string);

	return demo ?? [...new Set(folders)];
}

/**
 * The hash of every file of the Demo that git tracks or would track, so build output and
 * `node_modules` stay out. Any edit, even a comment, changes it: a Demo file can be a task input,
 * and some Traces record the task hashes.
 */
export function demoHash(dir: string, experiment: DemoFiles): string {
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
function demoFiles(dir: string, experiment: DemoFiles): string[] {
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

/**
 * The quotes that don't name one line of the Demo: X-ray would show code that no longer runs, or could mean another
 * line. Compares whole lines, without their indentation. O(quotes × lines); a Demo has a few hundred lines.
 */
export function quoteProblems(
	quotes: Record<string, string> | undefined,
	files: { path: string; text: string }[],
): string[] {
	const lines = files.flatMap(({ path, text }) =>
		text.split("\n").map((line) => ({ path, text: line.trim() })),
	);

	return Object.entries(quotes ?? {}).flatMap(([name, quote]) => {
		const found = lines.filter((line) => line.text === quote);

		if (found.length === 1) {
			return [];
		}

		if (found.length === 0) {
			return [`Quote "${name}": no line of the Demo is \`${quote}\``];
		}

		const paths = [...new Set(found.map((line) => line.path))].join(", ");

		return [`Quote "${name}": ${found.length} lines of the Demo are \`${quote}\`, in ${paths}`];
	});
}

/** What only a Hands-on Experiment must have: a page the site can render, and two versions of the code. */
export function handsOnProblems(dir: string, { experiment, code }: LoadedHandsOn): string[] {
	const problems = sharedWritingProblems(experiment);

	if (!existsSync(join(dir, "page.tsx"))) {
		problems.push("page.tsx is missing: a Hands-on Experiment exports the page the site renders");
	}

	if (code.before === code.after) {
		problems.push("Code: `before` and `after` are the same, so there is nothing to compare");
	}

	const demo = demoFiles(dir, experiment)
		.filter((file) => !/\.test\.\w+$/.test(file))
		.map((file) => ({ path: relative(dir, file), text: readFileSync(file, "utf8") }));

	return [...problems, ...quoteProblems(experiment.quotes, demo)];
}

/** The files `record` and the thumbnails script write that are not there yet. */
export function missingFiles(dir: string): string[] {
	const files = {
		"reference-trace.json": "run `record`",
		// The homepage card and the Open Graph image (#254).
		"thumbnail.png": "run `node scripts/thumbnails.ts <slug>` in apps/web",
		"thumbnail-dark.png": "run `node scripts/thumbnails.ts <slug>` in apps/web",
	};

	return Object.entries(files)
		.filter(([file]) => !existsSync(join(dir, file)))
		.map(([file, fix]) => `${file} is missing: ${fix}`);
}

/** Every rule both formats share, for the Experiment in `dir`. `versions` are the installed ones. */
async function sharedProblems(
	dir: string,
	{ experiment, trace }: LoadedSteps | LoadedHandsOn,
	versions: Record<string, string>,
	slugs: string[],
): Promise<string[]> {
	const problems: string[] = [];

	// A missing Reference Trace is reported with the other missing files.
	if (trace) {
		problems.push(...testedOnProblems(trace.testedOn, versions));
		problems.push(...demoHashProblems(trace.demoHash, demoHash(dir, experiment)));
	}

	problems.push(...shippedProblems(experiment.shipped));

	// ponytail: a character cap, so the intro stays readable at a glance; the page carries the detail.
	if (experiment.intro.length > INTRO_MAX) {
		problems.push(`Intro is ${experiment.intro.length} characters, keep it under ${INTRO_MAX}`);
	}

	for (const file of demoFiles(dir, experiment)) {
		for (const line of unmarkedWaits(readFileSync(file, "utf8"))) {
			problems.push(
				`${file.slice(dir.length + 1)}:${line} waits a fixed time: add \`// stands in for <the service>\``,
			);
		}
	}

	problems.push(...prerequisiteProblems(experiment.prerequisite, slugs));

	const links = [
		...experiment.sources.map((source) => source.url),
		...(experiment.format === "hands-on" ? [] : stepsLinks(experiment)),
	];
	const broken = await Promise.all(
		links.map((url) => sourceProblems(url, Boolean(process.env.CI))),
	);

	return [...problems, ...broken.flat()];
}

/** Tells a loaded Hands-on Experiment from a Steps one. */
export const isHandsOn = (loaded: LoadedSteps | LoadedHandsOn): loaded is LoadedHandsOn =>
	loaded.experiment.format === "hands-on";

/** Every problem with the version in `dir`, the package itself or its preview folder. */
async function versionProblems(dir: string, packageDir: string): Promise<string[]> {
	const loaded = await loadExperiment(dir);
	const others = await otherExperiments(packageDir);
	const slugs = others.map((other) => other.slug);
	const shared = await sharedProblems(dir, loaded, testedOn(packageDir), slugs);

	if (isHandsOn(loaded)) {
		return [...shared, ...handsOnProblems(dir, loaded)];
	}

	const places = others.flatMap(({ slug, place }) => (place ? [{ slug, place }] : []));

	return [...shared, ...stepsProblems(packageDir, loaded, places)];
}

/**
 * Every problem that should block an Experiment package from merging. Empty means it passes. Files a
 * preview still misses are only listed: they block once it goes live.
 */
export async function checkExperiment(dir: string): Promise<string[]> {
	const preview = previewDir(dir);
	const problems =
		preview && !hasVersion(dir) ? [] : [...missingFiles(dir), ...(await versionProblems(dir, dir))];

	// Read before loading: a Steps version would fail on its missing files instead of saying why.
	if (preview && (await importExperiment(preview)).format !== "hands-on") {
		problems.push("Preview: only a Hands-on Experiment can be in preview (ADR 0019)");
	} else if (preview) {
		const found = await versionProblems(preview, dir);
		problems.push(...found.map((problem) => `Preview: ${problem}`));

		for (const missing of missingFiles(preview)) {
			console.log(`… Preview, before it goes live: ${missing}`);
		}
	}

	console.log(
		`Tested On: ${Object.entries(testedOn(dir))
			.map(([name, version]) => `${name}@${version}`)
			.join(", ")}`,
	);

	return problems;
}
