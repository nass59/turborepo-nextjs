import Link from "next/link";
import { listExperiments } from "@/lib/experiments";

export default function Page() {
	return (
		<section className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-4 py-24">
			<h1 className="font-bold text-3xl tracking-tight md:text-5xl">Turborepo Next.js</h1>
			<ul className="space-y-3">
				{listExperiments().map(({ slug, experiment }) => (
					<li key={slug}>
						<Link
							className="font-semibold text-lg underline underline-offset-4"
							href={`/${slug}/1`}
						>
							{experiment.title}
						</Link>
						<p className="text-muted-foreground">{experiment.summary}</p>
					</li>
				))}
			</ul>
		</section>
	);
}
