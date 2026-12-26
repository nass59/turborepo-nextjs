import type { Experiment } from "@workspace/trace";

const docs = {
	caching: {
		title: "Caching",
		url: "https://turborepo.com/docs/crafting-your-repository/caching",
	},
	taskInputs: {
		title: "Task inputs",
		url: "https://turborepo.com/docs/crafting-your-repository/caching#task-inputs",
	},
	inputs: { title: "inputs", url: "https://turborepo.com/docs/reference/configuration#inputs" },
	dependsOn: {
		title: "dependsOn",
		url: "https://turborepo.com/docs/reference/configuration#dependson",
	},
	firstRun: {
		title: "Run a build for the first time",
		url: "https://turborepo.com/docs/crafting-your-repository/caching#run-a-build-for-the-first-time",
	},
	outputs: { title: "outputs", url: "https://turborepo.com/docs/reference/configuration#outputs" },
	whatGetsCached: {
		title: "What gets cached?",
		url: "https://turborepo.com/docs/crafting-your-repository/caching#what-gets-cached",
	},
	hitTheCache: {
		title: "Hit the cache",
		url: "https://turborepo.com/docs/crafting-your-repository/caching#hit-the-cache",
	},
	logs: { title: "Logs", url: "https://turborepo.com/docs/crafting-your-repository/caching#logs" },
	summaries: {
		title: "Using Run Summaries",
		url: "https://turborepo.com/docs/crafting-your-repository/caching#using-run-summaries",
	},
	sharedCache: {
		title: "A single, shared cache",
		url: "https://turborepo.com/docs/core-concepts/remote-caching#a-single-shared-cache",
	},
	affected: {
		title: "--affected",
		url: "https://turborepo.com/docs/reference/run#--affected",
	},
	selfHosting: {
		title: "Self-hosting a Remote Cache",
		url: "https://turborepo.com/docs/core-concepts/remote-caching#self-hosting",
	},
};

const experiment: Experiment = {
	title: "Why was the second build so fast?",
	topic: "Turborepo cache",
	formerTitle: "The 0.2 s build",
	summary:
		"How Turborepo skips work it has already done: a cold build, a local cache hit, a remote cache hit on a machine that never built the code, and a branch build that skips what the change didn't touch.",
	intro:
		"Turborepo remembers the result of every task it runs. Run the same build twice and it replays the result instead of building again, even on another machine. Step through four real runs of `turbo run build`.",
	published: "2026-12-09",
	shipped: { release: "Turborepo 1.0", date: "2021-12-09" },
	tags: ["turborepo"],
	level: "Fundamentals",
	prerequisite: { text: "Know what a monorepo build does." },
	sources: [
		{
			title: "Caching",
			url: "https://turborepo.com/docs/crafting-your-repository/caching",
		},
		{ title: "Remote Caching", url: "https://turborepo.com/docs/core-concepts/remote-caching" },
		{
			title: "turbo run --summarize",
			url: "https://turborepo.com/docs/reference/run#--summarize",
		},
		{
			title: "turbo run --affected",
			url: "https://turborepo.com/docs/reference/run#--affected",
		},
	],
	vocabulary: {
		"run-started": "turbo run build started",
		"cache-miss": "Cache miss",
		"artifact-uploaded": "Uploaded to the remote cache",
		"run-finished": "Run finished",
		"cache-hit-local": "Local cache hit",
		"full-turbo": "FULL TURBO",
		"cache-hit-remote": "Remote cache hit",
		"not-scheduled": "Not scheduled",
	},
	code: "demo/turbo.json",
	// Four runs in one Trace: "So far" times count from the start of each run.
	runStart: "run-started",
	analogy: {
		place: "workshop",
		cast: ["robot builder", "CI runner"],
		mapping: {
			"task hash": "the label on each box",
			"cache miss": "the robot building a part from scratch",
			"local cache": "the shelf in the laptop's corner",
			"cache hit": "taking the labelled box off the shelf instead of building",
			"remote cache": "the shared store a CI runner with an empty shelf fetches from",
			"turbo run build": "the robot builder starting a job",
			"FULL TURBO": "a job where every box came off a shelf",
			"how long a run took": "the wall clock above the bench",
			"a build script running": "the press pumping",
			"--affected": "the robot only taking the jobs a change touched",
			"a task --affected never schedules": "an empty spot on the bench",
		},
	},
	steps: [
		{
			id: "fingerprint",
			title: "A fingerprint per task",
			text: "The Demo is a small monorepo: two apps that use a UI package, and each has a build task. Before running anything, `turbo run build` hashes each task's inputs into a short fingerprint, the task hash. The inputs are the files matched by `inputs`, the package's `package.json` and the task's settings.",
			notice:
				"The same inputs always give the same hash. That hash is the key for everything that follows.",
			anchor: "run-started",
			lines: [4, 5, 6],
			soFar: ["run-started"],
			docs: [docs.taskInputs, docs.inputs],
		},
		{
			id: "cold",
			title: "A cold build",
			text: 'This is the first run, so no cache holds anything under these hashes. Turborepo reports a cache miss and runs each build script for real. `dependsOn: ["^build"]` makes `ui` build first, because both apps depend on it.',
			anchor: "cache-miss",
			lines: [5],
			soFar: ["run-started", "cache-miss"],
			docs: [docs.firstRun, docs.dependsOn],
		},
		{
			id: "saved",
			title: "Saved under its hash",
			text: "When a task finishes, Turborepo packs the files matched by `outputs` together with the task's terminal log into one archive, named after the task hash. It keeps the archive in `.turbo/cache` on this machine and uploads a copy to the remote cache.",
			notice:
				"Here the remote cache is a small server started by the `record` script. It speaks the same Remote Cache API as Vercel Remote Cache.",
			anchor: "artifact-uploaded",
			lines: [7],
			soFar: ["run-started", "cache-miss", "artifact-uploaded"],
			docs: [docs.outputs, docs.whatGetsCached, docs.selfHosting],
		},
		{
			id: "local-hit",
			title: "The local cache hit",
			text: "The same command runs again on the same laptop. Nothing changed, so every task gets the same hash, and `.turbo/cache` already has an archive for it. Turborepo restores `dist/` from the archive and replays the saved log instead of running the build script.",
			notice:
				"Unlike a box of parts, the archive also brings back the build's log, so the terminal looks the same.",
			anchor: "cache-hit-local",
			lines: [6, 7],
			soFar: ["run-finished", "cache-hit-local"],
			docs: [docs.hitTheCache, docs.logs],
		},
		{
			id: "full-turbo",
			title: "FULL TURBO",
			text: "Every task was a cache hit, so Turborepo prints `>>> FULL TURBO`. Compare the two runs. The cold build waited for each build script; the second one only copied files out of the cache, in well under 0.2 s. The Run Summary records how much time each hit saved.",
			anchor: "full-turbo",
			lines: [],
			soFar: ["run-finished", "full-turbo"],
			docs: [docs.hitTheCache, docs.summaries],
		},
		{
			id: "remote-hit",
			title: "A machine that never built it",
			text: "Now a fresh copy of the repository, like a CI runner or a teammate's laptop, with an empty `.turbo/cache`. The files are the same, so the hashes are the same. The local lookup misses, Turborepo asks the remote cache, downloads the archives and restores them. No build script runs here either.",
			notice:
				"The hash depends on the inputs, not on the machine, so one cold build can save time for everyone.",
			anchor: "cache-hit-remote",
			lines: [6, 7],
			soFar: ["full-turbo", "cache-hit-remote"],
			docs: [docs.sharedCache, docs.caching],
		},
		{
			id: "affected",
			title: "Only what the change touched",
			text: "Next, a teammate changes the button label in `web` on a branch. The CI runner builds it with `--affected`. Turborepo compares the branch with `main` and keeps the packages that changed, plus the packages that depend on them. `web` gets a new hash and rebuilds. `ui` is a cache hit, because `web` needs it. The docs app is never scheduled.",
			notice:
				"A task in an untouched package doesn't even become a cache hit: it never runs at all.",
			anchor: "not-scheduled",
			lines: [],
			soFar: ["not-scheduled"],
			docs: [docs.affected],
		},
	],
	takeaway: {
		useWhen: {
			text: "Cache a task when its outputs depend only on its inputs: Turborepo assumes every task is deterministic.",
			source: {
				title: "Caching",
				url: "https://turborepo.com/docs/crafting-your-repository/caching",
			},
		},
		notWhen: {
			text: 'When caching costs more than running, like a fast script or one with its own cache, set `"cache": false` on that task.',
			source: {
				title: "Caching",
				url: "https://turborepo.com/docs/crafting-your-repository/caching",
			},
		},
	},
};

export default experiment;
