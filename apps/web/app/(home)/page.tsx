import { redirect } from "next/navigation";
import { listExperiments } from "@/lib/experiments";

/** `/` opens the newest Experiment at Step 1. */
export default function Page() {
	const newest = listExperiments()[0];

	if (!newest) {
		return <p className="p-10 text-muted-foreground">No Experiment yet.</p>;
	}

	redirect(`/${newest.slug}/1`);
}
