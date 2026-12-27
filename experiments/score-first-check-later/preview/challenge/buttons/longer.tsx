import { startTransition, useOptimistic, useState } from "react";
import { Heart, type LikeButtonProps } from "../../try-it/heart";

const oneSecond = () => new Promise((resolve) => setTimeout(resolve, 1000));

/** Still broken: the guess stays one second longer, then goes away. */
export function LikeButton({ save, ...heart }: LikeButtonProps) {
	const [liked] = useState(false);
	const [shown, showGuess] = useOptimistic(liked);

	function press() {
		startTransition(async () => {
			showGuess(!liked);
			await save();
			await oneSecond();
		});
	}

	return <Heart {...heart} liked={shown} onPress={press} />;
}
