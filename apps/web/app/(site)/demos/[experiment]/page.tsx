import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLiveExperiment, listStepsExperiments } from "@/lib/experiments";

export function generateStaticParams() {
	return listStepsExperiments()
		.filter((e) => e.live?.Demo)
		.map((e) => ({ experiment: e.slug }));
}

export const metadata: Metadata = { robots: { index: false } };

/** Serves a Live Experiment's Demo page, unchanged, for the Run endpoint to request and time. */
export default async function DemoPage({ params }: PageProps<"/demos/[experiment]">) {
	const Demo = getLiveExperiment((await params).experiment)?.live.Demo;

	if (!Demo) {
		notFound();
	}

	return <Demo />;
}
