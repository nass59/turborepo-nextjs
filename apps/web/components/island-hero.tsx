import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { ViewTransition } from "react";
import type { IslandSlug } from "@/lib/islands";
import { Container } from "./container";
import { IslandModel } from "./island-model";

type IslandHeroProps = { island: IslandSlug; label: string; title: string; lead: string };

/** The top of a page, on the colour of the sea: words on one side, its model on the other. */
export function IslandHero({ island, label, title, lead }: IslandHeroProps) {
	return (
		<div className="-mt-16 overflow-hidden bg-field pt-16">
			<Container>
				<div className="grid items-center gap-8 py-8 lg:grid-cols-5">
					<div className="lg:col-span-2">
						<Stack>
							<Text size="small" tone="on-field">
								{label}
							</Text>
							{/* On the map, it is the title of the Island's card. */}
							<ViewTransition default="none" name={`island-${island}`} share="auto">
								<Text size="poster" tone="on-field">
									{title}
								</Text>
							</ViewTransition>
							<Text size="lead" tone="on-field">
								{lead}
							</Text>
						</Stack>
					</div>
					<div className="lg:col-span-3">
						<IslandModel island={island} plane />
					</div>
				</div>
			</Container>
		</div>
	);
}
