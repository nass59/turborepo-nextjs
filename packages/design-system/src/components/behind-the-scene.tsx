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

/**
 * The Analogy, made visible: what each part of the scene stands for, next to the scene, so speech
 * bubbles can stay in the story. The current Step's rows are highlighted; later ones are dimmed
 * and keep their value hidden until their Step.
 */
function BehindTheScene({ rows, stage }: { rows: Behind[]; stage: number }) {
	return (
		<aside
			aria-label="Behind the scene"
			className="border-t pt-3 text-left text-xs @xl:mt-5 @xl:self-stretch @xl:border-t-0 @xl:border-l @xl:pt-0 @xl:pl-4"
		>
			<p className="mb-2 font-mono text-muted-foreground uppercase tracking-widest">
				Behind the scene
			</p>
			<dl className="space-y-0.5 leading-snug">
				{rows.map((row) => (
					<div
						className={`rounded-md border-l-2 px-2 py-0.5 transition-[opacity,background-color,border-color] duration-300 motion-reduce:transition-none ${row.from === stage ? "border-primary bg-primary/15" : "border-transparent"}`}
						data-current={row.from === stage || undefined}
						key={row.scene}
						style={{ opacity: row.from > stage ? 0.35 : 1 }}
					>
						<dt className="inline text-muted-foreground">{row.scene} → </dt>
						<dd className="inline font-medium text-foreground">{row.real}</dd>
						{row.value && row.from <= stage ? (
							<dd className="font-mono text-muted-foreground">{row.value}</dd>
						) : null}
					</div>
				))}
			</dl>
		</aside>
	);
}
