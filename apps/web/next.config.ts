import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	reactStrictMode: true,
	cacheComponents: true,
	partialPrefetching: true,
	reactCompiler: true,
};

export default nextConfig;
