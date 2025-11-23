import chalk from "chalk";

import { CODEX_CLI_TOOLS } from "../cli/utils/constants.js";

export function enableTools(toolIds) {
  console.log(chalk.gray("[DEBUG] enableTools called with:"), toolIds);

  CODEX_CLI_TOOLS.forEach((tool) => {
    const wasEnabled = tool.enabled;
    tool.enabled = toolIds.includes(tool.id);

    if (tool.enabled !== wasEnabled) {
      console.log(
        chalk.gray(`[DEBUG] ${tool.id}: ${wasEnabled} → ${tool.enabled}`)
      );
    }
  });

  const enabledCount = CODEX_CLI_TOOLS.filter((t) => t.enabled).length;
  console.log(
    chalk.gray(
      `[DEBUG] Total tools enabled: ${enabledCount}/${CODEX_CLI_TOOLS.length}`
    )
  );
}

export function getEnabledToolNames() {
  let tools = {};
  try {
    for (const toolConfig of CODEX_CLI_TOOLS) {
      if (toolConfig.enabled) {
        tools[toolConfig.id] = toolConfig.getTool();
      }
    }
    if (Object.keys(tools).length > 0) {
      console.log(
        chalk.gray(`[DEBUG] Enabled tools: ${Object.keys(tools).join(", ")}`)
      );
    } else {
      console.log(chalk.yellow("[DEBUG] No tools enabled"));
    }
    return Object.keys(tools).length > 0 ? tools : undefined;
  } catch (error) {
    console.error(
      chalk.red("[ERROR] Failed to initialize tools:"),
      error.message
    );
    console.error(
      chalk.yellow("Make sure you have @ai-sdk/google version 2.0+ installed")
    );
    console.error(chalk.yellow("Run: npm install @ai-sdk/google@latest"));
    return undefined;
  }
}
