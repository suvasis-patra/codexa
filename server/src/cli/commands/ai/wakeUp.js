import chalk from "chalk";
import { Command } from "commander";
import yoctoSpinner from "yocto-spinner";
import { intro, select } from "@clack/prompts";

import prisma from "../../../api/lib/db.js";
import { getStoredToken } from "../auth/token.js";
import { startChat } from "../../chat/chatWithAI.js";
import { startToolChat } from "../../chat/toolCallAI.js";
import { CODEXA_CLI_MODES, MODE_VALUES } from "../../utils/constants.js";
import { startAgentChat } from "../../chat/chatWithAgent.js";

export async function wakeUpAction() {
  intro("🔎 Codexa — wake up");
  const token = await getStoredToken();
  if (!token || !token.access_token) {
    console.log(
      chalk.yellow("You are not logged in. Please login to continue")
    );
    process.exit(0);
  }
  const spinner = yoctoSpinner({ text: "Fetching user informations..." });
  spinner.start();
  try {
    const user = await prisma.user.findFirst({
      where: { sessions: { some: { token: token.access_token } } },
      select: { id: true, email: true, name: true, image: true },
    });
    spinner.stop();
    if (!user) {
      console.log(chalk.yellow("No user found for the current token."));
      process.exit(1);
    }
    console.log(chalk.greenBright(`Welcome back, ${user.name}`));
  } catch (error) {
    console.log("Failed to fetch user information:", error.message);
    process.exit(1);
  }
  const choice = await select({
    message: "How Can I help you?",
    options: [...CODEXA_CLI_MODES],
  });

  switch (choice) {
    case MODE_VALUES.CHAT:
      console.log("Chat is selected");
      startChat(MODE_VALUES.CHAT);
      break;
    case MODE_VALUES.TOOL:
      startToolChat();
      break;
    case MODE_VALUES.AGENT:
      console.log("Agent is selected");
      startAgentChat();
      break;
  }
}

export const wakeUp = new Command("wakeup")
  .description("show the abilities of Codexa CLI")
  .action(wakeUpAction);
