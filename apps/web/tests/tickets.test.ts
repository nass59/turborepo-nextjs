import { describe, expect, it } from "vite-plus/test";
import { AIR_ROUTES } from "@/lib/islands";
import { parseStubs, printTicket, reachable, type Stub } from "@/lib/tickets";

const stub: Stub = { from: "maravelle", to: "montalba", passenger: "Ana", tornAt: 1 };

describe("printTicket", () => {
	it("prints the Flight between two Islands", () => {
		const ticket = printTicket({ from: "maravelle", to: "montalba", passenger: " Ana " }, "29 Dec");

		expect(ticket).toMatchObject({ passenger: "Ana", flight: "NX112", minutes: 25, seat: "4C" });
	});

	it("is good for anyone until the Passenger writes a name", () => {
		const ticket = printTicket({ from: "maravelle", to: "soleya", passenger: "  " }, "29 Dec");

		expect(ticket.passenger).toBe("Anyone");
	});

	it("gives each direction of each Air route its own number", () => {
		const numbers = AIR_ROUTES.flatMap(([a, b]) => [
			printTicket({ from: a, to: b, passenger: "" }, "").flight,
			printTicket({ from: b, to: a, passenger: "" }, "").flight,
		]);

		expect(new Set(numbers).size).toBe(AIR_ROUTES.length * 2);
	});
});

describe("reachable", () => {
	it("keeps the arrival when there is a direct Flight", () => {
		expect(reachable("cocorane", "montalba")).toBe("montalba");
	});

	it("takes another Island when there is none", () => {
		expect(reachable("isla-perdida", "montalba")).toBe("maravelle");
	});

	it("never lands where it took off", () => {
		expect(reachable("maravelle", "maravelle")).not.toBe("maravelle");
	});
});

describe("parseStubs", () => {
	it("reads back what was kept", () => {
		expect(parseStubs(JSON.stringify([stub]))).toEqual([stub]);
	});

	it.each([null, "", "{", "{}", "null"])("finds no stub in %j", (text) => {
		expect(parseStubs(text)).toEqual([]);
	});

	it("leaves out what can't be printed, and keeps the rest", () => {
		const damaged = [
			null,
			{ ...stub, to: "atlantis" },
			{ ...stub, from: "isla-perdida" },
			{ ...stub, passenger: 4 },
			{ ...stub, tornAt: "today" },
			{ ...stub, tornAt: 1e300 },
		];

		expect(parseStubs(JSON.stringify([...damaged, stub]))).toEqual([stub]);
	});
});
