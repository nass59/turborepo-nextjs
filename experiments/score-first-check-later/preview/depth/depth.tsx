"use client";

import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Tabs } from "@workspace/design-system/components/tabs";
import { Text } from "@workspace/design-system/components/text";
import { type ComponentProps, useEffect, useState } from "react";
import { UNDER_THE_HOOD } from "../parts";
import { PlainWords } from "./plain-words";
import { UnderTheHood } from "./under-the-hood";
import { UsingItWell } from "./using-it-well";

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

type DepthProps = ComponentProps<typeof PlainWords> & ComponentProps<typeof UnderTheHood>;

/** CONTEXT.md: Depth. Each one gives the visitor something to do, on the two hearts at the top of the page. */
export function Depth({ difference, onCompare, waiting, ...press }: DepthProps) {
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
							{
								value: "plain-words",
								name: "In plain words",
								content: (
									<PlainWords difference={difference} onCompare={onCompare} waiting={waiting} />
								),
							},
							{ value: "using-it-well", name: "Using it well", content: <UsingItWell /> },
							{
								value: "under-the-hood",
								name: "Under the hood",
								content: <UnderTheHood {...press} waiting={waiting} />,
							},
						]}
						value={depth}
					/>
				</Stack>
			</Card>
		</div>
	);
}
