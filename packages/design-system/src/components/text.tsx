import type { FixedLook } from "@workspace/design-system/lib/fixed-look";
import type { ComponentProps } from "react";
import { cn } from "cn";

const BOLD = "font-extrabold tracking-tight";
const TITLE = `text-balance ${BOLD}`;

/** Each size with the element it usually is. */
const SIZES = {
	hero: { element: "h1", classes: `hero-title ${BOLD}` },
	poster: { element: "h1", classes: `${TITLE} text-6xl/none md:text-8xl/none` },
	title: { element: "h1", classes: `${TITLE} text-4xl/none md:text-6xl/none` },
	heading: { element: "h2", classes: `${TITLE} text-4xl/tight` },
	card: { element: "h2", classes: `${TITLE} text-4xl/none md:text-5xl/none` },
	lead: { element: "p", classes: "max-w-prose text-pretty text-lg leading-normal md:text-xl" },
	body: { element: "p", classes: "max-w-prose text-pretty text-base leading-normal" },
	small: { element: "p", classes: "max-w-prose text-pretty text-sm leading-normal" },
} as const;

const TONES = {
	text: "text-text",
	quiet: "text-quiet",
	"on-field": "text-on-field",
	"on-float": "text-on-float",
	waiting: "text-waiting",
	confirmed: "text-confirmed",
	refused: "text-refused",
} as const;

type TextProps = FixedLook<Omit<ComponentProps<"p">, "ref">> & {
	size?: keyof typeof SIZES;
	tone?: keyof typeof TONES;
	/** When the element differs from the size's own: a heading's level follows the page's outline, not its look. */
	as?: "h1" | "h2" | "h3" | "p" | "span";
};

export function Text({ size = "body", tone = "text", as, ...props }: TextProps) {
	const { element, classes } = SIZES[size];
	const Element = as ?? element;

	return <Element {...props} className={cn(classes, TONES[tone])} />;
}
