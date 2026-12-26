"use client";

import { WithBottomBar } from "@workspace/design-system/components/bottom-bar";
import { Find, type Question } from "@workspace/design-system/components/find";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import type { ReactNode } from "react";
import { matchesSearch } from "@/lib/navigation";

type HandsOnToolsProps = { questions: Question[]; children: ReactNode };

/** A Hands-on page inside its bottom bar, connected to the site's addresses and theme. */
export function HandsOnTools({ questions, children }: HandsOnToolsProps) {
	const router = useRouter();
	const { resolvedTheme, setTheme } = useTheme();

	const find = (
		<Find
			dark={resolvedTheme === "dark"}
			matches={matchesSearch}
			onDarkChange={(dark) => setTheme(dark ? "dark" : "light")}
			onOpen={(path) => router.push(path)}
			questions={questions}
		/>
	);

	return <WithBottomBar find={find}>{children}</WithBottomBar>;
}
