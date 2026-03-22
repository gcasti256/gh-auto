import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-3-haiku-20240307";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error(
        "ANTHROPIC_API_KEY environment variable is required.\n" +
          "Set it with: export ANTHROPIC_API_KEY=your-key-here"
      );
    }
    client = new Anthropic({ apiKey });
  }
  return client;
}

export interface GenerateOptions {
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
}

/**
 * Generate text using the Anthropic API (Claude Haiku).
 *
 * @param prompt - The user prompt to send
 * @param options - Optional generation parameters
 * @returns The generated text response
 */
export async function generate(
  prompt: string,
  options: GenerateOptions = {}
): Promise<string> {
  const { systemPrompt, maxTokens = 2048, temperature = 0.3 } = options;

  const anthropic = getClient();

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    temperature,
    ...(systemPrompt ? { system: systemPrompt } : {}),
    messages: [{ role: "user", content: prompt }],
  });

  const block = message.content[0];
  if (block.type !== "text") {
    throw new Error(`Unexpected response type: ${block.type}`);
  }

  return block.text;
}

/**
 * Generate a PR description from a git diff.
 */
export async function generatePRDescription(
  diff: string,
  title: string,
  commitMessages: string[]
): Promise<string> {
  const systemPrompt = `You are an expert at writing clear, concise pull request descriptions.
You analyze git diffs and commit messages to produce well-structured PR descriptions.
Always use markdown formatting. Include a summary, list of changes, and testing notes where appropriate.
Keep descriptions informative but not overly verbose.`;

  const prompt = `Write a pull request description for the following:

**PR Title:** ${title}

**Commit Messages:**
${commitMessages.map((m) => `- ${m}`).join("\n")}

**Diff:**
\`\`\`diff
${diff.slice(0, 12000)}
\`\`\`

Generate a well-structured PR description with:
1. A brief summary paragraph
2. A "Changes" section with bullet points
3. A "Testing" section with suggested test steps`;

  return generate(prompt, { systemPrompt, maxTokens: 1500 });
}

/**
 * Suggest labels for a GitHub issue based on its content.
 */
export async function suggestLabels(
  issueTitle: string,
  issueBody: string,
  availableLabels: string[]
): Promise<string[]> {
  const systemPrompt = `You are an expert at categorizing GitHub issues.
You analyze issue titles and descriptions to suggest the most appropriate labels.
Only suggest labels from the provided list. Return labels as a JSON array of strings.
Be conservative — only suggest labels that clearly apply.`;

  const prompt = `Suggest labels for this GitHub issue from the available labels list.

**Issue Title:** ${issueTitle}

**Issue Body:**
${issueBody.slice(0, 5000)}

**Available Labels:**
${availableLabels.map((l) => `- ${l}`).join("\n")}

Respond with ONLY a JSON array of label strings. Example: ["bug", "documentation"]`;

  const response = await generate(prompt, {
    systemPrompt,
    maxTokens: 256,
    temperature: 0.1,
  });

  try {
    const match = response.match(/\[[\s\S]*?\]/);
    if (!match) {
      throw new Error("No JSON array found in response");
    }
    const labels = JSON.parse(match[0]) as string[];
    return labels.filter((l) => availableLabels.includes(l));
  } catch {
    console.error("Failed to parse AI label suggestions:", response);
    return [];
  }
}

/**
 * Generate release notes from a list of commits.
 */
export async function generateReleaseNotes(
  tagName: string,
  previousTag: string,
  commits: Array<{ sha: string; message: string; author: string }>
): Promise<string> {
  const systemPrompt = `You are an expert at writing release notes for software projects.
You organize commits into meaningful categories and write user-friendly descriptions.
Use markdown formatting. Group changes by type (features, fixes, improvements, etc.).
Include contributor attribution.`;

  const commitList = commits
    .map((c) => `- ${c.sha.slice(0, 7)} ${c.message} (@${c.author})`)
    .join("\n");

  const prompt = `Generate release notes for version ${tagName} (previous: ${previousTag}).

**Commits:**
${commitList}

Write well-organized release notes with:
1. A brief overview of the release
2. Grouped changes (Features, Bug Fixes, Improvements, etc.)
3. A contributors section
4. Use markdown formatting with headers and bullet points`;

  return generate(prompt, { systemPrompt, maxTokens: 2048 });
}
