import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import type { Metadata } from "next";
import { Container } from "@/components/container";
import { TextLink } from "@/components/text-link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
	return (
		<Container>
			<div className="pt-12">
				<Stack gap={6}>
					<Text size="title">Page not found</Text>
					<Text size="lead" tone="quiet">
						There is no page at this address.
					</Text>
					<Text>
						<TextLink href="/">Go to the homepage</TextLink>
					</Text>
				</Stack>
			</div>
		</Container>
	);
}
