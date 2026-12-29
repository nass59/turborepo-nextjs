"use client";

import { WindowSwitch } from "@workspace/design-system/components/window-switch";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const never = () => () => {};

/** Day or night on the whole site, from a cabin window. */
export function NightSwitch() {
	const { resolvedTheme, setTheme } = useTheme();
	// The server doesn't know the theme, so the first render must not either.
	const isNight = useSyncExternalStore(
		never,
		() => resolvedTheme === "dark",
		() => false,
	);

	return (
		<WindowSwitch
			checked={isNight}
			label="Night"
			onCheckedChange={(next) => setTheme(next ? "dark" : "light")}
		/>
	);
}
