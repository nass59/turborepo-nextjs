"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { Text } from "@workspace/design-system/components/text";
import { cn } from "@workspace/design-system/lib/utils";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
	type CSSProperties,
	type MouseEvent,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
} from "react";
import { TextLink } from "@/components/text-link";
import { directFrom, findIsland, ISLANDS, type IslandSlug } from "@/lib/islands";
import styles from "./archipelago.module.css";
import type { MapScene, Watching } from "./scene/scene";
import { namePoint, outline, project, WHOLE_MAP } from "./view";

type Place = { x: number; y: number; width?: number; height?: number };

/** A place in both views, for archipelago.module.css to choose from. */
const inBothViews = (wide: Place, tall: Place) =>
	Object.fromEntries(
		Object.entries({ wide, tall }).flatMap(([view, place]) =>
			Object.entries(place).map(([key, value]) => [`--${view}-${key}`, value.toFixed(4)]),
		),
		// Safe: React accepts CSS variables, its type doesn't.
	) as CSSProperties;

const NAMES = ISLANDS.map(({ slug, name }) => ({
	slug,
	name,
	style: inBothViews(
		project(WHOLE_MAP.wide, namePoint(slug)),
		project(WHOLE_MAP.tall, namePoint(slug)),
	),
}));

const FLAT_ISLANDS = ISLANDS.map(({ slug }) => ({
	slug,
	style: inBothViews(outline(WHOLE_MAP.wide, slug), outline(WHOLE_MAP.tall, slug)),
}));

/**
 * The map of the Tamarinds. The server draws it flat, with a link on each Island. In the browser it becomes a 3D map,
 * where pressing an Island first flies there. three.js is only loaded here.
 */
export function Archipelago({ title }: { title: string }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const names = useRef(new Map<IslandSlug, HTMLAnchorElement>());
	const visitLink = useRef<HTMLDivElement>(null);
	const [scene, setScene] = useState<MapScene | null>(null);
	const [watching, setWatching] = useState<Watching>("map");
	const router = useRouter();
	const isNight = useTheme().resolvedTheme === "dark";
	const chosen = findIsland(watching);

	function watch(next: Watching) {
		scene?.watch(next);
		setWatching(next);
	}

	function seeWholeMap() {
		if (chosen) {
			names.current.get(chosen.slug)?.focus({ preventScroll: true });
		}

		watch("map");
	}

	function pressName(event: MouseEvent, slug: IslandSlug) {
		const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

		// Without the 3D map, or when we are already there, it is a link like any other.
		if (!scene || scene.still || slug === watching || opensElsewhere) {
			return;
		}

		event.preventDefault();
		watch(slug);
	}

	const pressIsland = useEffectEvent((slug: IslandSlug) => {
		if (scene?.still || slug === watching) {
			router.push(`/islands/${slug}`);
		} else {
			watch(slug);
		}
	});

	const steer = useEffectEvent(() => watch("plane"));

	const placeName = useEffectEvent((slug: IslandSlug, place: { x: number; y: number } | null) => {
		const name = names.current.get(slug);

		if (!name) {
			return;
		}

		name.style.visibility = place ? "" : "hidden";

		if (place) {
			name.style.setProperty("--now-x", place.x.toFixed(4));
			name.style.setProperty("--now-y", place.y.toFixed(4));
		}
	});

	useEffect(() => {
		const element = canvas.current;
		// Asked for here, because three.js writes an error in the console when there is no WebGL.
		const context = element?.getContext("webgl2", { antialias: true });

		if (!element || !context) {
			return;
		}

		let created: MapScene | null = null;
		let hasLeft = false;
		const all = names.current;

		import("./scene/scene")
			.then(({ createScene }) => {
				if (hasLeft) {
					return;
				}

				created = createScene({
					canvas: element,
					context,
					still: matchMedia("(prefers-reduced-motion: reduce)").matches,
					onName: (slug, place) => placeName(slug, place),
					onPick: (slug) => pressIsland(slug),
					onSteer: () => steer(),
				});
				setScene(created);
			})
			.catch((error: unknown) => {
				// The flat map and its links stay.
				console.warn("The 3D map could not start", error);
			});

		return () => {
			hasLeft = true;
			created?.dispose();
			setScene(null);
			setWatching("map");

			for (const name of all.values()) {
				name.style.visibility = "";
				name.style.removeProperty("--now-x");
				name.style.removeProperty("--now-y");
			}
		};
	}, []);

	useEffect(() => scene?.setNight(isNight), [scene, isNight]);

	// The keyboard goes on to the page of the Island it chose.
	useEffect(() => {
		if (chosen) {
			visitLink.current?.querySelector("a")?.focus({ preventScroll: true });
		}
	}, [chosen]);

	return (
		<section
			aria-label="Map of the Tamarinds"
			className={cn(styles.map, "relative -mt-16 h-svh min-h-160 overflow-hidden bg-field")}
			onKeyDown={(event) => event.key === "Escape" && seeWholeMap()}
		>
			<div aria-hidden>
				{FLAT_ISLANDS.map(({ slug, style }) => (
					<div className={cn(styles.placed, styles.flat)} key={slug} style={style} />
				))}
			</div>
			<canvas
				aria-hidden
				className={cn(
					"absolute inset-0 size-full transition-opacity duration-300 ease-out",
					scene ? "opacity-100" : "opacity-0",
				)}
				ref={canvas}
			/>
			<div
				className={cn(
					"pointer-events-none relative mx-auto max-w-6xl px-4 pt-16 transition-opacity duration-300 ease-out md:px-6",
					watching === "map" ? "opacity-100" : "opacity-0",
				)}
			>
				<div className="max-w-xl">
					<Text size="title">{title}</Text>
				</div>
			</div>
			<ul>
				{NAMES.map(({ slug, name, style }) => (
					<li key={slug}>
						<Link
							className={cn(
								styles.placed,
								styles.name,
								"whitespace-nowrap rounded-full px-3 py-2 font-semibold text-sm shadow-md outline-none outline-focus transition-colors duration-150 ease-out hover:bg-action hover:text-on-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid md:text-base",
								slug === watching ? "bg-action text-on-action" : "bg-surface text-text",
							)}
							href={`/islands/${slug}`}
							onClick={(event) => pressName(event, slug)}
							ref={(link) => {
								if (link) {
									names.current.set(slug, link);
								}

								return () => {
									names.current.delete(slug);
								};
							}}
							style={style}
						>
							{name}
						</Link>
					</li>
				))}
			</ul>
			<div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-col items-start gap-3 px-4 pb-6 md:px-6">
				{chosen && (
					<div className="pointer-events-auto flex w-full max-w-sm flex-col gap-3 rounded-panel bg-surface p-6 shadow-lg">
						<Text size="heading">{chosen.name}</Text>
						<Text>{chosen.description}</Text>
						<Text size="small" tone="quiet">
							Direct from{" "}
							{directFrom(chosen.slug)
								.map(({ name }) => name)
								.join(", ")}
						</Text>
						<div ref={visitLink}>
							<TextLink href={`/islands/${chosen.slug}`}>Visit {chosen.name}</TextLink>
						</div>
					</div>
				)}
				{watching === "map" ? (
					<p className="rounded-full bg-surface px-4 py-2 text-sm">
						Pick an island
						{scene && !scene.still && (
							<span className="hidden md:inline">, or steer with the left and right arrows</span>
						)}
					</p>
				) : (
					<div className="pointer-events-auto">
						<ActionButton onClick={seeWholeMap} quiet>
							See the whole map
						</ActionButton>
					</div>
				)}
			</div>
		</section>
	);
}
