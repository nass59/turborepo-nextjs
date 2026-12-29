"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { Container } from "@/components/container";
import { TextLink } from "@/components/text-link";

/** Shown in place of a page that threw. The error itself is never read, so nothing of it can leak. */
export default function ErrorPage({ retry }: { retry: () => void }) {
	return (
		<Container>
			<div className="pt-12">
				<Stack gap={6}>
					<Text size="title">Something went wrong</Text>
					<Text size="lead" tone="quiet">
						This page failed to load, and trying again may fix it.
					</Text>
					<Stack gap={6} row>
						<ActionButton onClick={() => retry()}>Try again</ActionButton>
						<TextLink href="/">Go to the homepage</TextLink>
					</Stack>
				</Stack>
			</div>
		</Container>
	);
}
