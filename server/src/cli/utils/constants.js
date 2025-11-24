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

export const applicationPrompt = (description) => {
  return `Create a complete, production-ready application for: ${description}

CRITICAL REQUIREMENTS:
1. Generate ALL files needed for the application to run
2. Include package.json with ALL dependencies and correct versions (if needed)
3. Include README.md with setup instructions
4. Include configuration files (.gitignore, etc.) if needed
5. Write clean, well-commented, production-ready code
6. Include error handling and input validation
7. Use modern JavaScript/TypeScript best practices
8. Make sure all imports and paths are correct
9. NO PLACEHOLDERS - everything must be complete and working
10. For simple HTML/CSS/JS projects, you can skip package.json if not needed

Provide:
- A meaningful kebab-case folder name
- All necessary files with complete content
- Setup commands (for example: cd folder, npm install, npm run dev OR just open index.html)
- Make it visually appealing and functional`;
};
