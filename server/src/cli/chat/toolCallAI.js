import chalk from "chalk";
import boxen from "boxen";
import yoctoSpinner from "yocto-spinner";
import { cancel, intro, isCancel, multiselect, text } from "@clack/prompts";

import { AIService } from "../ai/google-service.js";
import { getUserInformation } from "../utils/user.js";
import { CODEX_CLI_TOOLS } from "../utils/constants.js";
import { ChatService } from "../services/chat.service.js";
import { enableTools, getEnabledToolNames } from "../../config/tool.config.js";
import { marked } from "marked";

const aiService = new AIService();
const chatService = new ChatService();

async function selectTool() {
  const availableOptions = CODEX_CLI_TOOLS.map((tool) => {
    return { value: tool.id, label: tool.name, hint: tool.description };
  });
  const selectedTools = await multiselect({
    message: chalk.cyan(
      "Select tools to enable (Space to select, Enter to confirm):"
    ),
    options: availableOptions,
    required: false,
  });
  if (isCancel(selectedTools)) {
    cancel(chalk.yellow("Tool selection cancelled"));
    process.exit(0);
  }
  enableTools(selectedTools);
  if (selectedTools.length === 0) {
    console.log(
      chalk.yellow("\n⚠️  No tools selected. AI will work without tools.\n")
    );
  } else {
    const toolBox = boxen(
      chalk.green(
        `\n Enabled tools:\n ${selectedTools
          .map((tl) => {
            const tool = CODEX_CLI_TOOLS.find((t) => t.id === tl);
            return `${tool?.name ?? tl}`;
          })
          .join("\n")}`
      )
    );
    console.log(toolBox);
  }
  return selectedTools.length > 0;
}

async function initChatWithAI(userId, conversationId = null, mode = "tool") {
  const spinner = yoctoSpinner({ text: "Loading conversations..." });
  spinner.start();

  const conversation = await chatService.getOrCreateConversation(
    conversationId,
    userId,
    mode
  );

  spinner.success("Chat loaded");
  const enabledToolNames = getEnabledToolNames();

  const toolsDisplay =
    enabledToolNames.length > 0
      ? `\n${chalk.gray("Active Tools:")} ${enabledToolNames.join(", ")}`
      : `\n${chalk.gray("No tools enabled")}`;

  const conversationInfo = boxen(
    `${chalk.bold("Conversation")}: ${conversation.title}\n${chalk.gray(
      "ID: " + conversation.id
    )}\n${chalk.gray("Mode: " + conversation.mode)}${toolsDisplay}`,
    {
      padding: 1,
      margin: { top: 1, bottom: 1 },
      borderStyle: "round",
      borderColor: "cyan",
      title: "💬 Tool Calling Session",
      titleAlignment: "center",
    }
  );

  console.log(conversationInfo);
  return conversation;
}

async function saveMessage(conversationId, role, content) {
  return await chatService.addMessage(conversationId, content, role);
}

async function updateConversationTitle(
  conversationId,
  userInput,
  messageCount
) {
  if (messageCount === 1) {
    const title = userInput.slice(0, 50) + (userInput.length > 50 ? "..." : "");
    await chatService.updateTitle(conversationId, title);
  }
}

async function getAIResponse(conversationId) {
  const spinner = yoctoSpinner({
    text: "AI is thinking...",
    color: "cyan",
  }).start();

  const dbMessages = await chatService.getMessages(conversationId);
  const aiMessages = chatService.formatMessageForAI(dbMessages);

  const tools = getEnabledToolNames();

  let fullResponse = "";
  let isFirstChunk = true;
  const toolCallsDetected = [];

  try {
    const result = await aiService.sendMessage(
      aiMessages,
      (chunk) => {
        if (isFirstChunk) {
          spinner.stop();
          console.log("\n");
          const header = chalk.green.bold("🤖 Assistant:");
          console.log(header);
          console.log(chalk.gray("─".repeat(60)));
          isFirstChunk = false;
        }
        fullResponse += chunk;
      },
      tools,
      (toolCall) => {
        toolCallsDetected.push(toolCall);
      }
    );

    if (toolCallsDetected.length > 0) {
      console.log("\n");
      const toolCallBox = boxen(
        toolCallsDetected
          .map(
            (tc) =>
              `${chalk.cyan("🔧 Tool:")} ${tc.toolName}\n${chalk.gray(
                "Args:"
              )} ${JSON.stringify(tc.args, null, 2)}`
          )
          .join("\n\n"),
        {
          padding: 1,
          margin: 1,
          borderStyle: "round",
          borderColor: "cyan",
          title: "🛠️  Tool Calls",
        }
      );
      console.log(toolCallBox);
    }

    if (result.toolResults && result.toolResults.length > 0) {
      const toolResultBox = boxen(
        result.toolResults
          .map(
            (tr) =>
              `${chalk.green("✅ Tool:")} ${tr.toolName}\n${chalk.gray(
                "Result:"
              )} ${JSON.stringify(tr.result, null, 2).slice(0, 200)}...`
          )
          .join("\n\n"),
        {
          padding: 1,
          margin: 1,
          borderStyle: "round",
          borderColor: "green",
          title: "📊 Tool Results",
        }
      );
      console.log(toolResultBox);
    }

    // Render markdown response
    console.log("\n");
    const renderedMarkdown = marked.parse(fullResponse);
    console.log(renderedMarkdown);
    console.log(chalk.gray("─".repeat(60)));
    console.log("\n");

    return result.content;
  } catch (error) {
    spinner.error("Failed to get AI response");
    throw error;
  }
}

async function loopOnConversationWithAI(conversation) {
  const enabledToolNames = getEnabledToolNames();
  const helpBox = boxen(
    `${chalk.gray("• Type your message and press Enter")}\n${chalk.gray(
      "• AI has access to:"
    )} ${
      enabledToolNames.length > 0 ? enabledToolNames.join(", ") : "No tools"
    }\n${chalk.gray('• Type "exit" to end conversation')}\n${chalk.gray(
      "• Press Ctrl+C to quit anytime"
    )}`,
    {
      padding: 1,
      margin: { bottom: 1 },
      borderStyle: "round",
      borderColor: "gray",
      dimBorder: true,
    }
  );

  console.log(helpBox);

  while (true) {
    const userInput = await text({
      message: chalk.blue("💬 Your message"),
      placeholder: "Type your message...",
      validate(value) {
        if (!value || value.trim().length === 0) {
          return "Message cannot be empty";
        }
      },
    });

    if (isCancel(userInput)) {
      const exitBox = boxen(chalk.yellow("Chat session ended. Goodbye! 👋"), {
        padding: 1,
        margin: 1,
        borderStyle: "round",
        borderColor: "yellow",
      });
      console.log(exitBox);
      process.exit(0);
    }

    if (userInput.toLowerCase() === "exit") {
      const exitBox = boxen(chalk.yellow("Chat session ended. Goodbye! 👋"), {
        padding: 1,
        margin: 1,
        borderStyle: "round",
        borderColor: "yellow",
      });
      console.log(exitBox);
      break;
    }
    const userBox = boxen(chalk.white(userInput), {
      padding: 1,
      margin: { left: 2, top: 1, bottom: 1 },
      borderStyle: "round",
      borderColor: "blue",
      title: "👤 You",
      titleAlignment: "left",
    });
    console.log(userBox);

    await saveMessage(conversation.id, "user", userInput);
    const messages = await chatService.getMessages(conversation.id);
    const aiResponse = await getAIResponse(conversation.id);
    await saveMessage(conversation.id, "assistant", aiResponse);
    await updateConversationTitle(conversation.id, userInput, messages.length);
  }
}

export async function startToolChat() {
  try {
    intro(boxen(chalk.yellow("Codexa CLI - Tool calling mode")));
    const user = await getUserInformation();

    if (user) {
      await selectTool();
      // no conversationId provided in this scope — start a new conversation
      const conversation = await initChatWithAI(user.id, null, "tool");
      await loopOnConversationWithAI(conversation);
      outro("Thanks for chatting with Codexa!");
    }
  } catch (error) {
    console.log(error);
    console.log(chalk.red("Failed to initialize Chat"));
    process.exit(0);
  }
}
