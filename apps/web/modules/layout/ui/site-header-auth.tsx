import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";
import { Button } from "@workspace/design-system/components/ui/button";
import { UserControl } from "@/components/user-control";

export const SiteHeaderAuth = () => (
	<ul
		aria-label="Authentication buttons"
		className="flex w-max shrink-0 items-center divide-x px-4"
		data-a11y="authentication-buttons"
	>
		<li>
			<Show when="signed-out">
				<div className="flex gap-2">
					<SignUpButton>
						<Button size="sm" variant="outline">
							Sign up
						</Button>
					</SignUpButton>
					<SignInButton>
						<Button size="sm">Sign in</Button>
					</SignInButton>
				</div>
			</Show>
		</li>
		<li>
			<Show when="signed-in">
				<UserControl showName />
			</Show>
		</li>
	</ul>
);
