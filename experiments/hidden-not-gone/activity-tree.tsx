"use client";

import type { VisualizationProps } from "@workspace/trace";
import { ms } from "./story";

/**
 * The Technical view: the two routes in the document. The page you leave stays mounted inside a hidden
 * `<Activity>`: its state is kept, its Effect is cleaned up, and the browser hides it with `display: none`.
 */
export default function ActivityTree({ trace, step }: VisualizationProps) {
	const seen = trace.events.slice(0, step.at + 1);
	const now = trace.events[step.at];
	const path = String(now?.data.path ?? "/");
	const display = String(now?.data.display ?? "block");
	const note = String(now?.data.note ?? "");
	const seconds = Number(now?.data.seconds ?? 0);
	const hidden = display === "none";

	return (
		<div className="w-full max-w-[44rem] space-y-5 text-left font-mono text-xs">
			<div className="grid items-start gap-3 sm:grid-cols-2">
				<section
					aria-label="The notes page"
					className={`space-y-2 rounded-xl border p-3 transition-colors duration-300 ${hidden ? "border-dashed bg-transparent" : "border-(--kept) bg-card"}`}
				>
					<p className="text-foreground">
						&lt;Activity mode="<b>{hidden ? "hidden" : "visible"}</b>"&gt;
					</p>
					<p className="text-muted-foreground">/ · Rehearsal notes</p>
					<dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
						<dt className="text-muted-foreground">display</dt>
						<dd className="text-foreground">{display}</dd>
						<dt className="text-muted-foreground">useState note</dt>
						<dd className="text-(--kept)">{note ? `“${note}”` : "empty"}</dd>
						<dt className="text-muted-foreground">useState seconds</dt>
						<dd className="text-(--kept)">{seconds}</dd>
						<dt className="text-muted-foreground">useEffect timer</dt>
						<dd className={hidden ? "text-muted-foreground" : "text-foreground"}>
							{hidden ? "cleaned up: paused" : "running"}
						</dd>
					</dl>
				</section>
				<section
					aria-label="The cast list"
					className={`space-y-2 rounded-xl border p-3 transition-opacity duration-300 ${path === "/cast" ? "bg-card" : "opacity-40"}`}
				>
					<p className="text-muted-foreground">/cast · Cast list</p>
					<p className="text-foreground">{path === "/cast" ? "on screen" : "not shown"}</p>
				</section>
			</div>

			{/* What the record script read off the page at each event so far: O(n) in events, n is 5 per Trace. */}
			<ol aria-label="What the page showed" className="space-y-1">
				{seen.map((e) => (
					<li className="grid grid-cols-[5rem_4rem_8.5rem_1fr] gap-2" key={`${e.type}-${e.t}`}>
						<span className="text-foreground tabular-nums">{ms(e.t)}</span>
						<span>{String(e.data.path)}</span>
						<span className="text-muted-foreground">display: {String(e.data.display)}</span>
						<span className="text-muted-foreground">seconds: {String(e.data.seconds)}</span>
					</li>
				))}
			</ol>
		</div>
	);
}
