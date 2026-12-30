import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { TextLink } from "@/components/text-link";
import { siteConfig } from "@/config/site";

export function SiteFooter() {
	return (
		<footer className="border-line border-t">
			<div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
				<Stack>
					<nav aria-label="The airline">
						<Stack gap={6} row>
							<TextLink href="/about">About</TextLink>
							<TextLink href="/baggage">Baggage rules</TextLink>
						</Stack>
					</nav>
					<Text size="small" tone="quiet">
						{siteConfig.name} is a fictional airline. It is not affiliated with Next.js or Vercel.
						The logos on the boats belong to their owners.
					</Text>
				</Stack>
			</div>
		</footer>
	);
}
