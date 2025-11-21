import { cancel, confirm, intro, isCancel, outro } from "@clack/prompts";
import { Command } from "commander";
import { clearToken, getStoredToken } from "./token.js";
import chalk from "chalk";
import { CLIENT_ID, URL } from "./login.js";

export async function logoutAction() {
  intro("Logout from codexa CLI");

  const token = await getStoredToken();

  if (!token) {
    console.log(chalk.gray("You are not logged. Please login first!"));
    process.exit(0);
  }

  const shouldLogout = await confirm({
    message: "Do you really want to logout?",
    initialValue: false,
  });

  if (isCancel(shouldLogout) || !shouldLogout) {
    cancel("Logout cancelled");
    process.exit(0);
  }

  const cleared = await clearToken();
  if (cleared) {
    outro("Successfully logged out");
    process.exit(0);
  } else {
    console.log(chalk.yellow("Failed to logout"));
    process.exit(1);
  }
}

export const logout = new Command("logout")
  .description("logout from the codexa CLI")
  .option("--server-url <server-url>", "The Better auth server url", URL)
  .option("--client-id <client-id>", "The OAuth client ID", CLIENT_ID)
  .action(logoutAction);
