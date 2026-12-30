"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { DaySlider } from "@workspace/design-system/components/day-slider";
import { Text } from "@workspace/design-system/components/text";
import { cn } from "@workspace/design-system/lib/utils";
import { IslandLogo } from "@workspace/design-system/logos/island-logo";
import { TitleLogo } from "@workspace/design-system/logos/title-logo";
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
	ViewTransition,
} from "react";
import { directFrom, findIsland, flightMinutes, ISLANDS, type IslandSlug } from "@/lib/islands";
import colours from "../island-colours.module.css";
import styles from "./archipelago.module.css";
import { FIELDS } from "./fields";
import { HOUR_NAMES, isDark, shownHour } from "./hours";
import { OPENING_MS } from "./opening";
import { MapHint } from "./map-hint";
import type { MapScene, Watching } from "./scene/scene";
import { useTitleOpening } from "./title-opening";
import { logoOpacity } from "./tour";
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
	const map = useRef<HTMLElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const names = useRef(new Map<IslandSlug, HTMLAnchorElement>());
	const visitLink = useRef<HTMLDivElement>(null);
	const [scene, setScene] = useState<MapScene | null>(null);
	const [watching, setWatching] = useState<Watching>("map");
	const router = useRouter();
	const { resolvedTheme, setTheme } = useTheme();
	const [pickedHour, setPickedHour] = useState<number | null>(null);
	const isNight = resolvedTheme === "dark";
	const hour = shownHour(pickedHour, isNight);
	const chosen = findIsland(watching);

	const opening = useRef<number | undefined>(undefined);

	function stopOpening() {
		clearTimeout(opening.current);
		opening.current = undefined;
	}

	/** Goes to an Island's page once the map has brought it forward. */
	function visit(slug: IslandSlug) {
		const isHurried = opening.current !== undefined;
		stopOpening();

		if (!scene || scene.still || isHurried) {
			router.push(`/islands/${slug}`);

			return;
		}

		// The pressed name hides, and the map itself takes no focus: Escape must still be heard here.
		visitLink.current?.querySelector("a")?.focus({ preventScroll: true });
		scene.open(slug);
		opening.current = window.setTimeout(() => {
			opening.current = undefined;
			router.push(`/islands/${slug}`);
		}, OPENING_MS);
	}

	function watch(next: Watching) {
		stopOpening();
		scene?.watch(next);
		setWatching(next);
	}

	function pickHour(next: number) {
		setPickedHour(next);

		if (isDark(next) !== isNight) {
			setTheme(isDark(next) ? "dark" : "light");
		}
	}

	function seeWholeMap() {
		if (chosen) {
			const name = names.current.get(chosen.slug);

			if (name) {
				// The scene hides the names while a page opens, and a hidden link can't take the focus.
				name.style.visibility = "";
				name.focus({ preventScroll: true });
			}
		}

		watch("map");
	}

	function pressLink(event: MouseEvent, slug: IslandSlug) {
		const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

		// Without the 3D map, it is a link like any other.
		if (!scene || scene.still || opensElsewhere) {
			return;
		}

		event.preventDefault();

		if (slug === watching) {
			visit(slug);
		} else {
			watch(slug);
		}
	}

	const pressIsland = useEffectEvent((slug: IslandSlug) => {
		if (scene?.still || slug === watching) {
			visit(slug);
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

	/** Without a render for each step of the finger. */
	const showStop = useEffectEvent((stop: number) => {
		map.current?.style.setProperty("--logo-opacity", logoOpacity(stop).toFixed(2));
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
		const section = map.current;

		import("./scene/scene")
			.then(({ createScene }) => {
				if (hasLeft) {
					return;
				}

				created = createScene({
					canvas: element,
					context,
					fields: FIELDS,
					still: matchMedia("(prefers-reduced-motion: reduce)").matches,
					onName: (slug, place) => placeName(slug, place),
					onPick: (slug) => pressIsland(slug),
					onSteer: () => steer(),
					onStop: (stop) => showStop(stop),
				});
				setScene(created);
			})
			.catch((error: unknown) => {
				// The flat map and its links stay.
				console.warn("The 3D map could not start", error);
			});

		return () => {
			clearTimeout(opening.current);
			opening.current = undefined;
			hasLeft = true;
			created?.dispose();
			setScene(null);
			setWatching("map");
			// Next.js keeps the page it leaves: a swipe cut short would leave the Logos invisible.
			section?.style.removeProperty("--logo-opacity");

			for (const name of all.values()) {
				name.style.visibility = "";
				name.style.removeProperty("--now-x");
				name.style.removeProperty("--now-y");
			}
		};
	}, []);

	useEffect(() => scene?.setHour(hour), [scene, hour]);
	useTitleOpening(map);

	// The keyboard goes on to the page of the Island it chose.
	useEffect(() => {
		if (chosen) {
			visitLink.current?.querySelector("a")?.focus({ preventScroll: true });
		}
	}, [chosen]);

	return (
		<section
			aria-label="Map of the Tamarinds"
			data-moves={scene ? "" : undefined}
			className={cn(styles.map, "relative -mt-16 h-svh min-h-160 overflow-hidden bg-field")}
			onKeyDown={(event) => event.key === "Escape" && seeWholeMap()}
			ref={map}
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
					"pointer-events-none relative mx-4 pt-16 transition duration-300 ease-out md:mx-12",
					watching === "map" ? "opacity-100" : "-translate-y-6 opacity-0",
				)}
			>
				<h1 className={styles.title}>
					<span className="sr-only">{title}</span>
					<TitleLogo />
				</h1>
				<p className="sr-only">An original Next.js starter</p>
			</div>
			<ul className={styles.afterTitle}>
				{NAMES.map(({ slug, name, style }) => (
					<li key={slug}>
						<Link
							className={cn(
								styles.placed,
								styles.name,
								"rounded-control outline-none outline-text transition-colors duration-150 ease-out focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid",
								// The card already shows its Logo. A second click still opens its page.
								slug === watching && "opacity-0 focus-visible:opacity-100",
							)}
							href={`/islands/${slug}`}
							onClick={(event) => pressLink(event, slug)}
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
							<span className="sr-only">{name}</span>
							<span className={cn(styles.logo, "block")}>
								<IslandLogo island={slug} />
							</span>
						</Link>
					</li>
				))}
			</ul>
			<div className="pointer-events-none absolute inset-x-4 bottom-6 flex flex-col gap-6 md:inset-x-12">
				{chosen && (
					<div
						className={cn(
							styles.card,
							colours[chosen.slug],
							colours.card,
							"pointer-events-auto flex w-full max-w-100 flex-col gap-3 rounded-float bg-float p-6 text-on-float",
						)}
						key={chosen.slug}
					>
						{/* It becomes the title of the Island's page. */}
						<ViewTransition default="none" name={`island-${chosen.slug}`} share="auto">
							<h2>
								<span className="sr-only">{chosen.name}</span>
								<IslandLogo full island={chosen.slug} />
							</h2>
						</ViewTransition>
						<Text tone="on-float">{chosen.description}</Text>
						{/* A phone keeps its room for the Island itself. */}
						<ul className="hidden font-semibold md:block">
							{chosen.highlights.map((highlight) => (
								<li className="border-on-float/15 border-t-2 py-2" key={highlight}>
									{highlight}
								</li>
							))}
						</ul>
						<Text size="small" tone="on-float">
							{directFrom(chosen.slug)
								.map(({ slug, name }) => `${name} ${flightMinutes(chosen.slug, slug)} min`)
								.join(", ")}
						</Text>
						<div ref={visitLink}>
							<Link
								className="rounded-control font-bold underline underline-offset-4 outline-none outline-on-float focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid"
								href={`/islands/${chosen.slug}`}
								onClick={(event) => pressLink(event, chosen.slug)}
							>
								Visit {chosen.name}
							</Link>
						</div>
					</div>
				)}
				<div className="flex min-h-13 flex-wrap items-center justify-between gap-3">
					<div className="pointer-events-auto">
						{watching !== "map" && (
							<ActionButton floating onClick={seeWholeMap}>
								<span className="hidden md:inline">See the whole map</span>
								<span className="md:hidden">Whole map</span>
							</ActionButton>
						)}
					</div>
					<div className="ml-auto flex flex-col items-end gap-3">
						{!chosen && (
							<div className={styles.afterTitle}>
								<MapHint
									canPick={watching === "map"}
									canSteer={scene !== null && !scene.still}
									canSwipe={scene !== null && watching === "map"}
								/>
							</div>
						)}
						{scene && (
							<div className="pointer-events-auto" data-no-swipe>
								<DaySlider
									label="Time of day"
									names={HOUR_NAMES}
									onValueChange={pickHour}
									value={hour}
								/>
							</div>
						)}
					</div>
				</div>
			</div>
		</section>
	);
}
