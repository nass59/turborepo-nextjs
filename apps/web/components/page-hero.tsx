import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { ReactNode } from "react";
import { Container } from "./container";

type PageHeroProps = {
	title: string;
	lead: string;
	/** A drawing, beside the words. */
	children: ReactNode;
};

/** The top of a page about the airline, on the colour of the sea. */
export function PageHero({ title, lead, children }: PageHeroProps) {
	return (
		<div className="-mt-16 overflow-hidden bg-field pt-16">
			<Container>
				<div className="grid items-center gap-8 py-8 lg:grid-cols-5">
					<div className="lg:col-span-2">
						<Stack gap={6}>
							<Text size="title" tone="on-field">
								{title}
							</Text>
							<Text size="lead" tone="on-field">
								{lead}
							</Text>
						</Stack>
					</div>
					<div className="lg:col-span-3">{children}</div>
				</div>
			</Container>
		</div>
	);
}
