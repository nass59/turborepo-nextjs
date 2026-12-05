import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExperiment, listExperiments } from "@/lib/experiments";

export function generateStaticParams() {
	return listExperiments().flatMap((e) =>
		e.experiment.steps.map((_, i) => ({ experiment: e.slug, step: String(i + 1) })),
	);
}

async function find(params: PageProps<"/[experiment]/[step]">["params"]) {
	const { experiment: slug, step } = await params;
	const entry = getExperiment(slug);
	const current = entry?.steps[Number(step) - 1];
	if (!entry || !current || String(Number(step)) !== step) notFound();
	return { entry, current };
}

export async function generateMetadata({
	params,
}: PageProps<"/[experiment]/[step]">): Promise<Metadata> {
	const { entry, current } = await find(params);
	return { title: `${current.title} · ${entry.experiment.title}`, description: current.text };
}

/** The Step itself is drawn by the Experiment layout; this segment only gives it a URL. */
export default async function StepPage({ params }: PageProps<"/[experiment]/[step]">) {
	await find(params);
	return null;
}
