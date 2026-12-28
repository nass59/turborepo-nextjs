import { ActionButton } from "@workspace/design-system/components/action-button";
import { JumpLink } from "@workspace/design-system/components/jump-link";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { TRY_IT } from "../parts";
import type { KeyChoice, PressTrace } from "../try-it/events";
import { Part } from "./part";
import { noteIn } from "./read-press";

type PlainWordsProps = {
	/** The visitor's last press, once there is one. */
	trace?: PressTrace;
	/** Puts the list back with this key, then adds a row on top. */
	onAddWith: (key: KeyChoice) => void;
};

/** CONTEXT.md: Depth. The idea, without the name of any function. */
export function PlainWords({ trace, onAddWith }: PlainWordsProps) {
	const words = trace && noteIn(trace);

	return (
		<Stack gap={6}>
			<Part title="The idea">
				<Text>
					When the list changes, React keeps the boxes it can recognise. It looks only at the key,
					never at the name.
				</Text>
				<Text>
					If the key is the row’s place, the first box stays first, whoever is beside it now. If the
					key belongs to the row, the box follows its row.
				</Text>
			</Part>
			<Part title="Compare the two">
				<Text>Each button puts back the list at the top of the page, then adds a row.</Text>
				<Stack row>
					<ActionButton onClick={() => onAddWith("index")}>Add a row with the index</ActionButton>
					<ActionButton onClick={() => onAddWith("id")}>Add a row with the id</ActionButton>
				</Stack>
				{/* Room for the answer, so that nothing below moves. A long note must not push the page sideways. */}
				<div className="min-h-12 wrap-anywhere" role="status">
					{words && (
						<Text>
							<strong>Your last press:</strong> {words}
						</Text>
					)}
				</div>
				<div>
					<JumpLink to={TRY_IT}>See the list</JumpLink>
				</div>
			</Part>
		</Stack>
	);
}
