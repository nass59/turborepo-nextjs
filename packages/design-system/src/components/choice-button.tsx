import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio";
import type { FixedLook } from "@workspace/design-system/lib/fixed-look";
import type { ReactNode } from "react";

type ChoiceGroupProps = FixedLook<{
	/** The chosen answer's value, or `null` before the visitor chooses. */
	value: string | null;
	onValueChange: (value: string) => void;
	/** The choice buttons. */
	children: ReactNode;
	/** The question. Name the group with it, or with the id of the heading that asks it. */
}> &
	({ "aria-label": string } | { "aria-labelledby": string });

/** A question with a few answers, one of which can be chosen. The arrow keys move between them. */
export function ChoiceGroup({ onValueChange, ...props }: ChoiceGroupProps) {
	return (
		<RadioGroup
			{...props}
			className="flex flex-col gap-2"
			onValueChange={(value) => onValueChange(String(value))}
		/>
	);
}

/**
 * One answer of a {@link ChoiceGroup}. Yellow only under the pointer: a chosen answer has nothing left to press.
 * `h-auto`, `justify-start` and `delay-0` undo ui-sdk's default button: one line high, centred, and 0.3 s late.
 */
export function ChoiceButton({ value, children }: { value: string; children: ReactNode }) {
	return (
		<Radio
			className="flex h-auto min-h-11 w-full cursor-pointer items-center justify-start gap-3 rounded-control border-2 border-quiet bg-surface px-4 py-2 text-left font-medium text-base text-text outline-none outline-focus transition delay-0 duration-150 ease-out focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid motion-safe:active:scale-98 data-checked:border-text data-checked:bg-text data-checked:text-surface not-data-checked:hover:border-on-action not-data-checked:hover:bg-action not-data-checked:hover:text-on-action"
			value={value}
		>
			<span
				aria-hidden
				className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-current"
			>
				{/* A border, not a background: it stays visible in Windows' high contrast mode. */}
				<RadioIndicator className="size-2 rounded-full border-4 border-current" />
			</span>
			<span className="min-w-0">{children}</span>
		</Radio>
	);
}
