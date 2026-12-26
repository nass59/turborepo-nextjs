import Image from "next/image";

export type Brand =
	| "nextjs"
	| "react"
	| "vercel"
	| "claude"
	| "turborepo"
	| "github"
	| "github-actions"
	| "vercel-ai-sdk";

const BRAND_NAME: Record<Brand, string> = {
	nextjs: "Next.js",
	react: "React",
	vercel: "Vercel",
	claude: "Claude",
	turborepo: "Turborepo",
	github: "GitHub",
	"github-actions": "GitHub Actions",
	"vercel-ai-sdk": "AI SDK",
};

/** A real logo on a white tile, so every brand's own colours read on either theme. */
export function Logo({ brand, size = 28 }: { brand: Brand; size?: number }) {
	return (
		<span
			className="grid shrink-0 place-items-center rounded-xl bg-logo p-2 shadow-sm ring-1 ring-logo-edge"
			style={{ minHeight: Math.max(size, 28) + 16, minWidth: size + 16 }}
		>
			<Image
				alt={BRAND_NAME[brand]}
				height={size}
				src={`/brands/${brand}.svg`}
				style={{ height: size, width: "auto" }}
				unoptimized
				width={size}
			/>
		</span>
	);
}
