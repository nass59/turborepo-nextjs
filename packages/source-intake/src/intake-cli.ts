import { z } from "zod";
import { feeds } from "./feeds.ts";
import { gitHubIssues } from "./github.ts";
import { runIntake } from "./intake.ts";

// Run by .github/workflows/source-intake.yml; both variables come with every GitHub Actions job.
const env = z
	.object({
		GITHUB_REPOSITORY: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
		GITHUB_TOKEN: z.string().min(1),
	})
	.parse(process.env);

const github = gitHubIssues(env.GITHUB_REPOSITORY, env.GITHUB_TOKEN);

await runIntake(feeds, new Date(), {
	fetchText: fetchFeed,
	listIssueBodies: github.listIssueBodies,
	createIssue: github.createIssue,
	log: (line) => console.log(line),
});

async function fetchFeed(url: string): Promise<string> {
	const response = await fetch(url);

	if (!response.ok) {
		throw new Error(`${response.status} ${response.statusText}`);
	}

	return response.text();
}
