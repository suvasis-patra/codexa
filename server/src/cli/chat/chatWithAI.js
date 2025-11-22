import chalk from "chalk";
import boxen from "boxen";
import { marked } from "marked";
import yoctoSpinner from "yocto-spinner";
import { markedTerminal } from "marked-terminal";
import { intro, isCancel, outro, text } from "@clack/prompts";

import { AIService } from "../ai/google-service.js";
import { getUserInformation } from "../utils/user.js";
import { ChatService } from "../services/chat.service.js";

marked.use(
  markedTerminal({
    code: chalk.cyan,
    blockquote: chalk.gray.italic,
    heading: chalk.green.bold,
    firstHeading: chalk.magenta.underline.bold,
    hr: chalk.reset,
    listitem: chalk.reset,
    list: chalk.reset,
    paragraph: chalk.reset,
    strong: chalk.bold,
    em: chalk.italic,
    codespan: chalk.yellow.bgBlack,
    del: chalk.dim.gray.strikethrough,
    link: chalk.blue.underline,
    href: chalk.blue.underline,
  })
);

const aiService = new AIService();
const chatService = new ChatService();

export async function initConversationWithAI(userId, conversationId, mode) {
  const spinner = yoctoSpinner({ text: "Loading chats..." });
  spinner.start();

  const conversation = await chatService.getOrCreateConversation(
    conversationId,
    userId,
    mode
  );
  spinner.success("Conversation Loaded");
  const conversationInfo = boxen(
    `${chalk.bold("Conversation")}: ${conversation.title}\n ${chalk.gray(
      "Conversation ID"
    )}: ${conversation.id}\n ${chalk.gray("Conversation Mode")}: ${
      conversation.mode
    }`,
    {
      padding: 1,
      borderStyle: "round",
      borderColor: "cyan",
      title: "Chat Session",
      titleAlignment: "center",
    }
  );
  console.log(conversationInfo);

  if (conversation.messages?.length > 0) {
    console.log(chalk.yellow("📜 Previous messages:\n"));
    displayChatsWithAI(conversation.messages);
  }
  return conversation;
}
export function displayChatsWithAI(messages) {
  messages.forEach((message) => {
    if (message.role === "user") {
      const contentStr =
        typeof message.content === "string"
          ? message.content
          : JSON.stringify(message.content, null, 2);
      const userMsg = boxen(chalk.white(contentStr), {
        padding: 1,
        borderStyle: "round",
        borderColor: "blue",
        title: "You",
        titleAlignment: "left",
      });
      console.log(userMsg);
    } else {
      const contentStr =
        typeof message.content === "string"
          ? message.content
          : JSON.stringify(message.content, null, 2);
      const renderContent = marked.parse(contentStr);
      const assistentMsg = boxen(chalk.white(renderContent.trim()), {
        padding: 1,
        title: "Codexa",
        borderStyle: "round",
        borderColor: "green",
        titleAlignment: "left",
      });
      console.log(assistentMsg);
    }
  });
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

export async function saveMessage(conversationId, role, content) {
  await chatService.addMessage(conversationId, content, role);
}
async function loopOnConversationWithAI(conversation) {
  const helpBox = boxen(
    `${chalk.gray("• Type your message and press Enter")}\n${chalk.gray(
      "• Markdown formatting is supported in responses"
    )}\n${chalk.gray('• Type "exit" to end conversation')}\n${chalk.gray(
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
      placeholder: "How can I help you...",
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

    // Handle exit command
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

    // Save user message
    await saveMessage(conversation.id, "user", userInput);

    // Get messages count before AI response
    const messages = await chatService.getMessages(conversation.id);

    // Get AI response with streaming and markdown rendering
    const aiResponse = await getAIResponse(conversation.id);

    // Save AI response
    await saveMessage(conversation.id, "assistant", aiResponse);

    // Update title if first exchange
    await updateConversationTitle(conversation.id, userInput, messages.length);
  }
}
async function getAIResponse(conversationId) {
  const spinner = yoctoSpinner({ text: "AI is thinking...", color: "cyan" });
  spinner.start();

  const dbMessages = (await chatService.getMessages(conversationId)) || [];
  const aiMessages = chatService.formatMessageForAI(dbMessages || []);

  let fullResponse = "";
  let isFirstChunk = true;

  try {
    const result = await aiService.sendMessage(aiMessages, (chunk) => {
      if (isFirstChunk) {
        try {
          spinner.stop();
        } catch (e) {
          /* ignore spinner stop errors */
        }
        console.log("\n");
        const header = chalk.green.bold("🤖 Assistant:");
        console.log(header);
        console.log(chalk.gray("─".repeat(60)));
        isFirstChunk = false;
      }

      // accumulate chunks; avoid printing raw streaming chunks here
      // to prevent duplicate output (we render the final markdown below)
      fullResponse += chunk;
    });

    // Ensure a newline after streaming
    console.log("\n");

    // Now render the complete markdown response
    const renderedMarkdown = marked.parse(fullResponse);
    console.log(renderedMarkdown);
    console.log(chalk.gray("─".repeat(60)));
    console.log("\n");

    return result?.content ?? fullResponse;
  } catch (error) {
    console.log(error);
    try {
      spinner.error("Failed to get AI response");
    } catch (e) {
      /* ignore */
    }
    throw error;
  }
}
export async function startChat(mode = "chat", conversationId = null) {
  try {
    intro(boxen(chalk.yellow("Codexa CLI chat")));
    const user = await getUserInformation();
    if (user) {
      const conversation = await initConversationWithAI(
        user.id,
        conversationId,
        mode
      );
      await loopOnConversationWithAI(conversation);
      outro("Thanks for chatting with Codexa!");
    }
  } catch (error) {
    console.log(chalk.red("Failed to initialize chat"));
    process.exit(0);
  }
}
