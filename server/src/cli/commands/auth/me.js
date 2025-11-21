import { intro } from "@clack/prompts";
import { getStoredToken } from "./token.js";
import chalk from "chalk";
import prisma from "../../../api/lib/db.js";
import { Command } from "commander";
import { URL } from "./login.js";

export async function whoAmIAction() {
  intro("Your profile information");
  const token = await getStoredToken();
  if (!token) {
    console.log(chalk.yellow("You are not logged in. Please log in"));
    process.exit(0);
  }
  const profileInfo = await prisma.user.findFirst({
    where: { sessions: { some: { token: token.access_token } } },
    select: { id: true, email: true, name: true, image: true },
  });

  console.log(
    chalk.greenBright(
      `\n User: ${chalk.blue(profileInfo.name)}\n Email: ${chalk.blue(
        profileInfo.email
      )}\n ID: ${chalk.blue(profileInfo.id)}`
    )
  );
}

export const whoAmI = new Command("whoami")
  .description("logged in users profile info")
  .option("--server-url <server-url>", "The Better auth server url", URL)
  .action(whoAmIAction);
