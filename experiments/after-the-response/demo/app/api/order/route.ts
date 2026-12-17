import { after } from "next/server";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Only for this page: logs each finished chore so the scene can draw it. Leave it out of your app.
const done = (chore: string) => console.log(JSON.stringify({ chore, at: Date.now() }));

export async function POST() {
	after(async () => {
		await wait(600); // stands in for an email service
		done("email-sent"); // only for this page
	});

	after(async () => {
		await wait(300); // stands in for an analytics service
		done("visit-counted"); // only for this page
	});

	return Response.json({ order: "confirmed" });
}
