/* =========================================================
   LifeAssist AI — Journal Module (Vanilla JS)
   ========================================================= */

(() => {
  'use strict';

  /* ---------------------------------------------------------
     CONSTANTS & STORAGE KEYS
  --------------------------------------------------------- */
  const STORAGE_KEY = 'lifeassist_journals_v1';
  const NOTIF_KEY = 'lifeassist_notifications_v1';
  const AUTOSAVE_DELAY = 2500; // ms

  const MOODS = [
    { name: 'Happy', emoji: '😊' },
    { name: 'Excited', emoji: '😁' },
    { name: 'Calm', emoji: '😌' },
    { name: 'Grateful', emoji: '🥰' },
    { name: 'Confident', emoji: '😎' },
    { name: 'Motivated', emoji: '🤩' },
    { name: 'Tired', emoji: '😴' },
    { name: 'Sad', emoji: '😔' },
    { name: 'Angry', emoji: '😡' },
    { name: 'Stressed', emoji: '😰' },
  ];

  /* ---------------------------------------------------------
     STATE
  --------------------------------------------------------- */
  let journals = [];
  let notifications = [];
  let currentEntry = null;      // journal object currently open in the editor
  let selectedMood = null;      // { name, emoji }
  let sortFilter = 'newest';    // newest | oldest
  let showFilter = 'all';       // all | favorites | pinned | archived
  let moodFilter = '';
  let searchTerm = '';
  let showAllJournals = false;
  let autosaveTimer = null;
  let hasUnsavedChanges = false;
  let openDropdownId = null;
  let renameTargetId = null;

  /* ---------------------------------------------------------
     DOM REFS
  --------------------------------------------------------- */
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const liveDateEl = $('#liveDate');
  const editorDateSub = $('#editorDateSub');
  const journalTitle = $('#journalTitle');
  const journalContent = $('#journalContent');
  const wordCountEl = $('#wordCount');
  const charCountEl = $('#charCount');
  const readTimeEl = $('#readTime');
  const wordCountFooter = $('#wordCountFooter');
  const autosaveLabel = $('#autosaveLabel');
  const unsavedIndicator = $('#unsavedIndicator');
  const saveBtn = $('#saveBtn');
  const clearBtn = $('#clearBtn');

  const moodTrigger = $('#moodTrigger');
  const moodTriggerEmoji = $('#moodTriggerEmoji');
  const moodTriggerLabel = $('#moodTriggerLabel');
  const moodPanel = $('#moodPanel');

  const journalListEl = $('#journalList');
  const journalCountEl = $('#journalCount');
  const searchInput = $('#searchInput');
  const filterBtn = $('#filterBtn');
  const filterPanel = $('#filterPanel');
  const moodFilterSelect = $('#moodFilterSelect');
  const viewAllBtn = $('#viewAllBtn');

  const notifBtn = $('#notifBtn');
  const notifPanel = $('#notifPanel');
  const notifList = $('#notifList');
  const notifBadge = $('#notifBadge');
  const clearAllNotifsBtn = $('#clearAllNotifs');

  const renameModal = $('#renameModal');
  const renameInput = $('#renameInput');
  const renameCancel = $('#renameCancel');
  const renameConfirm = $('#renameConfirm');

  const toastStack = $('#toastStack');

  /* ---------------------------------------------------------
     UTILITIES
  --------------------------------------------------------- */
  function pad(n) { return String(n).padStart(2, '0'); }

  function dateKey(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function formatLongDate(d) {
    return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  }

  function formatShortDate(d) {
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function timeAgo(iso) {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }

  function uid() {
    return 'j_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function countWords(text) {
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function saveJournals() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(journals));
    syncJournalToCentralStore();
  }

  function syncJournalToCentralStore() {
    if (typeof window.StateManager !== 'undefined') {
      try {
        const moodName = selectedMood ? selectedMood.name.toLowerCase() : 'neutral';
        window.StateManager.updateToday('journal', {
          entries: journals || [],
          mood: moodName
        });
      } catch(e) {}
    }
  }

  function saveNotifications() {
    localStorage.setItem(NOTIF_KEY, JSON.stringify(notifications));
  }

  function showToast(message, type = 'default', icon = 'bi-check-circle') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<i class="bi ${icon}"></i><span>${escapeHtml(message)}</span>`;
    toastStack.appendChild(el);
    setTimeout(() => el.remove(), 2700);
  }

  function spawnRipple(btn, evt) {
    const rect = btn.getBoundingClientRect();
    const ripple = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    ripple.className = 'ripple';
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (evt.clientX - rect.left - size / 2) + 'px';
    ripple.style.top = (evt.clientY - rect.top - size / 2) + 'px';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  }

  /* ---------------------------------------------------------
     SEED DATA (first run only)
  --------------------------------------------------------- */
  function seedIfEmpty() {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing) {
      journals = JSON.parse(existing);
      return;
    }

    const samples = [
      { offset: 1, title: 'A Productive Day', mood: 'Motivated', content: 'Today was really productive. I completed my assignment and went to the gym afterwards. Feeling accomplished and ready for tomorrow.' },
      { offset: 2, title: 'Leg Day Progress', mood: 'Confident', content: 'Great leg workout today! Squats felt strong and I increased the weight. Progress is slow but steady, and that is exactly the point.' },
      { offset: 3, title: 'Exam Preparation Plan', mood: 'Calm', content: 'Planned my study schedule for the upcoming exams. Need to focus more on the topics I have been avoiding and stay consistent this week.' },
      { offset: 4, title: 'Grateful Moments', mood: 'Grateful', content: 'Spent quality time with family and learned something new about myself. Grateful for the small, quiet moments that make up a good life.' },
      { offset: 5, title: 'Nutrition and Meals', mood: 'Happy', content: 'Ate clean today. Hit my protein goals and drank enough water. Small wins add up, and I can already feel the difference in my energy.' },
      { offset: 6, title: 'Thoughts Before Sleep', mood: 'Tired', content: 'Feeling a bit tired but motivated for tomorrow. Sleep is important, so winding down early tonight instead of scrolling on my phone.' },
    ];

    const now = new Date();
    journals = samples.map((s, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - s.offset);
      const moodObj = MOODS.find(m => m.name === s.mood);
      const created = new Date(d);
      created.setHours(20, Math.floor(Math.random() * 50), 0, 0);
      return {
        id: uid(),
        title: s.title,
        content: s.content,
        mood: moodObj.name,
        moodEmoji: moodObj.emoji,
        date: dateKey(d),
        createdAt: created.toISOString(),
        updatedAt: created.toISOString(),
        favorite: i === 3,
        pinned: i === 0,
        archived: false,
        wordCount: countWords(s.content),
        charCount: s.content.length,
        readingTime: Math.max(1, Math.round(countWords(s.content) / 200)),
      };
    });

    saveJournals();
  }

  function seedNotificationsIfEmpty() {
    const existing = localStorage.getItem(NOTIF_KEY);
    if (existing) {
      notifications = JSON.parse(existing);
      return;
    }
    notifications = [
      { id: uid(), icon: 'bi-journal-plus', title: 'Journal Reminder', desc: "Don't forget to write in your journal today.", time: new Date().toISOString(), read: false },
      { id: uid(), icon: 'bi-fire', title: 'Writing Streak', desc: "You're on a roll! Keep your streak alive.", time: new Date(Date.now() - 3600e3).toISOString(), read: false },
      { id: uid(), icon: 'bi-stars', title: 'Daily Motivation', desc: '"Small steps every day lead to big changes."', time: new Date(Date.now() - 5 * 3600e3).toISOString(), read: false },
      { id: uid(), icon: 'bi-emoji-smile', title: 'Reflection Reminder', desc: 'Take a moment to reflect on how your week went.', time: new Date(Date.now() - 26 * 3600e3).toISOString(), read: true },
    ];
    saveNotifications();
  }

  /* ---------------------------------------------------------
     TODAY'S ENTRY — load or create
  --------------------------------------------------------- */
  function loadTodaysEntry() {
    const today = dateKey(new Date());
    let entry = journals.find(j => j.date === today && !j.archived);

    if (!entry) {
      entry = {
        id: uid(),
        title: '',
        content: '',
        mood: null,
        moodEmoji: null,
        date: today,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        favorite: false,
        pinned: false,
        archived: false,
        wordCount: 0,
        charCount: 0,
        readingTime: 0,
      };
    }

    currentEntry = entry;
    journalTitle.value = entry.title || '';
    journalContent.value = entry.content || '';
    selectedMood = entry.mood ? { name: entry.mood, emoji: entry.moodEmoji } : null;
    updateMoodTriggerUI();
    updateEditorMeta();
    hasUnsavedChanges = false;
    updateUnsavedUI();
  }

  /* ---------------------------------------------------------
     EDITOR — meta calculations
  --------------------------------------------------------- */
  function updateEditorMeta() {
    const text = journalContent.value;
    const words = countWords(text);
    const chars = text.length;
    const mins = Math.max(words ? 1 : 0, Math.round(words / 200));

    wordCountEl.textContent = words;
    wordCountFooter.textContent = words;
    charCountEl.textContent = chars;
    readTimeEl.textContent = `${mins} min`;
  }

  function updateUnsavedUI() {
    unsavedIndicator.classList.toggle('visible', hasUnsavedChanges);
    autosaveLabel.textContent = hasUnsavedChanges ? 'Saving…' : 'All changes saved';
  }

  function markDirty() {
    hasUnsavedChanges = true;
    updateUnsavedUI();
    updateEditorMeta();
    scheduleAutosave();
  }

  function scheduleAutosave() {
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      persistCurrentEntry({ silent: true });
    }, AUTOSAVE_DELAY);
  }

  /* ---------------------------------------------------------
     PERSIST CURRENT ENTRY
  --------------------------------------------------------- */
  function persistCurrentEntry({ silent = false } = {}) {
    const title = journalTitle.value.trim();
    const content = journalContent.value;
    const words = countWords(content);

    currentEntry.title = title || 'Untitled Entry';
    currentEntry.content = content;
    currentEntry.mood = selectedMood ? selectedMood.name : null;
    currentEntry.moodEmoji = selectedMood ? selectedMood.emoji : null;
    currentEntry.updatedAt = new Date().toISOString();
    currentEntry.wordCount = words;
    currentEntry.charCount = content.length;
    currentEntry.readingTime = Math.max(words ? 1 : 0, Math.round(words / 200));

    const idx = journals.findIndex(j => j.id === currentEntry.id);
    if (idx === -1) {
      journals.unshift(currentEntry);
    } else {
      journals[idx] = currentEntry;
    }

    saveJournals();
    hasUnsavedChanges = false;
    updateUnsavedUI();
    renderJournalList();
    renderStatistics();

    if (!silent) {
      showToast('Journal saved successfully', 'success', 'bi-check-circle-fill');
      saveBtn.classList.add('saved');
      setTimeout(() => saveBtn.classList.remove('saved'), 1200);
    }
  }

  /* ---------------------------------------------------------
     MOOD SELECTOR
  --------------------------------------------------------- */
  function updateMoodTriggerUI() {
    if (selectedMood) {
      moodTriggerEmoji.textContent = selectedMood.emoji;
      moodTriggerLabel.textContent = selectedMood.name;
      moodTrigger.classList.add('selected');
    } else {
      moodTriggerEmoji.textContent = '🙂';
      moodTriggerLabel.textContent = 'How are you feeling?';
      moodTrigger.classList.remove('selected');
    }
    $$('.mood-chip').forEach(chip => {
      chip.classList.toggle('active', selectedMood && chip.dataset.mood === selectedMood.name);
    });
  }

  function initMoodChips() {
    $$('.mood-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        selectedMood = { name: chip.dataset.mood, emoji: chip.dataset.emoji };
        updateMoodTriggerUI();
        markDirty();
      });
    });
  }

  /* ---------------------------------------------------------
     JOURNAL LIST — filtering, sorting, rendering
  --------------------------------------------------------- */
  function getFilteredJournals() {
    let list = journals.slice();

    // show filter
    if (showFilter === 'favorites') list = list.filter(j => j.favorite && !j.archived);
    else if (showFilter === 'pinned') list = list.filter(j => j.pinned && !j.archived);
    else if (showFilter === 'archived') list = list.filter(j => j.archived);
    else list = list.filter(j => !j.archived);

    // mood filter
    if (moodFilter) list = list.filter(j => j.mood === moodFilter);

    // search
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      list = list.filter(j =>
        (j.title || '').toLowerCase().includes(q) ||
        (j.content || '').toLowerCase().includes(q) ||
        (j.mood || '').toLowerCase().includes(q) ||
        (j.date || '').toLowerCase().includes(q)
      );
    }

    // sort: pinned first, then by date
    list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const da = new Date(a.updatedAt).getTime();
      const db = new Date(b.updatedAt).getTime();
      return sortFilter === 'oldest' ? da - db : db - da;
    });

    return list;
  }

  function renderJournalList() {
    const list = getFilteredJournals();
    journalCountEl.textContent = journals.filter(j => !j.archived).length;

    if (list.length === 0) {
      journalListEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-illustration"><i class="bi bi-journal-x"></i></div>
          <h3>No journals yet.</h3>
          <p>Start writing your first memory.</p>
        </div>`;
      return;
    }

    const visible = showAllJournals ? list : list.slice(0, 6);

    journalListEl.innerHTML = visible.map(j => {
      const d = new Date(j.date + 'T00:00:00');
      const preview = (j.content || '').slice(0, 110) || 'No content yet.';
      return `
      <div class="journal-card ${currentEntry && currentEntry.id === j.id ? 'selected' : ''}" data-id="${j.id}">
        <div class="jc-top">
          <div class="jc-title-wrap">
            <p class="jc-title">${escapeHtml(j.title || 'Untitled Entry')}</p>
          </div>
          <div style="display:flex; align-items:center; gap:4px;">
            <div class="jc-badges">
              ${j.pinned ? '<i class="bi bi-pin-angle-fill pin-badge" title="Pinned"></i>' : ''}
              ${j.favorite ? '<i class="bi bi-star-fill fav-badge" title="Favorite"></i>' : ''}
              ${j.archived ? '<i class="bi bi-archive-fill archive-badge" title="Archived"></i>' : ''}
            </div>
            <button class="jc-menu-btn" data-menu-id="${j.id}" aria-label="Journal options"><i class="bi bi-three-dots-vertical"></i></button>
          </div>
        </div>
        <p class="jc-date">${formatShortDate(d)}</p>
        <p class="jc-preview">${escapeHtml(preview)}${(j.content || '').length > 110 ? '…' : ''}</p>
        ${j.mood ? `<span class="jc-mood">${j.moodEmoji} ${escapeHtml(j.mood)}</span>` : ''}

        <div class="jc-dropdown" data-dropdown-id="${j.id}">
          <button data-action="open" data-id="${j.id}"><i class="bi bi-box-arrow-up-right"></i> Open</button>
          <button data-action="rename" data-id="${j.id}"><i class="bi bi-pencil"></i> Rename</button>
          <button data-action="duplicate" data-id="${j.id}"><i class="bi bi-files"></i> Duplicate</button>
          <button data-action="favorite" data-id="${j.id}"><i class="bi bi-star"></i> ${j.favorite ? 'Unfavorite' : 'Favorite'}</button>
          <button data-action="pin" data-id="${j.id}"><i class="bi bi-pin-angle"></i> ${j.pinned ? 'Unpin' : 'Pin'}</button>
          <button data-action="archive" data-id="${j.id}"><i class="bi bi-archive"></i> ${j.archived ? 'Unarchive' : 'Archive'}</button>
          <hr>
          <button data-action="delete" data-id="${j.id}" class="danger"><i class="bi bi-trash"></i> Delete</button>
        </div>
      </div>`;
    }).join('');

    viewAllBtn.innerHTML = showAllJournals
      ? 'Show Less <i class="bi bi-arrow-up"></i>'
      : 'View All Journals <i class="bi bi-arrow-right"></i>';
    viewAllBtn.style.display = list.length > 6 ? 'flex' : 'none';
  }

  function renderSkeleton() {
    journalListEl.innerHTML = Array.from({ length: 4 }).map(() => '<div class="skeleton-card"></div>').join('');
  }

  /* ---------------------------------------------------------
     JOURNAL CARD ACTIONS
  --------------------------------------------------------- */
  function openJournal(id) {
    const j = journals.find(x => x.id === id);
    if (!j) return;
    currentEntry = j;
    journalTitle.value = j.title === 'Untitled Entry' ? '' : (j.title || '');
    journalContent.value = j.content || '';
    selectedMood = j.mood ? { name: j.mood, emoji: j.moodEmoji } : null;
    updateMoodTriggerUI();
    updateEditorMeta();
    hasUnsavedChanges = false;
    updateUnsavedUI();
    editorDateSub.textContent = formatShortDate(new Date(j.date + 'T00:00:00'));
    renderJournalList();
    journalTitle.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('Journal opened', 'default', 'bi-box-arrow-up-right');
  }

  function duplicateJournal(id) {
    const j = journals.find(x => x.id === id);
    if (!j) return;
    const copy = { ...j, id: uid(), title: j.title + ' (Copy)', pinned: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    journals.unshift(copy);
    saveJournals();
    renderJournalList();
    renderStatistics();
    showToast('Journal duplicated', 'success', 'bi-files');
  }

  function toggleFlag(id, flag) {
    const j = journals.find(x => x.id === id);
    if (!j) return;
    j[flag] = !j[flag];
    j.updatedAt = new Date().toISOString();
    saveJournals();
    renderJournalList();
    renderStatistics();
    const labels = { favorite: j.favorite ? 'Added to favorites' : 'Removed from favorites',
                     pinned: j.pinned ? 'Journal pinned' : 'Journal unpinned',
                     archived: j.archived ? 'Journal archived' : 'Journal unarchived' };
    showToast(labels[flag], 'success', 'bi-check-circle-fill');
  }

  function deleteJournal(id) {
    const j = journals.find(x => x.id === id);
    if (!j) return;
    if (!confirm(`Delete "${j.title || 'Untitled Entry'}"? This cannot be undone.`)) return;
    journals = journals.filter(x => x.id !== id);
    saveJournals();
    if (currentEntry && currentEntry.id === id) loadTodaysEntry();
    renderJournalList();
    renderStatistics();
    showToast('Journal deleted', 'danger', 'bi-trash-fill');
  }

  function openRenameModal(id) {
    const j = journals.find(x => x.id === id);
    if (!j) return;
    renameTargetId = id;
    renameInput.value = j.title === 'Untitled Entry' ? '' : j.title;
    renameModal.classList.add('open');
    setTimeout(() => renameInput.focus(), 60);
  }

  function closeRenameModal() {
    renameModal.classList.remove('open');
    renameTargetId = null;
  }

  function confirmRename() {
    const j = journals.find(x => x.id === renameTargetId);
    if (j) {
      j.title = renameInput.value.trim() || 'Untitled Entry';
      j.updatedAt = new Date().toISOString();
      saveJournals();
      renderJournalList();
      if (currentEntry && currentEntry.id === j.id) journalTitle.value = j.title;
      showToast('Journal renamed', 'success', 'bi-pencil-fill');
    }
    closeRenameModal();
  }

  /* ---------------------------------------------------------
     STATISTICS
  --------------------------------------------------------- */
  function animateCounter(el, target) {
    const start = parseInt(el.textContent) || 0;
    const duration = 600;
    const startTime = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(start + (target - start) * eased);
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = target;
    }
    requestAnimationFrame(tick);
  }

  function computeStreaks() {
    const days = new Set(journals.filter(j => !j.archived).map(j => j.date));
    let current = 0;
    let cursor = new Date();
    while (days.has(dateKey(cursor))) {
      current++;
      cursor.setDate(cursor.getDate() - 1);
    }

    // longest streak across all recorded days
    const sortedDays = Array.from(days).sort();
    let longest = 0, run = 0, prev = null;
    for (const d of sortedDays) {
      if (prev) {
        const diff = (new Date(d) - new Date(prev)) / 86400000;
        run = diff === 1 ? run + 1 : 1;
      } else {
        run = 1;
      }
      longest = Math.max(longest, run);
      prev = d;
    }
    return { current, longest: Math.max(longest, current) };
  }

  function renderStatistics() {
    const active = journals.filter(j => !j.archived);
    const today = dateKey(new Date());
    const now = new Date();
    const weekAgo = new Date(now); weekAgo.setDate(weekAgo.getDate() - 7);
    const monthAgo = new Date(now); monthAgo.setDate(monthAgo.getDate() - 30);

    const todayWords = active.filter(j => j.date === today).reduce((s, j) => s + (j.wordCount || 0), 0);
    const weekWords = active.filter(j => new Date(j.date) >= weekAgo).reduce((s, j) => s + (j.wordCount || 0), 0);
    const monthWords = active.filter(j => new Date(j.date) >= monthAgo).reduce((s, j) => s + (j.wordCount || 0), 0);
    const totalWords = active.reduce((s, j) => s + (j.wordCount || 0), 0);
    const avgWords = active.length ? Math.round(totalWords / active.length) : 0;
    const favCount = active.filter(j => j.favorite).length;
    const { current, longest } = computeStreaks();

    animateCounter($('#statTotal'), active.length);
    animateCounter($('#statTodayWords'), todayWords);
    animateCounter($('#statWeekWords'), weekWords);
    animateCounter($('#statMonthWords'), monthWords);
    animateCounter($('#statStreak'), current);
    animateCounter($('#statLongestStreak'), longest);
    animateCounter($('#statAvgWords'), avgWords);
    animateCounter($('#statFavorites'), favCount);

    // rings
    const weeklyGoal = 700;
    const weeklyPct = Math.min(100, Math.round((weekWords / weeklyGoal) * 100));
    const streakPct = Math.min(100, Math.round((current / 7) * 100));

    const weeklyRing = $('#weeklyRing');
    const streakRing = $('#streakRing');
    weeklyRing.style.background = `conic-gradient(var(--primary) ${weeklyPct * 3.6}deg, var(--border) 0deg)`;
    streakRing.style.background = `conic-gradient(var(--green) ${streakPct * 3.6}deg, var(--border) 0deg)`;
    $('#weeklyRingLabel').textContent = weeklyPct + '%';
    $('#streakRingLabel').textContent = streakPct + '%';
  }

  /* ---------------------------------------------------------
     NOTIFICATIONS
  --------------------------------------------------------- */
  function renderNotifications() {
    const unread = notifications.filter(n => !n.read).length;
    notifBadge.textContent = unread;
    notifBadge.classList.toggle('hidden', unread === 0);

    if (notifications.length === 0) {
      notifList.innerHTML = '<div class="notif-empty">You\'re all caught up!</div>';
      return;
    }

    notifList.innerHTML = notifications.map(n => `
      <div class="notif-item ${n.read ? '' : 'unread'}" data-id="${n.id}">
        <div class="notif-icon"><i class="bi ${n.icon}"></i></div>
        <div class="notif-body">
          <p class="notif-title">${escapeHtml(n.title)}</p>
          <p class="notif-desc">${escapeHtml(n.desc)}</p>
          <div class="notif-time">${timeAgo(n.time)}</div>
        </div>
        <div class="notif-actions">
          ${!n.read ? `<button data-action="read" data-id="${n.id}" title="Mark read"><i class="bi bi-check2"></i></button>` : ''}
          <button data-action="delete" data-id="${n.id}" title="Delete"><i class="bi bi-x"></i></button>
        </div>
      </div>
    `).join('');
  }

  function toggleNotifPanel(force) {
    const open = force !== undefined ? force : !notifPanel.classList.contains('open');
    notifPanel.classList.toggle('open', open);
    notifBtn.setAttribute('aria-expanded', String(open));
    if (open) filterPanel.classList.remove('open');
  }

  /* ---------------------------------------------------------
     EVENT WIRING
  --------------------------------------------------------- */
  function initEditorEvents() {
    journalTitle.addEventListener('input', markDirty);
    journalContent.addEventListener('input', markDirty);

    saveBtn.addEventListener('click', (e) => {
      spawnRipple(saveBtn, e);
      persistCurrentEntry({ silent: false });
    });

    clearBtn.addEventListener('click', () => {
      if (!journalTitle.value && !journalContent.value && !selectedMood) return;
      if (!confirm('Clear the current entry? Unsaved text will be lost.')) return;
      journalTitle.value = '';
      journalContent.value = '';
      selectedMood = null;
      updateMoodTriggerUI();
      updateEditorMeta();
      hasUnsavedChanges = false;
      updateUnsavedUI();
      showToast('Entry cleared', 'default', 'bi-eraser-fill');
    });
  }

  function initMoodTrigger() {
    moodTrigger.addEventListener('click', () => {
      const open = !moodPanel.classList.contains('open');
      moodPanel.classList.toggle('open', open);
      moodTrigger.classList.toggle('open', open);
    });
  }

  function initSearchAndFilters() {
    searchInput.addEventListener('input', (e) => {
      searchTerm = e.target.value;
      renderJournalList();
    });

    filterBtn.addEventListener('click', () => {
      const open = !filterPanel.classList.contains('open');
      filterPanel.classList.toggle('open', open);
      filterBtn.setAttribute('aria-expanded', String(open));
      toggleNotifPanel(false);
    });

    $$('.filter-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.filter;
        if (['newest', 'oldest'].includes(val)) {
          sortFilter = val;
          $$('.filter-option[data-filter="newest"], .filter-option[data-filter="oldest"]').forEach(b => b.classList.remove('active'));
        } else {
          showFilter = val;
          $$('.filter-option[data-filter="all"], .filter-option[data-filter="favorites"], .filter-option[data-filter="pinned"], .filter-option[data-filter="archived"]').forEach(b => b.classList.remove('active'));
        }
        btn.classList.add('active');
        renderJournalList();
      });
    });

    moodFilterSelect.addEventListener('change', (e) => {
      moodFilter = e.target.value;
      renderJournalList();
    });

    viewAllBtn.addEventListener('click', () => {
      showAllJournals = !showAllJournals;
      renderJournalList();
    });

    // default active state
    $('.filter-option[data-filter="newest"]').classList.add('active');
    $('.filter-option[data-filter="all"]').classList.add('active');
  }

  function initJournalListDelegation() {
    journalListEl.addEventListener('click', (e) => {
      const menuBtn = e.target.closest('.jc-menu-btn');
      if (menuBtn) {
        e.stopPropagation();
        const id = menuBtn.dataset.menuId;
        openDropdownId = openDropdownId === id ? null : id;
        $$('.jc-dropdown').forEach(d => d.classList.toggle('open', d.dataset.dropdownId === openDropdownId));
        return;
      }

      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        e.stopPropagation();
        const id = actionBtn.dataset.id;
        const action = actionBtn.dataset.action;
        openDropdownId = null;
        $$('.jc-dropdown').forEach(d => d.classList.remove('open'));

        if (action === 'open') openJournal(id);
        else if (action === 'rename') openRenameModal(id);
        else if (action === 'duplicate') duplicateJournal(id);
        else if (action === 'favorite') toggleFlag(id, 'favorite');
        else if (action === 'pin') toggleFlag(id, 'pinned');
        else if (action === 'archive') toggleFlag(id, 'archived');
        else if (action === 'delete') deleteJournal(id);
        return;
      }

      const card = e.target.closest('.journal-card');
      if (card) openJournal(card.dataset.id);
    });
  }

  function initNotifications() {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleNotifPanel();
    });

    notifList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (action === 'read') {
        const n = notifications.find(x => x.id === id);
        if (n) n.read = true;
      } else if (action === 'delete') {
        notifications = notifications.filter(x => x.id !== id);
      }
      saveNotifications();
      renderNotifications();
    });

    clearAllNotifsBtn.addEventListener('click', () => {
      notifications = [];
      saveNotifications();
      renderNotifications();
      showToast('All notifications cleared', 'default', 'bi-bell-slash');
    });
  }

  function initRenameModal() {
    renameCancel.addEventListener('click', closeRenameModal);
    renameConfirm.addEventListener('click', confirmRename);
    renameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') confirmRename();
      if (e.key === 'Escape') closeRenameModal();
    });
    renameModal.addEventListener('click', (e) => {
      if (e.target === renameModal) closeRenameModal();
    });
  }

  function initGlobalDismiss() {
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.notif-wrap')) toggleNotifPanel(false);
      if (!e.target.closest('.filter-wrap')) {
        filterPanel.classList.remove('open');
        filterBtn.setAttribute('aria-expanded', 'false');
      }
      if (!e.target.closest('.mood-selector-wrap')) {
        moodPanel.classList.remove('open');
        moodTrigger.classList.remove('open');
      }
      if (!e.target.closest('.jc-menu-btn') && !e.target.closest('.jc-dropdown')) {
        openDropdownId = null;
        $$('.jc-dropdown').forEach(d => d.classList.remove('open'));
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        toggleNotifPanel(false);
        filterPanel.classList.remove('open');
        moodPanel.classList.remove('open');
        moodTrigger.classList.remove('open');
      }
      // Ctrl/Cmd + S to save
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        persistCurrentEntry({ silent: false });
      }
    });
  }

  /* ---------------------------------------------------------
     LIVE DATE
  --------------------------------------------------------- */
  function startLiveDate() {
    function tick() {
      const now = new Date();
      liveDateEl.textContent = formatLongDate(now);
      editorDateSub.textContent = formatShortDate(now);
    }
    tick();
    setInterval(tick, 60 * 1000);
  }

  /* ---------------------------------------------------------
     INIT
  --------------------------------------------------------- */
  function init() {
    seedIfEmpty();
    seedNotificationsIfEmpty();

    startLiveDate();
    renderSkeleton();

    initEditorEvents();
    initMoodChips();
    initMoodTrigger();
    initSearchAndFilters();
    initJournalListDelegation();
    initNotifications();
    initRenameModal();
    initGlobalDismiss();
    initAiCoach();

    setTimeout(() => {
      loadTodaysEntry();
      renderJournalList();
      renderStatistics();
      renderNotifications();
    }, 500); // brief loading-skeleton moment for polish
    
    syncJournalToCentralStore();
  }

  /* ---------------------------------------------------------
     AI COACH
  --------------------------------------------------------- */
  function initAiCoach() {
    const launcher = document.getElementById("aiCoachLauncher");
    const overlay = document.getElementById("coachOverlay");
    const closeBtn = document.getElementById("coachCloseBtn");
    const clearBtn = document.getElementById("coachClearBtn");
    const form = document.getElementById("coachForm");
    const input = document.getElementById("coachInput");
    const suggestions = document.getElementById("coachSuggestions");
    const msgContainer = document.getElementById("coachMessages");

    if (!launcher) return;

    launcher.addEventListener("click", () => {
      overlay.classList.remove("hidden");
    });

    closeBtn.addEventListener("click", () => {
      overlay.classList.add("hidden");
    });

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        overlay.classList.add("hidden");
      }
    });

    clearBtn.addEventListener("click", () => {
      msgContainer.innerHTML = `
        <div class="msg-row bot">
          <div class="msg-avatar">🤖</div>
          <div class="msg-bubble">Welcome to your private journaling space. What is on your mind today? I can help with prompts, reflections, and mood insights.</div>
        </div>
      `;
    });

    async function getLiveReply(text) {
      showTyping();
      try {
        const { aiService } = await import('./services/ai.js');
        const res = await aiService.chat('journal', text);
        hideTyping();
        addMessage('bot', res.reply || res.response || "No reply from Journal AI.");
      } catch (err) {
        console.error(err);
        hideTyping();
        const msg = err && (err.message || err.detail) || "";
        if (msg.includes("429") || msg.includes("rate limit") || msg.includes("quota")) {
          addMessage('bot', "AI rate limit reached. The service is temporarily busy — please try again in a few moments.");
        } else {
          addMessage('bot', "Could not connect to Journal AI Coach. Please try again shortly.");
        }
      }
    }

    function showTyping() {
      const typing = document.createElement("div");
      typing.className = "msg-row bot typing-indicator-row";
      typing.innerHTML = `
        <div class="msg-avatar">🤖</div>
        <div class="msg-bubble">
          <span class="typing-indicator-dot"></span>
          <span class="typing-indicator-dot"></span>
          <span class="typing-indicator-dot"></span>
        </div>
      `;
      msgContainer.appendChild(typing);
      msgContainer.scrollTop = msgContainer.scrollHeight;
    }

    function hideTyping() {
      const row = document.querySelector(".typing-indicator-row");
      if (row) row.remove();
    }

    function addMessage(role, text) {
      const row = document.createElement("div");
      row.className = "msg-row " + (role === "user" ? "user" : "bot");
      const avatar = role === "user" ? '<i class="bi bi-person-fill"></i>' : '🤖';
      row.innerHTML = `
        <div class="msg-avatar">${avatar}</div>
        <div class="msg-bubble">${text}</div>
      `;
      msgContainer.appendChild(row);
      msgContainer.scrollTop = msgContainer.scrollHeight;
    }

    suggestions.addEventListener("click", (e) => {
      const chip = e.target.closest(".suggestion-chip");
      if (!chip) return;
      const action = chip.dataset.action;
      const text = chip.textContent.trim();
      addMessage('user', text);

      let prompt = text;
      if (action === 'prompt') prompt = "Give me a deep self-reflection journal prompt.";
      else if (action === 'mood') prompt = "I want to analyze my mood. Ask me some reflective questions to check in.";
      else if (action === 'motivate') prompt = "Give me some daily motivation for self-improvement.";

      getLiveReply(prompt);
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      addMessage('user', text);
      input.value = "";
      getLiveReply(text);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
