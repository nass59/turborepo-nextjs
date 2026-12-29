"use client";

import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { cn } from "cn";
import { useEffect, useState } from "react";

/** As long as the shade takes to come down: `duration-300`. */
const CLOSING = 300;

type WindowSwitchProps = {
	/** What it turns on, for people who don't see the drawing. */
	label: string;
	/** On is night. */
	checked: boolean;
	onCheckedChange: (checked: boolean) => void;
};

/**
 * A plane's window whose shade changes the time of day: it comes down, and night has fallen when it goes up again.
 * What shows behind the glass follows the theme, so it is right before the page has loaded.
 */
export function WindowSwitch({ label, checked, onCheckedChange }: WindowSwitchProps) {
	const [isClosing, setIsClosing] = useState(false);

	useEffect(() => {
		if (!isClosing) {
			return;
		}

		const timer = setTimeout(() => {
			onCheckedChange(!checked);
			setIsClosing(false);
		}, CLOSING);

		return () => clearTimeout(timer);
	}, [isClosing, checked, onCheckedChange]);

	function press() {
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
			onCheckedChange(!checked);
		} else {
			// A second press while the shade comes down changes your mind.
			setIsClosing(!isClosing);
		}
	}

	return (
		<Switch
			aria-label={label}
			checked={checked}
			className="group relative block h-11 w-8 cursor-pointer overflow-hidden rounded-full border-3 border-text bg-sea p-0 outline-none outline-focus focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
			onCheckedChange={press}
		>
			<span aria-hidden className="absolute right-1 bottom-4 size-3 rounded-full bg-sun" />
			<span aria-hidden className="absolute inset-x-0 bottom-0 h-3 bg-depth" />
			<SwitchThumb
				className={cn(
					"absolute inset-0 m-0 size-full rounded-none border-text border-b-2 bg-wall transition-transform duration-300 ease-in-out motion-reduce:transition-none",
					isClosing ? "translate-y-0" : "-translate-y-3/4 group-hover:-translate-y-2/3",
				)}
			/>
		</Switch>
	);
}
