import { aiService } from "./services/ai.js";

/* ============================================================
   AI Coach Module — LifeAssist AI
   ------------------------------------------------------------
   Handles the full AI Coach chat experience:
     - Conversation persistence (backend, with localStorage fallback)
     - Conversation list management (create / rename / delete / search)
     - Date-grouped, dynamically generated conversation history
     - Markdown-rendered chat bubbles (headings, lists, tables, code)
     - Typing / thinking indicators with request de-duplication
     - Friendly, user-facing error messages (technical detail stays
       in the console only)
============================================================ */

// ---- Storage keys -------------------------------------------------------
const STORAGE_KEY = "fitness_aiCoachConversations";
const ACTIVE_ID_STORAGE_KEY = "fitness_aiCoachActiveId";

// ---- Short acknowledgement/greeting messages that should always continue
//      the current conversation rather than imply a "fresh topic" ---------
const TRIVIAL_FOLLOW_UPS = new Set([
  "hi", "hello", "hey", "hii", "hiya", "yo",
  "thanks", "thank you", "thanks!", "ty",
  "ok", "okay", "k", "kk",
  "yes", "yeah", "yep", "no", "nope",
  "sure", "cool", "nice", "great", "good", "alright"
]);

const AICoach = {
  // ---- State --------------------------------------------------------
  conversations: [],
  activeConversationId: null,
  isGenerating: false,
  activeTypingTimer: null,
  streamingConversationId: null,
  shouldAutoScroll: true,

  /* ==========================================================
     BOOTSTRAP
  ========================================================== */
  async init() {
    await this.loadConversations();
    this.restoreActiveConversation();
    this.setupListeners();
    this.renderHistory();
    this.renderSuggestedPrompts();
    this.setupScrollTracking();

    // Populate the navbar date if the shared helper exists.
    const dateEl = document.getElementById("currentDate");
    if (dateEl && typeof window.fmtDate === "function") {
      dateEl.textContent = window.fmtDate(new Date().toISOString().slice(0, 10));
    }
  },

  /* ==========================================================
     PERSISTENCE
  ========================================================== */

  /**
   * Loads conversations from the backend first; falls back to whatever
   * is cached locally so the chat still works offline / on API failure.
   * No hardcoded/demo conversations are ever injected — an empty list
   * simply shows the welcome screen.
   */
  async loadConversations() {
    try {
      const dbConversations = await aiService.getConversations("coach");
      if (Array.isArray(dbConversations) && dbConversations.length > 0) {
        this.conversations = dbConversations.map((c) => this.normalizeBackendConversation(c));
        this.saveConversations(); // keep local cache in sync
        return;
      }
      if (Array.isArray(dbConversations)) {
        // Backend reachable and returned an empty (valid) list.
        this.conversations = [];
        return;
      }
    } catch (error) {
      console.error("[AICoach] Failed to load conversations from backend:", error);
    }

    // Backend unavailable — fall back to the local cache.
    this.conversations = this.readLocalConversations();
  },

  normalizeBackendConversation(c) {
    return {
      id: c.id,
      title: c.title || "New Chat",
      updatedAt: c.updated_at ? new Date(c.updated_at).getTime() : Date.now(),
      messages: (c.messages || []).map((m) => ({
        sender: m.sender === "user" ? "user" : "ai",
        text: m.content
      }))
    };
  },

  readLocalConversations() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error("[AICoach] Corrupt local conversation cache, resetting:", error);
      return [];
    }
  },

  saveConversations() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.conversations));
    } catch (error) {
      console.error("[AICoach] Failed to persist conversations locally:", error);
    }
  },

  /** Remembers which conversation was open so a page refresh resumes it. */
  persistActiveConversationId() {
    try {
      if (this.activeConversationId) {
        localStorage.setItem(ACTIVE_ID_STORAGE_KEY, this.activeConversationId);
      } else {
        localStorage.removeItem(ACTIVE_ID_STORAGE_KEY);
      }
    } catch (error) {
      console.error("[AICoach] Failed to persist active conversation id:", error);
    }
  },

  /** On load, reopen the conversation the user was last viewing, if it still exists. */
  restoreActiveConversation() {
    const savedId = localStorage.getItem(ACTIVE_ID_STORAGE_KEY);
    const exists = savedId && this.conversations.some((c) => c.id === savedId);
    if (exists) {
      this.activeConversationId = savedId;
      this.renderActiveConversationIntoView();
    }
  },

  /* ==========================================================
     EVENT WIRING (bound once — no listeners are re-attached on re-render)
  ========================================================== */
  setupListeners() {
    document.getElementById("newChatBtn")?.addEventListener("click", () => this.startNewChat());

    // Debounced search so we don't re-render on every keystroke.
    let searchDebounce = null;
    document.getElementById("historySearch")?.addEventListener("input", (e) => {
      const query = e.target.value.toLowerCase().trim();
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => this.renderHistory(query), 150);
    });

    document.getElementById("btnSend")?.addEventListener("click", () => this.handleSendMessage());

    document.getElementById("chatInput")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        this.handleSendMessage();
      }
    });

    // Auto-grow the textarea as the user types (capped by CSS max-height).
    document.getElementById("chatInput")?.addEventListener("input", (e) => {
      e.target.style.height = "auto";
      e.target.style.height = `${e.target.scrollHeight}px`;
    });

    // Quick-action cards drop a prompt into the input box for review before sending.
    document.querySelectorAll(".action-card").forEach((card) => {
      card.addEventListener("click", () => {
        const prompt = card.dataset.prompt;
        const input = document.getElementById("chatInput");
        if (input && prompt) {
          input.value = prompt;
          input.focus();
          input.dispatchEvent(new Event("input"));
        }
      });
    });

    // Suggested prompts (delegated — the grid is re-rendered dynamically).
    document.getElementById("suggestedPromptsGrid")?.addEventListener("click", (e) => {
      const chip = e.target.closest(".prompt-chip");
      if (chip) this.sendDirectMessage(chip.dataset.promptText);
    });

    // History list actions are delegated to the container so re-rendering
    // the list never leaves behind duplicate/stale listeners.
    document.getElementById("conversationsScroll")?.addEventListener("click", (e) => {
      const deleteBtn = e.target.closest(".delete-chat-btn");
      if (deleteBtn) {
        e.stopPropagation();
        this.deleteChat(deleteBtn.dataset.deleteId);
        return;
      }
      const editBtn = e.target.closest(".edit-chat-btn");
      if (editBtn) {
        e.stopPropagation();
        this.renameChat(editBtn.dataset.editId);
        return;
      }
      const item = e.target.closest(".history-item");
      if (item) this.selectChat(item.dataset.chatId);
    });

    // Copy / feedback actions inside message bubbles (delegated).
    document.getElementById("chatMessagesPanel")?.addEventListener("click", (e) => {
      const copyBtn = e.target.closest(".btn-copy-msg");
      if (copyBtn) this.copyMessage(copyBtn.dataset.msgIdx);
    });

    this.setupMobileSidebarToggle();
  },

  setupMobileSidebarToggle() {
    const burger = document.getElementById("hamburgerBtn");
    const closeBtn = document.getElementById("sidebarClose");
    const overlay = document.getElementById("sidebarOverlay");
    const sidebar = document.getElementById("sidebar");
    if (!sidebar || !overlay) return;

    const openSidebar = () => {
      sidebar.classList.add("open");
      overlay.classList.add("show");
    };
    const closeSidebar = () => {
      sidebar.classList.remove("open");
      overlay.classList.remove("show");
    };

    burger?.addEventListener("click", openSidebar);
    closeBtn?.addEventListener("click", closeSidebar);
    overlay.addEventListener("click", closeSidebar);
  },

  /** Only auto-scroll the transcript when the user is already near the bottom. */
  setupScrollTracking() {
    const scrollEl = document.getElementById("chatScrollWrapper");
    if (!scrollEl) return;
    scrollEl.addEventListener("scroll", () => {
      const distanceFromBottom = scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight;
      this.shouldAutoScroll = distanceFromBottom < 120;
    });
  },

  /* ==========================================================
     CONVERSATION LIFECYCLE
  ========================================================== */

  /**
   * Resets the workspace to a blank state. Deliberately does NOT create a
   * conversation record (locally or on the backend) yet — that only
   * happens once the user actually sends a message. This is what stops
   * repeated "New Chat" clicks from littering the sidebar with empty,
   * duplicate conversations.
   */
  startNewChat() {
    if (this.isGenerating) {
      this.showToast("Please wait for the current response to finish.", "warning");
      return;
    }

    this.activeConversationId = null;
    this.persistActiveConversationId();

    const msgPanel = document.getElementById("chatMessagesPanel");
    if (msgPanel) {
      msgPanel.classList.add("hidden");
      msgPanel.innerHTML = "";
    }
    document.getElementById("chatWelcomeBlock")?.classList.remove("hidden");

    const input = document.getElementById("chatInput");
    if (input) {
      input.value = "";
      input.style.height = "auto";
      input.focus();
    }

    this.renderHistory();
  },

  /**
   * Finds (or creates) the conversation a new message should be appended
   * to. Reuses an already-open conversation whenever possible so that
   * quick follow-ups — "Hi", "Thanks", etc. — never spawn a duplicate
   * conversation.
   */
  async resolveActiveConversation(messageText) {
    // Already viewing a conversation — always continue it.
    if (this.activeConversationId) {
      const existing = this.conversations.find((c) => c.id === this.activeConversationId);
      if (existing) return existing;
    }

    // A trivial greeting/acknowledgement with no active conversation should
    // land in the most recently used conversation instead of starting a new
    // topic, if one exists.
    const isTrivial = TRIVIAL_FOLLOW_UPS.has(messageText.trim().toLowerCase());
    if (isTrivial && this.conversations.length > 0) {
      const mostRecent = this.conversations.slice().sort((a, b) => b.updatedAt - a.updatedAt)[0];
      this.activeConversationId = mostRecent.id;
      return mostRecent;
    }

    // Otherwise, start a brand new conversation, titled from the message.
    const autoTitle = this.generateTitleFromText(messageText);
    try {
      const created = await aiService.createConversation("coach", autoTitle);
      const conv = {
        id: created.id,
        title: created.title || autoTitle,
        updatedAt: Date.now(),
        messages: []
      };
      this.conversations.unshift(conv);
      this.activeConversationId = conv.id;
      return conv;
    } catch (error) {
      console.error("[AICoach] Failed to create conversation on backend, using local id:", error);
      const conv = {
        id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: autoTitle,
        updatedAt: Date.now(),
        messages: []
      };
      this.conversations.unshift(conv);
      this.activeConversationId = conv.id;
      return conv;
    }
  },

  /** Builds a short, readable conversation title from the user's first message. */
  generateTitleFromText(text) {
    const cleaned = text
      .replace(/[*_`#>~]/g, "")   // strip markdown symbols
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned) return "New Chat";

    const maxLength = 42;
    if (cleaned.length <= maxLength) {
      return this.capitalize(cleaned);
    }
    // Truncate on a word boundary rather than mid-word.
    const truncated = cleaned.slice(0, maxLength);
    const lastSpace = truncated.lastIndexOf(" ");
    const clean = lastSpace > 15 ? truncated.slice(0, lastSpace) : truncated;
    return `${this.capitalize(clean)}…`;
  },

  capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  },

  async selectChat(conversationId) {
    if (!conversationId || conversationId === this.activeConversationId) return;
    if (this.isGenerating) {
      this.showToast("Please wait for the current response to finish.", "warning");
      return;
    }

    this.activeConversationId = conversationId;
    this.persistActiveConversationId();
    await this.renderActiveConversationIntoView();
    this.renderHistory();
  },

  /** Loads (fetching from backend if needed) and paints the active conversation. */
  async renderActiveConversationIntoView() {
    const conversation = this.conversations.find((c) => c.id === this.activeConversationId);
    if (!conversation) return;

    if (!conversation.messages || conversation.messages.length === 0) {
      try {
        const full = await aiService.getConversation(conversation.id);
        if (full && full.messages) {
          conversation.messages = full.messages.map((m) => ({
            sender: m.sender === "user" ? "user" : "ai",
            text: m.content
          }));
        }
      } catch (error) {
        console.error("[AICoach] Failed to fetch conversation detail:", error);
      }
    }

    document.getElementById("chatWelcomeBlock")?.classList.add("hidden");
    document.getElementById("chatMessagesPanel")?.classList.remove("hidden");
    this.renderMessages(conversation.messages);
    this.shouldAutoScroll = true;
    this.scrollToBottom();
  },

  async renameChat(conversationId) {
    const conversation = this.conversations.find((c) => c.id === conversationId);
    if (!conversation) return;

    const newTitle = prompt("Rename conversation:", conversation.title);
    if (!newTitle || !newTitle.trim() || newTitle.trim() === conversation.title) return;

    conversation.title = newTitle.trim();
    this.saveConversations();
    this.renderHistory();

    try {
      await aiService.renameConversation(conversationId, conversation.title);
    } catch (error) {
      console.error("[AICoach] Failed to sync rename with backend:", error);
      this.showToast("Renamed locally — couldn't sync with the server.", "warning");
    }
  },

  async deleteChat(conversationId) {
    const conversation = this.conversations.find((c) => c.id === conversationId);
    if (!conversation) return;
    if (!confirm(`Delete "${conversation.title}"? This can't be undone.`)) return;

    this.conversations = this.conversations.filter((c) => c.id !== conversationId);
    this.saveConversations();

    if (this.activeConversationId === conversationId) {
      this.startNewChat();
    } else {
      this.renderHistory();
    }

    this.showToast("Conversation deleted");

    try {
      await aiService.deleteConversation(conversationId);
    } catch (error) {
      console.error("[AICoach] Failed to sync delete with backend:", error);
    }
  },

  copyMessage(indexStr) {
    const conversation = this.conversations.find((c) => c.id === this.activeConversationId);
    const idx = parseInt(indexStr, 10);
    const text = conversation?.messages?.[idx]?.text || "";
    if (!text) return;

    navigator.clipboard
      .writeText(text)
      .then(() => this.showToast("Copied to clipboard!"))
      .catch((error) => {
        console.error("[AICoach] Clipboard write failed:", error);
        this.showToast("Couldn't copy — your browser blocked clipboard access.", "warning");
      });
  },

  /* ==========================================================
     HISTORY LIST RENDERING (with date grouping + search)
  ========================================================== */
  renderHistory(filterQuery = "") {
    const container = document.getElementById("conversationsScroll");
    if (!container) return;

    let items = this.conversations.slice().sort((a, b) => b.updatedAt - a.updatedAt);
    if (filterQuery) {
      items = items.filter((c) => c.title.toLowerCase().includes(filterQuery));
    }

    if (items.length === 0) {
      container.innerHTML = `<div class="history-empty">${
        filterQuery ? "No conversations match your search" : "No conversations yet — start chatting!"
      }</div>`;
      return;
    }

    const groups = this.groupConversationsByDate(items);
    let html = "";
    for (const [label, groupItems] of groups) {
      if (groupItems.length === 0) continue;
      html += `<div class="history-group-label">${label}</div>`;
      html += groupItems.map((c) => this.renderHistoryItem(c)).join("");
    }
    container.innerHTML = html;
  },

  renderHistoryItem(conversation) {
    const activeClass = conversation.id === this.activeConversationId ? "active" : "";
    const dateText = this.formatChatDate(conversation.updatedAt);
    const safeTitle = this.escapeHtml(conversation.title || "New Chat");
    return `
      <button type="button" class="history-item ${activeClass}" data-chat-id="${conversation.id}">
        <i class="bi bi-chat-left-text-fill"></i>
        <div class="history-details">
          <strong class="history-title-text" title="${safeTitle}">${safeTitle}</strong>
          <span>${dateText}</span>
        </div>
        <div class="history-item-actions">
          <button type="button" class="history-action-btn edit-chat-btn" data-edit-id="${conversation.id}" title="Rename"><i class="bi bi-pencil"></i></button>
          <button type="button" class="history-action-btn delete-chat-btn" data-delete-id="${conversation.id}" title="Delete"><i class="bi bi-trash3"></i></button>
        </div>
      </button>
    `;
  },

  /** Buckets conversations the way ChatGPT/Claude do: Today, Yesterday, Previous 7 Days, Older. */
  groupConversationsByDate(items) {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 86400000;
    const sevenDaysAgo = startOfToday - 7 * 86400000;

    const today = [];
    const yesterday = [];
    const lastWeek = [];
    const older = [];

    items.forEach((c) => {
      if (c.updatedAt >= startOfToday) today.push(c);
      else if (c.updatedAt >= startOfYesterday) yesterday.push(c);
      else if (c.updatedAt >= sevenDaysAgo) lastWeek.push(c);
      else older.push(c);
    });

    return [
      ["Today", today],
      ["Yesterday", yesterday],
      ["Previous 7 Days", lastWeek],
      ["Older", older]
    ];
  },

  formatChatDate(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    if (timestamp >= startOfToday) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    if (timestamp >= startOfToday - 86400000) {
      return "Yesterday";
    }
    return date.toLocaleDateString([], { day: "numeric", month: "short" });
  },

  /* ==========================================================
     SUGGESTED PROMPTS
  ========================================================== */
  renderSuggestedPrompts() {
    const container = document.getElementById("suggestedPromptsGrid");
    if (!container) return;

    const suggestions = [
      { text: "Create today's study plan", icon: "bi-book" },
      { text: "Generate a Push workout", icon: "bi-lightning-charge" },
      { text: "Suggest a high-protein diet", icon: "bi-egg-fried" },
      { text: "How can I improve my productivity?", icon: "bi-stars" }
    ];

    container.innerHTML = suggestions
      .map(
        (s) => `
      <button type="button" class="prompt-chip" data-prompt-text="${this.escapeHtml(s.text)}">
        <i class="bi ${s.icon}"></i>
        <span>${this.escapeHtml(s.text)}</span>
      </button>
    `
      )
      .join("");
  },

  /* ==========================================================
     MESSAGE RENDERING
  ========================================================== */
  renderMessages(messages) {
    const panel = document.getElementById("chatMessagesPanel");
    if (!panel) return;

    panel.innerHTML = messages
      .map((m, idx) => {
        const isAi = m.sender === "ai";
        const avatarHTML = isAi
          ? '<div class="bot-avatar"><i class="bi bi-robot"></i></div>'
          : '<div class="user-avatar"><i class="bi bi-person-fill"></i></div>';
        const msgClass = isAi ? "ai-msg" : "user-msg";
        const parsedText = this.parseMarkdown(m.text);

        const actionButtonsHTML = isAi
          ? `
          <div class="msg-actions">
            <button type="button" class="msg-action-btn btn-copy-msg" data-msg-idx="${idx}"><i class="bi bi-clipboard"></i> Copy</button>
            <button type="button" class="msg-action-btn btn-vote-up" title="Good response"><i class="bi bi-hand-thumbs-up"></i></button>
            <button type="button" class="msg-action-btn btn-vote-down" title="Bad response"><i class="bi bi-hand-thumbs-down"></i></button>
          </div>`
          : "";

        return `
        <div class="chat-msg ${msgClass}">
          ${avatarHTML}
          <div class="msg-bubble">
            <div class="msg-text-body">${parsedText}</div>
            ${actionButtonsHTML}
          </div>
        </div>
      `;
      })
      .join("");

    this.enhanceRenderedContent(panel);
  },

  /* ==========================================================
     SENDING MESSAGES
  ========================================================== */
  handleSendMessage() {
    if (this.isGenerating) return;

    const input = document.getElementById("chatInput");
    if (!input) return;

    const text = input.value.trim();
    if (!text) return;

    input.value = "";
    input.style.height = "auto";
    this.sendDirectMessage(text);
  },

  async sendDirectMessage(text) {
    if (!text || !text.trim()) return;
    // Hard guard against duplicate/overlapping requests (double click, double Enter, etc.)
    if (this.isGenerating) return;

    this.setGeneratingState(true);

    let conversation;
    try {
      conversation = await this.resolveActiveConversation(text);
    } catch (error) {
      console.error("[AICoach] Could not resolve active conversation:", error);
      this.setGeneratingState(false);
      this.showToast(this.getFriendlyErrorMessage(error), "error");
      return;
    }

    document.getElementById("chatWelcomeBlock")?.classList.add("hidden");
    const msgPanel = document.getElementById("chatMessagesPanel");
    msgPanel?.classList.remove("hidden");

    // Push the user's message immediately for a responsive feel.
    conversation.messages.push({ sender: "user", text });
    conversation.updatedAt = Date.now();
    this.saveConversations();
    this.renderMessages(conversation.messages);
    this.renderHistory();
    this.persistActiveConversationId();
    this.shouldAutoScroll = true;
    this.scrollToBottom();

    this.showThinkingIndicator(msgPanel);

    let replyText = "";
    let usedFallback = false;
    try {
      const apiResponse = await aiService.sendMessageToConversation(conversation.id, text);
      if (apiResponse && apiResponse.reply) {
        replyText = apiResponse.reply;
        if (apiResponse.conversation_title) {
          conversation.title = apiResponse.conversation_title;
        }
      } else {
        replyText = this.generateFallbackResponse(text);
        usedFallback = true;
      }
    } catch (error) {
      console.error("[AICoach] Chat request failed:", error);
      replyText = this.generateFallbackResponse(text);
      usedFallback = true;
    }

    this.hideThinkingIndicator();

    if (usedFallback) {
      // Keep the UX seamless — the AI still "responds" — but let the user
      // know (subtly) that this reply didn't come from the live model.
      this.showToast(this.getFriendlyErrorMessage(new Error("Failed to fetch")), "warning");
    }

    await this.streamTypingResponse(conversation, replyText);
  },

  setGeneratingState(isGenerating) {
    this.isGenerating = isGenerating;
    const btnSend = document.getElementById("btnSend");
    const chatInput = document.getElementById("chatInput");
    const newChatBtn = document.getElementById("newChatBtn");

    if (btnSend) {
      btnSend.disabled = isGenerating;
      btnSend.innerHTML = isGenerating
        ? '<span class="spinner-border spinner-border-sm"></span>'
        : '<i class="bi bi-send-fill"></i>';
    }
    if (chatInput) chatInput.disabled = isGenerating;
    if (newChatBtn) newChatBtn.disabled = isGenerating;
  },

  showThinkingIndicator(msgPanel) {
    if (!msgPanel) return;
    const bubble = document.createElement("div");
    bubble.className = "chat-msg ai-msg thinking-msg";
    bubble.id = "aiThinkingBubble";
    bubble.innerHTML = `
      <div class="bot-avatar"><i class="bi bi-robot"></i></div>
      <div class="msg-bubble typing-bubble">
        <span></span><span></span><span></span>
      </div>
    `;
    msgPanel.appendChild(bubble);
    this.scrollToBottom();
  },

  hideThinkingIndicator() {
    document.getElementById("aiThinkingBubble")?.remove();
  },

  /* ==========================================================
     STREAMING "TYPING" EFFECT
  ========================================================== */
  async streamTypingResponse(conversation, fullText) {
    const msgPanel = document.getElementById("chatMessagesPanel");
    if (!msgPanel) {
      this.finalizeAiMessage(conversation, fullText);
      return;
    }

    const aiMsgEl = document.createElement("div");
    aiMsgEl.className = "chat-msg ai-msg";
    aiMsgEl.innerHTML = `
      <div class="bot-avatar"><i class="bi bi-robot"></i></div>
      <div class="msg-bubble">
        <div class="msg-text-body"></div>
      </div>
    `;
    msgPanel.appendChild(aiMsgEl);
    const bodyEl = aiMsgEl.querySelector(".msg-text-body");

    const words = fullText.split(" ");
    let wordIndex = 0;
    let visibleText = "";
    this.streamingConversationId = conversation.id;

    return new Promise((resolve) => {
      this.activeTypingTimer = setInterval(() => {
        // If the user navigated to a different conversation mid-stream,
        // stop touching the (now-irrelevant) DOM but still save the reply.
        if (this.streamingConversationId !== this.activeConversationId) {
          clearInterval(this.activeTypingTimer);
          this.activeTypingTimer = null;
          this.finalizeAiMessage(conversation, fullText, { skipRender: true });
          resolve();
          return;
        }

        if (wordIndex < words.length) {
          const chunk = words.slice(wordIndex, wordIndex + 3).join(" ");
          visibleText += (wordIndex > 0 ? " " : "") + chunk;
          wordIndex += 3;
          bodyEl.innerHTML = this.parseMarkdown(visibleText);
          if (this.shouldAutoScroll) this.scrollToBottom();
        } else {
          clearInterval(this.activeTypingTimer);
          this.activeTypingTimer = null;
          this.finalizeAiMessage(conversation, fullText);
          resolve();
        }
      }, 35);
    });
  },

  finalizeAiMessage(conversation, fullText, { skipRender = false } = {}) {
    conversation.messages.push({ sender: "ai", text: fullText });
    conversation.updatedAt = Date.now();
    this.saveConversations();

    if (!skipRender) {
      this.renderMessages(conversation.messages);
      if (this.shouldAutoScroll) this.scrollToBottom();
    }
    this.renderHistory();
    this.setGeneratingState(false);
  },

  /* ==========================================================
     OFFLINE / FALLBACK RESPONSES
     (Used only when the live backend call fails, so the chat
     never dead-ends the user.)
  ========================================================== */
  generateFallbackResponse(query) {
    const q = query.toLowerCase();

    if (q.includes("study plan") || q.includes("exam") || q.includes("study")) {
      return `### 📚 Study Plan Strategy\n\nHere's a 4-week exam preparation plan using spaced repetition:\n\n* **Week 1** — Core comprehension mapping and syllabus review.\n* **Week 2** — Deep active recall exercises and mind-mapping.\n* **Week 3** — Mock exams under timed constraints.\n* **Week 4** — High-yield topic revision.`;
    }
    if (q.includes("workout") || q.includes("push") || q.includes("gym") || q.includes("muscle")) {
      return `### 💪 High-Performance Workout Plan\n\nA Push hypertrophy session:\n\n1. **Barbell Bench Press** — 4 sets × 8-10 reps\n2. **Overhead Press** — 3 sets × 8-10 reps\n3. **Incline Dumbbell Flys** — 3 sets × 12 reps\n4. **Tricep Pushdowns** — 4 sets × 12-15 reps`;
    }
    if (q.includes("diet") || q.includes("protein") || q.includes("nutrition") || q.includes("meal")) {
      return `### 🥗 Nutrition & Diet Guide\n\n* **Target Protein**: 150–170g daily\n* **Calories**: ~2,400 kcal balanced recomposition\n\nSuggested meals: scrambled eggs for breakfast, a grilled chicken rice bowl for lunch, and salmon for dinner.`;
    }
    return `🤖 **Hi, I'm your LifeAssist AI Coach.**\n\nI'm having trouble reaching the live model right now, but I can still help outline training plans, study strategies, or nutrition guidance. What would you like to work on?`;
  },

  /* ==========================================================
     MARKDOWN RENDERING
     Uses marked.js + DOMPurify (loaded via CDN in ai-coach.html)
     for robust, safe support of headings, lists, tables, code
     blocks, links, and inline formatting. Falls back to a minimal
     hand-rolled parser if those libraries fail to load, so the
     chat never breaks entirely.
  ========================================================== */
  parseMarkdown(text) {
    if (!text) return "";

    if (typeof window.marked !== "undefined") {
      try {
        const rawHtml = window.marked.parse(text, { breaks: true, gfm: true });
        return typeof window.DOMPurify !== "undefined"
          ? window.DOMPurify.sanitize(rawHtml, { ADD_ATTR: ["target"] })
          : rawHtml;
      } catch (error) {
        console.error("[AICoach] Markdown parsing failed, using plain-text fallback:", error);
      }
    }

    // Minimal fallback: escape HTML, preserve line breaks.
    return this.escapeHtml(text).replace(/\n/g, "<br>");
  },

  /** Post-processes rendered markdown: adds copy buttons to code blocks and wraps tables for horizontal scroll. */
  enhanceRenderedContent(root) {
    root.querySelectorAll("pre code").forEach((codeEl) => {
      const preEl = codeEl.parentElement;
      if (!preEl || preEl.dataset.enhanced) return;
      preEl.dataset.enhanced = "true";

      const languageMatch = codeEl.className.match(/language-(\w+)/);
      const language = languageMatch ? languageMatch[1] : "text";

      const wrapper = document.createElement("div");
      wrapper.className = "code-block-wrapper";

      const header = document.createElement("div");
      header.className = "code-block-header";
      header.innerHTML = `
        <span class="code-block-lang">${this.escapeHtml(language)}</span>
        <button type="button" class="code-copy-btn"><i class="bi bi-clipboard"></i> Copy</button>
      `;

      preEl.parentElement.insertBefore(wrapper, preEl);
      wrapper.appendChild(header);
      wrapper.appendChild(preEl);

      header.querySelector(".code-copy-btn").addEventListener("click", (e) => {
        const btn = e.currentTarget;
        navigator.clipboard.writeText(codeEl.textContent).then(() => {
          const original = btn.innerHTML;
          btn.innerHTML = '<i class="bi bi-check2"></i> Copied';
          setTimeout(() => (btn.innerHTML = original), 1500);
        });
      });
    });

    root.querySelectorAll("table").forEach((table) => {
      if (table.parentElement.classList.contains("table-scroll-wrapper")) return;
      const wrapper = document.createElement("div");
      wrapper.className = "table-scroll-wrapper";
      table.parentElement.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });

    // External links open in a new tab safely.
    root.querySelectorAll("a[href]").forEach((a) => {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    });
  },

  /* ==========================================================
     UTILITIES
  ========================================================== */
  escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  },

  /** Converts raw/technical errors into calm, actionable messages for the user. */
  getFriendlyErrorMessage(error) {
    const message = (error && error.message) || "";

    if (
      message.includes("Failed to fetch") ||
      message.includes("NetworkError") ||
      message.includes("network") ||
      error instanceof TypeError
    ) {
      return "We couldn't reach the AI service. The reply below is a local suggestion — check your connection and try again.";
    }
    if (message.includes("Unauthorized")) {
      return "Your session has expired. Please log in again.";
    }
    if (message.toLowerCase().includes("timeout")) {
      return "The request took too long to respond. Please try again.";
    }
    return "Something went wrong while talking to the AI Coach. Please try again in a moment.";
  },

  showToast(message, type = "info") {
    if (typeof window.UI !== "undefined" && typeof window.UI.showToast === "function") {
      window.UI.showToast(message, type);
      return;
    }
    // Minimal built-in fallback so the app never silently fails.
    const toastEl = document.getElementById("toast");
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove("hidden");
    setTimeout(() => toastEl.classList.add("hidden"), 3000);
  },

  scrollToBottom() {
    const scrollEl = document.getElementById("chatScrollWrapper");
    if (scrollEl) {
      scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior: "smooth" });
    }
  }
};

window.AICoach = AICoach;

document.addEventListener("DOMContentLoaded", () => {
  AICoach.init().catch((error) => {
    console.error("[AICoach] Initialization failed:", error);
  });
});
