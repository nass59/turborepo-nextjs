"use client";

import type { PropsWithChildren } from "react";
import { Analytics } from "@/components/analytics";
import { ThemeProvider } from "@/components/theme-provider";

export const RootProviders = ({ children }: PropsWithChildren) => (
	<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
		{children}
		<Analytics />
	</ThemeProvider>
);
