import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Main } from "@/components/main";
import { Sidebar } from "@/components/sidebar";
import { TopBar } from "@/components/top-bar";
import { listExperimentLinks } from "@/lib/experiments";

/** The site's header, side menu and footer around a page. A Hands-on page has none of them (ADR 0019). */
export function SiteChrome({ children }: { children: ReactNode }) {
	return (
		<>
			<TopBar />
			<div className="flex flex-1">
				<Sidebar experiments={listExperimentLinks()} />
				<Main>{children}</Main>
			</div>
			<Footer />
		</>
	);
}
