import { after } from "next/server";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// One line on the server log per finished chore; the record script reads them. // probe
const done = (chore: string) => console.log(JSON.stringify({ chore, at: Date.now() })); // probe

export async function POST() {
	after(async () => {
		await wait(600); // stands in for an email service
		done("email-sent"); // probe
	});

	after(async () => {
		await wait(300); // stands in for an analytics service
		done("visit-counted"); // probe
	});

	return Response.json({ order: "confirmed" });
}
