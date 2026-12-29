import type { Metadata } from "next";
import { Pool } from "@/components/pool/pool";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
	return <Pool title="Page not found" />;
}
