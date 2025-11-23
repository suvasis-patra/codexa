import { google } from "@ai-sdk/google";

export const MODE_VALUES = {
  CHAT: "chat",
  TOOL: "tool",
  AGENT: "agent",
};

export const TOOLS = {
  GOOGLE_SEARCH: "google_search",
  CODE_EXECUTION: "code_exeuction",
  URL_CONTEXT: "url_context",
};

export const CODEXA_CLI_MODES = [
  {
    label: "Chat Mode",
    value: MODE_VALUES.CHAT,
    hint: "Simple chatting with Codexa CLI",
  },
  {
    label: "Tool Call Mode",
    value: MODE_VALUES.TOOL,
    hint: "Call specific tools to execute a task",
  },
  {
    label: "Agentic Mode",
    value: MODE_VALUES.AGENT,
    hint: "Agentic mode of Codexa CLI to execute complex tasks",
  },
];

export const CODEX_CLI_TOOLS = [
  {
    id: TOOLS.GOOGLE_SEARCH,
    name: "Google Search",
    description:
      "Access the latest information using Google search. Useful for current events, news, and real-time information.",
    getTool: () => google.tools.googleSearch({}),
    enabled: false,
  },
  {
    id: TOOLS.CODE_EXECUTION,
    name: "Code Execution",
    description:
      "Generate and execute Python code to perform calculations, solve problems, or provide accurate information.",
    getTool: () => google.tools.codeExecution({}),
    enabled: false,
  },
  {
    id: TOOLS.URL_CONTEXT,
    name: "URL Context",
    description:
      "Provide specific URLs that you want the model to analyze directly from the prompt. Supports up to 20 URLs per request.",
    getTool: () => google.tools.urlContext({}),
    enabled: false,
  },
];
