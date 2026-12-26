/**
 * A component's props, for one whose look no page can change. `never` and not only `Omit`: TypeScript lets a spread
 * object carry a prop the type doesn't name.
 */
export type FixedLook<Props> = Omit<Props, "className" | "style"> & {
	className?: never;
	style?: never;
};
