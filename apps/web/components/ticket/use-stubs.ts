"use client";

import { useSyncExternalStore } from "react";
import { parseStubs, type Stub } from "@/lib/tickets";

// The stubs stay in this browser: there is no account, and no Booking to find again on a server.

const KEY = "next-airlines:stubs";

function read() {
	try {
		return localStorage.getItem(KEY);
	} catch {
		// The browser refuses to keep anything for this site.
		return null;
	}
}

/** False when the browser can't keep it, because it is full or refuses. */
function write(stubs: Stub[]) {
	try {
		localStorage.setItem(KEY, JSON.stringify(stubs));
	} catch {
		return false;
	}

	// The browser only tells the other tabs.
	dispatchEvent(new StorageEvent("storage", { key: KEY }));

	return true;
}

/** Adds a stub, the newest first. False when the browser can't keep it. */
export const keepStub = (stub: Stub) => write([stub, ...parseStubs(read())]);

export const throwAwayStub = (tornAt: number) =>
	write(parseStubs(read()).filter((stub) => stub.tornAt !== tornAt));

function subscribe(onChange: () => void) {
	addEventListener("storage", onChange);

	return () => removeEventListener("storage", onChange);
}

/** Every stub this browser kept, the newest first. The server knows of none. */
export const useStubs = () => parseStubs(useSyncExternalStore(subscribe, read, () => null));
