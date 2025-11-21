import { logger } from "better-auth";
import { createAuthClient } from "better-auth/client";
import { deviceAuthorizationClient } from "better-auth/client/plugins";
import { cancel, confirm, intro, outro, isCancel } from "@clack/prompts";

import chalk from "chalk";
import os from "node:os";
import fs from "node:fs/promises";
import path from "node:path";
import { Command } from "commander";
import yoctoSpinner from "yocto-spinner";
import open from "open";
import * as z from "zod/v4";
import dotenv from "dotenv";
import prisma from "../../../api/lib/db.js";
import { getStoredToken, isTokenExpired, saveToken } from "./token.js";

dotenv.config();

export const URL = "http://localhost:3005";
export const CLIENT_ID = process.env.GITHUB_CLIENT_ID;
export const CONFIG_DIR = path.join(os.homedir(), ".better-auth");
export const TOKEN_FILE = path.join(CONFIG_DIR, "token.json");

export async function loginAction(opts) {
  const options = z.object({
    serverUrl: z.string().optional(),
    clientId: z.string().optional(),
  });

  const serverUrl = opts.serverUrl || URL;
  const clientId = opts.clientId || CLIENT_ID;

  intro(chalk.bold("🔒 Auth cli login"));

  const existingToken = await getStoredToken();
  const expired = isTokenExpired(existingToken);

  if (existingToken && !expired) {
    const shouldReauth = await confirm({
      message: "You are already logged in. Do you want to login again?",
      initialValue: false,
    });

    if (isCancel(shouldReauth) || !shouldReauth) {
      cancel("Login cancelled");
      process.exit(0);
    }
  }
  const authClient = createAuthClient({
    baseURL: serverUrl,
    plugins: [deviceAuthorizationClient()],
  });

  const spinner = yoctoSpinner({ text: "requesting device token..." });
  spinner.start();

  try {
    const { data, error } = await authClient.device.code({
      client_id: clientId,
      scope: "openid profile email",
    });
    spinner.stop();
    if (error || !data) {
      logger.error(`failed to get device token: ${error.error_description}`);
    }
    const {
      device_code,
      user_code,
      verification_uri,
      verification_uri_complete,
      expires_in,
      interval,
    } = data;

    console.log(chalk.cyan("Device authorization required"));

    console.log(
      `Please visit ${chalk.blue.underline(
        verification_uri || verification_uri_complete
      )}`
    );
    console.log(`Enter code: ${chalk.blue(user_code)}`);

    const shouldOpenBrowser = await confirm({
      message: "Do you want to open browser automatically?",
      initialValue: true,
    });
    if (!isCancel(shouldOpenBrowser) && shouldOpenBrowser) {
      const urlToOpen = verification_uri_complete || verification_uri;
      await open(urlToOpen);
    }

    console.log(
      chalk.gray(
        `Waiting for authorization (expires in ${Math.floor(
          expires_in / 60
        )} minuites)...`
      )
    );
    const token = await pollForToken(
      authClient,
      device_code,
      clientId,
      interval
    );
    if (token) {
      const saved = await saveToken(token);
      if (!saved) {
        console.log(
          chalk.yellow("\nFailed to store authentication information")
        );
        console.log(chalk.gray("You may need to login again on next use"));
      }
      outro("Login successful!");
      console.log(
        chalk.gray(`Your authentication token is stored at ${TOKEN_FILE}`)
      );
      console.log(chalk.gray("You can now use AI commands without logging in"));
    }
  } catch (error) {
    spinner.stop();
    console.log(chalk.red("\n Login failed"));
    process.exit(1);
  }
}

async function pollForToken(authClient, deviceCode, clientId, initialInterval) {
  let interval = initialInterval;
  let dots = 0;
  const spinner = yoctoSpinner({ text: "", color: "cyan" });

  return new Promise((resolve, reject) => {
    const poll = async () => {
      dots = (dots + 1) % 4;
      spinner.text = chalk.gray(
        `Polling for authorization ${".".repeat(dots)} ${" ".repeat(3 - dots)}`
      );
      if (!spinner.isSpinning) spinner.start();
      try {
        const { data, error } = await authClient.device.token({
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
          device_code: deviceCode,
          client_id: clientId,
          fetchOptions: {
            headers: {
              "user-agent": `My CLI`,
            },
          },
        });
        if (data?.access_token) {
          console.log(
            chalk.bold.yellow(`Your access token is ${data.access_token}`)
          );
          spinner.stop();
          resolve(data);
          return;
        } else if (error) {
          switch (error.error) {
            case "authorization_pending":
              // Continue polling
              break;
            case "slow_down":
              interval += 5;
              break;
            case "access_denied":
              console.error("Access was denied by the user");
              return;
            case "expired_token":
              console.error("The device code has expired. Please try again.");
              return;
            default:
              spinner.stop();
              logger.error(`Error: ${error.error_description}`);
              process.exit(1);
          }
        }
      } catch (error) {
        spinner.stop();
        logger.error(`Network error: ${error.message}`);
        process.exit(1);
      }
      setTimeout(poll, interval * 1000);
    };
    setTimeout(poll, interval * 1000);
  });
}

export const login = new Command("login")
  .description("login to the codexa CLI")
  .option("--server-url <server-url>", "The Better auth server url", URL)
  .option("--client-id <client-id>", "The OAuth client ID", CLIENT_ID)
  .action(loginAction);
