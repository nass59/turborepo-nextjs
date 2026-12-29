import { Text } from "@workspace/design-system/components/text";
import Link from "next/link";
import { directFrom, type ISLANDS } from "@/lib/islands";
import { IslandModel } from "./island-model";

type ListedIsland = (typeof ISLANDS)[number];

/** Islands as tickets, each leading to its page. */
export function IslandTickets({ islands }: { islands: readonly ListedIsland[] }) {
	return (
		<ul className="grid gap-6 lg:grid-cols-2">
			{islands.map((island) => (
				<Ticket island={island} key={island.slug} />
			))}
		</ul>
	);
}

const NOTCH = "absolute -left-3 size-6 rounded-full bg-page";

function Ticket({ island }: { island: ListedIsland }) {
	const { slug, name, code, summary } = island;

	return (
		<li className="relative flex overflow-hidden rounded-panel bg-surface transition-transform duration-150 ease-out hover:-translate-y-1 has-focus-visible:outline-3 has-focus-visible:outline-focus has-focus-visible:outline-offset-2">
			<div className="hidden w-48 shrink-0 items-center bg-field p-2 sm:flex" data-island={slug}>
				<IslandModel island={slug} />
			</div>
			<div className="flex flex-1 flex-col gap-2 p-4">
				<Text as="h3" size="heading">
					{/* The link covers the whole ticket, stub included. */}
					<Link
						className="outline-none after:absolute after:inset-0 after:z-10"
						href={`/islands/${slug}`}
					>
						{name}
					</Link>
				</Text>
				<Text size="small">{summary}</Text>
				<Text size="small" tone="quiet">
					Direct from{" "}
					{directFrom(slug)
						.map((other) => other.code)
						.join(", ")}
				</Text>
			</div>
			<div className="relative flex w-24 shrink-0 items-center justify-center border-on-action border-l-2 border-dashed bg-action text-on-action">
				<span aria-hidden className={`${NOTCH} -top-3`} />
				<span aria-hidden className={`${NOTCH} -bottom-3`} />
				<span className="font-extrabold font-stretch-60% font-title text-4xl">{code}</span>
			</div>
		</li>
	);
}
