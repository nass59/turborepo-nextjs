import { BehindThisPage, StoryInvitation } from "@workspace/learning/behind-this-page";
import { type ReactNode, Suspense } from "react";

/** Part of the learning layer: packages/learning/README.md says how to remove it. */
export default function LearningTemplate({ children }: { children: ReactNode }) {
	return (
		<>
			{children}
			{/* The address of an unknown Island is only known when it is asked for. */}
			<Suspense>
				<BehindThisPage />
				<StoryInvitation />
			</Suspense>
		</>
	);
}
