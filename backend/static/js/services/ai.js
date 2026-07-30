/**
 * LifeAssist AI — AI Agent Service
 * Handles fetching agent configurations, sending chat messages, and persisting
 * multi-module conversation history against the backend.
 *
 * Every method here mirrors a backend endpoint 1:1 — no shape changes were
 * made so this stays a drop-in replacement for the existing API contract.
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
   * Single message endpoint (stateless — no conversation persistence).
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
   * Fetches saved conversations from the backend for a specific module
   * ('coach', 'journal', 'study', 'nutrition'). Returns an empty array
   * (rather than throwing) so callers can safely fall back to local
   * storage without extra try/catch boilerplate at every call site.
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
   * Creates a new conversation record in the database.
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
   * Gets full conversation details, including messages.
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
   * Sends a user message to an existing conversation and receives the AI reply.
   * Expected response shape: { reply: string, conversation_title?: string }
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
