import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { Metadata } from "next";
import { BagsToScale } from "@/components/baggage/bags-to-scale";
import { ItemDrawing } from "@/components/baggage/item-drawing";
import { Container } from "@/components/container";
import { PageHero } from "@/components/page-hero";
import { BAGS, LEFT_BEHIND, SPECIAL_ITEMS } from "@/lib/baggage";

export const metadata: Metadata = {
	title: "Baggage rules",
	description: "What you can bring on a Next Airlines flight: sizes, weights and what stays home.",
};

export default function BaggagePage() {
	return (
		<Stack gap={12}>
			<PageHero
				lead="Every passenger may bring one of each, at no extra cost. The planes are small, so the sizes matter."
				title="Three bags, one small plane"
			>
				<BagsToScale />
			</PageHero>
			<Container>
				<Stack gap={16}>
					<ul className="grid gap-8 md:grid-cols-3">
						{BAGS.map(({ slug, name, size, kg, note }) => (
							<li className="border-text border-t-2 pt-3" key={slug}>
								<Stack gap={2}>
									<Text size="heading">{name}</Text>
									<p className="font-bold text-lg">
										{size.height} × {size.width} × {size.depth} cm, {kg} kg
									</p>
									<Text>{note}</Text>
								</Stack>
							</li>
						))}
					</ul>
					<Stack gap={6}>
						<Text size="heading">Good to know</Text>
						<Rules items={SPECIAL_ITEMS} />
					</Stack>
					<Stack gap={6}>
						<Text size="heading">What stays on the ground</Text>
						<Rules items={LEFT_BEHIND} refused />
					</Stack>
				</Stack>
			</Container>
		</Stack>
	);
}

type RulesProps = {
	items: typeof SPECIAL_ITEMS | typeof LEFT_BEHIND;
	/** They can't fly. */
	refused?: boolean;
};

function Rules({ items, refused = false }: RulesProps) {
	return (
		<ul className="grid gap-x-12 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
			{items.map(({ slug, name, rule }) => (
				<li className="flex items-center gap-4" key={slug}>
					<ItemDrawing item={slug} refused={refused} />
					<div>
						<h3 className="font-bold text-lg">{name}</h3>
						<p className="text-pretty">{rule}</p>
					</div>
				</li>
			))}
		</ul>
	);
}
