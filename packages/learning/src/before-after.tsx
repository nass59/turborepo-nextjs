import { Text } from "@workspace/design-system/components/text";
import { cn } from "@workspace/design-system/lib/utils";
import Image from "next/image";
import type { Chapter } from "./chapters";
import { Snippet } from "./snippet";

type BeforeAfterProps = Pick<Chapter, "before" | "after"> & {
	/** One above the other, where there is no room for two. */
	stacked?: boolean;
	withCode?: boolean;
};

/** What changed for the Passenger and, `withCode`, in the code. */
export function BeforeAfter({
	before,
	after,
	stacked = false,
	withCode = false,
}: BeforeAfterProps) {
	const moments = [
		{ name: "Before", ...before },
		{ name: "After", ...after },
	];

	return (
		<div className={cn("grid gap-8", !stacked && "md:grid-cols-2")}>
			{moments.map(({ name, picture, alt, text, code, source }) => (
				<div className="flex min-w-0 flex-col gap-3" key={name}>
					<p className="font-bold text-lg">{name}</p>
					<Image
						alt={alt}
						className="h-auto w-full rounded-panel border-2 border-line"
						sizes={stacked ? "28rem" : "(min-width: 48rem) 35rem, 100vw"}
						src={picture}
					/>
					<Text>{text}</Text>
					{withCode && (
						<Snippet code={code} label={`The code, ${name.toLowerCase()}`} source={source} />
					)}
				</div>
			))}
		</div>
	);
}
