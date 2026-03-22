import { Command } from "commander";
import { parseRepo, getPullRequest, updatePRDescription } from "../lib/github.js";
import { generatePRDescription } from "../lib/ai.js";

export const prDescribeCommand = new Command("pr-describe")
  .description("Auto-generate a PR description from the diff using AI")
  .requiredOption("-r, --repo <owner/repo>", "GitHub repository (e.g., octocat/hello-world)")
  .requiredOption("-n, --number <number>", "Pull request number", parseInt)
  .option("--dry-run", "Print the generated description without updating the PR")
  .option("--append", "Append to existing description instead of replacing")
  .action(async (options) => {
    const { repo: repoStr, number: prNumber, dryRun, append } = options;

    try {
      console.log(`Fetching PR #${prNumber} from ${repoStr}...`);
      const { owner, repo } = parseRepo(repoStr);

      const pr = await getPullRequest(owner, repo, prNumber);
      console.log(`PR: ${pr.title}`);
      console.log(`Commits: ${pr.commits.length}`);

      console.log("\nGenerating description with AI...");
      const description = await generatePRDescription(
        pr.diff,
        pr.title,
        pr.commits
      );

      if (dryRun) {
        console.log("\n--- Generated Description ---\n");
        console.log(description);
        console.log("\n--- End ---");
        console.log("\n(Dry run: PR was not updated)");
        return;
      }

      let finalDescription = description;
      if (append && pr.body) {
        finalDescription = `${pr.body}\n\n---\n\n_AI-generated summary:_\n\n${description}`;
      }

      console.log("Updating PR description...");
      await updatePRDescription(owner, repo, prNumber, finalDescription);
      console.log(`PR #${prNumber} description updated successfully.`);
    } catch (error) {
      if (error instanceof Error) {
        console.error(`Error: ${error.message}`);
      } else {
        console.error("An unexpected error occurred.");
      }
      process.exit(1);
    }
  });
