import { Command } from "commander";
import {
  parseRepo,
  getCommitsBetween,
  createRelease,
  listTags,
} from "../lib/github.js";
import { generateReleaseNotes } from "../lib/ai.js";

export const releaseNotesCommand = new Command("release-notes")
  .description("Generate release notes from commits between two tags using AI")
  .requiredOption("-r, --repo <owner/repo>", "GitHub repository (e.g., octocat/hello-world)")
  .requiredOption("-t, --tag <tag>", "Tag name for the new release")
  .option(
    "-f, --from <tag>",
    "Previous tag to compare from (default: auto-detect previous tag)"
  )
  .option("--dry-run", "Print the release notes without creating a release")
  .option("--draft", "Create the release as a draft")
  .option("--prerelease", "Mark the release as a prerelease")
  .action(async (options) => {
    const {
      repo: repoStr,
      tag: tagName,
      from: fromTag,
      dryRun,
      draft,
      prerelease,
    } = options;

    try {
      const { owner, repo } = parseRepo(repoStr);

      // Determine the base tag
      let previousTag = fromTag;
      if (!previousTag) {
        console.log("Auto-detecting previous tag...");
        const tags = await listTags(owner, repo, 10);
        const currentIndex = tags.indexOf(tagName);
        if (currentIndex >= 0 && currentIndex < tags.length - 1) {
          previousTag = tags[currentIndex + 1];
        } else if (tags.length > 0 && currentIndex === -1) {
          // Tag doesn't exist yet; use the most recent tag as base
          previousTag = tags[0];
        } else {
          console.error(
            "Could not auto-detect previous tag. Use --from to specify it."
          );
          process.exit(1);
        }
        console.log(`Using previous tag: ${previousTag}`);
      }

      console.log(
        `Fetching commits between ${previousTag} and ${tagName}...`
      );
      const commits = await getCommitsBetween(
        owner,
        repo,
        previousTag,
        tagName
      );

      if (commits.length === 0) {
        console.log("No commits found between the specified tags.");
        return;
      }

      console.log(`Found ${commits.length} commits`);
      console.log("\nGenerating release notes with AI...");

      const releaseNotes = await generateReleaseNotes(
        tagName,
        previousTag,
        commits
      );

      if (dryRun) {
        console.log("\n--- Generated Release Notes ---\n");
        console.log(releaseNotes);
        console.log("\n--- End ---");
        console.log("\n(Dry run: release was not created)");
        return;
      }

      console.log("Creating release...");
      const releaseUrl = await createRelease(owner, repo, tagName, releaseNotes, {
        draft,
        prerelease,
      });

      console.log(`Release created successfully!`);
      console.log(`URL: ${releaseUrl}`);
    } catch (error) {
      if (error instanceof Error) {
        console.error(`Error: ${error.message}`);
      } else {
        console.error("An unexpected error occurred.");
      }
      process.exit(1);
    }
  });
