import { describe, expect, it } from "vite-plus/test";
import { cpuSaved, parseReport, parseStat, sameReport } from "./measure.ts";

// A real /proc/<pid>/stat line from the Go executable, with utime 110 and stime 8 ticks.
const GO_STAT =
	"6530 (go-routes-8352a) S 6503 6496 6496 0 -1 1077936384 2210 0 0 0 110 8 0 0 20 0 9 0 51718 1265336320 3067 18446744073709551615";

describe("parseStat", () => {
	it("reads the name, the parent pid and the CPU time in ms", () => {
		const stat = parseStat(GO_STAT, 100);

		expect(stat).toEqual({ name: "go-routes-8352a", ppid: 6503, cpuMs: 1180 });
	});

	it("keeps a name that holds spaces and brackets", () => {
		const line = GO_STAT.replace("(go-routes-8352a)", "(next-server (v1)");

		expect(parseStat(line, 100).name).toBe("next-server (v1");
	});

	it("fails loudly on a line that is not a stat line", () => {
		expect(() => parseStat("nothing here", 100)).toThrow("not a /proc stat line");
	});
});

describe("cpuSaved", () => {
	it("counts Node.js forwarding in the Go total", () => {
		const ts = { requests: 200, ms: 2000, nodeCpuMs: 2000, goCpuMs: 0 };
		const go = { requests: 200, ms: 1000, nodeCpuMs: 200, goCpuMs: 800 };

		expect(cpuSaved(ts, go)).toBe(50);
	});

	it("refuses a route.ts batch that measured nothing", () => {
		const empty = { requests: 200, ms: 10, nodeCpuMs: 0, goCpuMs: 0 };

		expect(() => cpuSaved(empty, empty)).toThrow("measured no CPU time");
	});
});

describe("sameReport", () => {
	const report = { orders: 3, top: [{ sku: "sku-1", units: 2, cents: 400 }] };

	it("accepts the same report", () => {
		expect(sameReport(report, structuredClone(report))).toBe(true);
	});

	it("spots a total that differs by one cent", () => {
		const other = { orders: 3, top: [{ sku: "sku-1", units: 2, cents: 401 }] };

		expect(sameReport(report, other)).toBe(false);
	});
});

describe("parseReport", () => {
	it("reads a route's answer", () => {
		const body = '{"orders":3,"top":[{"sku":"sku-1","units":2,"cents":400}]}\n';

		expect(parseReport(body)).toEqual({ orders: 3, top: [{ sku: "sku-1", units: 2, cents: 400 }] });
	});

	it("fails loudly on an answer that isn't a report", () => {
		expect(() => parseReport("{}")).toThrow("not a sales report");
		expect(() => parseReport('{"orders":3,"top":[{"sku":1}]}')).toThrow("not a sales report");
	});
});
