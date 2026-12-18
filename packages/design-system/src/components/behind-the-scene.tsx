import type { ReactNode } from "react";

/**
 * One part of a Visualization's scene, the real thing it stands for, and its value read from the Trace.
 * `from` is the Step (0-based) where the part first matters.
 */
export type Behind = { scene: string; real: string; value: string; from: number };

/**
 * A scene with its Behind the scene panel: beside it when the figure is wide, below it otherwise.
 * It measures the figure, not the screen, because the site's columns leave the figure narrow.
 */
export function SceneWithPanel({
	rows,
	stage,
	children,
}: {
	rows: Behind[];
	stage: number;
	children: ReactNode;
}) {
	return (
		<div className="@container">
			<div className="grid gap-3 pb-4 @xl:grid-cols-[minmax(0,1fr)_15.5rem] @xl:items-center @xl:pb-0 @4xl:grid-cols-[minmax(0,1fr)_18rem]">
				{children}
				<BehindTheScene rows={rows} stage={stage} />
			</div>
		</div>
	);
}

/** Where a row stands against the current Step: its Step, an earlier one, or one still to come. */
function state(row: Behind, stage: number): "now" | "past" | "next" {
	if (row.from === stage) {
		return "now";
	}

	return row.from < stage ? "past" : "next";
}

const DOT = {
	now: "border-foreground bg-primary ring-4 ring-primary/30",
	past: "border-foreground bg-foreground",
	next: "border-border bg-background",
};

/**
 * The Analogy, made visible, as a timeline: each part of the scene is a stop with the real thing it
 * stands for and its value from the Trace. The current Step's stops are lit; later ones wait hollow,
 * values hidden, so speech bubbles can stay in the story.
 */
function BehindTheScene({ rows, stage }: { rows: Behind[]; stage: number }) {
	return (
		<aside
			aria-label="Behind the scene"
			className="border-t pt-3 text-left text-xs @xl:mt-5 @xl:self-stretch @xl:border-t-0 @xl:border-l @xl:pt-0 @xl:pl-5"
		>
			<p className="mb-3 font-mono text-muted-foreground uppercase tracking-widest">
				Behind the scene
			</p>
			<ol className="relative">
				{rows.map((row, i) => {
					const s = state(row, stage);

					return (
						<li
							className="relative grid grid-cols-[1rem_1fr_auto] gap-x-2 pb-3"
							data-current={s === "now" || undefined}
							key={row.scene}
						>
							{i < rows.length - 1 && (
								<span
									aria-hidden
									className={`absolute top-3 bottom-0 left-[0.4375rem] w-px ${s === "next" ? "bg-border" : "bg-foreground/40"}`}
								/>
							)}
							<span
								aria-hidden
								className={`relative mt-1 size-2.5 rounded-full border-2 transition-colors duration-300 ${DOT[s]}`}
							/>
							<div
								className={`transition-opacity duration-300 ${s === "next" ? "opacity-40" : ""}`}
							>
								<p className={`text-foreground ${s === "now" ? "font-semibold" : "font-medium"}`}>
									{row.real}
								</p>
								<p className="text-muted-foreground">{row.scene}</p>
							</div>
							<span className="pt-px text-right font-mono text-foreground tabular-nums">
								{row.value && s !== "next" ? row.value : ""}
							</span>
						</li>
					);
				})}
			</ol>
		</aside>
	);
}
