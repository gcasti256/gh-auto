import { Command } from "commander";
import {
  parseRepo,
  getIssue,
  getRepoLabels,
  addLabelsToIssue,
} from "../lib/github.js";
import { suggestLabels } from "../lib/ai.js";

export const labelCommand = new Command("label")
  .description("Auto-label a GitHub issue based on its content using AI")
  .requiredOption("-r, --repo <owner/repo>", "GitHub repository (e.g., octocat/hello-world)")
  .requiredOption("-i, --issue <number>", "Issue number to label", parseInt)
  .option("--dry-run", "Print suggested labels without applying them")
  .option(
    "--include-labels <labels>",
    "Comma-separated list of labels to consider (default: all repo labels)"
  )
  .action(async (options) => {
    const {
      repo: repoStr,
      issue: issueNumber,
      dryRun,
      includeLabels,
    } = options;

    try {
      const { owner, repo } = parseRepo(repoStr);

      console.log(`Fetching issue #${issueNumber} from ${repoStr}...`);
      const issue = await getIssue(owner, repo, issueNumber);
      console.log(`Issue: ${issue.title}`);

      if (issue.labels.length > 0) {
        console.log(`Existing labels: ${issue.labels.join(", ")}`);
      }

      let availableLabels: string[];
      if (includeLabels) {
        availableLabels = includeLabels.split(",").map((l: string) => l.trim());
        console.log(`Using provided label set (${availableLabels.length} labels)`);
      } else {
        console.log("Fetching repository labels...");
        availableLabels = await getRepoLabels(owner, repo);
        console.log(`Found ${availableLabels.length} labels in repository`);
      }

      if (availableLabels.length === 0) {
        console.error(
          "No labels available. Create labels in your repository first."
        );
        process.exit(1);
      }

      console.log("\nAnalyzing issue with AI...");
      const suggested = await suggestLabels(
        issue.title,
        issue.body ?? "",
        availableLabels
      );

      if (suggested.length === 0) {
        console.log("No labels were suggested for this issue.");
        return;
      }

      // Filter out labels that are already applied
      const newLabels = suggested.filter((l) => !issue.labels.includes(l));

      console.log(`\nSuggested labels: ${suggested.join(", ")}`);
      if (newLabels.length < suggested.length) {
        const existing = suggested.filter((l) => issue.labels.includes(l));
        console.log(`Already applied: ${existing.join(", ")}`);
      }

      if (newLabels.length === 0) {
        console.log("All suggested labels are already applied.");
        return;
      }

      if (dryRun) {
        console.log(`\nWould apply: ${newLabels.join(", ")}`);
        console.log("(Dry run: labels were not applied)");
        return;
      }

      console.log(`\nApplying labels: ${newLabels.join(", ")}...`);
      await addLabelsToIssue(owner, repo, issueNumber, newLabels);
      console.log(
        `Issue #${issueNumber} labeled successfully.`
      );
    } catch (error) {
      if (error instanceof Error) {
        console.error(`Error: ${error.message}`);
      } else {
        console.error("An unexpected error occurred.");
      }
      process.exit(1);
    }
  });
