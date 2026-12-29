import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { Container } from "@/components/container";
import { IslandHero } from "@/components/island-hero";
import { IslandTickets } from "@/components/island-tickets";
import { ISLANDS } from "@/lib/islands";

export default function HomePage() {
	return (
		<Stack gap={12}>
			<IslandHero
				island="maravelle"
				label="Welcome to the Tamarinds"
				lead="Next Airlines flies turboprops between the six islands of the Tamarinds."
				title="Small planes between small islands"
			/>
			<Container>
				<Stack gap={6}>
					<Text size="heading">Where we fly</Text>
					<IslandTickets islands={ISLANDS} />
				</Stack>
			</Container>
		</Stack>
	);
}
