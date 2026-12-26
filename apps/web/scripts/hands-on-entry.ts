import type { LoadedHandsOn } from "@workspace/trace/check";

/** One Hands-on version of an Experiment, to write into the generated registry. */
export type HandsOnVersion = {
	slug: string;
	/** Its folder, as the generated file imports it. */
	dir: string;
	/** Not live yet: the site shows it only at an unlisted address. */
	preview: boolean;
	loaded: LoadedHandsOn;
};

/** The import and the entry of one Hands-on version; `id` keeps its import name unique in the file. */
export function handsOnEntry({ slug, dir, preview, loaded }: HandsOnVersion, id: number) {
	const { experiment, trace, code, testedOn } = loaded;
	const data = JSON.stringify({ slug, preview, experiment, trace, code, testedOn });

	return {
		import: `import HandsOnPage${id} from "${dir}/page";`,
		entry: `{ ...${data}, Page: HandsOnPage${id} }`,
	};
}
