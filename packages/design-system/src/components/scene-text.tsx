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
 * any size. `at` places its tip, as a share of the figure; it fades in while `on`, after `delay` ms.
 * Off, it is hidden from screen readers too, so they read only the current Step's dialogue.
 * `oneLine` keeps the words on one line on wide screens. `brief` shows the bubble for a moment only,
 * with the `shop-say` keyframes, which the Experiment defines.
 *
 * On a phone the figure is too narrow to centre a bubble on its speaker, so the wrapper becomes a
 * row that ends at the speaker's head. The spacers share the free width in proportion to the
 * speaker's position: the bubble stays inside the figure and still spans its speaker. One too tall
 * for the space above grows downward, never over the title. When two bubbles would still overlap
 * there, `phoneAt` moves one of them, on a phone only.
 */
export function Say({
	at,
	phoneAt = at,
	on,
	delay = 150,
	brief = false,
	oneLine = false,
	children,
}: {
	at: CSSProperties;
	phoneAt?: CSSProperties;
	on: boolean;
	delay?: number;
	brief?: boolean;
	oneLine?: boolean;
	children: ReactNode;
}) {
	const phoneX = Number.parseFloat(String(phoneAt.left));
	// Safe: React writes custom properties to the style attribute, but CSSProperties doesn't list them.
	const pin = {
		"--say-left": at.left,
		"--say-top": at.top,
		"--say-phone-top": phoneAt.top,
	} as CSSProperties;
	const fade = { opacity: on ? 1 : 0, transitionDelay: `${on ? delay : 0}ms` };
	const wrap = oneLine ? "whitespace-nowrap" : "max-w-[18rem]";
	const moment = brief ? "animate-[shop-say_1.6s_ease_forwards] motion-reduce:hidden" : "";

	return (
		<div
			className="pointer-events-none contents max-[560px]:absolute max-[560px]:inset-x-0 max-[560px]:top-0 max-[560px]:flex max-[560px]:h-(--say-phone-top) max-[560px]:[align-items:safe_flex-end]"
			style={pin}
		>
			<span aria-hidden className="hidden max-[560px]:block" style={{ flex: `${phoneX} 1 0` }} />
			<p
				aria-hidden={!on}
				className={`-translate-x-1/2 -translate-y-full absolute top-(--say-top) left-(--say-left) rounded-lg border bg-card px-2 py-1 text-center text-foreground text-xs shadow-md transition-opacity duration-300 max-[560px]:static max-[560px]:max-w-full max-[560px]:translate-none max-[560px]:whitespace-normal motion-reduce:transition-none ${wrap} ${moment}`}
				data-say={Number.parseFloat(String(at.left))}
				style={brief ? undefined : fade}
			>
				{children}
			</p>
			<span
				aria-hidden
				className="hidden max-[560px]:block"
				style={{ flex: `${100 - phoneX} 1 0` }}
			/>
		</div>
	);
}
