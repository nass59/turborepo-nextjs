import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";

export default function HomePage() {
	return (
		<Stack>
			<Text size="title">Small planes between small islands</Text>
			<Text size="lead" tone="quiet">
				Next Airlines flies turboprops across the Skerries.
			</Text>
		</Stack>
	);
}
