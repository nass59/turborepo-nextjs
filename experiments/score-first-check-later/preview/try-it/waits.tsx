import { useState } from "react";
import { Heart, type LikeButtonProps } from "./heart";

export function LikeButton({ save, ...heart }: LikeButtonProps) {
	const [liked, setLiked] = useState(false);

	async function press() {
		const { ok } = await save();

		if (ok) {
			setLiked(!liked);
		}
	}

	return <Heart {...heart} liked={liked} onPress={press} />;
}
