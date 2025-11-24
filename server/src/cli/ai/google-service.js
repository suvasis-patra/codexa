import chalk from "chalk";
import { google } from "@ai-sdk/google";
import { generateObject, streamText } from "ai";

import { googleConfig } from "../../config/config.google.js";

export class AIService {
  constructor() {
    if (!googleConfig.apiKey) {
      throw new Error("Gemini API key not found");
    }
    this.model = google(googleConfig.model, { apiKey: googleConfig.apiKey });
  }
  /**
   * @param {Array} messages
   * @param {Function} onChunk
   * @param {Object} tools
   * @param {Function} onToolCall
   * @return {Promise<Object>}
   */

  async sendMessage(messages, onChunk, tools = undefined, onToolCall = null) {
    try {
      const streamingConfig = {
        model: this.model,
        messages: messages,
        temperature: googleConfig.temperature,
        maxTokens: googleConfig.maxTokens,
      };
      if (tools && Object.keys(tools).length > 0) {
        (streamingConfig.tools = tools), (streamText.maxSteps = 5);
        console.log(`[DEBUG] Tools enabled: ${Object.keys(tools).join(",")}`);
      }
      const result = streamText(streamingConfig);
      let fullResponse = "";
      for await (const chunk of result.textStream) {
        fullResponse += chunk;
        if (onChunk) {
          onChunk(chunk);
        }
      }
      const fullResult = await result;

      const toolCalls = [];
      const toolResults = [];
      if (fullResult.steps && Array.isArray(fullResult.steps)) {
        for (const step of fullResult.steps) {
          if (step.toolCalls && step.toolCalls.length > 0) {
            for (const toolCall of step.toolCalls) {
              toolCalls.push(toolCall);
              if (onToolCall) {
                onToolCall(toolCall);
              }
            }
          }

          if (step.toolResults && step.toolResults.length > 0) {
            toolResults.push(...step.toolResults);
          }
        }
      }
      return {
        content: fullResponse,
        finishResponse: fullResult.finishReason,
        usage: fullResult.usage,
        toolCalls,
        toolResults,
        steps: fullResult.steps,
      };
    } catch (error) {
      console.log(error);
      throw new Error("Failed to generate response");
    }
  }

  /**
   * get non-streaming response
   * @param {Array} messages
   * @param {Object} tools
   * @return {Promise<string>}
   */
  async getMessage(messages, tools = undefined) {
    let fullResponse = "";
    await this.sendMessage(messages, (chunk) => {
      fullResponse += chunk;
    });
    return fullResponse;
  }

  /**
   * @param {Object} schema
   * @param {string} prompt
   * @return {Promise<Object>}
   */
  async generateStructuredOutput(schema, prompt) {
    try {
      const result = await generateObject({
        model: this.model,
        schema: schema,
        prompt: prompt,
      });
      return result.object;
    } catch (error) {
      console.log(
        chalk.red("AI structured output generation failed", error.message)
      );
      throw error;
    }
  }
}
