"use client";

import { Button } from "@workspace/design-system/components/ui/button";
import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

// Both icons render and CSS picks one, so the server markup matches before the theme is known.
export function ThemeToggle() {
	const { resolvedTheme, setTheme } = useTheme();

	return (
		<Button
			aria-label="Toggle dark theme"
			onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
			size="icon"
			variant="ghost"
		>
			<SunIcon aria-hidden className="hidden dark:block" />
			<MoonIcon aria-hidden className="dark:hidden" />
		</Button>
	);
}
