"use client";

import { ActionButton } from "@workspace/design-system/components/action-button";
import { Stack } from "@workspace/design-system/components/stack";
import { Text } from "@workspace/design-system/components/text";
import { cn } from "@workspace/design-system/lib/utils";
import { useRef } from "react";
import { b612, b612Mono } from "@/config/ticket-fonts";
import { printDate, printTicket, type Stub } from "@/lib/tickets";
import { throwAwayStub, useStubs } from "./use-stubs";

/** The stubs this browser kept. */
export function MyTrips() {
	const section = useRef<HTMLElement>(null);
	const stubs = useStubs();

	function throwAway(stub: Stub) {
		throwAwayStub(stub.tornAt);
		// The button goes with its stub: the keyboard stays in the list.
		section.current?.focus({ preventScroll: true });
	}

	return (
		<section
			aria-labelledby="my-trips-title"
			className={cn(b612.variable, b612Mono.variable, "scroll-mt-6 outline-none")}
			id="my-trips"
			ref={section}
			tabIndex={-1}
		>
			<Stack gap={6}>
				<Text id="my-trips-title" size="heading">
					My trips
				</Text>
				<Text tone="quiet">
					{stubs.length === 0
						? "The stubs you tear off stay here, in this browser only."
						: "These stubs are kept in this browser only."}
				</Text>
				<ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
					{stubs.map((stub) => (
						<TornStub key={stub.tornAt} onThrowAway={() => throwAway(stub)} stub={stub} />
					))}
				</ul>
			</Stack>
		</section>
	);
}

function TornStub({ stub, onThrowAway }: { stub: Stub; onThrowAway: () => void }) {
	const { from, to, passenger, flight, date, seat } = printTicket(stub, printDate(stub.tornAt));

	return (
		<li className="flex flex-col gap-3">
			<div className="overflow-hidden rounded-control border-2 border-line bg-float font-ticket text-on-float">
				<p className="bg-stamp px-4 py-2 font-bold text-float text-xl">{date}</p>
				<div className="flex flex-col gap-3 p-4">
					<h3 className="font-bold text-6xl/none text-stamp">
						<span aria-hidden>{to.code}</span>
						<span className="sr-only">{to.name}</span>
					</h3>
					<p className="font-bold font-typed uppercase">
						From {from.code}
						<br />
						{flight}
						<br />
						Seat {seat}
						<br />
						{passenger}
					</p>
				</div>
			</div>
			<ActionButton
				aria-label={`Throw away the stub to ${to.name}, ${date}`}
				onClick={onThrowAway}
				quiet
			>
				Throw away
			</ActionButton>
		</li>
	);
}
