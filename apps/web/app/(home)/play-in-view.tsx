"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

/** Sets `data-play` once its children scroll into view, so CSS can run their motion one time there. */
export function PlayInView({ className, children }: { className?: string; children: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null);
	const [play, setPlay] = useState(false);

	useEffect(() => {
		const el = ref.current;

		if (!el) {
			return;
		}

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry?.isIntersecting) {
					setPlay(true);
					observer.disconnect();
				}
			},
			{ threshold: 0.4 },
		);
		observer.observe(el);

		return () => observer.disconnect();
	}, []);

	return (
		<div className={className} data-play={play || undefined} ref={ref}>
			{children}
		</div>
	);
}
