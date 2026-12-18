"use client";

import { type ReactNode, useState } from "react";

type View = "analogy" | "technical";

/**
 * CONTEXT.md: Technical view. Shows one view of a Visualization at a time, behind an Analogy /
 * Technical switch. The Analogy shows first, so the prerendered page draws the scene (ADR 0017).
 */
export function ViewSwitch({ analogy, technical }: { analogy: ReactNode; technical: ReactNode }) {
	const [view, setView] = useState<View>("analogy");
	const option = (id: View, label: string) => (
		<button
			aria-pressed={view === id}
			className="rounded-full px-3 py-1 font-medium text-xs transition-colors aria-pressed:bg-foreground aria-pressed:text-background"
			onClick={() => setView(id)}
			type="button"
		>
			{label}
		</button>
	);

	return (
		<div className="flex w-full flex-col items-center gap-4">
			<div aria-label="View" className="flex gap-1 rounded-full border p-1" role="group">
				{option("analogy", "Analogy")}
				{option("technical", "Technical")}
			</div>
			{view === "analogy" ? analogy : technical}
		</div>
	);
}
