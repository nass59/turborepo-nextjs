import type { Experiment } from "@workspace/trace";

const afterDocs = "https://nextjs.org/docs/app/api-reference/functions/after";
const docs = {
	after: { title: "after", url: afterDocs },
	inRoutes: {
		title: "after in Route Handlers",
		url: `${afterDocs}#in-route-handlers-and-server-functions`,
	},
	duration: { title: "after: Duration", url: `${afterDocs}#duration` },
	durability: { title: "after: Durability", url: `${afterDocs}#durability` },
	routeHandlers: {
		title: "Route Handlers",
		url: "https://nextjs.org/docs/app/api-reference/file-conventions/route",
	},
	methods: {
		title: "Route Handlers: HTTP Methods",
		url: "https://nextjs.org/docs/app/api-reference/file-conventions/route#http-methods",
	},
};

const experiment: Experiment = {
	title: "How can the server answer before the work is done?",
	topic: "after()",
	formerTitle: "After the response",
	summary:
		"How `after()` lets a Next.js route send its answer first and run slow chores, like an email, once the visitor already has it.",
	intro:
		"With `after()`, a Next.js route answers first and does its slower chores afterwards. Step through one real order: the confirmation arrives long before the email goes out.",
	published: "2026-12-14",
	shipped: { release: "Next.js 15.1", date: "2024-12-10" },
	tags: ["nextjs"],
	level: "Fundamentals",
	prerequisite: { text: "Know what a Route Handler is." },
	sources: [
		{ title: "after", url: afterDocs },
		{ title: "Route Handlers", url: docs.routeHandlers.url },
	],
	vocabulary: {
		"order-sent": "Order sent",
		"response-received": "Response received",
		"visit-counted": "Visit counted",
		"email-sent": "Email sent",
	},
	code: "demo/app/api/order/route.ts",
	analogy: {
		place: "airport check-in",
		cast: ["traveller", "check-in agent"],
		mapping: {
			request: "a traveller putting a suitcase on the scale at the desk",
			"after()": "the agent setting the bag and the tally aside for later",
			response: "the boarding pass, handed over at once",
			"the visitor goes on": "the traveller walking off to the gate",
			"analytics chore": "the agent clicking the traveller counter",
			"email chore": "the suitcase riding the belt through the hatch to the plane",
			"chores in parallel": "the belt and the counter running at the same time",
		},
	},
	steps: [
		{
			id: "order",
			title: "One order, please",
			text: "The Demo is a Next.js route that takes an order, like a check-in desk takes a traveller. Before it answers, it hands two chores to `after()`: send a confirmation email, and count the visit.",
			predict: {
				question:
					"The email chore takes about 600 ms. When does the visitor get their confirmation?",
				choices: [
					"Right away, before the chores run",
					"After about 600 ms, once the email is sent",
					"After about 900 ms, once both chores are done",
				],
				answer: "Right away, before the chores run",
				why: "`after()` holds its chores until the response is finished, so the visitor never waits for them.",
			},
			anchor: "order-sent",
			lines: [8, 9, 14, 19],
			soFar: ["order-sent"],
			docs: [docs.after, docs.inRoutes, docs.methods],
		},
		{
			id: "response",
			title: "Boarding pass in hand",
			text: "The route returns `Response.json`, and the browser gets its answer after 5 ms: the order is confirmed. Like a traveller with a boarding pass, the visitor moves on. Neither chore has started yet: the server runs them next, out of the visitor's sight.",
			notice: "The visitor's wait ends with the response, not with the last chore.",
			anchor: "response-received",
			lines: [19],
			soFar: ["order-sent", "response-received"],
			docs: [docs.routeHandlers, docs.after],
		},
		{
			id: "visit",
			title: "Click goes the counter",
			text: "Once the response is finished, Next.js runs both chores on the server, at the same time. The analytics chore waits 300 ms, standing in for a slow service, then logs that the visit was counted. The browser already has its answer and sees none of this.",
			notice: "The two chores don't queue: each one starts as soon as the response is finished.",
			anchor: "visit-counted",
			lines: [14, 15, 16],
			soFar: ["response-received", "visit-counted"],
			docs: [docs.after, docs.duration],
		},
		{
			id: "email",
			title: "The bag reaches the plane",
			text: "The email chore waits 600 ms, then logs that the email was sent. Compare the timings: the order was confirmed long before. Without `after()`, the route would await both chores before answering, and the visitor would wait for the slowest one.",
			notice:
				"Unlike a bag on the belt, a chore isn't guaranteed. It isn't retried, and it stops if the server stops or `maxDuration` runs out.",
			anchor: "email-sent",
			lines: [9, 10, 11],
			soFar: ["response-received", "visit-counted", "email-sent"],
			docs: [docs.durability, docs.duration],
		},
	],
	takeaway: {
		useWhen: {
			text: "Use `after()` for work the visitor doesn't need to wait for, like logging and analytics.",
			source: { title: "after", url: "https://nextjs.org/docs/app/api-reference/functions/after" },
		},
		notWhen: {
			text: "When the work must complete, like sending an email or taking a payment, use a background job: `after()` is best-effort and never retried.",
			source: {
				title: "after: Durability",
				url: "https://nextjs.org/docs/app/api-reference/functions/after#durability",
			},
		},
	},
};

export default experiment;
