import * as z from "zod";
import chalk from "chalk";
import path from "node:path";
import { promises as fs } from "fs";
import { generateObject } from "ai";
import { applicationPrompt } from "../cli/utils/constants.js";

const ApplicationSchema = z.object({
  folderName: z.string().describe("Kebab-case folder name for the application"),
  description: z.string().describe("Brief description of what was created"),
  files: z
    .array(
      z.object({
        path: z.string().describe("Relative file path (e.g., src/App.jsx)"),
        content: z.string().describe("Complete file content"),
      })
    )
    .describe("All files needed for the application"),
  setupCommands: z
    .array(z.string())
    .describe(
      "Bash commands to setup and run (e.g., npm install, npm run dev)"
    ),
});

function displayFileTree(files, folderName) {
  console.log(chalk.cyan("\n📂 Project Structure:"));
  console.log(chalk.white(`${folderName}/`));

  const filesByDir = {};
  files.forEach((file) => {
    const parts = file.path.split("/");
    const dir = parts.length > 1 ? parts.slice(0, -1).join("/") : "";

    if (!filesByDir[dir]) {
      filesByDir[dir] = [];
    }
    filesByDir[dir].push(parts[parts.length - 1]);
  });

  Object.keys(filesByDir)
    .sort()
    .forEach((dir) => {
      if (dir) {
        console.log(chalk.white(`├── ${dir}/`));
        filesByDir[dir].forEach((file) => {
          console.log(chalk.white(`│   └── ${file}`));
        });
      } else {
        filesByDir[dir].forEach((file) => {
          console.log(chalk.white(`├── ${file}`));
        });
      }
    });
}

async function createApplicationFiles(cwd, folderName, files) {
  const appDir = path.join(cwd, folderName);

  fs.mkdir(appDir, { recursive: true });
  console.log(chalk.green(`\n Created directory: ${folderName}`));

  for (const file of files) {
    const filePath = path.join(appDir, file.path);
    const fileDir = path.dirname(filePath);

    await fs.mkdir(fileDir, { recursive: true });
    await fs.writeFile(filePath, file.content, "utf8");
    console.log(chalk.green(`  ✓ ${file.path}`));
  }
  return appDir;
}

export async function generateApplication(
  description,
  dir = process.cwd(),
  aiService
) {
  try {
    console.log(chalk.cyan("\n Agentic mode: Generating your application"));
    console.log(chalk.gray(`Request:${description}`));

    console.log(chalk.magenta("Generating structured output...\n"));

    if (!aiService || !aiService.model) {
      console.log(chalk.red("❌ AI model missing — cannot generate."));
      console.log(chalk.yellow("Verify AIService initialization.\n"));
      throw new Error("AI model not ready");
    }

    const result = await generateObject({
      model: aiService.model,
      schema: ApplicationSchema,
      prompt: applicationPrompt(description),
    });

    const application = result.object;

    console.log(chalk.green(`Generated: ${application.folderName}\n`));
    console.log(chalk.gray(`Description: ${application.dependencies}`));

    if (application.files.length === 0) {
      throw new Error("No file generated");
    }

    displayFileTree(application.files, application.folderName);

    console.log(chalk.cyan("\n Creating files..."));

    const appDir = await createApplicationFiles(
      dir,
      application.folderName,
      application.files
    );

    console.log(chalk.green.bold(`\n✨ Application created successfully!\n`));
    console.log(chalk.cyan(`📁 Location: ${chalk.bold(appDir)}\n`));

    if (application.setupCommands && application.setupCommands.length > 0) {
      console.log(chalk.cyan("📋 Next Steps:\n"));
      console.log(chalk.white("```bash"));
      application.setupCommands.forEach((cmd) => {
        console.log(chalk.white(cmd));
      });
      console.log(chalk.white("```\n"));
    } else {
      console.log(chalk.yellow("ℹ️  No setup commands provided\n"));
    }
    return {
      folderName: application.folderName,
      appDir,
      files: application.files.map((f) => f.path),
      commands: application.setupCommands || [],
      success: true,
    };
  } catch (error) {
    console.log(
      chalk.red(`\n❌ Error generating application: ${error.message}\n`)
    );
    if (error.stack) {
      console.log(chalk.dim(error.stack + "\n"));
    }
    throw error;
  }
}
