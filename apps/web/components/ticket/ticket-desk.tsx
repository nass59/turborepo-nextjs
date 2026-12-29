"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { Text } from "@workspace/design-system/components/text";
import { TicketChoice, TicketText } from "@workspace/design-system/components/ticket-field";
import { cn } from "@workspace/design-system/lib/utils";
import {
	type MouseEvent,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { b612, b612Mono } from "@/config/ticket-fonts";
import { directFrom, ISLANDS, type IslandSlug } from "@/lib/islands";
import { LONGEST_NAME, printDate, printTicket, reachable, type Request } from "@/lib/tickets";
import { TextLink } from "../text-link";
import { FlatTicket } from "./flat-ticket";
import type { TicketScene } from "./scene/scene";
import { keepStub } from "./use-stubs";

const PRINT = b612.style.fontFamily;
const TYPED = b612Mono.style.fontFamily;

const never = () => () => {};

const today = () => printDate(Date.now());

const asOptions = (islands: readonly { slug: IslandSlug; name: string }[]) =>
	islands.map(({ slug, name }) => ({ value: slug, label: name }));

/** The ticket's colours, from the design system. They are the same by day and by night. */
function readInks(element: Element) {
	const css = getComputedStyle(element);
	const colour = (name: string) => css.getPropertyValue(name).trim();

	return {
		paper: colour("--float"),
		stamp: colour("--stamp"),
		ink: colour("--on-float"),
		print: PRINT,
		typed: TYPED,
	};
}

/** The font itself, without the ones that stand in for it. */
const alone = (families: string) => families.split(",")[0];

/**
 * A canvas doesn't wait for a font: it would print with another one. The stand-in is left out, because Next.js makes it
 * from the machine's Arial, and loading it fails where there is none, as on Linux. A font that can't load is no reason
 * to go without the 3D ticket either.
 */
const loadFonts = () =>
	Promise.allSettled(
		[`400 20px ${alone(PRINT)}`, `700 20px ${alone(PRINT)}`, `700 20px ${alone(TYPED)}`].map(
			(font) => document.fonts.load(font),
		),
	);

/** What became of the stub of the ticket on the table. */
type Outcome = "whole" | "kept" | "not-kept";

/**
 * A ticket to fill in, whose stub is torn to confirm. The server draws it flat. In the browser it becomes a sheet of
 * paper in 3D, whose stub can also be pulled off by hand. three.js is only loaded here.
 */
export function TicketDesk({ title }: { title: string }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const room = useRef<HTMLDivElement>(null);
	const [scene, setScene] = useState<TicketScene | null>(null);
	const [request, setRequest] = useState<Request>({
		from: "maravelle",
		to: "montalba",
		passenger: "",
	});
	const [sheet, setSheet] = useState(0);
	const [outcome, setOutcome] = useState<Outcome>("whole");
	// The page is built once, for every day.
	const date = useSyncExternalStore(never, today, () => "Today");
	const ticket = printTicket(request, date);
	const isTorn = outcome !== "whole";

	function takeNewSheet() {
		setSheet(sheet + 1);
		setOutcome("whole");
	}

	function chooseRoute(from: IslandSlug, to: IslandSlug) {
		setRequest({ ...request, from, to: reachable(from, to) });
		takeNewSheet();
	}

	function writeName(passenger: string) {
		setRequest({ ...request, passenger });
	}

	function confirm() {
		const stub = { ...request, passenger: request.passenger.trim(), tornAt: Date.now() };
		setOutcome(keepStub(stub) ? "kept" : "not-kept");
	}

	const confirmTear = useEffectEvent(confirm);

	function press(event: MouseEvent) {
		// The rest of a double click: it would print another ticket, then tear that one too.
		if (event.detail > 1) {
			return;
		}

		if (isTorn) {
			takeNewSheet();
		} else if (scene) {
			scene.tear();
		} else {
			confirm();
		}
	}

	useEffect(() => {
		const element = canvas.current;
		// Asked for here, because three.js writes an error in the console when there is no WebGL.
		const context = element?.getContext("webgl2", { antialias: true, alpha: true });

		const free = room.current;

		if (!element || !context || !free) {
			return;
		}

		let created: TicketScene | null = null;
		let hasLeft = false;

		Promise.all([import("./scene/scene"), loadFonts()])
			.then(([{ createTicketScene }]) => {
				if (hasLeft) {
					return;
				}

				created = createTicketScene({
					canvas: element,
					context,
					room: free,
					still: matchMedia("(prefers-reduced-motion: reduce)").matches,
					inks: readInks(element),
					onTorn: () => confirmTear(),
				});
				setScene(created);
			})
			.catch((error: unknown) => {
				// The flat ticket stays, and its button works.
				console.warn("The 3D ticket could not start", error);
			});

		return () => {
			hasLeft = true;
			created?.dispose();
			setScene(null);
		};
	}, []);

	const showTicket = useEffectEvent((on: TicketScene) => on.show(ticket, sheet, isTorn));
	const { from, to, passenger } = request;

	useEffect(() => {
		if (scene) {
			showTicket(scene);
		}
	}, [scene, sheet, from, to, passenger, date]);

	return (
		<section
			aria-label="Your ticket"
			className={cn(
				b612.variable,
				b612Mono.variable,
				"relative -mt-16 flex min-h-svh flex-col overflow-hidden bg-field pt-16 text-on-field",
			)}
		>
			<canvas
				aria-hidden
				className={cn(
					"absolute inset-0 size-full touch-manipulation transition-opacity duration-300 ease-out",
					scene ? "opacity-100" : "opacity-0",
				)}
				ref={canvas}
			/>
			<div className="pointer-events-none relative flex flex-col gap-2 px-4 pt-2 md:px-12">
				<Text size="title" tone="on-field">
					{title}
				</Text>
				<div aria-live="polite" className="pointer-events-auto max-w-prose self-start md:text-lg">
					{outcome === "whole" && (
						<p>Fill it in, then tear off the stub. It is a preview: nothing is booked.</p>
					)}
					{outcome === "kept" && (
						<p>
							Your stub to {ticket.to.name} is in <TextLink href="#my-trips">My trips</TextLink>.
							Nothing is booked.
						</p>
					)}
					{outcome === "not-kept" && (
						<p>This browser couldn't keep your stub to {ticket.to.name}. Nothing is booked.</p>
					)}
				</div>
			</div>
			<div
				className={cn(
					"pointer-events-none relative grid flex-1 place-items-center px-4 py-6",
					scene && "opacity-0",
				)}
				ref={room}
			>
				<FlatTicket isTorn={isTorn} ticket={ticket} />
			</div>
			<div className="relative grid grid-cols-2 border-line border-b-2 bg-float *:border-on-float/30 *:border-dashed md:grid-cols-4 md:*:not-last:border-r-2">
				<TicketChoice
					label="From"
					onValueChange={(next) => chooseRoute(next, to)}
					options={asOptions(ISLANDS)}
					value={from}
				/>
				<TicketChoice
					label="To"
					onValueChange={(next) => chooseRoute(from, next)}
					options={asOptions(directFrom(from))}
					value={to}
				/>
				<TicketText
					label="Passenger"
					maxLength={LONGEST_NAME}
					onValueChange={writeName}
					placeholder="Your name"
					value={passenger}
				/>
				<div className="grid place-items-center p-3">
					<ActionButton onClick={press}>
						{isTorn ? "Print another ticket" : "Tear off the stub"}
					</ActionButton>
				</div>
			</div>
		</section>
	);
}
