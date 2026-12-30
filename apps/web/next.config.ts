import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

/** This computer's own addresses, so a phone on the same network can open `pnpm dev`. */
const ownAddresses = Object.values(networkInterfaces()).flatMap((addresses) =>
	(addresses ?? []).map(({ address }) => address),
);

const nextConfig: NextConfig = {
	reactStrictMode: true,
	cacheComponents: true,
	partialPrefetching: true,
	reactCompiler: true,
	allowedDevOrigins: ownAddresses,
};

export default nextConfig;
