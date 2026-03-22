#!/usr/bin/env node

import { Command } from "commander";
import { prDescribeCommand } from "./commands/pr-describe.js";
import { labelCommand } from "./commands/label-issues.js";
import { releaseNotesCommand } from "./commands/release-notes.js";

const program = new Command();

program
  .name("gh-auto")
  .description("AI-powered GitHub workflow automation CLI")
  .version("1.0.0")
  .addCommand(prDescribeCommand)
  .addCommand(labelCommand)
  .addCommand(releaseNotesCommand);

program.parse();
