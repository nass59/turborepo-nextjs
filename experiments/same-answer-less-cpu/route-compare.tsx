"use client";

import type { TraceEvent, VisualizationProps } from "@workspace/trace";
import { ms } from "./story";

const fade = (on: boolean) =>
	`transition-opacity duration-300 motion-reduce:transition-none ${on ? "opacity-100" : "opacity-25"}`;

/**
 * The Technical view: the path each route's request takes, and the CPU time each spent on 200 requests,
 * split by process. route.ts runs inside Node.js; route.go is forwarded by Node.js to the Go executable.
 */
export default function RouteCompare({ trace, step }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	// By position, not time: two events can share a timestamp, and Steps anchor on positions.
	const seen = (e?: TraceEvent) => e !== undefined && trace.events.indexOf(e) <= step.at;
	const num = (e: TraceEvent | undefined, key: string) => Number(e?.data[key] ?? 0);
	const compiled = find("go-compiled");
	const ready = find("server-ready");
	const ts = find("ts-answered");
	const go = find("go-answered");
	const same = find("same-answer");
	const tsBatch = find("ts-batch-finished");
	const goBatch = find("go-batch-finished");
	const compared = find("cpu-compared");
	const megabytes = (num(compiled, "bytes") / 1_000_000).toFixed(1);
	// Bars share one scale: the larger total fills the width.
	const tsCpu = num(tsBatch, "nodeCpuMs") + num(tsBatch, "goCpuMs");
	const goCpu = num(goBatch, "nodeCpuMs") + num(goBatch, "goCpuMs");
	const scale = Math.max(tsCpu, goCpu, 1);
	const width = (cpu: number) => `${(cpu / scale) * 100}%`;

	const rows = [
		{
			name: "route.ts",
			path: ["next-server (Node.js)"],
			answer: ts,
			batch: tsBatch,
		},
		{
			name: "route.go",
			path: ["next-server (Node.js)", "Go executable"],
			answer: go,
			batch: goBatch,
		},
	];

	return (
		<div className="w-full max-w-[44rem] space-y-6 text-left font-mono text-xs">
			<p className={fade(seen(compiled))}>
				<span className="text-muted-foreground">next build · </span>
				compiles route.go into a {megabytes} MB executable in {ms(num(compiled, "buildMs"))}
			</p>
			<p className={fade(seen(ready))}>
				<span className="text-muted-foreground">next start · </span>
				Node.js owns the port and takes every request
			</p>

			{rows.map(({ name, path, answer, batch }) => (
				<section aria-label={name} className="space-y-2 rounded-xl border bg-card p-3" key={name}>
					<div className="flex flex-wrap items-center gap-2">
						<span className="font-semibold text-foreground">{name}</span>
						<span className="text-muted-foreground">request →</span>
						{path.map((step, i) => (
							<span className="flex items-center gap-2" key={step}>
								{i > 0 && <span className="text-muted-foreground">forwards to</span>}
								<span
									className={`rounded-md border px-2 py-0.5 ${step.startsWith("Go") ? "border-(--kt-go) text-(--kt-go)" : "border-(--kt-ts) text-(--kt-ts)"}`}
								>
									{step}
								</span>
							</span>
						))}
					</div>
					<p className={fade(seen(answer))}>
						<span className="text-muted-foreground">one request · </span>
						answered in {ms(num(answer, "ms"))}, {num(answer, "bytes")} bytes
					</p>
					<div className={`space-y-1 ${fade(seen(batch))}`}>
						<p className="text-muted-foreground">
							CPU on {num(batch, "requests")} requests ·{" "}
							<span className="text-foreground">
								{ms(num(batch, "nodeCpuMs") + num(batch, "goCpuMs"))}
							</span>
						</p>
						<div className="flex h-3 w-full overflow-hidden rounded-full bg-secondary">
							<span
								className="h-full bg-(--kt-ts)"
								style={{ width: width(num(batch, "nodeCpuMs")) }}
								title="Node.js"
							/>
							<span
								className="h-full bg-(--kt-go)"
								style={{ width: width(num(batch, "goCpuMs")) }}
								title="Go executable"
							/>
						</div>
						<p className="text-muted-foreground">
							Node.js {ms(num(batch, "nodeCpuMs"))}
							{num(batch, "goCpuMs") > 0 && ` · Go ${ms(num(batch, "goCpuMs"))}`}
						</p>
					</div>
				</section>
			))}

			<p className={fade(seen(same))}>
				<span className="text-muted-foreground">same answer · </span>
				both return the top {num(same, "top")} of {num(same, "orders").toLocaleString("en-US")}{" "}
				orders
			</p>
			<p className={fade(seen(compared))}>
				<span className="text-muted-foreground">less CPU · </span>
				route.go spent {num(compared, "saved")}% less CPU time than route.ts
			</p>
		</div>
	);
}
