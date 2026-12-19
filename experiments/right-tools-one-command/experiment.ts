import type { Experiment } from "@workspace/trace";

const MANAGED = "https://turborepo.dev/docs/core-concepts/managed-toolchains";
const SETUP = "https://turborepo.dev/docs/reference/setup";

const docs = {
	enable: { title: "Enable experimentalSetup", url: `${MANAGED}#enable-experimentalsetup` },
	declare: { title: "Declare your versions", url: `${MANAGED}#declare-your-versions` },
	declarations: { title: "Supported declarations", url: `${SETUP}#supported-declarations` },
	howRunUses: {
		title: "How turbo run uses managed tools",
		url: `${MANAGED}#how-turbo-run-uses-managed-tools`,
	},
	turboLock: { title: "turbo.lock", url: `${MANAGED}#turbolock` },
	plan: { title: "--plan", url: `${SETUP}#--plan` },
	howItWorks: { title: "How it works", url: `${MANAGED}#how-it-works` },
	stored: { title: "Where tools are stored", url: `${MANAGED}#where-tools-are-stored` },
	dependencies: { title: "Dependencies", url: `${SETUP}#dependencies` },
	runTasks: { title: "Run tasks", url: `${MANAGED}#run-tasks` },
	caching: { title: "Caching", url: `${MANAGED}#caching` },
	ci: { title: "Using turbo setup in CI", url: `${MANAGED}#using-turbo-setup-in-ci` },
};

const experiment: Experiment = {
	title: "Right tools, one command",
	summary:
		"How turbo setup takes a fresh clone from the wrong Node.js and pnpm to a passing build: the run that stops first, turbo.lock, the tool store, and a second clone that reuses it all.",
	intro:
		"`turbo setup` takes a fresh clone to running tasks with one command, on the exact Node.js and pnpm the repository pins. Step through a real clone on a laptop with other versions.",
	published: "2026-12-19",
	shipped: { date: "2026-12-17" },
	tags: ["turborepo"],
	level: "Fundamentals",
	prerequisite: { text: "Know what a Node.js version and a package manager are." },
	sources: [
		{ title: "Introducing turbo setup", url: "https://turborepo.dev/blog/turbo-setup" },
		{ title: "Managed toolchains", url: MANAGED },
		{ title: "turbo setup", url: SETUP },
	],
	vocabulary: {
		"clone-opened": "Fresh clone opened",
		"run-stopped": "turbo run build stopped",
		"plan-read": "turbo setup --plan read turbo.lock",
		"tools-installed": "Tools installed",
		"deps-installed": "Dependencies installed",
		"setup-ready": "turbo setup ready",
		"build-passed": "turbo run build passed",
		"tools-reused": "Second clone reused the tools",
	},
	code: "demo/turbo.json",
	analogy: {
		place: "bowling alley",
		cast: ["bowler", "lane attendant", "shoe counter clerk"],
		mapping: {
			"your laptop's own Node.js and pnpm": "the bowler's street shoes",
			"the versions the repository declares": "the shoe sizes on the booking",
			"turbo run build": "bowling on the lane",
			"turbo run stopping before any task": 'the lane attendant: "No street shoes on the lanes!"',
			"turbo.lock": "the booking ticket naming each exact pair",
			"a SHA-256 digest": "the barcode the clerk scans on each pair",
			"turbo setup": "the shoe counter",
			"the tool store": "the wall of shoe cubbies behind the counter",
			"pnpm install --frozen-lockfile": "taking the balls the booking lists from the rack",
			"the managed tools first on PATH": "house shoes on the bowler's feet",
			"a second clone with the same pins": "the next lane's bowler, served from the same cubbies",
			"how long each command took": "the readout in the corner and the lane's screen",
		},
	},
	steps: [
		{
			id: "fresh-clone",
			title: "Street shoes on",
			text: "You clone a small monorepo onto a laptop that already has Node.js and pnpm, but other versions. The repository asks for Node.js 24 in `.nvmrc` and pnpm 10.18.0 in `package.json`. Its `turbo.json` turns on managed toolchains, an experimental preview.",
			anchor: "clone-opened",
			lines: [3, 4, 5],
			soFar: ["clone-opened"],
			docs: [docs.enable, docs.declare, docs.declarations],
			predict: {
				question: "Your laptop's Node.js is not the pinned one. What does turbo run build do?",
				choices: [
					"It builds with your laptop's Node.js",
					"It downloads Node.js 24, then builds",
					"It stops before running any task",
				],
				answer: "It stops before running any task",
				why: "The repository commits a turbo.lock, so turbo run checks setup first and never falls back to the tools on your laptop.",
			},
		},
		{
			id: "stopped",
			title: "No street shoes on the lanes",
			text: "`turbo run build` stops before it builds anything. Because the repository commits a `turbo.lock`, every run first checks that `turbo setup` installed the locked tools in this clone. Nothing is installed yet, and the run never downloads tools itself.",
			notice:
				"The run fails before any task starts, so no build ever runs on tools the repository didn't pick.",
			anchor: "run-stopped",
			lines: [4],
			soFar: ["run-stopped"],
			docs: [docs.howRunUses],
		},
		{
			id: "lock",
			title: "A ticket for each pair",
			text: "To see what setup would do without doing it, you run `turbo setup --plan`. It reads `turbo.lock`, which turned the 24 in `.nvmrc` into one exact Node.js release. For every platform, the lock records where to download each tool and the SHA-256 digest its bytes must match.",
			notice: "Commit `turbo.lock`, and every laptop and CI job installs the same bytes.",
			anchor: "plan-read",
			lines: [],
			soFar: ["run-stopped", "plan-read"],
			docs: [docs.turboLock, docs.plan],
		},
		{
			id: "tools",
			title: "The shoe counter",
			text: "Now you run `turbo setup`. It downloads Node.js and pnpm, checks each download against its digest in `turbo.lock`, and unpacks them into the tool store. The tool store is a folder in your user data directory, outside the repository. Your laptop's own Node.js and pnpm stay as they were.",
			notice:
				"`turbo setup` never changes your global toolchain, your shell profile or your system.",
			anchor: "tools-installed",
			lines: [],
			soFar: ["plan-read", "tools-installed"],
			docs: [docs.howItWorks, docs.stored],
		},
		{
			id: "deps",
			title: "Balls from the booking",
			text: "With the tools in place, `turbo setup` installs the dependencies. It runs `pnpm install --frozen-lockfile` with the pnpm it just installed, not yours. Frozen means pnpm installs exactly what `pnpm-lock.yaml` records and never changes it. Then setup prints Ready and exits.",
			anchor: "setup-ready",
			lines: [],
			soFar: ["tools-installed", "deps-installed", "setup-ready"],
			docs: [docs.dependencies],
		},
		{
			id: "build",
			title: "Strike on Node.js 24",
			text: "You run `turbo run build` again, and this time it builds. Turborepo puts the managed tools first on `PATH` for every task, so the build script prints the pinned versions, not your laptop's. Each task hash includes the tools' identity, so changing a locked tool changes every hash.",
			notice:
				"Tasks use the managed Node.js and pnpm, even when other versions are installed on your machine.",
			anchor: "build-passed",
			lines: [7, 8, 9],
			soFar: ["setup-ready", "build-passed"],
			docs: [docs.runTasks, docs.caching],
		},
		{
			id: "shared",
			title: "Same sizes, next lane",
			text: "Next, you clone the repository again into another folder. Its `turbo setup` finds both tools in the tool store, reuses them and only installs dependencies. Any repository that pins the same versions shares that copy. Unlike a pair of shoes, one copy serves every repository at once.",
			notice: "Cache the tool store between CI jobs, and `turbo setup` downloads nothing.",
			anchor: "tools-reused",
			lines: [],
			soFar: ["setup-ready", "tools-reused"],
			docs: [docs.stored, docs.ci],
		},
	],
	takeaway: {
		useWhen: {
			text: "Use `turbo setup` when every laptop and CI job must build on the same Node.js and package manager, pinned in files the repository already has.",
			source: { title: "Managed toolchains", url: MANAGED },
		},
		notWhen: {
			text: "On Alpine or another musl-based Linux, managed toolchains aren't supported, so keep installing Node.js and pnpm in the image yourself.",
			source: {
				title: "Managed toolchain platforms",
				url: "https://turborepo.dev/docs/reference/managed-toolchain-platforms",
			},
		},
	},
};

export default experiment;
