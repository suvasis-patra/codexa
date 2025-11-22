import { google } from "@ai-sdk/google";
import { convertToModelMessages, streamText } from "ai";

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
      };
      const result = streamText(streamingConfig);
      let fullResponse = "";
      for await (const chunk of result.textStream) {
        fullResponse += chunk;
        if (onChunk) {
          onChunk(chunk);
        }
      }
      const fullResult = result;
      return {
        content: fullResponse,
        finishResponse: fullResult.finishReason,
        usage: fullResult.usage,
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
}
