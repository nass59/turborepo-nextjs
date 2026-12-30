import { cn } from "@workspace/design-system/lib/utils";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { TitleSeen } from "@/components/archipelago/title-seen";
import { RootProviders } from "@/components/providers/root-providers";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { beranda, bricolage } from "@/config/fonts";
import { baseMetadata, baseViewport } from "@/config/metadata";

import "@workspace/design-system/styles/globals.css";

export const metadata: Metadata = baseMetadata;
export const viewport: Viewport = baseViewport;

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html
			className={cn(bricolage.variable, beranda.variable, "font-sans antialiased")}
			lang="en"
			suppressHydrationWarning
		>
			<body className="flex min-h-screen flex-col" data-a11y="app-root">
				<TitleSeen />
				<a
					className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2"
					data-a11y="skip-link"
					href="#main-content"
				>
					Skip to main content
				</a>
				<RootProviders>
					<SiteHeader />
					<main className="w-full flex-1 pb-16" data-a11y="main" id="main-content" tabIndex={-1}>
						{children}
					</main>
					<SiteFooter />
				</RootProviders>
			</body>
		</html>
	);
}
