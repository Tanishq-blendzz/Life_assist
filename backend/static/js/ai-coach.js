import { aiService } from "./services/ai.js";

/* ============================================================
   AI Coach Module — LifeAssist AI
   Handles persistent conversation streams, inputs, and interactive typing UX.
============================================================ */

const AICoach = {
  conversations: [],
  activeConversationId: null,
  isGenerating: false,
  activeTypingTimer: null,
  activeMode: 'coach',

  async init() {
    const params = new URLSearchParams(window.location.search);
    const requestedMode = (params.get('mode') || '').toLowerCase();
    const modeMap = {
      study: 'study',
      fitness: 'fitness',
      nutrition: 'nutrition',
      productivity: 'coach',
      coach: 'coach'
    };
    this.activeMode = modeMap[requestedMode] || 'coach';

    await this.loadConversations();
    this.setupListeners();
    this.renderHistory();
    this.renderSuggestedPrompts();

    if (requestedMode && params.get('new') === '1') {
      await this.startNewChat();
    }
    
    // Setup date display in navbar
    const dateEl = document.getElementById('currentDate');
    if (dateEl && typeof window.fmtDate === 'function') {
      dateEl.textContent = window.fmtDate(new Date().toISOString().slice(0, 10));
    }
  },

  async loadConversations() {
    try {
      const dbConvs = await aiService.getConversations('coach');
      if (dbConvs && dbConvs.length > 0) {
        this.conversations = dbConvs.map(c => ({
          id: c.id,
          title: c.title,
          updatedAt: new Date(c.updated_at).getTime(),
          messages: (c.messages || []).map(m => ({
            sender: m.sender === 'user' ? 'user' : 'ai',
            text: m.content
          }))
        }));
        return;
      }
    } catch (e) {
      console.warn("[AICoach] Backend conversations fetch failed, using local storage fallback:", e);
    }

    const raw = localStorage.getItem('fitness_aiCoachConversations');
    if (raw) {
      try {
        this.conversations = JSON.parse(raw);
      } catch (e) {
        this.conversations = [];
      }
    }

    if (this.conversations.length === 0) {
      this.conversations = [
        {
          id: 'chat_1',
          title: 'Help me to build muscle',
          updatedAt: Date.now() - 3600000 * 2,
          messages: [
            { sender: 'user', text: 'I want to build muscle. What is a good roadmap?' },
            { sender: 'ai', text: 'Building muscle requires a structured resistance training program (progressive overload), caloric surplus, and adequate recovery.\n\nHere is a 3-step starter framework:\n\n1. **Training Split**: Choose a Push/Pull/Legs or Upper/Lower split.\n2. **Nutrition**: Consume 1.6-2.2g of protein per kg of bodyweight daily.\n3. **Rest**: Aim for 7-8 hours of sleep for muscle protein synthesis.' }
          ]
        }
      ];
      this.saveConversations();
    }
  },

  saveConversations() {
    localStorage.setItem('fitness_aiCoachConversations', JSON.stringify(this.conversations));
  },

  setupListeners() {
    // New Chat
    document.getElementById('newChatBtn')?.addEventListener('click', () => this.startNewChat());

    // Search Conversation History
    document.getElementById('historySearch')?.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      this.renderHistory(q);
    });

    // Send click
    document.getElementById('btnSend')?.addEventListener('click', () => this.handleSendMessage());

    // Send Enter
    document.getElementById('chatInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.handleSendMessage();
      }
    });

    // Quick Actions Click
    document.querySelectorAll('.action-card').forEach(card => {
      card.addEventListener('click', () => {
        const prompt = card.dataset.prompt;
        const input = document.getElementById('chatInput');
        if (input && prompt) {
          input.value = prompt;
          input.focus();
        }
      });
    });

    // Suggested prompts grid click handler
    document.getElementById('suggestedPromptsGrid')?.addEventListener('click', (e) => {
      const chip = e.target.closest('.prompt-chip');
      if (chip) {
        const text = chip.dataset.promptText;
        this.sendDirectMessage(text);
      }
    });

    // Sidebar Close / Hamburger toggle mobile triggers
    const burger = document.getElementById('hamburgerBtn');
    const sideClose = document.getElementById('sidebarClose');
    const overlay = document.getElementById('sidebarOverlay');
    const side = document.getElementById('sidebar');

    if (burger && side && overlay) {
      burger.addEventListener('click', () => {
        side.classList.add('open');
        overlay.classList.add('show');
      });
    }

    if (sideClose && side && overlay) {
      sideClose.addEventListener('click', () => {
        side.classList.remove('open');
        overlay.classList.remove('show');
      });
    }

    if (overlay && side) {
      overlay.addEventListener('click', () => {
        side.classList.remove('open');
        overlay.classList.remove('show');
      });
    }
  },

  async startNewChat() {
    this.activeConversationId = null;
    try {
      const newConv = await aiService.createConversation(this.activeMode || 'coach', 'New Chat');
      if (newConv && newConv.id) {
        const convObj = {
          id: newConv.id,
          title: newConv.title,
          updatedAt: Date.now(),
          messages: []
        };
        this.conversations.unshift(convObj);
        this.activeConversationId = newConv.id;
      }
    } catch (e) {
      const newId = 'chat_' + Math.random().toString(36).slice(2, 9);
      this.conversations.unshift({
        id: newId,
        title: 'New Chat',
        updatedAt: Date.now(),
        messages: []
      });
      this.activeConversationId = newId;
    }

    const msgPanel = document.getElementById('chatMessagesPanel');
    if (msgPanel) {
      msgPanel.classList.add('hidden');
      msgPanel.innerHTML = '';
    }
    const welcome = document.getElementById('chatWelcomeBlock');
    if (welcome) welcome.classList.remove('hidden');
    
    const input = document.getElementById('chatInput');
    if (input) input.value = '';
    this.renderHistory();
  },

  renderHistory(filterQuery = '') {
    const container = document.getElementById('conversationsScroll');
    if (!container) return;

    let items = this.conversations.slice().sort((a,b)=> b.updatedAt - a.updatedAt);
    if (filterQuery) {
      items = items.filter(c => c.title.toLowerCase().includes(filterQuery));
    }

    if (items.length === 0) {
      container.innerHTML = '<div class="history-empty">No conversations found</div>';
      return;
    }

    container.innerHTML = items.map(c => {
      const activeClass = c.id === this.activeConversationId ? 'active' : '';
      const dateText = this.formatChatDate(c.updatedAt);
      return `
        <button type="button" class="history-item ${activeClass}" data-chat-id="${c.id}">
          <i class="bi bi-chat-left-text-fill"></i>
          <div class="history-details">
            <strong class="history-title-text">${c.title}</strong>
            <span>${dateText}</span>
          </div>
          <div class="history-item-actions">
            <button type="button" class="history-action-btn edit-chat-btn" data-edit-id="${c.id}"><i class="bi bi-pencil"></i></button>
            <button type="button" class="history-action-btn delete-chat-btn" data-delete-id="${c.id}"><i class="bi bi-trash3"></i></button>
          </div>
        </button>
      `;
    }).join('');

    container.querySelectorAll('.history-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('.delete-chat-btn')) {
          e.stopPropagation();
          const cid = e.target.closest('.delete-chat-btn').dataset.deleteId;
          this.deleteChat(cid);
          return;
        }
        if (e.target.closest('.edit-chat-btn')) {
          e.stopPropagation();
          const cid = e.target.closest('.edit-chat-btn').dataset.editId;
          this.renameChat(cid);
          return;
        }

        const cid = item.dataset.chatId;
        this.selectChat(cid);
      });
    });
  },

  async selectChat(conversationId) {
    this.activeConversationId = conversationId;
    let con = this.conversations.find(c => c.id === conversationId);
    
    // Fetch fresh from backend if messages empty
    if (con && (!con.messages || con.messages.length === 0)) {
      try {
        const fullConv = await aiService.getConversation(conversationId);
        if (fullConv && fullConv.messages) {
          con.messages = fullConv.messages.map(m => ({
            sender: m.sender === 'user' ? 'user' : 'ai',
            text: m.content
          }));
        }
      } catch (e) {}
    }

    if (!con) return;

    document.getElementById('chatWelcomeBlock')?.classList.add('hidden');
    const msgPanel = document.getElementById('chatMessagesPanel');
    msgPanel?.classList.remove('hidden');

    this.renderMessages(con.messages);
    this.renderHistory();
    this.scrollToBottom();
  },

  async renameChat(conversationId) {
    const con = this.conversations.find(c => c.id === conversationId);
    if (!con) return;
    const newTitle = prompt("Rename conversation:", con.title);
    if (newTitle && newTitle.trim()) {
      con.title = newTitle.trim();
      try {
        await aiService.renameConversation(conversationId, con.title);
      } catch (e) {}
      this.saveConversations();
      this.renderHistory();
    }
  },

  async deleteChat(conversationId) {
    try {
      await aiService.deleteConversation(conversationId);
    } catch (e) {}
    this.conversations = this.conversations.filter(c => c.id !== conversationId);
    this.saveConversations();
    if (this.activeConversationId === conversationId) {
      this.startNewChat();
    } else {
      this.renderHistory();
    }
    if (typeof window.UI !== 'undefined') {
      UI.showToast("Conversation deleted");
    }
  },

  renderSuggestedPrompts() {
    const container = document.getElementById('suggestedPromptsGrid');
    if (!container) return;

    const suggestions = [
      { text: "Create today's study plan", icon: "bi-book" },
      { text: "Generate a Push workout", icon: "bi-lightning-charge" },
      { text: "Suggest a high-protein diet", icon: "bi-egg-fried" },
      { text: "How can I improve my productivity?", icon: "bi-stars" }
    ];

    container.innerHTML = suggestions.map(s => `
      <button type="button" class="prompt-chip" data-prompt-text="${s.text}">
        <i class="bi ${s.icon}"></i>
        <span>${s.text}</span>
      </button>
    `).join('');
  },

  renderMessages(messages) {
    const panel = document.getElementById('chatMessagesPanel');
    if (!panel) return;

    panel.innerHTML = messages.map((m, idx) => {
      const isAi = m.sender === 'ai';
      const avatarHTML = isAi ? '<div class="bot-avatar"><i class="bi bi-robot"></i></div>' : '<div class="user-avatar"><i class="bi bi-person-fill"></i></div>';
      const msgClass = isAi ? 'ai-msg' : 'user-msg';
      const parsedText = this.parseMarkdown(m.text);

      const actionButtonsHTML = isAi ? `
        <div class="msg-actions">
          <button type="button" class="msg-action-btn btn-copy-msg" data-msg-idx="${idx}"><i class="bi bi-clipboard"></i> Copy</button>
          <button type="button" class="msg-action-btn btn-vote-up"><i class="bi bi-hand-thumbs-up"></i></button>
          <button type="button" class="msg-action-btn btn-vote-down"><i class="bi bi-hand-thumbs-down"></i></button>
        </div>
      ` : '';

      return `
        <div class="chat-msg ${msgClass}">
          ${avatarHTML}
          <div class="msg-bubble">
            <div class="msg-text-body">${parsedText}</div>
            ${actionButtonsHTML}
          </div>
        </div>
      `;
    }).join('');

    panel.querySelectorAll('.btn-copy-msg').forEach(btn => {
      btn.addEventListener('click', () => {
        const midx = parseInt(btn.dataset.msgIdx, 10);
        const text = messages[midx]?.text || '';
        navigator.clipboard.writeText(text).then(() => {
          if (typeof window.UI !== 'undefined') {
            UI.showToast("Copied to clipboard!");
          }
        });
      });
    });
  },

  handleSendMessage() {
    if (this.isGenerating) return;

    const input = document.getElementById('chatInput');
    if (!input) return;

    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    this.sendDirectMessage(text);
  },

  async sendDirectMessage(text) {
    if (this.isGenerating) return;

    // Start or select active conversation
    if (!this.activeConversationId) {
      try {
        const newConv = await aiService.createConversation(this.activeMode || 'coach', text.slice(0, 30));
        this.activeConversationId = newConv.id;
        this.conversations.unshift({
          id: newConv.id,
          title: newConv.title,
          updatedAt: Date.now(),
          messages: []
        });
      } catch (e) {
        const newId = 'chat_' + Math.random().toString(36).slice(2, 9);
        this.activeConversationId = newId;
        this.conversations.unshift({
          id: newId,
          title: text.slice(0, 25) + '...',
          updatedAt: Date.now(),
          messages: []
        });
      }
    }

    const con = this.conversations.find(c => c.id === this.activeConversationId);
    if (!con) return;

    document.getElementById('chatWelcomeBlock')?.classList.add('hidden');
    const msgPanel = document.getElementById('chatMessagesPanel');
    msgPanel?.classList.remove('hidden');

    // Push User Message
    con.messages.push({ sender: 'user', text: text });
    con.updatedAt = Date.now();
    this.saveConversations();
    this.renderMessages(con.messages);
    this.renderHistory();
    this.scrollToBottom();

    // Set Generating UI State
    this.setGeneratingState(true);

    // Show "Thinking..." bubble with animated spinner
    const thinkingBubble = document.createElement('div');
    thinkingBubble.className = 'chat-msg ai-msg thinking-msg';
    thinkingBubble.id = 'aiThinkingBubble';
    thinkingBubble.innerHTML = `
      <div class="bot-avatar"><i class="bi bi-robot"></i></div>
      <div class="msg-bubble">
        <div class="d-flex align-items-center gap-2">
          <span class="spinner-border spinner-border-sm text-purple" role="status"></span>
          <span class="thinking-text" style="font-size:13px; font-weight:600; color:var(--purple);">AI is Thinking...</span>
        </div>
      </div>
    `;
    msgPanel.appendChild(thinkingBubble);
    this.scrollToBottom();

    let fullReply = "";
    try {
      // Send to persistent backend endpoint
      const apiRes = await aiService.sendMessageToConversation(this.activeConversationId, text);
      if (apiRes && apiRes.reply) {
        fullReply = apiRes.reply;
        if (apiRes.conversation_title) con.title = apiRes.conversation_title;
      } else {
        fullReply = this.generateBotResponse(text);
      }
    } catch (err) {
      console.warn("[AICoach] Backend chat failed, fallback response:", err);
      const friendly = this.getFriendlyErrorMessage(err);
      fullReply = this.generateBotResponse(text);
      if (friendly && typeof window.showToast === 'function') {
        window.showToast("Notice", friendly);
      }
    }

    // Remove thinking bubble
    thinkingBubble.remove();

    // Perform progressive word-by-word streaming typing effect
    await this.streamTypingResponse(con, fullReply);
  },

  setGeneratingState(isGenerating) {
    this.isGenerating = isGenerating;
    const btnSend = document.getElementById('btnSend');
    const chatInput = document.getElementById('chatInput');

    if (btnSend) {
      if (isGenerating) {
        btnSend.disabled = true;
        btnSend.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
      } else {
        btnSend.disabled = false;
        btnSend.innerHTML = '<i class="bi bi-send-fill"></i>';
      }
    }

    if (chatInput) {
      chatInput.disabled = isGenerating;
    }
  },

  async streamTypingResponse(con, fullText) {
    const msgPanel = document.getElementById('chatMessagesPanel');
    if (!msgPanel) return;

    // Create stream message element
    const aiMsgEl = document.createElement('div');
    aiMsgEl.className = 'chat-msg ai-msg';
    const msgId = 'stream_' + Date.now();
    aiMsgEl.id = msgId;
    aiMsgEl.innerHTML = `
      <div class="bot-avatar"><i class="bi bi-robot"></i></div>
      <div class="msg-bubble">
        <div class="msg-text-body"></div>
      </div>
    `;
    msgPanel.appendChild(aiMsgEl);

    const bodyEl = aiMsgEl.querySelector('.msg-text-body');
    const words = fullText.split(' ');
    let currentIdx = 0;
    let currentText = '';

    return new Promise((resolve) => {
      this.activeTypingTimer = setInterval(() => {
        if (currentIdx < words.length) {
          const nextChunk = words.slice(currentIdx, currentIdx + 3).join(' ');
          currentText += (currentIdx > 0 ? ' ' : '') + nextChunk;
          currentIdx += 3;
          bodyEl.innerHTML = this.parseMarkdown(currentText);
          this.scrollToBottom();
        } else {
          clearInterval(this.activeTypingTimer);
          this.activeTypingTimer = null;
          con.messages.push({ sender: 'ai', text: fullText });
          con.updatedAt = Date.now();
          this.saveConversations();
          this.renderMessages(con.messages);
          this.renderHistory();
          this.setGeneratingState(false);
          this.scrollToBottom();
          resolve();
        }
      }, 40);
    });
  },

  generateBotResponse(query) {
    const q = query.toLowerCase();
    
    if (q.includes('study plan') || q.includes('exam') || q.includes('study')) {
      return `### 📚 Study Plan Strategy\n\nI've structured a 4-week exam preparation plan for you using Spaced Repetition:\n\n* **Week 1**: Core comprehension mapping and syllabus review.\n* **Week 2**: Deep active recall exercises and mind-mapping.\n* **Week 3**: Mock exams under timed constraints.\n* **Week 4**: High-yield topic revision.`;
    }

    if (q.includes('workout') || q.includes('push') || q.includes('gym') || q.includes('muscle')) {
      return `### 💪 High-Performance Workout Log\n\nHere is a Push hypertrophy plan:\n\n1. **Barbell Bench Press**: 4 sets × 8-10 reps\n2. **Overhead Press**: 3 sets × 8-10 reps\n3. **Incline Dumbbell Flys**: 3 sets × 12 reps\n4. **Tricep Pushdowns**: 4 sets × 12-15 reps`;
    }

    if (q.includes('diet') || q.includes('protein') || q.includes('nutrition') || q.includes('meal')) {
      return `### 🥗 Nutrition & Diet Guide\n\n* **Target Protein**: 150g - 170g daily.\n* **Calories**: ~2,400 kcal balanced recomp.\n\nRecommended: Scrambled eggs breakfast, Grilled chicken rice bowl lunch, Salmon dinner.`;
    }

    return `🤖 **Hello! I'm your LifeAssist AI Coach.**\n\nI can assist you with building training plans, structuring study notes, explaining programming paradigms, or calculating meal nutrition. How can I help you today?`;
  },

  parseMarkdown(text) {
    let html = text;
    html = html.replace(/```javascript([\s\S]*?)```/g, '<pre><code class="language-javascript">$1</code></pre>');
    html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    html = html.replace(/^### (.*$)/gim, '<h4 class="mt-3 font-weight-bold" style="font-size:15px; color:var(--purple);">$1</h4>');
    html = html.replace(/^#### (.*$)/gim, '<h5 class="mt-2 font-weight-bold" style="font-size:13.5px;">$1</h5>');
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(/^> (.*$)/gim, '<blockquote style="border-left: 3px solid var(--purple); padding-left: 10px; margin: 10px 0; color: var(--text-secondary); font-style: italic;">$1</blockquote>');
    html = html.replace(/^\*\s+(.*$)/gim, '<li style="margin-left:20px; list-style-type:disc; padding:2px 0;">$1</li>');
    html = html.replace(/^\d+\.\s+(.*$)/gim, '<li style="margin-left:20px; list-style-type:decimal; padding:2px 0;">$1</li>');
    return html;
  },

  formatChatDate(timestamp) {
    const date = new Date(timestamp);
    const today = new Date();
    const diffTime = Math.abs(today - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 1) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 2) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString([], { day: 'numeric', month: 'short' });
    }
  },

  getFriendlyErrorMessage(error) {
    const message = (error && (error.message || error.detail)) || "";
    if (message.includes("429") || message.includes("rate limit") || message.includes("quota")) {
      return "AI quota or rate limit reached. The service is temporarily busy; please retry shortly.";
    }
    if (message.includes("404") || message.includes("not found")) {
      return "The requested AI model is unavailable. Please check your model configuration.";
    }
    if (message.includes("401") || message.includes("Unauthorized") || message.includes("authentication")) {
      return "AI authentication failed or session expired. Please verify your credentials.";
    }
    if (message.includes("403") || message.includes("permission")) {
      return "Access denied for this AI model or operation.";
    }
    if (message.includes("Failed to fetch") || message.includes("NetworkError") || error instanceof TypeError) {
      return "We couldn't reach the AI service. Showing response locally.";
    }
    return "Something went wrong while contacting the AI Coach. Please try again.";
  },

  scrollToBottom() {
    const scrollEl = document.getElementById('chatScrollWrapper');
    if (scrollEl) {
      scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior: 'smooth' });
    }
  }
};

window.AICoach = AICoach;

document.addEventListener('DOMContentLoaded', () => {
  AICoach.init();
});
