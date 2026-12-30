import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/container";
import { IslandHero } from "@/components/island-hero";
import { IslandTickets } from "@/components/island-tickets";
import { directFrom, findIsland, ISLANDS } from "@/lib/islands";

type Props = PageProps<"/islands/[slug]">;

// Next.js asks for a frame that every Island's page could share. There is none: the title, the colours and the drawing are
// all the Island's own. The pages are still built ahead of time.
export const instant = false;

export const generateStaticParams = () => ISLANDS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const island = findIsland((await params).slug);

	return island ? { title: island.name, description: island.summary } : {};
}

export default async function IslandPage({ params }: Props) {
	const island = findIsland((await params).slug);

	if (!island) {
		notFound();
	}

	return (
		<Stack gap={12}>
			<IslandHero
				island={island.slug}
				label={`The Tamarinds, ${island.code}`}
				lead={island.description}
				title={island.name}
			/>
			<Container>
				<Stack gap={12}>
					<Stack>
						<Text size="heading">What to go for</Text>
						<ul className="grid gap-4 md:grid-cols-3">
							{island.highlights.map((highlight) => (
								<li className="border-text border-t-2 pt-3 text-lg" key={highlight}>
									{highlight}
								</li>
							))}
						</ul>
					</Stack>
					<Stack gap={6}>
						<Text size="heading">Direct from {island.name}</Text>
						<IslandTickets islands={directFrom(island.slug)} />
					</Stack>
				</Stack>
			</Container>
		</Stack>
	);
}
