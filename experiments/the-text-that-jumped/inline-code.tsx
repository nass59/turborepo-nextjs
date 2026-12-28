import type { ReactNode } from "react";

/** A name from the code, inside a sentence. */
export function Code({ children }: { children: ReactNode }) {
	return <code className="rounded-control bg-soft px-1 font-mono text-sm">{children}</code>;
}
