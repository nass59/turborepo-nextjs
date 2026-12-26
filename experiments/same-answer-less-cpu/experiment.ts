import type { Experiment } from "@workspace/trace";

const routeGo = "https://nextjs.org/docs/app/api-reference/file-conventions/route-go";
const docs = {
	setup: { title: "route.go: Setup", url: `${routeGo}#setup` },
	convention: { title: "route.go: Handler Convention", url: `${routeGo}#handler-convention` },
	deployment: { title: "route.go: Deployment", url: `${routeGo}#deployment` },
	errors: { title: "route.go: Development and Errors", url: `${routeGo}#development-and-errors` },
	methods: { title: "route.go: HTTP Methods", url: `${routeGo}#http-methods` },
	routeTs: {
		title: "route.ts",
		url: "https://nextjs.org/docs/app/api-reference/file-conventions/route",
	},
	nextStart: {
		title: "next start",
		url: "https://nextjs.org/docs/app/api-reference/cli/next#next-start-options",
	},
	post: {
		title: "Native Languages in Next.js: route.go",
		url: "https://nextjs.org/blog/native-languages-in-nextjs#routego",
	},
};

const experiment: Experiment = {
	title: "Can Go answer the same request with less CPU?",
	topic: "route.go",
	formerTitle: "Same answer, less CPU",
	summary:
		"One sales report written twice in a Next.js 16.5 app, as route.ts and as route.go: the same answer, and the CPU time each spent over 200 requests.",
	intro:
		"Next.js 16.5 lets a `route.go` file answer requests beside your TypeScript routes. Step through a real run that asks `route.ts` and `route.go` for the same report and compares their CPU time.",
	published: "2026-12-12",
	shipped: { release: "Next.js 16.5", date: "2026-12-02" },
	tags: ["nextjs"],
	level: "Advanced",
	prerequisite: { text: "Know what a runtime is and what CPU time measures." },
	sources: [
		{
			title: "Native Languages in Next.js",
			url: "https://nextjs.org/blog/native-languages-in-nextjs",
		},
		{ title: "route.go", url: routeGo },
	],
	vocabulary: {
		"build-started": "next build started",
		"go-compiled": "Go executable compiled",
		"server-ready": "next start ready",
		"ts-answered": "route.ts answered",
		"go-answered": "route.go answered",
		"same-answer": "Same answer",
		"ts-batch-finished": "200 route.ts requests",
		"go-batch-finished": "200 route.go requests",
		"cpu-compared": "CPU time compared",
	},
	code: "demo/app/api/go/report/route.go",
	analogy: {
		place: "restaurant kitchen",
		cast: ["head cook", "grill cook"],
		mapping: {
			"route.ts and route.go": "one dish written as two recipe cards",
			"next build": "the grill station set up before the restaurant opens",
			"Node.js server": "the head cook at the pass, who takes every ticket",
			"route.ts handler": "the head cook cooking the dish at the main stove",
			"Go executable": "the grill cook at a separate station, lit on the first ticket",
			"forwarding a Go request": "the head cook passing the ticket to the grill",
			"the JSON answer": "the plate",
			"CPU time": "the gas meter on each station",
		},
	},
	steps: [
		{
			id: "recipes",
			title: "One dish, two recipes",
			text: "The Demo is a Next.js app with one sales report written twice, as `route.ts` and `route.go`. With the `experimental.goRoutes` option on, the build compiles every `route.go` into one Go executable. Go is needed to build the app, not to run it.",
			notice:
				"Each Go route is an ordinary Go package, in the same app folder as the TypeScript code.",
			anchor: "go-compiled",
			lines: [1, 2],
			soFar: ["build-started", "go-compiled"],
			docs: [docs.setup, docs.convention, docs.deployment],
		},
		{
			id: "opens",
			title: "The kitchen opens",
			text: "`next start` serves the build. Node.js owns the port and takes every request, like a head cook at the pass. The Go executable isn't running yet: Next.js starts it when a Go route gets its first request.",
			anchor: "server-ready",
			lines: [],
			soFar: ["go-compiled", "server-ready"],
			docs: [docs.nextStart, docs.errors],
		},
		{
			id: "ts-report",
			title: "The head cook's report",
			text: "The first request goes to `/api/ts/report`. Its handler runs inside Node.js. It invents 100,000 orders, totals them per product and returns the five best sellers as JSON.",
			anchor: "ts-answered",
			// The code panel shows route.go; this Step is about route.ts, so nothing is highlighted.
			lines: [],
			soFar: ["server-ready", "ts-answered"],
			docs: [docs.routeTs],
		},
		{
			id: "grill",
			title: "The grill lights up",
			text: "Now the same report from `/api/go/report`. Next.js starts the Go executable and forwards the request to it. The handler is a plain `GET(w, r)` function from Go's `net/http` package, with no web framework.",
			anchor: "go-answered",
			lines: [19, 49, 50],
			soFar: ["ts-answered", "go-answered"],
			docs: [docs.methods, docs.errors],
		},
		{
			id: "plates",
			title: "Two identical plates",
			text: "The two routes return the same five products, with the same units and the same totals. The Go answer is one byte longer, because Go's JSON encoder ends its output with a newline.",
			notice: "Only the language changed: same orders, same sums, same answer.",
			anchor: "same-answer",
			lines: [38, 42, 50],
			soFar: ["ts-answered", "go-answered", "same-answer"],
			docs: [docs.post],
		},
		{
			id: "ts-batch",
			title: "200 tickets for the stove",
			text: "Each route now gets 200 requests, one after another, after 20 to warm up. While Node.js answers `route.ts`, the record script reads the CPU time its process spent from Linux's `/proc` files.",
			notice: "CPU time counts the work, not the waiting: it is the gas each station burned.",
			anchor: "ts-batch-finished",
			lines: [],
			soFar: ["same-answer", "ts-batch-finished"],
			docs: [docs.routeTs],
		},
		{
			id: "go-batch",
			title: "Same plates, less gas",
			text: "Then 200 requests to `route.go`. Its total counts the Go executable and the CPU Node.js spends forwarding each request. A head cook burns no gas passing a ticket, but Node.js spends CPU forwarding. Even so, the Go route spent less CPU time in all.",
			notice:
				"The post measured 81% less on its own workload. Your saving depends on what your route computes.",
			anchor: "cpu-compared",
			lines: [24],
			soFar: ["ts-batch-finished", "go-batch-finished", "cpu-compared"],
			docs: [docs.post, docs.deployment],
		},
	],
	takeaway: {
		useWhen: {
			text: "Write a route in Go when it does CPU-heavy work, like a data pipeline, and you pay for CPU time.",
			source: {
				title: "Native Languages in Next.js",
				url: "https://nextjs.org/blog/native-languages-in-nextjs",
			},
		},
		notWhen: {
			text: "When the route must be static, keep `route.ts`: Go routes always run dynamically, without ISR or `generateStaticParams`.",
			source: {
				title: "Native Languages in Next.js",
				url: "https://nextjs.org/blog/native-languages-in-nextjs",
			},
		},
	},
};

export default experiment;
