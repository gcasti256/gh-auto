# gh-auto

![Build](https://github.com/gcasti256/gh-auto/actions/workflows/ci.yml/badge.svg)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

AI-powered GitHub workflow automation CLI. Analyzes diffs, commit history, and issue content, then uses Claude to generate polished PR descriptions, auto-label issues from your existing label set, and write categorized release notes -- all from a single command-line tool with `--dry-run` safety built in.

## Demo

<!-- Add screenshot/GIF here -->
<!-- ![gh-auto demo](docs/demo.gif) -->
_Demo: paste a terminal recording (e.g. via [asciinema](https://asciinema.org/) or a GIF) into `docs/demo.gif` and uncomment the line above._

## Features

- **PR Description Generator** -- Analyzes git diffs and commit messages to produce well-structured pull request descriptions.
- **Issue Auto-Labeler** -- Reads issue content and suggests labels from your repository's existing label set.
- **Release Notes Generator** -- Collects commits between tags and generates categorized, user-friendly release notes.
- **Dry-Run Mode** -- Every command supports `--dry-run` to preview output before making changes.

## Tech Stack

| Component | Tech |
|-----------|------|
| Language | TypeScript (ES Modules) |
| Runtime | Node.js >= 18 |
| CLI | Commander.js |
| AI | Anthropic Claude (via SDK) |
| GitHub | Octokit REST client |

## Installation

```bash
# Clone the repository
git clone https://github.com/gcasti256/gh-auto.git
cd gh-auto

# Install dependencies
npm install

# Build
npm run build

# Link globally (optional)
npm link
```

## Configuration

Set the following environment variables:

```bash
export GITHUB_TOKEN=ghp_your_github_token
export ANTHROPIC_API_KEY=sk-ant-your_anthropic_key
```

- **GITHUB_TOKEN**: A GitHub personal access token with `repo` scope. [Create one here](https://github.com/settings/tokens).
- **ANTHROPIC_API_KEY**: An Anthropic API key. [Get one here](https://console.anthropic.com/).

## Usage

### Generate a PR Description

```bash
# Preview the generated description
gh-auto pr-describe --repo octocat/hello-world --number 42 --dry-run

# Update the PR description
gh-auto pr-describe --repo octocat/hello-world --number 42

# Append to existing description
gh-auto pr-describe --repo octocat/hello-world --number 42 --append
```

### Auto-Label an Issue

```bash
# Preview suggested labels
gh-auto label --repo octocat/hello-world --issue 10 --dry-run

# Apply labels
gh-auto label --repo octocat/hello-world --issue 10

# Use a specific label subset
gh-auto label --repo octocat/hello-world --issue 10 --include-labels "bug,enhancement,documentation"
```

### Generate Release Notes

```bash
# Preview release notes
gh-auto release-notes --repo octocat/hello-world --tag v1.2.0 --dry-run

# Create a release
gh-auto release-notes --repo octocat/hello-world --tag v1.2.0

# Specify the base tag explicitly
gh-auto release-notes --repo octocat/hello-world --tag v1.2.0 --from v1.1.0

# Create as draft or prerelease
gh-auto release-notes --repo octocat/hello-world --tag v1.2.0 --draft
gh-auto release-notes --repo octocat/hello-world --tag v1.2.0 --prerelease
```

## Architecture

```
gh-auto/
├── src/
│   ├── cli.ts                  # CLI entry point (Commander.js)
│   ├── commands/
│   │   ├── pr-describe.ts      # PR description generator command
│   │   ├── label-issues.ts     # Issue auto-labeler command
│   │   └── release-notes.ts    # Release notes generator command
│   └── lib/
│       ├── ai.ts               # Anthropic API wrapper (Claude Haiku)
│       └── github.ts           # GitHub API wrapper (Octokit)
├── package.json
├── tsconfig.json
└── README.md
```

### How It Works

1. **Commands** parse CLI arguments and orchestrate the workflow.
2. **GitHub wrapper** (`src/lib/github.ts`) handles all GitHub API calls via Octokit -- fetching PRs, issues, commits, and managing labels and releases.
3. **AI wrapper** (`src/lib/ai.ts`) sends structured prompts to Claude Haiku and parses the responses. Each command type has a dedicated generation function with a tailored system prompt.
4. All commands support `--dry-run` to preview output without making changes.

## License

MIT -- George Castillo
