import type { ComponentProps } from "react";

/** A panel on the page. Give it `aria-labelledby` when its heading should make it a landmark. */
export function Card(props: Omit<ComponentProps<"section">, "className" | "style">) {
	return (
		<section
			{...props}
			className="rounded-panel border border-line bg-surface p-4 text-text md:p-6"
		/>
	);
}
