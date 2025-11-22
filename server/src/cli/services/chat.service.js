import prisma from "../../api/lib/db.js";

export class ChatService {
  /**
   * @param {string} userId
   * @param {string} title
   * @param {string} mode
   */
  async createConversation(userId, title = null, mode = "chat") {
    try {
      const result = await prisma.conversation.create({
        data: { userId, title: title || `New ${mode} conversation`, mode },
      });
      return result;
    } catch (error) {
      throw error;
    }
  }
  /**
   * @param {string} conversationId
   * @param {string} userId
   * @param {string} mode
   */

  async getOrCreateConversation(conversationId = null, userId, mode = "chat") {
    if (conversationId) {
      const conversation = await prisma.conversation.findFirst({
        where: { id: conversationId, userId },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
      if (conversation) return conversation;
    }
    return await this.createConversation(
      userId,
      `New ${mode} conversation`,
      mode
    );
  }

  /**
   * @param {string} conversationId
   * @param {string} content
   * @param {string} role
   */
  async addMessage(conversationId, content, role) {
    const contentStr =
      typeof content === "string" ? content : JSON.stringify(content);
    try {
      await prisma.message.create({
        data: { conversationId, role, content: contentStr },
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * @param {string} conversationId
   */

  async getMessages(conversationId) {
    try {
      const result = await prisma.message.findMany({
        where: { conversationId },
        orderBy: { createdAt: "asc" },
      });
      if (result.length > 0) {
        return result.map((message) => {
          return { ...message, content: this.parseContent(message.content) };
        });
      }
    } catch (error) {
      throw error;
    }
  }
  /**
   * get all the conversations of an user
   * @param {string} userId
   * @returns {Array}
   */
  async getUserConversations(userId) {
    try {
      const conversations = await prisma.conversation.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        include: { messages: { take: 1, orderBy: { createdAt: "asc" } } },
      });
      if (conversations.length > 0) return conversations;
    } catch (error) {
      throw error;
    }
  }
  /**
   * delete a conversation
   * @param {string} userId
   * @param {string} conversationId
   */
  async deleteConversation(userId, conversationId) {
    try {
      await prisma.conversation.deleteMany({
        where: { id: conversationId, userId },
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update conversation title
   * @param {string} conversationId - Conversation ID
   * @param {string} title - New title
   */
  async updateTitle(conversationId, title) {
    return await prisma.conversation.update({
      where: { id: conversationId },
      data: { title },
    });
  }

  parseContent(content) {
    try {
      return JSON.parse(content);
    } catch (error) {
      return content;
    }
  }
  formatMessageForAI(messages) {
    return messages.map((msg) => {
      return {
        role: msg.role,
        content:
          typeof msg.content === "string"
            ? msg.content
            : JSON.stringify(msg.content),
      };
    });
  }
}
