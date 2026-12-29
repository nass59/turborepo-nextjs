import type { FixedLook } from "@workspace/design-system/lib/fixed-look";
import type { ComponentProps } from "react";

/** A panel on the page. Give it `aria-labelledby` when its heading should make it a landmark. */
export function Card(props: FixedLook<ComponentProps<"section">>) {
	return (
		<section
			{...props}
			className="rounded-panel border-2 border-line bg-surface p-4 text-text md:p-6"
		/>
	);
}
