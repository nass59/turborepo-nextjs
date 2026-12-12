// Pure helpers for record.ts: reading a process's CPU time and comparing the two kitchens.

/** One line of `/proc/<pid>/stat`, split into its process name, parent pid and CPU time. */
export type ProcStat = { name: string; ppid: number; cpuMs: number };

/**
 * Parse `/proc/<pid>/stat`. The name sits in brackets and may hold spaces, so fields are counted
 * from the last `)`. utime and stime (fields 14 and 15) count clock ticks, `ticksPerSecond` a second.
 */
export function parseStat(text: string, ticksPerSecond: number): ProcStat {
	const open = text.indexOf("(");
	const close = text.lastIndexOf(")");

	if (open === -1 || close < open) {
		throw new Error(`not a /proc stat line: ${text.slice(0, 40)}`);
	}

	const fields = text
		.slice(close + 2)
		.trim()
		.split(" ");
	// After the name: state is field 3, so field n sits at index n - 3.
	const ppid = Number(fields[1]);
	const ticks = Number(fields[11]) + Number(fields[12]);

	if (!Number.isFinite(ppid) || !Number.isFinite(ticks)) {
		throw new Error(`unreadable /proc stat fields: ${text.slice(0, 40)}`);
	}

	return { name: text.slice(open + 1, close), ppid, cpuMs: (ticks * 1000) / ticksPerSecond };
}

/** CPU a batch of requests cost each process: Node always, plus the Go executable. */
export type Batch = { requests: number; ms: number; nodeCpuMs: number; goCpuMs: number };

/** How much less CPU the Go batch spent than the TypeScript one, in whole percent. */
export function cpuSaved(ts: Batch, go: Batch): number {
	const tsTotal = ts.nodeCpuMs + ts.goCpuMs;
	const goTotal = go.nodeCpuMs + go.goCpuMs;

	if (tsTotal <= 0) {
		throw new Error("the route.ts batch measured no CPU time");
	}

	return Math.round((1 - goTotal / tsTotal) * 100);
}

/** The report both routes return. */
export type Report = { orders: number; top: { sku: string; units: number; cents: number }[] };

/** True when both routes gave the same answer, field by field. */
export function sameReport(a: Report, b: Report): boolean {
	return JSON.stringify(a) === JSON.stringify(b);
}
