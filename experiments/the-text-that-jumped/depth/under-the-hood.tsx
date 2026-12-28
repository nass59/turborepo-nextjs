import { DepthPart } from "@workspace/design-system/components/depth";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { BottomList } from "./bottom-list";

/** CONTEXT.md: Depth. What React compares, and a press where the index does no harm. */
export function UnderTheHood() {
	return (
		<Stack gap={6}>
			<DepthPart title="What React compares">
				<Text>
					React compares the keys before and after. A key it finds again keeps its box. A key that
					is gone loses it, and a new key gets a new one.
				</Text>
				<Text>
					What you type here lives in the box itself, not in the row’s data. So it goes where the
					box goes, and leaves with it.
				</Text>
			</DepthPart>
			<DepthPart title="Add at the bottom instead">
				<Text>This list uses the index too. Add a row, and look at Ada’s note.</Text>
				<BottomList />
			</DepthPart>
		</Stack>
	);
}
