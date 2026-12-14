import type { CSSProperties, ReactNode } from "react";

/**
 * One legend entry under a Visualization: a swatch in the scene's colour, then what that colour
 * stands for. Styled by the `iso-key` class from `@workspace/iso-kit`'s ISO_CSS.
 */
export function Key({ color, children }: { color: string; children: ReactNode }) {
	return (
		<span className="iso-key">
			<span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: color }} />
			<span>{children}</span>
		</span>
	);
}

/**
 * A speech bubble over a Visualization: HTML on top of the figure, so the words stay readable at
 * any size. `at` places its tip, as a share of the figure; it fades in while `on`. Off, it is
 * hidden from screen readers too, so they read only the current Step's dialogue.
 */
export function Say({ at, on, children }: { at: CSSProperties; on: boolean; children: ReactNode }) {
	return (
		<p
			aria-hidden={!on}
			className="-translate-x-1/2 -translate-y-full pointer-events-none absolute max-w-[18rem] rounded-lg border bg-card px-2 py-1 text-center text-foreground text-xs shadow-md transition-opacity duration-300 motion-reduce:transition-none"
			style={{ ...at, opacity: on ? 1 : 0, transitionDelay: `${on ? 150 : 0}ms` }}
		>
			{children}
		</p>
	);
}
