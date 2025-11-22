export const MODE_VALUES = {
  CHAT: "chat",
  TOOL: "tool",
  AGENT: "agent",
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
