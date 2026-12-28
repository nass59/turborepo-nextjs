import { ActionButton } from "@workspace/design-system/components/action-button";
import { DepthPart } from "@workspace/design-system/components/depth";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";

type PlainWordsProps = {
	/** How soon each heart changed on the visitor's last press, if it shows the difference. */
	difference?: string;
	waiting: boolean;
	onCompare: () => void;
};

/** CONTEXT.md: Depth. The idea, without the name of any function. */
export function PlainWords({ difference, waiting, onCompare }: PlainWordsProps) {
	return (
		<Stack gap={6}>
			<div className="grid gap-6 md:grid-cols-2">
				<DepthPart title="The idea">
					<Text>
						Most likes succeed. So one heart shows the result you expect, and the server checks it
						afterwards. If the server says no, the heart goes back.
					</Text>
				</DepthPart>
				<DepthPart title="Picture a football scoreboard">
					<Text>
						The striker scores, and the board shows 1–0 at once. The referee then checks the replay,
						and can take the goal back. The goal is your like, the board is your screen, and the
						referee is the server. But a whole stadium sees the board, and only you see the guess.
					</Text>
				</DepthPart>
			</div>
			<Stack row>
				<ActionButton disabled={waiting} onClick={onCompare}>
					Press both, and compare
				</ActionButton>
			</Stack>
			<div role="status">
				{difference && (
					<Text>
						<strong>Your last press:</strong> {difference} The server needed the same time for both.
					</Text>
				)}
			</div>
		</Stack>
	);
}
