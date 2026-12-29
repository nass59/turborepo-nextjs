import { Stack } from "@workspace/design-system/components/stack";
import type { Metadata } from "next";
import { Container } from "@/components/container";
import { MyTrips } from "@/components/ticket/my-trips";
import { TicketDesk } from "@/components/ticket/ticket-desk";

export const metadata: Metadata = {
	title: "Your ticket",
	description:
		"Fill in a paper ticket between two islands of the Tamarinds, and tear off its stub.",
};

export default function TicketPage() {
	return (
		<Stack gap={12}>
			<TicketDesk title="One ticket, any two islands" />
			<Container>
				<MyTrips />
			</Container>
		</Stack>
	);
}
