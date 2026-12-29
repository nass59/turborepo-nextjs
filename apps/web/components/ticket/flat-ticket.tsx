import type { Ticket } from "@/lib/tickets";

const NOTCH = "absolute size-6 rounded-full bg-field";
const BAND =
	"flex items-center justify-between gap-4 bg-stamp px-4 py-2 font-bold text-float text-xl";
const CODE = "font-bold text-4xl/none text-stamp";
const TYPED = "font-bold font-typed uppercase";

function Plane() {
	return (
		<svg aria-hidden className="w-12 shrink-0 fill-stamp" viewBox="-60 -48 114 96">
			<path d="M-52-5H22Q46-5 52 0 46 5 22 5H-52L-58 0zM-4-46H10L14 0 10 46H-4L-10 0zM-54-19H-45L-40 0-45 19H-54L-57 0z" />
		</svg>
	);
}

/** The ticket without 3D: what the server sends, and what a screen reader reads in both cases. */
export function FlatTicket({ ticket, isTorn }: { ticket: Ticket; isTorn: boolean }) {
	const { from, to, passenger, flight, date, minutes, seat } = ticket;
	const cells = { Passenger: passenger, Flight: flight, Date: date, Minutes: minutes, Seat: seat };

	if (isTorn) {
		return (
			<div className="flex w-full max-w-2xl flex-col gap-4 rounded-control bg-float p-6 font-ticket text-on-float">
				<p className="font-bold text-4xl/none text-stamp md:text-6xl/none">{to.name}</p>
				<p className="text-lg">{to.description}</p>
			</div>
		);
	}

	return (
		<div className="relative flex w-full max-w-4xl overflow-hidden rounded-control bg-float font-ticket text-on-float">
			<div className="flex min-w-0 flex-1 flex-col gap-4 pb-4">
				<p className={BAND}>Next Airlines</p>
				<p className="flex items-center gap-3 px-4 md:text-8xl/none">
					<span className={`${CODE} md:text-8xl/none`}>{from.code}</span>
					<Plane />
					<span className="sr-only">to</span>
					<span className={`${CODE} md:text-8xl/none`}>{to.code}</span>
				</p>
				<dl className="flex flex-wrap gap-x-6 gap-y-2 px-4">
					{Object.entries(cells).map(([label, value]) => (
						<div key={label}>
							<dt className="text-sm">{label}</dt>
							<dd className={TYPED}>{value}</dd>
						</div>
					))}
				</dl>
			</div>
			<div
				aria-hidden
				className="relative hidden w-48 shrink-0 flex-col gap-4 border-on-float border-l-2 border-dashed sm:flex"
			>
				<span className={`${NOTCH} -top-3 -left-3`} />
				<span className={`${NOTCH} -bottom-3 -left-3`} />
				<p className={`${BAND} pl-6`}>Stub</p>
				<p className={`${CODE} px-6 md:text-6xl/none`}>{to.code}</p>
				<p className={`${TYPED} px-6`}>Seat {seat}</p>
			</div>
		</div>
	);
}
