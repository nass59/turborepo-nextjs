import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { Archipelago } from "@/components/archipelago/archipelago";
import { Container } from "@/components/container";
import { IslandTickets } from "@/components/island-tickets";
import { ISLANDS } from "@/lib/islands";

export default function HomePage() {
	return (
		<Stack gap={12}>
			<Archipelago title="Fly between the six islands of the Tamarinds" />
			<Container>
				<Stack gap={6}>
					<Text size="heading">Where we fly</Text>
					<IslandTickets islands={ISLANDS} />
				</Stack>
			</Container>
		</Stack>
	);
}
