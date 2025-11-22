import chalk from "chalk";
import yoctoSpinner from "yocto-spinner";

import prisma from "../../api/lib/db.js";
import { getStoredToken } from "../commands/auth/token.js";

export async function getUserInformation() {
  const token = await getStoredToken();
  if (!token || !token.access_token) {
    console.log(
      chalk.red("You are not logged in. Please login to continue...")
    );
    process.exit(0);
  }
  const spinner = yoctoSpinner({ text: "Loading user information...." });
  spinner.start();
  try {
    const user = await prisma.user.findFirst({
      where: { sessions: { some: { token: token.access_token } } },
      select: { id: true, email: true, name: true, image: true },
    });
    spinner.success(`Welcome backe, ${user.name}`);
    return user;
  } catch (error) {
    spinner.stop();
    console.log(chalk.red(`Failed to get information`));
    process.exit(0);
  }
}
