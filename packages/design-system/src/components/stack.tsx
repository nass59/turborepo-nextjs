import type { FixedLook } from "@workspace/design-system/lib/fixed-look";
import type { ComponentProps } from "react";
import { cn } from "cn";

const GAPS = {
	1: "gap-1",
	2: "gap-2",
	4: "gap-4",
	6: "gap-6",
	8: "gap-8",
	12: "gap-12",
	16: "gap-16",
} as const;

type StackProps = FixedLook<ComponentProps<"div">> & {
	gap?: keyof typeof GAPS;
	/** Side by side, on several lines if there is no room. */
	row?: boolean;
	/** As wide as a column of text, in the middle of the page. */
	narrow?: boolean;
};

/** Puts the same space between its children, so none of them needs a margin. */
export function Stack({ gap = 4, row = false, narrow = false, ...props }: StackProps) {
	return (
		<div
			{...props}
			className={cn(
				"flex",
				GAPS[gap],
				row ? "flex-row flex-wrap items-center" : "flex-col",
				narrow && "mx-auto w-full max-w-4xl",
			)}
		/>
	);
}
