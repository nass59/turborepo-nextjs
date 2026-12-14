import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import { stepIndex, type TraceEvent, type VisualizationProps } from "@workspace/trace";
import experiment from "./experiment";

/** The position of the Step with this id; throws on a typo. */
export const stepAt = (id: string) => stepIndex(experiment.steps, id);

export const WALK = 900; // the traveller's walk to the gate, which the Trace doesn't time
export const ms = (t: number) => `${Math.round(t)} ms`;
// The belt ride is drawn this many times slower than the Trace, so a 600 ms chore stays watchable.
export const SLOW = 2;

/**
 * The check-in story at one Step, read from the Trace: every drawing of the desk tells this.
 * The traveller checks a bag (the order) and leaves with a boarding pass (the response). Only then
 * does the agent click the counter (the analytics chore) while the bag rides to the plane (the email).
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	const response = find("response-received");
	const visit = find("visit-counted");
	const email = find("email-sent");
	const now = trace.events[step.at]?.t ?? 0;
	const responseT = response?.t ?? 0;
	const visitT = visit?.t ?? responseT;
	const emailT = email?.t ?? visitT;
	// By position, not time: two events can share a timestamp, and Steps anchor on positions.
	const seen = (e?: TraceEvent) => e !== undefined && trace.events.indexOf(e) <= step.at;
	const answered = seen(response);
	// Safe: `order` stays `unknown` until the next line checks it is a string.
	const body = response?.data.body as { order?: unknown } | undefined;
	const confirmed = typeof body?.order === "string" ? body.order : "";
	// How far along the belt the bag is: the email chore's share of its time, from the response on.
	const ride = answered ? Math.min(1, (now - responseT) / Math.max(1, emailT - responseT)) : 0;
	const stage = step.index;
	// The Analogy, made visible: `from` is the Step where each part first matters.
	const behind: Behind[] = [
		{ scene: "The bag on the scale", real: "the order", value: "", from: stepAt("order") },
		{ scene: "Set aside for later", real: "after()", value: "2 chores", from: stepAt("order") },
		{
			scene: "The boarding pass",
			real: "the response",
			value: ms(responseT),
			from: stepAt("response"),
		},
		{
			scene: "The counter's click",
			real: "the visit counted",
			value: ms(visitT),
			from: stepAt("visit"),
		},
		{
			scene: "The bag on the plane",
			real: "the email sent",
			value: ms(emailT),
			from: stepAt("email"),
		},
	];

	return {
		stage,
		answered,
		counted: seen(visit),
		loaded: seen(email),
		confirmed,
		ride,
		// The belt moves from one Step's place to the next in the time the Trace took, slowed down.
		rideMs: Math.round(
			Math.max(300, (stage === stepAt("visit") ? visitT - responseT : emailT - visitT) * SLOW),
		),
		responseT,
		visitT,
		emailT,
		behind,
		readout: `${vocabulary[trace.events[step.at]?.type ?? ""] ?? ""} · ${ms(now)} · visitor waited ${ms(answered ? responseT : now)}`,
	};
}
