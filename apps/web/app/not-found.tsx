import { buttonVariants } from "@workspace/design-system/components/ui/button";
import Link from "next/link";

/** The site's 404: any URL without a page, and every `notFound()` call. */
export default function NotFound() {
	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 md:px-6 md:py-14">
			<header className="flex max-w-2xl flex-col gap-3">
				<h1 className="text-balance font-bold text-3xl tracking-tight md:text-4xl">
					Page not found
				</h1>
				<p className="text-pretty text-lg text-muted-foreground">
					There is no page at this address.
				</p>
			</header>
			<div className="flex flex-wrap gap-3">
				<Link className={buttonVariants({ size: "lg" })} href="/experiments">
					All Experiments
				</Link>
				<Link className={buttonVariants({ size: "lg", variant: "outline" })} href="/">
					Homepage
				</Link>
			</div>
		</div>
	);
}
