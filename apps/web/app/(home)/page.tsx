import Link from "next/link";
import { listExperimentLinks } from "@/lib/experiments";
import { ExperimentCards } from "@/components/experiment-cards";

/** `/`: what the site is, then every Experiment as a card. */
export default function Page() {
	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-10 md:px-6 md:py-14">
			<header className="flex max-w-2xl flex-col gap-3">
				<h1 className="text-balance font-bold text-3xl tracking-tight md:text-4xl">
					Watch real code run, step by step
				</h1>
				<p className="text-pretty text-lg text-muted-foreground">
					Each Experiment runs the real code of one Next.js, Turborepo, Vercel or AI feature and
					draws what happens. Step through the recorded Trace, or press Run on a Live one and watch
					your own.
				</p>
			</header>
			<ExperimentCards experiments={listExperimentLinks()} />
			<Link
				className="self-start rounded-xl text-muted-foreground text-sm outline-none transition-colors duration-150 ease-out hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
				href="/factory"
			>
				This site writes and retests its own Experiments. See the Factory →
			</Link>
		</div>
	);
}
