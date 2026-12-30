import { Button } from "@ui-sdk/react/button";
import type { FixedLook } from "@workspace/design-system/lib/fixed-look";
import type { ComponentProps } from "react";

/**
 * Opens a `SidePanel`. A tab on the edge of a wide screen; where that would cover the text, it comes after the page's
 * content. Apart from the panel, so a page can load the panel only when someone wants it.
 */
export function SidePanelButton(props: FixedLook<ComponentProps<typeof Button>>) {
	return (
		<Button
			{...props}
			aria-haspopup="dialog"
			className="mx-auto mt-12 flex h-auto min-h-11 cursor-pointer items-center rounded-control border-2 border-on-float bg-float px-4 font-semibold text-on-float text-sm transition duration-150 ease-out hover:bg-action xl:fixed xl:top-1/2 xl:right-0 xl:z-10 xl:mt-0 xl:min-h-0 xl:w-11 xl:-translate-y-1/2 xl:rounded-r-none xl:border-r-0 xl:reads-down outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
		/>
	);
}
