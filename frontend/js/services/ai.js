/**
 * LifeAssist AI — AI Agent Service
 * Handles fetching agent configurations, sending chat messages, and persisting multi-module conversation history.
 */

import { apiService } from "../utils/api.js";

class AiService {
  /**
   * Fetches agent configuration for a given mode.
   */
  async getAgentConfig(mode) {
    try {
      return await apiService.get(`/ai/config/${mode}`);
    } catch (error) {
      console.error(`[AiService] Failed to load config for mode '${mode}':`, error);
      throw error;
    }
  }

  /**
   * Single message endpoint.
   */
  async chat(mode, message, action = "general") {
    try {
      return await apiService.post("/ai/chat", {
        mode: mode,
        action: action,
        message: message,
      });
    } catch (error) {
      console.error(`[AiService] Chat failed for mode '${mode}':`, error);
      throw error;
    }
  }

  /**
   * Fetches saved conversations from SQLite for a specific module ('coach', 'journal', 'study', 'nutrition').
   */
  async getConversations(module = "coach") {
    try {
      return await apiService.get(`/ai/conversations?module=${module}`);
    } catch (error) {
      console.warn(`[AiService] Failed to fetch conversations for module '${module}':`, error);
      return [];
    }
  }

  /**
   * Creates a new conversation record in DB.
   */
  async createConversation(module = "coach", title = "New Chat") {
    try {
      return await apiService.post("/ai/conversations", { module, title });
    } catch (error) {
      console.error("[AiService] Create conversation failed:", error);
      throw error;
    }
  }

  /**
   * Gets conversation details and messages.
   */
  async getConversation(conversationId) {
    try {
      return await apiService.get(`/ai/conversations/${conversationId}`);
    } catch (error) {
      console.error(`[AiService] Get conversation failed for '${conversationId}':`, error);
      throw error;
    }
  }

  /**
   * Renames a conversation.
   */
  async renameConversation(conversationId, newTitle) {
    try {
      return await apiService.put(`/ai/conversations/${conversationId}`, { title: newTitle });
    } catch (error) {
      console.error(`[AiService] Rename conversation failed for '${conversationId}':`, error);
      throw error;
    }
  }

  /**
   * Deletes a conversation.
   */
  async deleteConversation(conversationId) {
    try {
      return await apiService.delete(`/ai/conversations/${conversationId}`);
    } catch (error) {
      console.error(`[AiService] Delete conversation failed for '${conversationId}':`, error);
      throw error;
    }
  }

  /**
   * Sends user message to active conversation and receives AI reply.
   */
  async sendMessageToConversation(conversationId, content) {
    try {
      return await apiService.post(`/ai/conversations/${conversationId}/messages`, { content });
    } catch (error) {
      console.error(`[AiService] Send message failed for conversation '${conversationId}':`, error);
      throw error;
    }
  }
}

export const aiService = new AiService();
