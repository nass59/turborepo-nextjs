import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	// Hides the page you leave in React's <Activity> instead of unmounting it.
	cacheComponents: true,
};

export default nextConfig;
