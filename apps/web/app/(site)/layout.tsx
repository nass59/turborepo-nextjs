import type { ReactNode } from "react";
import { SiteChrome } from "@/components/site-chrome";

/** Every page but the Hands-on ones. The folder is a route group, so it adds nothing to a URL. */
export default function SiteLayout({ children }: { children: ReactNode }) {
	return <SiteChrome>{children}</SiteChrome>;
}
