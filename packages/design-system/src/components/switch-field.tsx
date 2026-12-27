import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import type { FixedLook } from "@workspace/design-system/lib/fixed-look";
import type { ReactNode } from "react";

type SwitchFieldProps = FixedLook<{
	checked: boolean;
	onCheckedChange: (checked: boolean) => void;
	/** Its label, which can be pressed too. */
	children: ReactNode;
}>;

/** A setting that is on or off, and takes effect at once. */
export function SwitchField({ checked, onCheckedChange, children }: SwitchFieldProps) {
	return (
		// `after:hidden` removes the touch area ui-sdk lays over a label: this one is already 44 px high.
		<label className="flex min-h-11 cursor-pointer items-center gap-3 self-start text-base after:hidden">
			<Switch
				checked={checked}
				className="h-8 w-12 shrink-0 rounded-full border-2 border-text bg-surface p-1 outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid data-checked:border-text data-checked:bg-text"
				onCheckedChange={onCheckedChange}
			>
				<SwitchThumb className="size-4 rounded-full bg-text data-checked:bg-surface" />
			</Switch>
			<span>{children}</span>
		</label>
	);
}
