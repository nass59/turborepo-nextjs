import { startTransition, useOptimistic, useState } from "react";
import { Heart, type LikeButtonProps } from "../../try-it/heart";

/** Still broken: the guess comes as the action ends, so React drops it at once. */
export function LikeButton({ save, ...heart }: LikeButtonProps) {
	const [liked] = useState(false);
	const [shown, showGuess] = useOptimistic(liked);

	function press() {
		startTransition(async () => {
			await save();
			startTransition(() => showGuess(!liked));
		});
	}

	return <Heart {...heart} liked={shown} onPress={press} />;
}
