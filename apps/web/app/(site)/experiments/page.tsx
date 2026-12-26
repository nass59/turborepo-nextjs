import type { Metadata } from "next";
import { ExperimentCards } from "@/components/experiment-cards";
import { baseMetadata } from "@/config/metadata";
import { listExperimentLinks } from "@/lib/experiments";

const description =
	"Every Experiment on the site, filterable by Tag and Level, and sorted by when its feature shipped or by topic.";

export const metadata: Metadata = {
	title: "Experiments",
	description,
	// Nested metadata replaces alternates and openGraph whole: without its own URL this page would
	// name the homepage as its canonical page.
	alternates: { canonical: "/experiments" },
	openGraph: { ...baseMetadata.openGraph, url: "/experiments", title: "Experiments", description },
};

/** `/experiments`: every Experiment as a card. `?tag=nextjs` opens it filtered. */
export default function Page() {
	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-10 md:px-6 md:py-14">
			<header className="flex max-w-2xl flex-col gap-3">
				<h1 className="text-balance font-bold text-3xl tracking-tight md:text-4xl">Experiments</h1>
				<p className="text-pretty text-lg text-muted-foreground">
					Each one runs the real code of one feature and draws what happens. Filter by Tag or by
					Level, or sort by when the feature shipped or by topic.
				</p>
				<p className="text-pretty text-muted-foreground text-sm">
					Short means up to 5 Steps, Medium means more. In a Live Experiment you run the code
					yourself; a Recorded one shows a real run we recorded.
				</p>
			</header>
			<ExperimentCards experiments={listExperimentLinks()} />
		</div>
	);
}
