import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	cacheComponents: true,
	partialPrefetching: true,
	// Compression can hold back chunks; Vercel compresses at the edge anyway.
	compress: false,
};

export default nextConfig;
