"use client";

import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Tabs } from "@workspace/design-system/components/tabs";
import { Text } from "@workspace/design-system/components/text";
import { UNDER_THE_HOOD } from "@workspace/design-system/lib/page-ids";
import { type ReactNode, useEffect, useState } from "react";

type DepthName = "plain-words" | "using-it-well" | "under-the-hood";

const LINK = `#${UNDER_THE_HOOD}`;

/** The Depth on show. A link to `#under-the-hood` opens that one, from this page or from another. */
function useDepth() {
	const [depth, setDepth] = useState<DepthName>("plain-words");

	useEffect(() => {
		const open = () => setDepth("under-the-hood");
		const followAddress = () => window.location.hash === LINK && open();

		// The address doesn't change when the same link is pressed again, so its press counts too.
		function followPress({ target }: MouseEvent) {
			if (target instanceof Element && target.closest(`a[href="${LINK}"]`)) {
				open();
			}
		}

		followAddress();
		window.addEventListener("hashchange", followAddress);
		document.addEventListener("click", followPress);

		return () => {
			window.removeEventListener("hashchange", followAddress);
			document.removeEventListener("click", followPress);
		};
	}, []);

	return [depth, setDepth] as const;
}

/** Each one gives the visitor something to do. */
type DepthProps = { plainWords: ReactNode; usingItWell: ReactNode; underTheHood: ReactNode };

/** CONTEXT.md: Depth. */
export function Depth({ plainWords, usingItWell, underTheHood }: DepthProps) {
	const [depth, setDepth] = useDepth();

	return (
		<div className="scroll-mt-6" id={UNDER_THE_HOOD}>
			<Card runs="In your browser">
				<Stack gap={6}>
					<Text size="heading">Go as deep as you like</Text>
					<Tabs
						aria-label="Depth"
						onValueChange={setDepth}
						tabs={[
							{ value: "plain-words", name: "In plain words", content: plainWords },
							{ value: "using-it-well", name: "Using it well", content: usingItWell },
							{ value: "under-the-hood", name: "Under the hood", content: underTheHood },
						]}
						value={depth}
					/>
				</Stack>
			</Card>
		</div>
	);
}

/** One idea of a Depth, under its own title. */
export function DepthPart({ title, children }: { title: string; children: ReactNode }) {
	return (
		<Stack gap={2}>
			<Text as="h3" size="lead">
				<strong>{title}</strong>
			</Text>
			{children}
		</Stack>
	);
}
