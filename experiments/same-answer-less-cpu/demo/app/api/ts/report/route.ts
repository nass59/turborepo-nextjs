// The sales report in TypeScript. app/api/go/report/route.go computes the same answer.
const ORDERS = 100_000;

type Total = { sku: string; units: number; cents: number };

export function GET() {
	const totals = new Map<string, Total>();
	let seed = 1;

	// 100,000 made-up orders: a product, a quantity and a unit price each.
	for (let i = 0; i < ORDERS; i++) {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		const sku = `sku-${seed % 50}`;
		const units = 1 + ((seed >>> 8) % 5);
		const price = 100 + ((seed >>> 16) % 900);
		const total = totals.get(sku) ?? { sku, units: 0, cents: 0 };
		total.units += units;
		total.cents += units * price;
		totals.set(sku, total);
	}

	const top = [...totals.values()].sort((a, b) => b.cents - a.cents || (a.sku < b.sku ? -1 : 1));

	return Response.json({ orders: ORDERS, top: top.slice(0, 5) });
}
