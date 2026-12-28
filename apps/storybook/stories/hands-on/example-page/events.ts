/** One press. `t` is in ms since it. */
export type CountEvent = { type: "pressed" | "shown"; t: number; data: { count: number } };

/** In an Experiment, this is in `experiment.ts`. */
export const VOCABULARY = {
	pressed: "You pressed the button",
	shown: "The page showed the count",
};

/** In an Experiment, `record` writes these in `reference-trace.json`. */
export const RECORDED: CountEvent[] = [
	{ type: "pressed", t: 0, data: { count: 0 } },
	{ type: "shown", t: 0.8, data: { count: 1 } },
];

export const ms = (t: number) => `${t.toFixed(1)} ms`;
