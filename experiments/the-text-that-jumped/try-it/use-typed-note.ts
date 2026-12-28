import { useLayoutEffect, useRef } from "react";

/**
 * Types a note in one box of a list, once for each `version` of that list, as a visitor would. As a `defaultValue`, it
 * would come back in each box React creates for that name. Gives the ref to put on the list.
 */
export function useTypedNote(name: string, note: string, version: number) {
	const list = useRef<HTMLUListElement>(null);
	const typedVersion = useRef<number>(undefined);

	useLayoutEffect(() => {
		const box = list.current?.querySelector<HTMLInputElement>(`input[name="${name}"]`);

		// Next.js runs the Effects of a page again when the visitor comes back to it: the note may have moved since.
		if (box && typedVersion.current !== version) {
			box.value = note;
			typedVersion.current = version;
		}
	}, [name, note, version]);

	return list;
}
