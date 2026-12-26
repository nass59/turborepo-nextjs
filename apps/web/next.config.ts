import type { NextConfig } from "next";
import { stepRedirects } from "./generated/redirects.ts";

const nextConfig: NextConfig = {
	pageExtensions: ["ts", "tsx"],
	reactStrictMode: true,
	cacheComponents: true,
	partialPrefetching: true,
	reactCompiler: true,
	transpilePackages: ["@workspace/design-system/components/ui"],
	redirects: () => stepRedirects,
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
