"use client";

import { cn } from "@workspace/design-system/lib/utils";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { findIsland } from "@/lib/islands";
import colours from "./island-colours.module.css";

/**
 * Gives the header the colours of the Island whose page is open. It reads the address: Next.js keeps the pages a
 * visitor has left in the document, hidden, so what the document contains doesn't tell which page is open.
 */
export function HeaderColours({ children }: { children: ReactNode }) {
	const [, section, slug = ""] = usePathname().split("/");
	const island = section === "islands" ? findIsland(slug) : undefined;

	return <div className={cn(island && [colours[island.slug], colours.header])}>{children}</div>;
}
