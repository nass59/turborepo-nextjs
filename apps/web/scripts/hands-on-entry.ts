import type { LoadedHandsOn } from "@workspace/trace/check";

/** One Hands-on version of an Experiment, to write into the generated registry. */
export type HandsOnVersion = {
	slug: string;
	/** Its folder, as the generated file imports it. */
	dir: string;
	/** Not live yet: the site shows it only at an unlisted address. */
	preview: boolean;
	/** Whether both thumbnails exist: a preview may have none yet. */
	thumbnail: boolean;
	loaded: LoadedHandsOn;
};

/** The imports and the entry of one Hands-on version; `id` keeps its import names unique in the file. */
export function handsOnEntry(
	{ slug, dir, preview, thumbnail, loaded }: HandsOnVersion,
	id: number,
) {
	const { experiment, trace, code, testedOn } = loaded;
	const data = JSON.stringify({ slug, preview, experiment, trace, code, testedOn });

	const imports = [`import HandsOnPage${id} from "${dir}/page";`];
	const parts = [`...${data}`, `Page: HandsOnPage${id}`];

	if (thumbnail) {
		imports.push(`import handsOnLight${id} from "${dir}/thumbnail.png";`);
		imports.push(`import handsOnDark${id} from "${dir}/thumbnail-dark.png";`);
		parts.push(`thumbnail: { light: handsOnLight${id}, dark: handsOnDark${id} }`);
	}

	return { imports, entry: `{ ${parts.join(", ")} }` };
}

/**
 * Sends the old Step links of each converted Experiment to its page, for `next.config.ts`. Temporary (307): a
 * browser keeps a permanent one forever, and it would loop if the Steps version ever came back.
 */
export const stepRedirects = (versions: HandsOnVersion[]) =>
	versions
		.filter(({ preview, loaded }) => !preview && loaded.experiment.formerSteps)
		.map(({ slug }) => ({
			source: `/${slug}/:step(\\d+)`,
			destination: `/${slug}`,
			permanent: false,
		}));
