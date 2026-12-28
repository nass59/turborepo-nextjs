import { ActionButton } from "@workspace/design-system/components/action-button";
import { Stack } from "@workspace/design-system/components/stack";
import { type Dispatch, type SetStateAction, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { CountEvent } from "./events";

/** The code of the Demo: what a press does with the count. */
export type Add = (count: number, setCount: Dispatch<SetStateAction<number>>) => void;

type CounterProps = {
	name: string;
	add: Add;
	/** What the press did, measured on the page. */
	onPress: (events: CountEvent[]) => void;
};

/** A count, and the button that adds to it. */
export function Counter({ name, add, onPress }: CounterProps) {
	const [count, setCount] = useState(0);
	const shown = useRef<HTMLElement>(null);

	function press() {
		const start = performance.now();
		// At once: the page is read right after React changes it.
		flushSync(() => add(count, setCount));

		onPress([
			{ type: "pressed", t: 0, data: { count } },
			{
				type: "shown",
				t: performance.now() - start,
				data: { count: Number(shown.current?.textContent) },
			},
		]);
	}

	return (
		<Stack row>
			<ActionButton onClick={press}>{name}</ActionButton>
			<strong aria-label={`Count of “${name}”`} ref={shown} role="status">
				{count}
			</strong>
		</Stack>
	);
}
