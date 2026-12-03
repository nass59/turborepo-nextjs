import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	pageExtensions: ["ts", "tsx"],
	reactStrictMode: true,
	reactCompiler: true,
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
