import type { ComponentProps } from "react";

/** The yellow button: what the page asks the visitor to press next. */
export function ActionButton(props: Omit<ComponentProps<"button">, "className" | "type">) {
	return (
		<button
			{...props}
			className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control border-2 border-on-action bg-action px-6 font-semibold text-base text-on-action outline-none outline-focus transition duration-150 ease-out focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid motion-safe:active:scale-98 aria-disabled:cursor-default aria-disabled:border-line aria-disabled:bg-soft aria-disabled:text-quiet"
			type="button"
		/>
	);
}
