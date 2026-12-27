import { startTransition, useOptimistic, useState } from "react";
import { Heart, type LikeButtonProps } from "../../try-it/heart";

/** Half repaired: the like stays, but nothing shows until the server answers. */
export function LikeButton({ save, ...heart }: LikeButtonProps) {
	const [liked, setLiked] = useState(false);
	const [shown] = useOptimistic(liked);

	function press() {
		startTransition(async () => {
			const { ok } = await save();

			if (ok) {
				startTransition(() => setLiked(!liked));
			}
		});
	}

	return <Heart {...heart} liked={shown} onPress={press} />;
}
