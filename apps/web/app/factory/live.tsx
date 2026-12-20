import { type FloorState, type Lamp, QUEUE_CRATES, type Queue } from "@workspace/factory-report";
import type * as k from "@workspace/iso-kit";
import { siteConfig } from "@/config/site";
import type { StopId } from "@/lib/factory";
import {
	PICK_AT,
	papers,
	pin,
	type QueueId,
	queueAt,
	RETEST_CLOCK_AT,
	STATUS_AT,
	waiting,
} from "./geometry";

// The live floor, drawn over the static scene. `floor` is null when GitHub could not be read: the belt
// stays empty, the lamps stay off and no number shows, as a stale or invented "0" would mislead.

const html = (markup: string) => ({ __html: markup });
const QUEUES: QueueId[] = ["intake", "triage", "draft"];
const queueOf = (floor: FloorState, id: QueueId): Queue =>
	id === "intake" ? floor.newToday : floor[id];
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const LAMP_SAYS: Record<Lamp, string> = { green: "passed", red: "failed", off: "has no result" };

/** The live count of a Station or Gate, in words, for its picker and its card; null when there's none. */
export function nowAt(id: StopId, floor: FloorState | null): string | null {
	if (!floor) {
		return null;
	}

	switch (id) {
		case "intake":
			return `${plural(floor.newToday.total, "new Source", "new Sources")} today.`;
		case "triage":
			return `${plural(floor.triage.total, "Source waits", "Sources wait")} for a triage proposal.`;
		case "confirm":
			return `${plural(floor.toConfirm, "proposal waits", "proposals wait")} for you to confirm.`;
		case "draft":
			return `${plural(floor.draft.total, "confirmed Source waits", "confirmed Sources wait")} for a draft.`;
		case "merge":
			return `${plural(floor.toMerge, "draft waits", "drafts wait")} for you to merge.`;
		case "ci":
			return `The last CI run on main ${LAMP_SAYS[floor.ci]}.`;
		case "retest":
			return retestSays(floor.retest);
		default:
			return null;
	}
}

function retestSays({ lamp, at }: FloorState["retest"]): string {
	if (!at) {
		return "No finished Retest to show.";
	}

	return `The last Retest ${LAMP_SAYS[lamp]}, on ${at.slice(0, 10)} at ${at.slice(11, 16)} UTC.`;
}

/** The waiting crates: new Sources on Intake's belt, and those queued at Triage's and Draft's door. */
export function Queues({ floor }: { floor: FloorState | null }) {
	if (!floor) {
		return null;
	}

	return (
		<g
			dangerouslySetInnerHTML={html(
				QUEUES.map((id) => waiting(id, queueOf(floor, id).crates)).join(""),
			)}
		/>
	);
}

/** Papers on your tables at the Gates, CI's and Retest's lamps, and Retest's clock at its last run. */
export function Signals({ floor }: { floor: FloorState | null }) {
	return (
		<g>
			{floor && (
				<g
					dangerouslySetInnerHTML={html(
						papers("confirm", Math.min(floor.toConfirm, QUEUE_CRATES)) +
							papers("merge", Math.min(floor.toMerge, QUEUE_CRATES)),
					)}
				/>
			)}
			<StatusLamp at={STATUS_AT.ci} lamp={floor?.ci ?? "off"} name="CI" />
			<StatusLamp at={STATUS_AT.retest} lamp={floor?.retest.lamp ?? "off"} name="Retest" />
			{floor?.retest.at && <WallClock iso={floor.retest.at} />}
		</g>
	);
}

/** A lamp on a room's sign: green with a tick, red with a cross, or dark with neither. */
function StatusLamp({ at: [x, y], lamp, name }: { at: k.Flat; lamp: Lamp; name: string }) {
	const fill = { green: "#30a46c", red: "#e5484d", off: "var(--anatomy-lo)" }[lamp];

	return (
		<g data-lamp={lamp} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
			<title>{`${name}'s last run ${LAMP_SAYS[lamp]}`}</title>
			<circle fill={fill} r="2" stroke="var(--anatomy-mid)" strokeWidth="0.3" />
			{lamp !== "off" && (
				<path
					d={lamp === "green" ? "M-1 0L-0.3 0.8L1.1-0.8" : "M-0.8-0.8L0.8 0.8M0.8-0.8L-0.8 0.8"}
					fill="none"
					stroke="#fff"
					strokeLinecap="round"
					strokeWidth="0.5"
				/>
			)}
		</g>
	);
}

/** Retest's wall clock, stopped at the time its last finished run started. */
function WallClock({ iso }: { iso: string }) {
	const [x, y] = RETEST_CLOCK_AT;
	const date = new Date(iso);
	const minute = date.getUTCMinutes();
	const hour = (date.getUTCHours() % 12) + minute / 60;
	const hand = (turn: number, length: number) =>
		`M0 0L${(Math.sin(turn * 2 * Math.PI) * length).toFixed(2)} ${(-Math.cos(turn * 2 * Math.PI) * length).toFixed(2)}`;

	return (
		<g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
			<circle fill="var(--anatomy-card)" r="3" stroke="var(--anatomy-mid)" strokeWidth="0.4" />
			<path
				d={hand(hour / 12, 1.6) + hand(minute / 60, 2.4)}
				stroke="var(--anatomy-lit)"
				strokeLinecap="round"
				strokeWidth="0.4"
			/>
		</g>
	);
}

const ON_GITHUB = {
	confirm: `${siteConfig.links.github}/issues?q=${encodeURIComponent("is:issue is:open label:needs-triage label:triage-proposed")}`,
	merge: `${siteConfig.links.github}/pulls?q=${encodeURIComponent("is:pr is:open label:agent-draft")}`,
};

/** Over the scene: each queue's `+N` tag past its fifth crate, and your speech bubbles at the Gates. */
export function LiveNotes({ floor }: { floor: FloorState | null }) {
	if (!floor) {
		return null;
	}

	return (
		<>
			{QUEUES.map((id) => {
				const { crates, more } = queueOf(floor, id);
				const [x, y, z] = queueAt(id, crates);

				return more > 0 ? (
					<p
						aria-hidden
						className="fx-pin -translate-x-1/2 -translate-y-full pointer-events-none absolute rounded-md border bg-card px-1 font-mono text-[11px] text-foreground shadow-sm"
						key={id}
						style={pin([x, y, z + 6])}
					>
						+{more}
					</p>
				) : null;
			})}
			<YourMove count={floor.toConfirm} gate="confirm" />
			<YourMove count={floor.toMerge} gate="merge" />
		</>
	);
}

/** Your speech bubble over a Gate, above its label: what waits for you there, linked to the list on GitHub. */
function YourMove({ gate, count }: { gate: "confirm" | "merge"; count: number }) {
	const [x, y, z] = PICK_AT[gate];
	const says = count === 0 ? `nothing to ${gate}` : `${count} to ${gate}`;

	return (
		<a
			aria-label={`Your move: ${says}, on GitHub`}
			className="fx-pin -translate-x-1/2 absolute -translate-y-[calc(100%+1.75rem)] whitespace-nowrap rounded-xl border-2 border-(--fx-you-line) bg-card px-2 py-0.5 font-semibold text-[11px] text-foreground shadow-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
			href={ON_GITHUB[gate]}
			style={pin([x, y, z + 16])}
		>
			{says}
		</a>
	);
}
