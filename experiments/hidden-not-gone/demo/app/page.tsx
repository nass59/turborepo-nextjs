"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function NotesPage() {
	const [note, setNote] = useState("");
	const [seconds, setSeconds] = useState(0);

	useEffect(() => {
		performance.mark("timer-started"); // only for this page: records the Trace
		const timer = setInterval(() => setSeconds((s) => s + 1), 1000);

		return () => {
			clearInterval(timer);
			performance.mark("timer-stopped"); // only for this page: records the Trace
		};
	}, []);

	return (
		<main>
			<h1>Rehearsal notes</h1>
			<textarea aria-label="Note" value={note} onChange={(e) => setNote(e.target.value)} />
			<p id="seconds">Writing for {seconds} s</p>
			<Link href="/cast">Cast list</Link>
		</main>
	);
}
