import type { ReactNode } from "react";
import { Main } from "@/components/main";

/** Hands-on pages: the whole screen is the Experiment's, with no header, side menu or footer (ADR 0019). */
export default function HandsOnLayout({ children }: { children: ReactNode }) {
	return <Main>{children}</Main>;
}
