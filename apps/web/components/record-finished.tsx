"use client";

import { useEffect } from "react";
import { reachStep, updateVisitor } from "@/lib/visitor";

/** Shows nothing. Once a Hands-on page renders it, this browser remembers the Experiment as Finished. */
export function RecordFinished({ slug, finishedAt }: { slug: string; finishedAt: number }) {
	useEffect(() => {
		updateVisitor((visitor) => reachStep(visitor, slug, finishedAt));
	}, [slug, finishedAt]);

	return null;
}
