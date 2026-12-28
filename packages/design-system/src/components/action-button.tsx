import { Button } from "@ui-sdk/react/button";
import type { FixedLook } from "@workspace/design-system/lib/fixed-look";
import type { ComponentProps } from "react";
import { cn } from "cn";

/** `h-auto`, `whitespace-normal` and `opacity-100` undo ui-sdk's default button: one line high, and faded when disabled. */
const SHARED =
	"inline-flex h-auto min-h-11 cursor-pointer items-center justify-center whitespace-normal rounded-control border-2 px-6 font-semibold text-base opacity-100 outline-none outline-focus transition duration-150 ease-out focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid motion-safe:active:scale-98";

const LOOKS = {
	action:
		"border-on-action bg-action text-on-action aria-disabled:cursor-default aria-disabled:border-line aria-disabled:bg-soft aria-disabled:text-quiet",
	quiet:
		"border-quiet bg-surface text-text hover:border-on-action hover:bg-action hover:text-on-action",
};

type ActionButtonProps = FixedLook<
	Omit<ComponentProps<typeof Button>, "type" | "render" | "focusableWhenDisabled">
> & {
	/** For something the visitor may press, but doesn't need: yellow only under the pointer. */
	quiet?: boolean;
};

/**
 * The yellow button: what the page asks the visitor to press next. While `disabled`, it ignores presses and keeps the
 * keyboard's place.
 */
export function ActionButton({ quiet = false, ...props }: ActionButtonProps) {
	return (
		<Button
			{...props}
			className={cn(SHARED, quiet ? LOOKS.quiet : LOOKS.action)}
			focusableWhenDisabled
		/>
	);
}
