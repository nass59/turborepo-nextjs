import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { ReactNode } from "react";

/** One idea of a Depth, under its own title. */
export function Part({ title, children }: { title: string; children: ReactNode }) {
	return (
		<Stack gap={2}>
			<Text as="h3" size="lead">
				<strong>{title}</strong>
			</Text>
			{children}
		</Stack>
	);
}
