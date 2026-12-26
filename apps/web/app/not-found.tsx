import { SiteChrome } from "@/components/site-chrome";
import NotFound from "./(site)/not-found";

/** The 404 of an address no route matches, or that a Hands-on route refuses: neither has the site's chrome yet. */
export default function RootNotFound() {
	return (
		<SiteChrome>
			<NotFound />
		</SiteChrome>
	);
}
