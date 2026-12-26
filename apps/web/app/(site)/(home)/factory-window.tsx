"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import type { FactoryScene as Scene } from "@/app/(site)/factory/scene";

// The drawing is ~650 KB: its own chunk, fetched only when the window nears the screen.
const FactoryScene = dynamic(() =>
	import("@/app/(site)/factory/scene").then((m) => m.FactoryScene),
);

/** The Factory's scene in a window, loaded when it scrolls within a screen of view. */
export function FactoryWindow(props: ComponentProps<typeof Scene>) {
	const ref = useRef<HTMLDivElement>(null);
	const [near, setNear] = useState(false);

	useEffect(() => {
		const el = ref.current;

		if (!el) {
			return;
		}

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry?.isIntersecting) {
					setNear(true);
					observer.disconnect();
				}
			},
			{ rootMargin: "100% 0px" },
		);
		observer.observe(el);

		return () => observer.disconnect();
	}, []);

	return (
		<div
			className="flex flex-col overflow-hidden rounded-[2rem] border bg-card shadow-sm"
			ref={ref}
		>
			<div className="flex items-center justify-between gap-3 border-b px-5 py-3 font-mono text-xs">
				<span className="truncate text-muted-foreground">
					<span className="text-foreground">The Factory</span> · how this site writes and retests
					its own Experiments
				</span>
				<Link
					className="home-press shrink-0 rounded-full bg-primary px-3 py-1.5 font-semibold text-primary-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
					href="/factory"
				>
					Walk the floor
				</Link>
			</div>
			<div className="min-h-[32rem] bg-canvas p-2 md:p-3">
				{near && <FactoryScene {...props} />}
			</div>
		</div>
	);
}
