import type { HandsOnExperiment } from "@workspace/trace";

const experiment: HandsOnExperiment = {
	format: "hands-on",
	title: "Why did my text jump to another row?",
	topic: "React keys",
	summary:
		"Add a row on top of a list, and watch a note end up beside another name. Then change the key, and see whether the note stays, moves or disappears.",
	intro:
		"The note says that Ada owes you 5\u00a0€. Add a row on top, then look at who owes you money now.",
	published: "2026-12-28",
	shipped: { release: "React 0.4", date: "2013-07-17" },
	tags: ["react"],
	level: "Fundamentals",
	prerequisite: { text: "Know how to render a list with `map`." },
	sources: [
		{ title: "Rendering lists", url: "https://react.dev/learn/rendering-lists" },
		{
			title: "Preserving and resetting state",
			url: "https://react.dev/learn/preserving-and-resetting-state",
		},
		{
			title: "React 0.4.0 in the changelog",
			url: "https://github.com/facebook/react/blob/main/CHANGELOG.md#040-july-17-2013",
		},
	],
	vocabulary: {
		pressed: "You added a row on top",
		removed: "React removed this box",
		kept: "React kept this box",
		created: "React created this box",
	},
	code: { before: "try-it/by-index.tsx", after: "try-it/by-id.tsx" },
	quotes: {
		pressed: "return row ? [row, ...rows] : rows;",
		index: "return rows.map((row, index) => <NoteRow key={index} name={row.name} />);",
		random: "return rows.map((row) => <NoteRow key={Math.random()} name={row.name} />);",
		id: "return rows.map((row) => <NoteRow key={row.id} name={row.name} />);",
	},
};

export default experiment;
