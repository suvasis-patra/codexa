#!/usr/bin/env node

import chalk from "chalk";
import dotenv from "dotenv";
import figlet from "figlet";
import { Command } from "commander";
import { login } from "./commands/auth/login.js";

dotenv.config();

async function main() {
  // display banner
  console.log(
    chalk.green(
      figlet.textSync("Codexa CLI", {
        font: "Standard",
        horizontalLayout: "default",
      })
    )
  );

  console.log(chalk.bold(chalk.yellow("A CLI based AI tool\n")));

  const program = new Command("codexa");

  program
    .version("0.0.1")
    .description("codexa CLI - A cli based AI tool")
    .addCommand(login);

  program.action(() => program.help());

  program.parse();
}

main().catch((error) => {
  console.log(chalk.red("error running codexa"), error);
  process.exit(1);
});
