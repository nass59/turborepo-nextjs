import type { FixedLook } from "@workspace/design-system/lib/fixed-look";
import type { ComponentProps } from "react";

type CardProps = FixedLook<ComponentProps<"section">> & {
	/** Where what it shows runs, such as "In your browser". X-ray writes it on the card's edge. */
	runs?: string;
};

/** A panel on the page. Give it `aria-labelledby` when its heading should make it a landmark. */
export function Card({ runs, children, ...props }: CardProps) {
	return (
		<section
			{...props}
			className="relative rounded-panel border-2 border-line bg-surface p-4 text-text md:p-6 in-data-xray:border-dashed"
		>
			{runs && (
				<p className="absolute -top-4 left-4 hidden rounded-control bg-text px-3 py-1 font-semibold text-page text-sm in-data-xray:block">
					{runs}
				</p>
			)}
			{children}
		</section>
	);
}
