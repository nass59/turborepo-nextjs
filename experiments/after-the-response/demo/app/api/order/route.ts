import { after } from "next/server";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// One line on the server log per finished chore; the record script reads them.
const done = (chore: string) => console.log(JSON.stringify({ chore, at: Date.now() }));

export async function POST() {
	after(async () => {
		await wait(600); // stands in for an email service
		done("email-sent");
	});

	after(async () => {
		await wait(300); // stands in for an analytics service
		done("visit-counted");
	});

	return Response.json({ order: "confirmed" });
}
