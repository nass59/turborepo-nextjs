import { startTransition, useOptimistic, useState } from "react";
import { Heart, type LikeButtonProps } from "./heart";

export function LikeButton({ save, ...heart }: LikeButtonProps) {
	const [liked, setLiked] = useState(false);
	const [shown, showGuess] = useOptimistic(liked);

	function press() {
		startTransition(async () => {
			showGuess(!liked);
			const { ok } = await save();

			if (ok) {
				startTransition(() => setLiked(!liked));
			}
		});
	}

	return <Heart {...heart} liked={shown} onPress={press} />;
}
