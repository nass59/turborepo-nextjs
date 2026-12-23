import Link from "next/link";

export default function HomePage() {
	return (
		<main>
			<h1>Pick a trip</h1>
			<ul>
				<li>
					<Link href="/tuscany" prefetch="shell">
						Tuscany
					</Link>
				</li>
				<li>
					<Link href="/norway" prefetch="prefetch">
						Norway
					</Link>
				</li>
				<li>
					<Link href="/japan" prefetch="navigation">
						Japan
					</Link>
				</li>
			</ul>
		</main>
	);
}
