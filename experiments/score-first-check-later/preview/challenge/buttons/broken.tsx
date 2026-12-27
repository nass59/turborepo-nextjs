import { startTransition, useOptimistic, useState } from "react";
import { Heart, type LikeButtonProps } from "../../try-it/heart";

/** Broken on purpose: it never changes `liked`, so the like goes away with the guess. */
export function LikeButton({ save, ...heart }: LikeButtonProps) {
	const [liked] = useState(false);
	const [shown, showGuess] = useOptimistic(liked);

	function press() {
		startTransition(async () => {
			showGuess(!liked);
			await save();
		});
	}

	return <Heart {...heart} liked={shown} onPress={press} />;
}
