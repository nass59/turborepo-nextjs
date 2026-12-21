"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// An allowlist of whole paths, so an Experiment, a Demo page or a 404 never gets a footer. The first
// layout segment is not enough: `/experiments/nope` matches `/[experiment]/[step]` and shares it.
const SHOWS_FOOTER = ["/", "/experiments", "/factory"];

/** Shows the footer on the listed routes only. It reads the path, so render it inside Suspense. */
export function FooterGate({ children }: { children: ReactNode }) {
	return SHOWS_FOOTER.includes(usePathname()) ? children : null;
}
