import type { NextConfig } from "next";

const FACTORY_FILES = [
	"../../.claude/skills/*/SKILL.md",
	"../../docs/adr/*.md",
	"../../docs/agents/code-standards.md",
	"../../CONTEXT.md",
];

const nextConfig: NextConfig = {
	pageExtensions: ["ts", "tsx"],
	reactStrictMode: true,
	cacheComponents: true,
	partialPrefetching: true,
	reactCompiler: true,
	// readLibrary (lib/factory-library.ts) reads these repo files at render time, and `/` re-renders
	// daily under cacheLife("days"): ship them with the server function. Paths are from apps/web.
	outputFileTracingIncludes: {
		"/": FACTORY_FILES,
		"/factory": FACTORY_FILES,
	},
	transpilePackages: ["@workspace/design-system/components/ui"],
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "images.unsplash.com",
			},
			{
				protocol: "https",
				hostname: "plus.unsplash.com",
			},
		],
	},
	experimental: {
		optimizePackageImports: ["date-fns"],
	},
};

export default nextConfig;
