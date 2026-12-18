import { connection } from "next/server";
import { Suspense } from "react";

export default function Page() {
	return (
		<main>
			<Product />
			<Suspense fallback={<p id="fallback">Checking stock…</p>}>
				<Stock />
			</Suspense>
		</main>
	);
}

async function Product() {
	"use cache";

	return <h1 id="shell">Mechanical keyboard, 89 €</h1>;
}

async function Stock() {
	await connection();
	await new Promise((resolve) => setTimeout(resolve, 600)); // stands in for a slow database
	const count = Math.floor(Math.random() * 20);

	return <p id="hole">{count} left in stock</p>;
}
