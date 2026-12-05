import { redirect } from "next/navigation";

export default async function ExperimentPage({ params }: PageProps<"/[experiment]">) {
	redirect(`/${(await params).experiment}/1`);
}
