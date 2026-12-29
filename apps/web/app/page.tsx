import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { IslandList } from "@/components/island-list";
import { ISLANDS } from "@/lib/islands";

export default function HomePage() {
	return (
		<Stack gap={16}>
			<Stack>
				<Text size="title">Small planes between small islands</Text>
				<Text size="lead" tone="quiet">
					Next Airlines flies turboprops between the six islands of the Tamarinds.
				</Text>
			</Stack>
			<Stack gap={6}>
				<Text size="heading">Where we fly</Text>
				<IslandList islands={ISLANDS} />
			</Stack>
		</Stack>
	);
}
