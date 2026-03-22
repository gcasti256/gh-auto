import { Octokit } from "@octokit/rest";

let octokit: Octokit | null = null;

function getOctokit(): Octokit {
  if (!octokit) {
    const token = process.env.GITHUB_TOKEN;
    if (!token) {
      throw new Error(
        "GITHUB_TOKEN environment variable is required.\n" +
          "Create a token at https://github.com/settings/tokens\n" +
          "Set it with: export GITHUB_TOKEN=your-token-here"
      );
    }
    octokit = new Octokit({ auth: token });
  }
  return octokit;
}

/**
 * Parse an "owner/repo" string into its components.
 */
export function parseRepo(repo: string): { owner: string; repo: string } {
  const parts = repo.split("/");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error(
      `Invalid repository format: "${repo}". Expected "owner/repo".`
    );
  }
  return { owner: parts[0], repo: parts[1] };
}

/**
 * Fetch a pull request's details including diff.
 */
export async function getPullRequest(
  owner: string,
  repo: string,
  prNumber: number
): Promise<{
  title: string;
  body: string | null;
  diff: string;
  commits: string[];
}> {
  const client = getOctokit();

  const [pr, commitsResponse] = await Promise.all([
    client.pulls.get({ owner, repo, pull_number: prNumber }),
    client.pulls.listCommits({ owner, repo, pull_number: prNumber }),
  ]);

  // Fetch the diff
  const diffResponse = await client.pulls.get({
    owner,
    repo,
    pull_number: prNumber,
    mediaType: { format: "diff" },
  });

  const commits = commitsResponse.data.map(
    (c) => c.commit.message.split("\n")[0]
  );

  return {
    title: pr.data.title,
    body: pr.data.body,
    diff: diffResponse.data as unknown as string,
    commits,
  };
}

/**
 * Update a pull request's description.
 */
export async function updatePRDescription(
  owner: string,
  repo: string,
  prNumber: number,
  body: string
): Promise<void> {
  const client = getOctokit();
  await client.pulls.update({
    owner,
    repo,
    pull_number: prNumber,
    body,
  });
}

/**
 * Fetch an issue's details.
 */
export async function getIssue(
  owner: string,
  repo: string,
  issueNumber: number
): Promise<{
  title: string;
  body: string | null;
  labels: string[];
}> {
  const client = getOctokit();
  const issue = await client.issues.get({
    owner,
    repo,
    issue_number: issueNumber,
  });

  return {
    title: issue.data.title,
    body: issue.data.body ?? null,
    labels: issue.data.labels
      .map((l) => (typeof l === "string" ? l : l.name))
      .filter((n): n is string => n !== undefined),
  };
}

/**
 * List all labels for a repository.
 */
export async function getRepoLabels(
  owner: string,
  repo: string
): Promise<string[]> {
  const client = getOctokit();
  const labels = await client.issues.listLabelsForRepo({
    owner,
    repo,
    per_page: 100,
  });
  return labels.data.map((l) => l.name);
}

/**
 * Add labels to an issue.
 */
export async function addLabelsToIssue(
  owner: string,
  repo: string,
  issueNumber: number,
  labels: string[]
): Promise<void> {
  const client = getOctokit();
  await client.issues.addLabels({
    owner,
    repo,
    issue_number: issueNumber,
    labels,
  });
}

/**
 * Get commits between two tags/refs.
 */
export async function getCommitsBetween(
  owner: string,
  repo: string,
  base: string,
  head: string
): Promise<Array<{ sha: string; message: string; author: string }>> {
  const client = getOctokit();

  const comparison = await client.repos.compareCommitsWithBasehead({
    owner,
    repo,
    basehead: `${base}...${head}`,
  });

  return comparison.data.commits.map((c) => ({
    sha: c.sha,
    message: c.commit.message.split("\n")[0],
    author: c.author?.login ?? c.commit.author?.name ?? "unknown",
  }));
}

/**
 * Create or update a GitHub release.
 */
export async function createRelease(
  owner: string,
  repo: string,
  tagName: string,
  body: string,
  options: { draft?: boolean; prerelease?: boolean } = {}
): Promise<string> {
  const client = getOctokit();

  const release = await client.repos.createRelease({
    owner,
    repo,
    tag_name: tagName,
    name: tagName,
    body,
    draft: options.draft ?? false,
    prerelease: options.prerelease ?? false,
  });

  return release.data.html_url;
}

/**
 * List recent tags for a repository.
 */
export async function listTags(
  owner: string,
  repo: string,
  count: number = 10
): Promise<string[]> {
  const client = getOctokit();
  const tags = await client.repos.listTags({
    owner,
    repo,
    per_page: count,
  });
  return tags.data.map((t) => t.name);
}
