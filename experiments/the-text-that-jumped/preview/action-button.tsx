import type { ComponentProps } from "react";

const SHARED =
	"inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control border-2 px-6 font-semibold text-base outline-none outline-focus transition duration-150 ease-out focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid motion-safe:active:scale-98";

const LOOKS = {
	action:
		"border-on-action bg-action text-on-action aria-disabled:cursor-default aria-disabled:border-line aria-disabled:bg-soft aria-disabled:text-quiet",
	quiet:
		"border-quiet bg-surface text-text hover:border-on-action hover:bg-action hover:text-on-action",
};

type ActionButtonProps = Omit<ComponentProps<"button">, "className" | "type"> & {
	/** For something the visitor may press, but doesn't need: yellow only under the pointer. */
	quiet?: boolean;
};

/** The yellow button: what the page asks the visitor to press next. */
export function ActionButton({ quiet = false, ...props }: ActionButtonProps) {
	return (
		<button
			{...props}
			className={`${SHARED} ${quiet ? LOOKS.quiet : LOOKS.action}`}
			type="button"
		/>
	);
}
