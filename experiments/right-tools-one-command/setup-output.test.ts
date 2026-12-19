import { describe, expect, it } from "vite-plus/test";
import { errorText, lockedTools, parseSetup, parseSummary, platformOf } from "./setup-output.ts";

// A trimmed turbo.lock, as `turbo setup` writes it: node per platform, pnpm one download for all.
const lock = JSON.stringify({
	schemaVersion: 0,
	tools: {
		node: {
			version: "24.24.0",
			declarations: [{ file: ".nvmrc", request: "24" }],
			installation: {
				artifacts: {
					"linux-x64-gnu": { distribution: { url: "https://n/linux.tar.gz", sha256: "aa11" } },
					"macos-arm64": { distribution: { url: "https://n/mac.tar.gz", sha256: "bb22" } },
				},
			},
		},
		pnpm: {
			version: "10.18.0",
			declarations: [{ file: "package.json", field: "/packageManager", request: "pnpm@10.18.0" }],
			installation: {
				artifacts: { any: { package: { url: "https://p/pnpm.tgz", sha256: "cc33" } } },
			},
		},
	},
});

describe("lockedTools", () => {
	it("picks each tool's download for this platform, or the one it shares across platforms", () => {
		const tools = lockedTools(lock, "macos-arm64");

		expect(tools).toEqual([
			{
				name: "node",
				version: "24.24.0",
				file: ".nvmrc",
				request: "24",
				url: "https://n/mac.tar.gz",
				sha256: "bb22",
				platforms: 2,
			},
			{
				name: "pnpm",
				version: "10.18.0",
				file: "package.json",
				request: "pnpm@10.18.0",
				url: "https://p/pnpm.tgz",
				sha256: "cc33",
				platforms: 1,
			},
		]);
	});

	it("fails loudly when the lock has no download for this platform", () => {
		expect(() => lockedTools(lock, "windows-x64")).toThrow("no download of node for windows-x64");
	});

	it("fails loudly when turbo.lock changes shape", () => {
		expect(() => lockedTools(JSON.stringify({ tools: { node: {} } }), "linux-x64-gnu")).toThrow();
	});
});

describe("platformOf", () => {
	it("names platforms the way turbo.lock does", () => {
		expect(platformOf("linux", "x64")).toBe("linux-x64-gnu");
		expect(platformOf("darwin", "arm64")).toBe("macos-arm64");
	});

	it("refuses a platform turbo setup doesn't support", () => {
		expect(() => platformOf("aix", "ppc64")).toThrow("does not support aix");
	});
});

// `turbo setup` output, each line with when it arrived, as record.ts times it.
const timed = (lines: string[]) => lines.map((text, i) => ({ t: (i + 1) * 100, text }));
const installed = timed([
	"✓ Installed  node 24.24.0, pnpm 10.18.0",
	"",
	"pnpm │ Scope: all 2 workspace projects",
	"pnpm │ Packages: +1",
	"pnpm │ Done in 270ms using pnpm v10.18.0",
	"✓ pnpm install --frozen-lockfile  0.3s",
	"",
	"✓ Ready in 2.5s",
]);

describe("parseSetup", () => {
	it("reads the tools, the dependency install and Ready, with when each line arrived", () => {
		const report = parseSetup(installed);

		expect(report).toEqual({
			verb: "Installed",
			tools: ["node 24.24.0", "pnpm 10.18.0"],
			toolsAt: 100,
			deps: {
				command: "pnpm install --frozen-lockfile",
				ms: 300,
				at: 600,
				pnpm: "10.18.0",
				packages: 1,
			},
			ready: { ms: 2500, at: 800 },
		});
	});

	it("tells a setup that reused the tools from one that installed them", () => {
		const reused = installed.map((l) => ({ ...l, text: l.text.replace("Installed", "Reused") }));

		expect(parseSetup(reused).verb).toBe("Reused");
	});

	it("fails loudly when a line turbo used to print is missing", () => {
		const noReady = installed.filter((l) => !l.text.startsWith("✓ Ready"));

		expect(() => parseSetup(noReady)).toThrow("turbo setup printed no line like");
	});
});

describe("errorText", () => {
	it("joins turbo's diagnostic box into one sentence", () => {
		const output = "  x managed setup validation failed: run\n  | turbo setup to repair\n\n";

		expect(errorText(output)).toBe("managed setup validation failed: run turbo setup to repair");
	});
});

describe("parseSummary", () => {
	const summary = (rootKey: string) =>
		JSON.stringify({
			globalCacheInputs: { rootKey },
			tasks: [
				{
					taskId: "@demo/web#build",
					hash: "abc123",
					logFile: "apps/web/.turbo/turbo-build.log",
					execution: { startTime: 1000, endTime: 1250, exitCode: 0 },
				},
			],
		});

	it("reads the build task and the managed tools' digest from the global hash inputs", () => {
		const parsed = parseSummary(summary("salt:turborepo.setup.execution.v1:d93a61"));

		expect(parsed).toEqual({
			task: "@demo/web#build",
			hash: "abc123",
			logFile: "apps/web/.turbo/turbo-build.log",
			taskMs: 250,
			tools: "d93a61",
		});
	});

	it("fails loudly when the hash names no managed tools", () => {
		expect(() => parseSummary(summary("salt"))).toThrow("names no managed tools");
	});
});
