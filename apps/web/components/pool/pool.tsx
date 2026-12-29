"use client";

import { Text } from "@workspace/design-system/components/text";
import { cn } from "@workspace/design-system/lib/utils";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { TextLink } from "../text-link";
import type { PoolScene } from "./scene/scene";

/**
 * The page for an address that doesn't exist. The server draws the words on plain water. In the browser it becomes a
 * pool in 3D, with floats to throw. three.js is only loaded here.
 */
export function Pool({ title }: { title: string }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const words = useRef<HTMLDivElement>(null);
	const [scene, setScene] = useState<PoolScene | null>(null);
	const { resolvedTheme } = useTheme();
	const isNight = resolvedTheme === "dark";

	useEffect(() => {
		const element = canvas.current;
		// Asked for here, because three.js writes an error in the console when there is no WebGL.
		const context = element?.getContext("webgl2", { antialias: true });
		const corner = words.current;

		if (!element || !context || !corner) {
			return;
		}

		let created: PoolScene | null = null;
		let hasLeft = false;

		import("./scene/scene")
			.then(({ createPoolScene }) => {
				if (hasLeft) {
					return;
				}

				created = createPoolScene({
					canvas: element,
					context,
					words: corner,
					still: matchMedia("(prefers-reduced-motion: reduce)").matches,
				});
				setScene(created);
			})
			.catch((error: unknown) => {
				// The words and the link stay.
				console.warn("The 3D pool could not start", error);
			});

		return () => {
			hasLeft = true;
			created?.dispose();
			setScene(null);
		};
	}, []);

	useEffect(() => scene?.setNight(isNight), [scene, isNight]);

	return (
		<section
			aria-label={title}
			className="relative -mt-16 h-svh min-h-160 overflow-hidden bg-field text-on-field"
		>
			<canvas
				aria-hidden
				className={cn(
					"absolute inset-0 size-full touch-manipulation transition-opacity duration-300 ease-out",
					scene ? "opacity-100" : "opacity-0",
				)}
				ref={canvas}
			/>
			<div className="pointer-events-none relative px-4 pt-16 md:px-12">
				<div className="flex w-fit flex-col gap-3" ref={words}>
					<Text size="hero" tone="on-field">
						{title}
					</Text>
					<Text size="lead" tone="on-field">
						There is no page at this address.
					</Text>
					<div className="pointer-events-auto self-start md:text-lg">
						<TextLink href="/">Go to the homepage</TextLink>
					</div>
					{/* Last, so nothing moves when it appears. */}
					{scene && !scene.still && (
						<Text tone="on-field">Or throw a float while you are here.</Text>
					)}
				</div>
			</div>
		</section>
	);
}
