import type { getHandsOn } from "@/lib/experiments";

/** Draws the page a Hands-on Experiment's package exports, live or in preview. */
export function HandsOnPage({ entry }: { entry: NonNullable<ReturnType<typeof getHandsOn>> }) {
	const { Page, experiment, trace, code, testedOn } = entry;

	return <Page code={code} experiment={experiment} testedOn={testedOn} trace={trace} />;
}
