"use client";

import { Card } from "@workspace/design-system/components/card";
import { Stack } from "@workspace/design-system/components/stack";
import { Tabs } from "@workspace/design-system/components/tabs";
import { Text } from "@workspace/design-system/components/text";
import { type ComponentProps, useEffect, useState } from "react";
import { UNDER_THE_HOOD } from "../parts";
import { type Recorder, useTrace } from "../try-it/recorder";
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

type DepthProps = Pick<ComponentProps<typeof PlainWords>, "onAddWith"> &
	Pick<ComponentProps<typeof UnderTheHood>, "recorded" | "vocabulary"> & { recorder: Recorder };

/** CONTEXT.md: Depth. Each one gives the visitor something to do. It follows the recorder by itself, like the Prediction. */
export function Depth({ recorder, onAddWith, recorded, vocabulary }: DepthProps) {
	const [depth, setDepth] = useDepth();
	const trace = useTrace(recorder);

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
								content: <PlainWords onAddWith={onAddWith} trace={trace} />,
							},
							{ value: "using-it-well", name: "Using it well", content: <UsingItWell /> },
							{
								value: "under-the-hood",
								name: "Under the hood",
								content: <UnderTheHood recorded={recorded} trace={trace} vocabulary={vocabulary} />,
							},
						]}
						value={depth}
					/>
				</Stack>
			</Card>
		</div>
	);
}
