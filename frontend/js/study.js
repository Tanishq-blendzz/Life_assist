/* =========================================================
   LifeAssist AI — Consolidated global, dashboard, and study-hub logic
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  /* =========================================================
     1. GLOBAL: Dark Mode Toggle & Persistence
     ========================================================= */
  const darkModeBtn = document.getElementById('darkModeBtn');
  const LS_DARK_MODE = 'lifeassist-dark-mode';

  // Apply dark mode on load
  const isDarkMode = localStorage.getItem(LS_DARK_MODE) === 'true';
  if (isDarkMode) {
    document.body.classList.add('dark-mode');
    updateDarkModeIcon(true);
  } else {
    document.body.classList.remove('dark-mode');
    updateDarkModeIcon(false);
  }

  if (darkModeBtn) {
    darkModeBtn.addEventListener('click', () => {
      const active = document.body.classList.toggle('dark-mode');
      localStorage.setItem(LS_DARK_MODE, active ? 'true' : 'false');
      updateDarkModeIcon(active);
      
      // Dispatch a global event for page-specific scripts to react (e.g., redraw charts)
      const event = new CustomEvent('themechange', { detail: { isDark: active } });
      document.dispatchEvent(event);
    });
  }

  function updateDarkModeIcon(isDark) {
    if (!darkModeBtn) return;
    const icon = darkModeBtn.querySelector('i');
    if (icon) {
      if (isDark) {
        icon.className = 'bi bi-sun';
      } else {
        icon.className = 'bi bi-moon-stars';
      }
    }
  }

  /* =========================================================
     2. GLOBAL: Mobile Sidebar Hamburger Menu
     ========================================================= */
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const sidebarClose = document.getElementById('sidebarClose');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const sidebar = document.getElementById('sidebar');

  if (hamburgerBtn && sidebar && sidebarOverlay) {
    hamburgerBtn.addEventListener('click', () => {
      sidebar.classList.add('show');
      sidebarOverlay.classList.add('show');
    });
  }

  if (sidebarClose && sidebar && sidebarOverlay) {
    sidebarClose.addEventListener('click', () => {
      sidebar.classList.remove('show');
      sidebarOverlay.classList.remove('show');
    });
  }

  if (sidebarOverlay && sidebar) {
    sidebarOverlay.addEventListener('click', () => {
      sidebar.classList.remove('show');
      sidebarOverlay.classList.remove('show');
    });
  }

  /* =========================================================
     3. GLOBAL: Notification Dropdown Toggle
     ========================================================= */
  const notifBtn = document.getElementById('notifBtn');
  const notifDropdown = document.getElementById('notifDropdown');

  if (notifBtn && notifDropdown) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDropdown.classList.toggle('show');
    });

    document.addEventListener('click', (e) => {
      if (!notifDropdown.contains(e.target) && e.target !== notifBtn && !notifBtn.contains(e.target)) {
        notifDropdown.classList.remove('show');
      }
    });
  }

  /* =========================================================
     4. GLOBAL: Toast Helper
     ========================================================= */
  function showToast(title, message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    
    const toastEl = document.createElement('div');
    toastEl.className = 'toast align-items-center border-0';
    toastEl.setAttribute('role', 'alert');
    toastEl.style.background = 'var(--purple)';
    toastEl.style.color = '#fff';
    toastEl.style.borderRadius = '12px';
    toastEl.style.boxShadow = 'var(--shadow-lg)';
    
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">
          <strong>${title}:</strong> ${message}
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    `;
    
    container.appendChild(toastEl);
    const bsToast = new bootstrap.Toast(toastEl, { delay: 2800 });
    bsToast.show();
    
    toastEl.addEventListener('hidden.bs.toast', () => {
      toastEl.remove();
    });
  }
  window.showToast = showToast;

  /* =========================================================
     5. GLOBAL: Date Update on Topbar
     ========================================================= */
  const currentDateEl = document.getElementById('currentDate');
  if (currentDateEl) {
    const options = { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' };
    const todayStr = new Date().toLocaleDateString('en-US', options);
    currentDateEl.textContent = todayStr;
  }

  /* =========================================================
     6. GLOBAL: Sidebar Logout Action
     ========================================================= */
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      showToast('Logout', 'You have been logged out successfully.');
    });
  }


  /* =========================================================
     =========================================================
     DASHBOARD PAGE SPECIFIC CODE (index.html)
     =========================================================
     ========================================================= */
  const weeklyChartCanvas = document.getElementById('weeklyChart');

  if (weeklyChartCanvas) {
    
    /* Stats Counter Animation */
    const counters = document.querySelectorAll('.counter');
    if (counters.length > 0) {
      counters.forEach(counter => {
        const target = parseFloat(counter.getAttribute('data-target')) || 0;
        const decimals = parseInt(counter.getAttribute('data-decimals')) || 0;
        const duration = 1200; // ms
        let startTime = null;

        function animate(timestamp) {
          if (!startTime) startTime = timestamp;
          const progress = Math.min((timestamp - startTime) / duration, 1);
          const currentVal = progress * target;
          counter.textContent = currentVal.toFixed(decimals);
          if (progress < 1) {
            requestAnimationFrame(animate);
          } else {
            counter.textContent = target.toFixed(decimals);
          }
        }
        requestAnimationFrame(animate);
      });
    }

    /* Animate statistics progress bars */
    const progressFills = document.querySelectorAll('.stats-grid .progress-fill');
    if (progressFills.length > 0) {
      setTimeout(() => {
        progressFills.forEach(fill => {
          const progress = fill.getAttribute('data-progress') || 0;
          fill.style.width = progress + '%';
        });
      }, 100);
    }

    /* Interactive Tasks List */
    const taskList = document.getElementById('taskList');
    if (taskList) {
      taskList.addEventListener('click', (e) => {
        const btn = e.target.closest('.task-status-btn');
        if (!btn) return;

        const li = btn.closest('.task-item');
        if (!li) return;

        const isDone = li.getAttribute('data-done') === 'true';
        const newDone = !isDone;
        
        li.setAttribute('data-done', newDone ? 'true' : 'false');
        
        const icon = btn.querySelector('i');
        if (icon) {
          icon.className = newDone ? 'bi bi-check-circle-fill' : 'bi-circle';
        }

        const taskTitle = li.querySelector('.task-title')?.textContent || 'Task';
        if (newDone) {
          showToast('Task Done', `"${taskTitle}" marked as complete! 🎉`);
        } else {
          showToast('Task Updated', `"${taskTitle}" marked as incomplete.`);
        }
      });
    }

    /* Weekly Progress Chart */
    const weekSelect = document.getElementById('weekSelect');

    if (typeof Chart !== 'undefined') {
      const chartDatasets = {
        'This Week': {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          study: [4.5, 6.0, 5.5, 7.0, 4.5, 8.0, 6.5],
          workout: [1.0, 1.2, 0.0, 1.5, 1.2, 0.0, 1.0],
          protein: [130, 140, 120, 150, 135, 110, 130]
        },
        'Last Week': {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          study: [5.0, 5.5, 6.0, 4.5, 5.0, 7.5, 5.5],
          workout: [1.2, 1.0, 1.5, 0.0, 1.2, 1.5, 0.0],
          protein: [140, 130, 150, 120, 140, 130, 110]
        },
        'Last 30 Days': {
          labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
          study: [35, 42, 38, 45],
          workout: [6.5, 8.0, 7.5, 9.0],
          protein: [920, 1020, 980, 1050]
        }
      };

      let dashboardChart = null;

      function buildDashboardChart(datasetKey) {
        const data = chartDatasets[datasetKey];
        const isDark = document.body.classList.contains('dark-mode');
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)';
        const tickColor = isDark ? '#9CA3AF' : '#6B7280';
        
        if (dashboardChart) {
          dashboardChart.destroy();
        }

        dashboardChart = new Chart(weeklyChartCanvas, {
          type: 'line',
          data: {
            labels: data.labels,
            datasets: [
              {
                label: 'Study (hrs)',
                data: data.study,
                borderColor: '#6C5CE7',
                backgroundColor: 'rgba(108, 92, 231, 0.06)',
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#6C5CE7',
                borderWidth: 2.5,
                yAxisID: 'y'
              },
              {
                label: 'Workout (hrs)',
                data: data.workout,
                borderColor: '#22C55E',
                backgroundColor: 'rgba(34, 197, 94, 0.06)',
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#22C55E',
                borderWidth: 2.5,
                yAxisID: 'y'
              },
              {
                label: 'Protein (g)',
                data: data.protein,
                borderColor: '#F97316',
                backgroundColor: 'rgba(249, 115, 22, 0.04)',
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#F97316',
                borderWidth: 2.5,
                yAxisID: 'y1'
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
              duration: 800,
              easing: 'easeOutQuart'
            },
            interaction: {
              mode: 'index',
              intersect: false
            },
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: isDark ? '#181B24' : '#16181D',
                titleColor: '#FFF',
                bodyColor: '#CCC',
                padding: 10,
                cornerRadius: 10,
                boxPadding: 5
              }
            },
            scales: {
              x: {
                grid: { display: false },
                ticks: {
                  color: tickColor,
                  font: { family: 'Inter', size: 11 }
                }
              },
              y: {
                type: 'linear',
                display: true,
                position: 'left',
                grid: { color: gridColor },
                ticks: {
                  color: tickColor,
                  font: { family: 'Inter', size: 11 }
                },
                title: {
                  display: true,
                  text: 'Hours',
                  color: tickColor,
                  font: { family: 'Inter', size: 10, weight: 'bold' }
                }
              },
              y1: {
                type: 'linear',
                display: true,
                position: 'right',
                grid: { drawOnChartArea: false },
                ticks: {
                  color: tickColor,
                  font: { family: 'Inter', size: 11 }
                },
                title: {
                  display: true,
                  text: 'Protein (g)',
                  color: tickColor,
                  font: { family: 'Inter', size: 10, weight: 'bold' }
                }
              }
            }
          }
        });
      }

      // Build default
      buildDashboardChart('This Week');

      // Dropdown change listener
      if (weekSelect) {
        weekSelect.addEventListener('change', (e) => {
          buildDashboardChart(e.target.value);
        });
      }

      // Listen for dark mode toggle to redraw chart with correct colors
      document.addEventListener('themechange', () => {
        const selectedDataset = weekSelect ? weekSelect.value : 'This Week';
        buildDashboardChart(selectedDataset);
      });
    }

    /* Workout Log Interactions */
    const logWorkoutBtn = document.getElementById('logWorkoutBtn');
    if (logWorkoutBtn) {
      logWorkoutBtn.addEventListener('click', () => {
        const exercise = prompt('Enter exercise name:', 'Bench Press');
        if (!exercise) return;
        
        const details = prompt('Enter details (e.g. 50 kg × 10 reps × 3 sets):', '50 kg × 10 reps × 3 sets');
        if (!details) return;

        const workoutList = document.querySelector('.workout-list');
        if (workoutList) {
          const li = document.createElement('li');
          li.className = 'workout-item';
          li.style.animation = 'fadeUp 0.4s ease both';
          
          const images = [
            'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=100&h=100&fit=crop',
            'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=100&h=100&fit=crop',
            'https://images.unsplash.com/photo-1598971639058-fab3c3109a00?w=100&h=100&fit=crop'
          ];
          const randomImg = images[Math.floor(Math.random() * images.length)];

          li.innerHTML = `
            <div class="workout-thumb" style="background-image:url('${randomImg}')"></div>
            <div class="workout-info">
              <div class="workout-name">${exercise}</div>
              <div class="workout-meta">${details}</div>
            </div>
            <div class="workout-delta">
              <span class="delta-value text-green">+1 set</span>
              <span class="delta-label">just logged</span>
            </div>
          `;
          
          if (workoutList.children.length >= 3) {
            workoutList.removeChild(workoutList.lastElementChild);
          }
          workoutList.insertBefore(li, workoutList.firstChild);
          showToast('Workout Logged', `"${exercise}" has been logged successfully!`);
        }
      });
    }

    /* Journal Logging & AI Summary */
    const writeJournalBtn = document.getElementById('writeJournalBtn');
    const aiSummaryBtn = document.getElementById('aiSummaryBtn');
    const journalPreview = document.getElementById('journalPreview');

    const LS_JOURNAL = 'lifeassist-journal-preview';
    const savedJournal = localStorage.getItem(LS_JOURNAL);
    if (savedJournal && journalPreview) {
      journalPreview.textContent = savedJournal;
    }

    if (writeJournalBtn && journalPreview) {
      writeJournalBtn.addEventListener('click', () => {
        const currentText = journalPreview.textContent.trim();
        const entry = prompt('Write today\'s journal entry:', currentText);
        if (entry !== null && entry.trim() !== '') {
          journalPreview.textContent = entry.trim();
          localStorage.setItem(LS_JOURNAL, entry.trim());
          showToast('Journal Updated', 'Your journal entry has been saved.');
        }
      });
    }

    if (aiSummaryBtn) {
      aiSummaryBtn.addEventListener('click', () => {
        showToast('AI Coach', 'Analyzing your journal entry to generate summary sentiments...');
        setTimeout(() => {
          showToast('AI Summary Sentiment', 'Overall mood: Productive and focus-oriented. Recommended focus: DBMS SQL concepts.');
        }, 1500);
      });
    }

    /* Set Goals Banner Action on Dashboard */
    const setGoalsBtn = document.getElementById('setGoalsBtn');
    if (setGoalsBtn) {
      setGoalsBtn.addEventListener('click', () => {
        const newStudyGoal = prompt('Enter your target daily study hours:', '6');
        if (newStudyGoal) {
          const val = parseFloat(newStudyGoal);
          if (!isNaN(val) && val > 0) {
            showToast('Goals Updated', `Daily study target set to ${val} hours! Keep it up!`);
            const studyGoalText = document.querySelector('.stat-card:first-child .stat-goal');
            if (studyGoalText) {
              studyGoalText.textContent = `/ ${val} hrs goal`;
            }
          } else {
            showToast('Invalid Input', 'Please enter a valid positive number.');
          }
        }
      });
    }

    /* AI Coach Selection Actions */
    const coachCards = document.querySelectorAll('.coach-card');
    if (coachCards.length > 0) {
      coachCards.forEach(card => {
        card.addEventListener('click', () => {
          const coach = card.getAttribute('data-coach');
          showToast('AI Coach', `Connecting to the ${coach.charAt(0).toUpperCase() + coach.slice(1)} Coach...`);
          setTimeout(() => {
            window.location.href = 'study-hub.html?coach=' + coach;
          }, 800);
        });
      });
    }

    const startChatBtn = document.getElementById('startChatBtn');
    if (startChatBtn) {
      startChatBtn.addEventListener('click', () => {
        showToast('AI Coach', 'Connecting to main study AI coach dashboard...');
        setTimeout(() => {
          window.location.href = 'study-hub.html';
        }, 800);
      });
    }

    const viewRecipeBtn = document.getElementById('viewRecipeBtn');
    if (viewRecipeBtn) {
      viewRecipeBtn.addEventListener('click', () => {
        window.location.href = 'nutrition.html';
      });
    }
  }


  /* =========================================================
     =========================================================
     STUDY HUB PAGE SPECIFIC CODE (study-hub.html)
     =========================================================
     ========================================================= */
  const subjectsRow = document.getElementById('subjectsRow');

  if (subjectsRow) {

    /* Storage helpers */
    const LS = {
      subjects: 'lifeassist-subjects',
      chapters: 'lifeassist-chapters',
      notes: 'lifeassist-notes',
      flashcards: 'lifeassist-flashcards',
      resources: 'lifeassist-resources',
      tasks: 'lifeassist-study-tasks',
      sessions: 'lifeassist-study-sessions',
      focusSessions: 'lifeassist-focus-sessions'
    };

    function load(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch { return fallback; }
    }
    function syncStudyToCentralStore() {
      if (typeof window.StateManager !== 'undefined') {
        try {
          const subjects = load(LS.subjects, defaultSubjects);
          const focusMins = subjects.reduce((sum, s) => sum + (s.completedHours || 0) * 60, 0);
          const recentSubject = subjects.length > 0 ? subjects[subjects.length - 1].name : 'None';
          window.StateManager.updateToday('study', {
            focusMinutes: focusMins,
            sessionsCount: subjects.length,
            recentSubject: recentSubject
          });
        } catch(e) {}
      }
    }
    function save(key, value) {
      localStorage.setItem(key, JSON.stringify(value));
      syncStudyToCentralStore();
    }
    function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

    /* Clean default data (starting at empty arrays to satisfy 0 start metrics) */
    const defaultSubjects = [];
    const defaultChapters = [];
    const defaultFlashcards = [];
    const defaultTasks = [];

    // Ensure database keys exist
    if (localStorage.getItem(LS.subjects) === null) save(LS.subjects, defaultSubjects);
    if (localStorage.getItem(LS.chapters) === null) save(LS.chapters, defaultChapters);
    if (localStorage.getItem(LS.flashcards) === null) save(LS.flashcards, defaultFlashcards);
    if (localStorage.getItem(LS.tasks) === null) save(LS.tasks, defaultTasks);
    if (localStorage.getItem(LS.notes) === null) save(LS.notes, []);
    if (localStorage.getItem(LS.resources) === null) save(LS.resources, []);

    let subjects = load(LS.subjects, defaultSubjects);
    let chapters = load(LS.chapters, defaultChapters);
    let flashcards = load(LS.flashcards, defaultFlashcards);
    let notes = load(LS.notes, []);
    let resources = load(LS.resources, []);
    let tasks = load(LS.tasks, defaultTasks);

    let selectedSubjectId = subjects[0]?.id || null;

    /* Confirm delete modal (generic) */
    const confirmDeleteModalEl = document.getElementById('confirmDeleteModal');
    const confirmDeleteModal = new bootstrap.Modal(confirmDeleteModalEl);
    const confirmDeleteMessage = document.getElementById('confirmDeleteMessage');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    let pendingDeleteAction = null;

    function askConfirmDelete(message, action) {
      confirmDeleteMessage.textContent = message;
      pendingDeleteAction = action;
      confirmDeleteModal.show();
    }
    confirmDeleteBtn.addEventListener('click', () => {
      if (pendingDeleteAction) pendingDeleteAction();
      pendingDeleteAction = null;
      confirmDeleteModal.hide();
    });

    /* =========================================================
       DYNAMIC DASHBOARD STATISTICS CALCULATOR
       ========================================================= */
    function updateDashboardStats() {
      // 1. Current Study Hours: Sum of completedHours across subjects
      const studyHours = subjects.reduce((sum, s) => sum + (s.completedHours || 0), 0);
      const studyHoursEl = document.getElementById('statStudyHours');
      if (studyHoursEl) {
        studyHoursEl.textContent = studyHours.toFixed(1) + ' hrs';
      }

      // 2. Active Assignments: Number of incomplete/locked chapters
      const activeAssigns = chapters.filter(c => c.status !== 'completed').length;
      const activeAssignsEl = document.getElementById('statActiveAssignments');
      if (activeAssignsEl) {
        activeAssignsEl.textContent = activeAssigns;
      }

      // 3. Completed Tasks: Today's study plan tasks completed count
      const completedTasksCount = tasks.filter(t => t.done).length;
      const completedTasksEl = document.getElementById('statCompletedTasks');
      if (completedTasksEl) {
        completedTasksEl.textContent = completedTasksCount;
      }

      // 4. Progress: Overall percentage of completed chapters
      const totalCh = chapters.length;
      const completedCh = chapters.filter(c => c.status === 'completed').length;
      const progressPercent = totalCh > 0 ? Math.round((completedCh / totalCh) * 100) : 0;
      const progressEl = document.getElementById('statProgress');
      if (progressEl) {
        progressEl.textContent = progressPercent + '%';
      }
    }

    /* =========================================================
       SUBJECT CARDS
       ========================================================= */
    const subjectsScrollBtn = document.getElementById('subjectsScrollBtn');

    const colorMap = {
      purple: { text: 'text-purple', bg: 'bg-purple-soft', bar: 'bg-purple' },
      orange: { text: 'text-orange', bg: 'bg-orange-soft', bar: 'bg-orange' },
      blue: { text: 'text-blue', bg: 'bg-blue-soft', bar: 'bg-blue' },
      green: { text: 'text-green', bg: 'bg-green-soft', bar: 'bg-green' }
    };

    function subjectPercent(s) {
      const subjectChapters = chapters.filter(c => c.subjectId === s.id);
      if (!subjectChapters.length) return s.totalChapters > 0 ? Math.round((s.completedChapters / s.totalChapters) * 100) : 0;
      const comp = subjectChapters.filter(c => c.status === 'completed').length;
      return Math.round((comp / subjectChapters.length) * 100);
    }

    function renderSubjects() {
      subjectsRow.innerHTML = '';
      
      if (subjects.length === 0) {
        subjectsRow.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon"><i class="bi bi-book-half"></i></div>
            <div class="empty-state-title">No Subjects Yet</div>
            <div class="empty-state-desc">Start your study journey by adding your first subject.</div>
          </div>
        `;
        populateSessionSubjectSelect();
        populateFlashcardSubjectSelect();
        updateDashboardStats();
        return;
      }

      subjects.forEach(s => {
        const c = colorMap[s.color] || colorMap.purple;
        const percent = subjectPercent(s);
        
        // Sync counts
        const subjectChapters = chapters.filter(ch => ch.subjectId === s.id);
        if (subjectChapters.length > 0) {
          s.totalChapters = subjectChapters.length;
          s.completedChapters = subjectChapters.filter(ch => ch.status === 'completed').length;
        }

        const card = document.createElement('div');
        card.className = 'subject-card' + (s.id === selectedSubjectId ? ' selected' : '');
        card.dataset.id = s.id;
        card.innerHTML = `
          <div class="subject-card-top">
            <div class="subject-icon-circle ${c.bg}"><i class="bi ${s.icon} ${c.text}"></i></div>
            <button class="subject-menu-btn" data-menu-id="${s.id}"><i class="bi bi-three-dots"></i></button>
          </div>
          <div class="subject-name">${s.name}</div>
          <div class="subject-percent ${c.text}">${percent}%</div>
          <div class="progress-track"><div class="progress-fill ${c.bar}" data-progress="${percent}" style="width:0%"></div></div>
          <div class="subject-meta-row">
            <span class="subject-chapters-count">${s.completedChapters} / ${s.totalChapters} Chapters</span>
            <span class="subject-status ${s.statusClass || c.text}">${s.status}</span>
          </div>
          <div class="subject-card-menu" id="menu-${s.id}">
            <button data-action="edit"><i class="bi bi-pencil"></i> Edit Subject</button>
            <button data-action="archive"><i class="bi bi-archive"></i> Archive Subject</button>
            <button data-action="delete" class="danger"><i class="bi bi-trash"></i> Delete Subject</button>
          </div>
        `;
        subjectsRow.appendChild(card);
      });

      requestAnimationFrame(() => {
        subjectsRow.querySelectorAll('.progress-fill').forEach(bar => {
          const val = bar.dataset.progress;
          setTimeout(() => { bar.style.width = val + '%'; }, 100);
        });
      });

      populateSessionSubjectSelect();
      populateFlashcardSubjectSelect();
      updateDashboardStats();
    }

    subjectsRow.addEventListener('click', (e) => {
      const menuBtn = e.target.closest('.subject-menu-btn');
      if (menuBtn) {
        e.stopPropagation();
        const id = menuBtn.dataset.menuId;
        document.querySelectorAll('.subject-card-menu').forEach(m => {
          if (m.id !== 'menu-' + id) m.classList.remove('show');
        });
        document.getElementById('menu-' + id).classList.toggle('show');
        return;
      }
      const menuAction = e.target.closest('.subject-card-menu button');
      if (menuAction) {
        e.stopPropagation();
        const menu = menuAction.closest('.subject-card-menu');
        const id = menu.id.replace('menu-', '');
        const action = menuAction.dataset.action;
        handleSubjectMenuAction(id, action);
        menu.classList.remove('show');
        return;
      }
      const card = e.target.closest('.subject-card');
      if (card) {
        selectedSubjectId = card.dataset.id;
        document.querySelectorAll('.subject-card').forEach(c => c.classList.toggle('selected', c.dataset.id === selectedSubjectId));
        onSubjectSelected();
      }
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.subject-card-menu') && !e.target.closest('.subject-menu-btn')) {
        document.querySelectorAll('.subject-card-menu').forEach(m => m.classList.remove('show'));
      }
    });

    if (subjectsScrollBtn) {
      subjectsScrollBtn.addEventListener('click', () => {
        subjectsRow.scrollBy({ left: 240, behavior: 'smooth' });
      });
    }

    let editingSubjectId = null;

    function handleSubjectMenuAction(id, action) {
      const subject = subjects.find(s => s.id === id);
      if (!subject) return;

      const modalEl = document.getElementById('addSubjectModal');
      const modalTitle = modalEl.querySelector('.modal-title');

      if (action === 'edit') {
        editingSubjectId = id;
        if (modalTitle) {
          modalTitle.innerHTML = '<i class="bi bi-pencil-square text-purple"></i> Edit Subject';
        }
        document.getElementById('subjectNameInput').value = subject.name;
        document.getElementById('subjectIconInput').value = subject.icon;
        document.getElementById('subjectColorInput').value = subject.color;
        document.getElementById('subjectTotalChaptersInput').value = subject.totalChapters;
        document.getElementById('subjectCompletedChaptersInput').value = subject.completedChapters;
        document.getElementById('subjectTargetHoursInput').value = subject.targetHours;
        document.getElementById('subjectExamDateInput').value = subject.examDate || '';
        new bootstrap.Modal(modalEl).show();
      } else if (action === 'archive') {
        subjects = subjects.filter(s => s.id !== id);
        save(LS.subjects, subjects);
        if (selectedSubjectId === id) selectedSubjectId = subjects[0]?.id || null;
        renderSubjects();
        onSubjectSelected();
        showToast('Subject', `${subject.name} archived.`);
      } else if (action === 'delete') {
        askConfirmDelete(`Delete "${subject.name}" and all its chapters, notes, and flashcards?`, () => {
          subjects = subjects.filter(s => s.id !== id);
          chapters = chapters.filter(c => c.subjectId !== id);
          flashcards = flashcards.filter(f => f.subjectId !== id);
          notes = notes.filter(n => n.subjectId !== id);
          save(LS.subjects, subjects); 
          save(LS.chapters, chapters); 
          save(LS.flashcards, flashcards); 
          save(LS.notes, notes);
          if (selectedSubjectId === id) selectedSubjectId = subjects[0]?.id || null;
          renderSubjects();
          onSubjectSelected();
          showToast('Subject', `${subject.name} deleted.`);
        });
      }
    }

    /* Add / Edit Subject Modal Reset Listener */
    const addSubjectModalEl = document.getElementById('addSubjectModal');
    addSubjectModalEl.addEventListener('hidden.bs.modal', () => {
      editingSubjectId = null;
      document.getElementById('addSubjectForm').reset();
      const modalTitle = addSubjectModalEl.querySelector('.modal-title');
      if (modalTitle) {
        modalTitle.innerHTML = '<i class="bi bi-plus-circle text-purple"></i> Add Subject';
      }
    });

    document.getElementById('saveSubjectBtn').addEventListener('click', () => {
      const name = document.getElementById('subjectNameInput').value.trim();
      if (!name) { showToast('Add Subject', 'Please enter a subject name.'); return; }

      // Prevent duplicate subject names
      const duplicate = subjects.some(s => s.name.toLowerCase() === name.toLowerCase() && s.id !== editingSubjectId);
      if (duplicate) {
        showToast('Duplicate Name', `Subject "${name}" already exists.`);
        return;
      }

      const icon = document.getElementById('subjectIconInput').value;
      const color = document.getElementById('subjectColorInput').value;
      const totalChapters = parseInt(document.getElementById('subjectTotalChaptersInput').value, 10) || 1;
      const completedChapters = Math.min(parseInt(document.getElementById('subjectCompletedChaptersInput').value, 10) || 0, totalChapters);
      const targetHours = parseFloat(document.getElementById('subjectTargetHoursInput').value) || 1;
      const examDate = document.getElementById('subjectExamDateInput').value;

      const percent = Math.round((completedChapters / totalChapters) * 100);
      let status = `Next: Chapter ${completedChapters + 1}`;
      let statusClass = colorMap[color]?.text || 'text-purple';
      if (percent >= 100) { status = 'Completed 🎉'; statusClass = 'text-green'; }
      else if (examDate) { status = `Exam: ${new Date(examDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`; statusClass = 'text-danger'; }
      else if (percent >= 85) { status = 'Excellent! 🎉'; statusClass = 'text-green'; }

      if (editingSubjectId) {
        const subject = subjects.find(s => s.id === editingSubjectId);
        Object.assign(subject, { name, icon, color, totalChapters, completedChapters, targetHours, examDate, status, statusClass });
        save(LS.subjects, subjects);
        showToast('Subject', `${name} updated.`);
      } else {
        const newSubject = {
          id: uid(), name, icon, color, totalChapters, completedChapters, targetHours,
          completedHours: 0, examDate, status, statusClass
        };
        subjects.push(newSubject);
        selectedSubjectId = newSubject.id;
        save(LS.subjects, subjects);
        showToast('Subject', `${name} added.`);
      }

      renderSubjects();
      onSubjectSelected();
      bootstrap.Modal.getInstance(addSubjectModalEl).hide();
    });

    /* =========================================================
       CHAPTERS TAB
       ========================================================= */
    const chapterList = document.getElementById('chapterList');
    const chaptersSubjectName = document.getElementById('chaptersSubjectName');

    function renderChapters() {
      const subject = subjects.find(s => s.id === selectedSubjectId);
      chaptersSubjectName.textContent = subject ? subject.name : '—';
      const subjectChapters = chapters.filter(c => c.subjectId === selectedSubjectId);
      chapterList.innerHTML = '';

      if (!subject || !subjectChapters.length) {
        chapterList.innerHTML = `<li class="chapter-item"><span class="chapter-status-text">No chapters yet. Click "Add Chapter" to get started.</span></li>`;
        updateDashboardStats();
        return;
      }

      subjectChapters.forEach(ch => {
        const li = document.createElement('li');
        li.className = 'chapter-item' + (ch.status === 'in-progress' ? ' in-progress' : '') + (ch.status === 'locked' ? ' locked' : '');
        li.dataset.id = ch.id;
        const icon = ch.status === 'completed' ? 'bi-check-circle-fill completed' : ch.status === 'in-progress' ? 'bi-play-circle-fill in-progress-icon' : 'bi-lock-fill locked';
        li.innerHTML = `
          <i class="bi ${icon} chapter-status-icon"></i>
          <span class="chapter-name">${ch.name}</span>
          <div class="chapter-progress-track"><div class="chapter-progress-fill" data-progress="${ch.progress}" style="width:0%"></div></div>
          <span class="chapter-percent">${ch.progress}%</span>
          <span class="chapter-status-text ${ch.status === 'in-progress' ? 'progress-text' : ''}">${ch.statusText}</span>
          <div class="dropdown">
            <button class="chapter-menu-btn" data-bs-toggle="dropdown"><i class="bi bi-three-dots-vertical"></i></button>
            <ul class="dropdown-menu dropdown-menu-end">
              <li><button class="dropdown-item" data-ch-action="complete"><i class="bi bi-check-lg"></i> Mark Complete</button></li>
              <li><button class="dropdown-item" data-ch-action="edit"><i class="bi bi-pencil"></i> Edit Chapter</button></li>
              <li><button class="dropdown-item text-danger" data-ch-action="delete"><i class="bi bi-trash"></i> Delete Chapter</button></li>
            </ul>
          </div>
        `;
        chapterList.appendChild(li);
      });

      requestAnimationFrame(() => {
        chapterList.querySelectorAll('.chapter-progress-fill').forEach(bar => {
          const val = bar.dataset.progress;
          setTimeout(() => { bar.style.width = val + '%'; }, 100);
        });
      });

      updateDashboardStats();
    }

    chapterList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ch-action]');
      if (!btn) return;
      const li = btn.closest('.chapter-item');
      const id = li.dataset.id;
      const chapter = chapters.find(c => c.id === id);
      const action = btn.dataset.chAction;

      if (action === 'complete') {
        chapter.status = 'completed'; 
        chapter.progress = 100;
        chapter.statusText = 'Completed on ' + new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
        
        const subject = subjects.find(s => s.id === chapter.subjectId);
        if (subject) {
          const subjectChapters = chapters.filter(c => c.subjectId === subject.id);
          subject.completedChapters = subjectChapters.filter(c => c.status === 'completed').length;
          subject.status = `Next: Chapter ${subject.completedChapters + 1}`;
          if (subject.completedChapters >= subject.totalChapters) {
            subject.status = 'Completed 🎉';
            subject.statusClass = 'text-green';
          }
          save(LS.subjects, subjects);
          renderSubjects();
        }
        save(LS.chapters, chapters);
        renderChapters();
        showToast('Chapter', `${chapter.name} marked complete!`);
      } else if (action === 'edit') {
        editingChapterId = id;
        document.getElementById('chapterModalTitle').textContent = 'Edit Chapter';
        document.getElementById('chapterNameInput').value = chapter.name;
        document.getElementById('chapterDifficultyInput').value = chapter.difficulty;
        document.getElementById('chapterTimeInput').value = chapter.estTime;
        document.getElementById('chapterNotesInput').value = chapter.notes || '';
        new bootstrap.Modal(document.getElementById('addChapterModal')).show();
      } else if (action === 'delete') {
        askConfirmDelete(`Delete "${chapter.name}"?`, () => {
          chapters = chapters.filter(c => c.id !== id);
          save(LS.chapters, chapters);

          const subject = subjects.find(s => s.id === chapter.subjectId);
          if (subject) {
            const subjectChapters = chapters.filter(c => c.subjectId === subject.id);
            subject.totalChapters = subjectChapters.length;
            subject.completedChapters = subjectChapters.filter(c => c.status === 'completed').length;
            
            const percent = subject.totalChapters > 0 ? Math.round((subject.completedChapters / subject.totalChapters) * 100) : 0;
            if (percent >= 100) {
              subject.status = 'Completed 🎉';
              subject.statusClass = 'text-green';
            } else {
              subject.status = `Next: Chapter ${subject.completedChapters + 1}`;
              subject.statusClass = 'text-purple';
            }
            save(LS.subjects, subjects);
            renderSubjects();
          }

          renderChapters();
          showToast('Chapter', 'Chapter deleted.');
        });
      }
    });

    let editingChapterId = null;
    document.getElementById('addChapterBtn').addEventListener('click', () => {
      if (!selectedSubjectId) {
        showToast('Add Chapter', 'Please create and select a subject first.');
        return;
      }
      editingChapterId = null;
      document.getElementById('chapterModalTitle').textContent = 'Add Chapter';
      document.getElementById('chapterNameInput').value = '';
      document.getElementById('chapterDifficultyInput').value = 'Medium';
      document.getElementById('chapterTimeInput').value = 2;
      document.getElementById('chapterNotesInput').value = '';
      new bootstrap.Modal(document.getElementById('addChapterModal')).show();
    });

    document.getElementById('saveChapterBtn').addEventListener('click', () => {
      const name = document.getElementById('chapterNameInput').value.trim();
      if (!name) { showToast('Chapter', 'Please enter a chapter name.'); return; }
      const difficulty = document.getElementById('chapterDifficultyInput').value;
      const estTime = parseFloat(document.getElementById('chapterTimeInput').value) || 1;
      const notesVal = document.getElementById('chapterNotesInput').value;

      if (editingChapterId) {
        const chapter = chapters.find(c => c.id === editingChapterId);
        Object.assign(chapter, { name, difficulty, estTime, notes: notesVal });
        showToast('Chapter', 'Chapter updated.');
      } else {
        chapters.push({ 
          id: uid(), 
          subjectId: selectedSubjectId, 
          name, 
          difficulty, 
          estTime, 
          notes: notesVal, 
          status: 'locked', 
          progress: 0, 
          statusText: 'Not Started' 
        });
        const subject = subjects.find(s => s.id === selectedSubjectId);
        if (subject) { 
          subject.totalChapters = chapters.filter(c => c.subjectId === selectedSubjectId).length; 
          save(LS.subjects, subjects); 
          renderSubjects(); 
        }
        showToast('Chapter', 'Chapter added.');
      }
      save(LS.chapters, chapters);
      renderChapters();
      bootstrap.Modal.getInstance(document.getElementById('addChapterModal')).hide();
    });

    /* =========================================================
       NOTES TAB
       ========================================================= */
    const notesList = document.getElementById('notesList');
    const notesSearchInput = document.getElementById('notesSearchInput');

    function renderNotes() {
      const query = (notesSearchInput.value || '').toLowerCase();
      const subjectNotes = notes
        .filter(n => n.subjectId === selectedSubjectId)
        .filter(n => n.title.toLowerCase().includes(query) || (n.content || '').toLowerCase().includes(query))
        .sort((a, b) => (b.pinned === true) - (a.pinned === true));

      notesList.innerHTML = '';
      if (!selectedSubjectId) {
        notesList.innerHTML = `<li class="note-item"><div class="note-body"><div class="note-title">No subject selected</div></div></li>`;
        return;
      }
      if (!subjectNotes.length) {
        notesList.innerHTML = `<li class="note-item"><div class="note-body"><div class="note-title">No notes yet</div><div class="note-preview">Add a note or upload a file to get started.</div></div></li>`;
        return;
      }
      subjectNotes.forEach(n => {
        const li = document.createElement('li');
        li.className = 'note-item';
        li.dataset.id = n.id;
        const icon = n.fileType === 'pdf' ? 'bi-file-earmark-pdf' : n.fileType === 'docx' ? 'bi-file-earmark-word' : n.fileType === 'txt' ? 'bi-file-earmark-text' : 'bi-journal-text';
        li.innerHTML = `
          <div class="note-icon"><i class="bi ${icon}"></i></div>
          <div class="note-body">
            <div class="note-title">${n.title} ${n.pinned ? '<i class="bi bi-pin-angle-fill text-orange" style="font-size:11px;"></i>' : ''}</div>
            <div class="note-preview">${(n.content || n.fileName || '').slice(0, 90)}</div>
            <div class="note-date">${n.date}</div>
          </div>
          <div class="note-actions">
            <button class="note-action-btn ${n.pinned ? 'pinned' : ''}" data-note-action="pin" title="Pin"><i class="bi bi-pin-angle${n.pinned ? '-fill' : ''}"></i></button>
            <button class="note-action-btn" data-note-action="download" title="Download"><i class="bi bi-download"></i></button>
            <button class="note-action-btn" data-note-action="edit" title="Edit"><i class="bi bi-pencil"></i></button>
            <button class="note-action-btn" data-note-action="delete" title="Delete"><i class="bi bi-trash"></i></button>
          </div>
        `;
        notesList.appendChild(li);
      });
    }

    if (notesSearchInput) {
      notesSearchInput.addEventListener('input', renderNotes);
    }

    notesList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-note-action]');
      if (!btn) return;
      const li = btn.closest('.note-item');
      const id = li.dataset.id;
      const note = notes.find(n => n.id === id);
      if (!note) return;
      const action = btn.dataset.noteAction;

      if (action === 'pin') {
        note.pinned = !note.pinned; save(LS.notes, notes); renderNotes();
      } else if (action === 'download') {
        showToast('Notes', `Downloading "${note.title}"...`);
      } else if (action === 'edit') {
        editingNoteId = id;
        document.getElementById('noteModalTitle').textContent = 'Edit Note';
        document.getElementById('noteTitleInput').value = note.title;
        document.getElementById('noteContentInput').value = note.content || '';
        new bootstrap.Modal(document.getElementById('addNoteModal')).show();
      } else if (action === 'delete') {
        askConfirmDelete(`Delete note "${note.title}"?`, () => {
          notes = notes.filter(n => n.id !== id);
          save(LS.notes, notes);
          renderNotes();
          showToast('Notes', 'Note deleted.');
        });
      }
    });

    let editingNoteId = null;
    document.getElementById('addNoteBtn').addEventListener('click', () => {
      if (!selectedSubjectId) {
        showToast('Add Note', 'Please create and select a subject first.');
        return;
      }
      editingNoteId = null;
      document.getElementById('noteModalTitle').textContent = 'Add Note';
      document.getElementById('noteTitleInput').value = '';
      document.getElementById('noteContentInput').value = '';
      new bootstrap.Modal(document.getElementById('addNoteModal')).show();
    });

    document.getElementById('saveNoteBtn').addEventListener('click', () => {
      const title = document.getElementById('noteTitleInput').value.trim();
      if (!title) { showToast('Notes', 'Please enter a title.'); return; }
      const content = document.getElementById('noteContentInput').value;
      if (editingNoteId) {
        const note = notes.find(n => n.id === editingNoteId);
        Object.assign(note, { title, content });
        showToast('Notes', 'Note updated.');
      } else {
        notes.push({ id: uid(), subjectId: selectedSubjectId, title, content, pinned: false, date: new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) });
        showToast('Notes', 'Note added.');
      }
      save(LS.notes, notes);
      renderNotes();
      bootstrap.Modal.getInstance(document.getElementById('addNoteModal')).hide();
    });

    const noteFileInput = document.getElementById('noteFileInput');
    if (noteFileInput) {
      document.getElementById('uploadNoteBtn').addEventListener('click', () => noteFileInput.click());
      noteFileInput.addEventListener('change', () => {
        if (!selectedSubjectId) {
          showToast('Upload Notes', 'Please create and select a subject first.');
          noteFileInput.value = '';
          return;
        }
        Array.from(noteFileInput.files).forEach(file => {
          const ext = file.name.split('.').pop().toLowerCase();
          notes.push({
            id: uid(), subjectId: selectedSubjectId, title: file.name, fileName: file.name,
            fileType: ext, pinned: false, date: new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
          });
        });
        save(LS.notes, notes);
        renderNotes();
        showToast('Notes', `${noteFileInput.files.length} file(s) uploaded.`);
        noteFileInput.value = '';
      });
    }

    /* =========================================================
       FLASHCARDS TAB
       ========================================================= */
    const flashcardsGrid = document.getElementById('flashcardsGrid');
    const flashcardCounter = document.getElementById('flashcardCounter');
    let currentCardIndex = 0;

    function currentSubjectFlashcards() {
      return flashcards.filter(f => f.subjectId === selectedSubjectId);
    }

    function renderFlashcards() {
      const list = currentSubjectFlashcards();
      flashcardsGrid.innerHTML = '';
      if (!selectedSubjectId || !list.length) {
        flashcardsGrid.innerHTML = `<p class="text-muted" style="font-size:13px;">No flashcards yet for this subject. Click "Add Flashcard" to create one.</p>`;
        flashcardCounter.textContent = 'Card 0 of 0';
        return;
      }
      if (currentCardIndex >= list.length) currentCardIndex = 0;
      flashcardCounter.textContent = `Card ${currentCardIndex + 1} of ${list.length}`;

      list.forEach((f, idx) => {
        const div = document.createElement('div');
        div.className = 'flashcard' + (f.known ? ' known' : '') + (f.difficult ? ' difficult' : '') + (idx === currentCardIndex ? ' current' : '');
        div.dataset.id = f.id;
        div.innerHTML = `
          <div class="flashcard-inner">
            <div class="flashcard-face front"><span class="fc-label">Q</span>${f.question}</div>
            <div class="flashcard-face back"><span class="fc-label">A</span>${f.answer}</div>
          </div>
        `;
        div.addEventListener('click', () => div.classList.toggle('flipped'));
        flashcardsGrid.appendChild(div);
      });
    }

    document.getElementById('prevCardBtn').addEventListener('click', () => {
      const list = currentSubjectFlashcards();
      if (!list.length) return;
      currentCardIndex = (currentCardIndex - 1 + list.length) % list.length;
      renderFlashcards();
    });
    document.getElementById('nextCardBtn').addEventListener('click', () => {
      const list = currentSubjectFlashcards();
      if (!list.length) return;
      currentCardIndex = (currentCardIndex + 1) % list.length;
      renderFlashcards();
    });
    document.getElementById('shuffleCardsBtn').addEventListener('click', () => {
      const subjectId = selectedSubjectId;
      if (!subjectId) return;
      const others = flashcards.filter(f => f.subjectId !== subjectId);
      const subjectCards = flashcards.filter(f => f.subjectId === subjectId);
      for (let i = subjectCards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [subjectCards[i], subjectCards[j]] = [subjectCards[j], subjectCards[i]];
      }
      flashcards = others.concat(subjectCards);
      save(LS.flashcards, flashcards);
      currentCardIndex = 0;
      renderFlashcards();
      showToast('Flashcards', 'Shuffled!');
    });
    document.getElementById('markKnownBtn').addEventListener('click', () => markCurrentCard('known'));
    document.getElementById('markDifficultBtn').addEventListener('click', () => markCurrentCard('difficult'));

    function markCurrentCard(type) {
      const list = currentSubjectFlashcards();
      const card = list[currentCardIndex];
      if (!card) return;
      if (type === 'known') { card.known = true; card.difficult = false; }
      else { card.difficult = true; card.known = false; }
      save(LS.flashcards, flashcards);
      renderFlashcards();
      showToast('Flashcards', `Marked as ${type}.`);
    }

    function populateFlashcardSubjectSelect() {
      const select = document.getElementById('flashSubjectInput');
      if (!select) return;
      select.innerHTML = subjects.map(s => `<option value="${s.id}" ${s.id === selectedSubjectId ? 'selected' : ''}>${s.name}</option>`).join('');
    }

    document.getElementById('addFlashcardBtn').addEventListener('click', () => {
      if (!selectedSubjectId) {
        showToast('Add Flashcard', 'Please create and select a subject first.');
        return;
      }
      document.getElementById('flashQuestionInput').value = '';
      document.getElementById('flashAnswerInput').value = '';
      populateFlashcardSubjectSelect();
      new bootstrap.Modal(document.getElementById('addFlashcardModal')).show();
    });

    document.getElementById('saveFlashcardBtn').addEventListener('click', () => {
      const question = document.getElementById('flashQuestionInput').value.trim();
      const answer = document.getElementById('flashAnswerInput').value.trim();
      const subjectId = document.getElementById('flashSubjectInput').value;
      if (!question || !answer) { showToast('Flashcards', 'Please fill in both question and answer.'); return; }
      flashcards.push({ id: uid(), subjectId, question, answer, known: false, difficult: false });
      save(LS.flashcards, flashcards);
      if (subjectId === selectedSubjectId) renderFlashcards();
      showToast('Flashcards', 'Flashcard added.');
      bootstrap.Modal.getInstance(document.getElementById('addFlashcardModal')).hide();
    });

    /* =========================================================
       QUIZZES TAB
       ========================================================= */
    const quizList = document.getElementById('quizList');
    const quizSubjectName = document.getElementById('quizSubjectName');

    function renderQuizzes() {
      const subject = subjects.find(s => s.id === selectedSubjectId);
      quizSubjectName.textContent = subject ? subject.name : '—';
      const subjectChapters = chapters.filter(c => c.subjectId === selectedSubjectId);
      quizList.innerHTML = '';
      if (!subject || !subjectChapters.length) {
        quizList.innerHTML = `<li class="quiz-item"><div class="quiz-info"><div class="quiz-name">No quizzes available yet</div></div></li>`;
        return;
      }
      subjectChapters.forEach(ch => {
        const li = document.createElement('li');
        li.className = 'quiz-item';
        const locked = ch.status === 'locked';
        li.innerHTML = `
          <div class="quiz-icon bg-purple-soft"><i class="bi bi-patch-question text-purple"></i></div>
          <div class="quiz-info">
            <div class="quiz-name">${ch.name} — Quiz</div>
            <div class="quiz-meta">10 questions • ${ch.difficulty}</div>
          </div>
          <button class="btn-outline-sm" data-quiz-action="start" data-locked="${locked}">${locked ? '<i class="bi bi-lock"></i> Locked' : '<i class="bi bi-play-fill"></i> Start Quiz'}</button>
        `;
        quizList.appendChild(li);
      });
    }

    quizList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-quiz-action]');
      if (!btn || btn.dataset.locked === 'true') return;
      showToast('Quiz', 'Loading quiz questions... (placeholder — will connect to Gemini)');
    });

    /* =========================================================
       MOCK TEST TAB
       ========================================================= */
    document.getElementById('startMockTestBtn').addEventListener('click', () => {
      openCoachThread();
      addChatBubble('bot', 'Hi! Which subject would you like to take a mock test in?');
    });

    /* =========================================================
       REVISION PLAN TAB
       ========================================================= */
    const revisionList = document.getElementById('revisionList');

    function renderRevisionPlan() {
      const subjectChapters = chapters.filter(c => c.subjectId === selectedSubjectId && c.status !== 'locked');
      revisionList.innerHTML = '';
      if (!selectedSubjectId || !subjectChapters.length) {
        revisionList.innerHTML = `<li class="revision-item"><div class="revision-info"><div class="revision-name">Nothing to revise yet</div><div class="revision-reason">Complete a few chapters first.</div></div></li>`;
        return;
      }
      const ordered = [...subjectChapters].sort((a, b) => a.progress - b.progress);
      ordered.forEach((ch, idx) => {
        const li = document.createElement('li');
        li.className = 'revision-item';
        const reason = ch.status === 'in-progress' ? 'Currently in progress — reinforce before moving on' : 'Refresh to strengthen long-term recall';
        li.innerHTML = `
          <div class="revision-order">${idx + 1}</div>
          <div class="revision-info"><div class="revision-name">${ch.name}</div><div class="revision-reason">${reason}</div></div>
          <button class="btn-outline-sm" data-revise><i class="bi bi-arrow-repeat"></i> Revise</button>
        `;
        revisionList.appendChild(li);
      });
    }

    revisionList.addEventListener('click', (e) => {
      if (e.target.closest('[data-revise]')) showToast('Revision Plan', 'Starting revision session...');
    });

    document.getElementById('regenRevisionBtn').addEventListener('click', () => {
      renderRevisionPlan();
      showToast('Revision Plan', 'Plan regenerated based on your latest progress.');
    });

    /* =========================================================
       RESOURCES TAB
       ========================================================= */
    const resourcesList = document.getElementById('resourcesList');
    const resourceFileInput = document.getElementById('resourceFileInput');
    let pendingResourceType = 'pdf';

    function renderResources() {
      resourcesList.innerHTML = '';
      const subjectResources = resources.filter(r => r.subjectId === selectedSubjectId);
      if (!selectedSubjectId || !subjectResources.length) {
        resourcesList.innerHTML = `<li class="resource-item"><div class="resource-body"><div class="resource-name">No resources uploaded yet</div><div class="resource-meta">Upload PDFs, slides, images, or documents above.</div></div></li>`;
        return;
      }
      const iconMap = { pdf: ['bi-file-earmark-pdf', 'text-danger'], ppt: ['bi-file-earmark-ppt', 'text-orange'], image: ['bi-file-earmark-image', 'text-blue'], docx: ['bi-file-earmark-word', 'text-purple'] };
      subjectResources.forEach(r => {
        const [icon, cls] = iconMap[r.type] || ['bi-file-earmark', 'text-purple'];
        const li = document.createElement('li');
        li.className = 'resource-item';
        li.dataset.id = r.id;
        li.innerHTML = `
          <div class="resource-icon bg-purple-soft"><i class="bi ${icon} ${cls}"></i></div>
          <div class="resource-body"><div class="resource-name">${r.name}</div><div class="resource-meta">${r.date}</div></div>
          <div class="resource-actions">
            <button class="note-action-btn" data-res-action="open" title="Open"><i class="bi bi-box-arrow-up-right"></i></button>
            <button class="note-action-btn" data-res-action="delete" title="Delete"><i class="bi bi-trash"></i></button>
          </div>
        `;
        resourcesList.appendChild(li);
      });
    }

    resourcesList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-res-action]');
      if (!btn) return;
      const li = btn.closest('.resource-item');
      const id = li.dataset.id;
      if (btn.dataset.resAction === 'open') {
        showToast('Resources', 'Opening resource...');
      } else {
        askConfirmDelete('Delete this resource?', () => {
          resources = resources.filter(r => r.id !== id);
          save(LS.resources, resources);
          renderResources();
          showToast('Resources', 'Resource deleted.');
        });
      }
    });

    function bindUpload(btnId, type) {
      document.getElementById(btnId).addEventListener('click', () => {
        if (!selectedSubjectId) {
          showToast('Upload Resource', 'Please create and select a subject first.');
          return;
        }
        pendingResourceType = type;
        resourceFileInput.click();
      });
    }
    bindUpload('uploadPdfBtn', 'pdf');
    bindUpload('uploadPptBtn', 'ppt');
    bindUpload('uploadImgBtn', 'image');
    bindUpload('uploadDocBtn', 'docx');

    resourceFileInput.addEventListener('change', () => {
      if (!selectedSubjectId) {
        showToast('Upload Resource', 'Please create and select a subject first.');
        resourceFileInput.value = '';
        return;
      }
      Array.from(resourceFileInput.files).forEach(file => {
        resources.push({ id: uid(), subjectId: selectedSubjectId, name: file.name, type: pendingResourceType, date: new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) });
      });
      save(LS.resources, resources);
      renderResources();
      showToast('Resources', `${resourceFileInput.files.length} file(s) uploaded.`);
      resourceFileInput.value = '';
    });

    /* =========================================================
       TABS SWITCHING
       ========================================================= */
    document.getElementById('studyTabs').addEventListener('click', (e) => {
      const tabBtn = e.target.closest('.study-tab');
      if (!tabBtn) return;
      document.querySelectorAll('.study-tab').forEach(t => t.classList.remove('active'));
      tabBtn.classList.add('active');
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      document.getElementById('tab-' + tabBtn.dataset.tab).classList.add('active');
    });

    function onSubjectSelected() {
      renderChapters();
      renderNotes();
      currentCardIndex = 0;
      renderFlashcards();
      renderQuizzes();
      renderRevisionPlan();
      renderResources();
    }

    /* =========================================================
       TODAY'S STUDY PLAN
       ========================================================= */
    const studyTaskList = document.getElementById('studyTaskList');

    function renderTasks() {
      studyTaskList.innerHTML = '';
      tasks.forEach(t => {
        const li = document.createElement('li');
        li.className = 'task-item';
        li.dataset.done = t.done ? 'true' : 'false';
        li.dataset.id = t.id;
        const c = colorMap[t.color] || colorMap.purple;
        li.innerHTML = `
          <div class="task-icon-box ${c.bg}"><i class="bi ${t.icon} ${c.text}"></i></div>
          <div class="task-info">
            <div class="task-time">${t.time}</div>
            <div class="task-title">${t.subject} – ${t.topic}</div>
          </div>
          <button class="task-status-btn" aria-label="Toggle task complete"><i class="bi ${t.done ? 'bi-check-circle-fill' : 'bi-circle'}"></i></button>
        `;
        studyTaskList.appendChild(li);
      });
      updateDailyGoalRing();
      updateDashboardStats();
    }

    studyTaskList.addEventListener('click', (e) => {
      const btn = e.target.closest('.task-status-btn');
      if (!btn) return;
      const li = btn.closest('.task-item');
      const task = tasks.find(t => t.id === li.dataset.id);
      task.done = !task.done;
      save(LS.tasks, tasks);
      renderTasks();
    });

    document.getElementById('addTaskBtn').addEventListener('click', () => {
      const topic = prompt('Task title (e.g. "DBMS – Chapter 5")');
      if (!topic) return;
      const parts = topic.split('–');
      const subj = parts[0]?.trim() || 'Study';
      const topicText = parts.slice(1).join('–').trim() || topic;
      tasks.push({ id: uid(), time: 'Anytime', subject: subj, topic: topicText, done: false, color: 'purple', icon: 'bi-journal-text' });
      save(LS.tasks, tasks);
      renderTasks();
      showToast('Today\'s Plan', 'Task added.');
    });

    function updateDailyGoalRing() {
      const done = tasks.filter(t => t.done).length;
      const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
      const ring = document.getElementById('goalRingFill');
      const circumference = 2 * Math.PI * 26;
      if (ring) {
        ring.style.strokeDashoffset = circumference - (percent / 100) * circumference;
      }
      const ringText = document.getElementById('goalRingText');
      if (ringText) {
        ringText.textContent = percent + '%';
      }
    }

    /* =========================================================
       WEEKLY STUDY PROGRESS CHART
       ========================================================= */
    const chartDatasets = {
      'This Week': { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], study: [0, 0, 0, 0, 0, 0, 0], focus: [0, 0, 0, 0, 0, 0, 0], subjects: [0, 0, 0, 0, 0, 0, 0] },
      'Last Week': { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], study: [0, 0, 0, 0, 0, 0, 0], focus: [0, 0, 0, 0, 0, 0, 0], subjects: [0, 0, 0, 0, 0, 0, 0] },
      'This Month': { labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'], study: [0, 0, 0, 0], focus: [0, 0, 0, 0], subjects: [0, 0, 0, 0] }
    };

    let studyChart;
    const studyChartCanvas = document.getElementById('studyChart');

    function buildStudyChart(datasetKey) {
      if (typeof Chart === 'undefined' || !studyChartCanvas) {
        return;
      }
      const data = chartDatasets[datasetKey];
      const isDark = document.body.classList.contains('dark-mode');
      const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      const tickColor = isDark ? '#9CA3AF' : '#6B7280';
      if (studyChart) studyChart.destroy();

      studyChart = new Chart(studyChartCanvas, {
        type: 'line',
        data: {
          labels: data.labels,
          datasets: [
            { label: 'Study Hours', data: data.study, borderColor: '#6C5CE7', backgroundColor: 'rgba(108,92,231,0.08)', tension: 0.4, fill: true, pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: '#6C5CE7', borderWidth: 2.5 },
            { label: 'Focus Score', data: data.focus, borderColor: '#22C55E', backgroundColor: 'rgba(34,197,94,0.08)', tension: 0.4, fill: true, pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: '#22C55E', borderWidth: 2.5 },
            { label: 'Subjects Covered', data: data.subjects, borderColor: '#F97316', backgroundColor: 'rgba(249,115,22,0.08)', tension: 0.4, fill: true, pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: '#F97316', borderWidth: 2.5 }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          animation: { duration: 900, easing: 'easeOutQuart' },
          interaction: { mode: 'index', intersect: false },
          plugins: { legend: { display: false }, tooltip: { backgroundColor: isDark ? '#181B24' : '#16181D', padding: 10, cornerRadius: 10 } },
          scales: {
            x: { grid: { display: false }, ticks: { color: tickColor, font: { family: 'Inter', size: 11 } } },
            y: { grid: { color: gridColor }, ticks: { color: tickColor, font: { family: 'Inter', size: 11 } } }
          }
        }
      });
    }

    if (studyChartCanvas) buildStudyChart('This Week');
    
    const studyWeekSelect = document.getElementById('weekSelect');
    if (studyWeekSelect) {
      studyWeekSelect.addEventListener('change', (e) => buildStudyChart(e.target.value));
    }

    document.addEventListener('themechange', () => {
      if (studyChartCanvas) {
        const val = studyWeekSelect ? studyWeekSelect.value : 'This Week';
        buildStudyChart(val);
      }
    });

    function bumpChartToday(hoursAdded) {
      const data = chartDatasets['This Week'];
      const todayIdx = Math.min(new Date().getDay() === 0 ? 6 : new Date().getDay() - 1, data.study.length - 1);
      data.study[todayIdx] = +(data.study[todayIdx] + hoursAdded).toFixed(1);
      const val = studyWeekSelect ? studyWeekSelect.value : 'This Week';
      if (val === 'This Week') buildStudyChart('This Week');
    }

    /* =========================================================
       START STUDY SESSION MODAL + LIVE SESSION TIMER
       ========================================================= */
    function populateSessionSubjectSelect() {
      const select = document.getElementById('sessionSubjectSelect');
      if (!select) return;
      select.innerHTML = subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
      updateSessionSummary();
    }

    function updateSessionSummary() {
      const select = document.getElementById('sessionSubjectSelect');
      if (!select) return;
      const subject = subjects.find(s => s.id === select.value) || subjects[0];
      if (!subject) {
        document.getElementById('ssTarget').textContent = '—';
        document.getElementById('ssCompleted').textContent = '—';
        document.getElementById('ssRemaining').textContent = '—';
        return;
      }
      const remaining = Math.max(subject.targetHours - subject.completedHours, 0);
      document.getElementById('ssTarget').textContent = subject.targetHours + ' hrs';
      document.getElementById('ssCompleted').textContent = subject.completedHours.toFixed(1) + ' hrs';
      document.getElementById('ssRemaining').textContent = remaining.toFixed(1) + ' hrs';
    }

    const sessionSubjectSelect = document.getElementById('sessionSubjectSelect');
    if (sessionSubjectSelect) {
      sessionSubjectSelect.addEventListener('change', updateSessionSummary);
    }

    let liveInterval = null;
    let liveSeconds = 0;
    let livePaused = false;
    let liveSubjectId = null;

    const liveSessionBar = document.getElementById('liveSessionBar');
    const liveSessionTime = document.getElementById('liveSessionTime');
    const liveSubjectName = document.getElementById('liveSubjectName');
    const livePauseBtn = document.getElementById('livePauseBtn');
    const liveStopBtn = document.getElementById('liveStopBtn');

    function formatHMS(totalSeconds) {
      const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
      const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
      const s = String(totalSeconds % 60).padStart(2, '0');
      return `${h}:${m}:${s}`;
    }

    document.getElementById('confirmStartSessionBtn').addEventListener('click', () => {
      const select = document.getElementById('sessionSubjectSelect');
      if (!select || !select.value) {
        showToast('Start Session', 'No subject selected.');
        return;
      }
      liveSubjectId = select.value;
      const subject = subjects.find(s => s.id === liveSubjectId);
      liveSubjectName.textContent = subject ? subject.name : 'Study';
      liveSeconds = 0;
      livePaused = false;
      livePauseBtn.innerHTML = '<i class="bi bi-pause-fill"></i> Pause';
      liveSessionBar.classList.add('active');
      clearInterval(liveInterval);
      liveInterval = setInterval(() => {
        if (!livePaused) {
          liveSeconds++;
          liveSessionTime.textContent = formatHMS(liveSeconds);
        }
      }, 1000);
      showToast('Study Session', `Session started for ${subject ? subject.name : 'your subject'}.`);
    });

    if (livePauseBtn) {
      livePauseBtn.addEventListener('click', () => {
        livePaused = !livePaused;
        livePauseBtn.innerHTML = livePaused ? '<i class="bi bi-play-fill"></i> Resume' : '<i class="bi bi-pause-fill"></i> Pause';
      });
    }

    if (liveStopBtn) {
      liveStopBtn.addEventListener('click', () => {
        clearInterval(liveInterval);
        liveSessionBar.classList.remove('active');
        const hoursStudied = +(liveSeconds / 3600).toFixed(2);
        const subject = subjects.find(s => s.id === liveSubjectId);
        if (subject && hoursStudied > 0) {
          subject.completedHours = +(subject.completedHours + hoursStudied).toFixed(2);
          save(LS.subjects, subjects);
          renderSubjects();
          bumpChartToday(hoursStudied);

          const sessions = load(LS.sessions, []);
          sessions.push({ id: uid(), subjectId: subject.id, seconds: liveSeconds, date: new Date().toISOString() });
          save(LS.sessions, sessions);

          const totalTodayLabel = document.getElementById('totalStudyTimeLabel');
          if (totalTodayLabel) {
            const timeText = totalTodayLabel.textContent || '00:00';
            const [hh, mm] = timeText.split(':').map(v => parseInt(v, 10) || 0);
            const currentTotalMinutes = hh * 60 + mm;
            const addedMinutes = Math.round(liveSeconds / 60);
            const newTotal = currentTotalMinutes + addedMinutes;
            const newText = `${String(Math.floor(newTotal / 60)).padStart(2, '0')}:${String(newTotal % 60).padStart(2, '0')} hrs`;
            totalTodayLabel.textContent = newText;
            localStorage.setItem('lifeassist-today-time', newText);
          }
        }
        showToast('Study Session', `Session saved — ${formatHMS(liveSeconds)} studied.`);
        liveSeconds = 0;
        updateDashboardStats();
      });
    }

    /* =========================================================
       FOCUS SESSION (Pomodoro Timer)
       ========================================================= */
    const focusRingFill = document.getElementById('focusRingFill');
    const focusTimeEl = document.getElementById('focusTime');
    const focusStatusEl = document.getElementById('focusStatus');
    const focusMetaEl = document.getElementById('focusMeta');
    const focusStartBtn = document.getElementById('focusStartBtn');
    const focusPauseBtn = document.getElementById('focusPauseBtn');
    const focusResetBtn = document.getElementById('focusResetBtn');
    const focusCircumference = 2 * Math.PI * 88;

    let focusDurationMin = 25;
    let focusTotalSeconds = focusDurationMin * 60;
    let focusRemaining = focusTotalSeconds;
    let focusInterval = null;
    let focusRunning = false;
    let focusPaused = false;

    const LS_TIMER = 'lifeassist-pomodoro-timer-state';

    function saveTimerState() {
      const state = {
        focusDurationMin,
        focusTotalSeconds,
        focusRemaining,
        focusRunning,
        focusPaused,
        targetTimestamp: (focusRunning && !focusPaused) ? (Date.now() + focusRemaining * 1000) : null
      };
      localStorage.setItem(LS_TIMER, JSON.stringify(state));
    }

    function notifySessionEnd() {
      if ('Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification('Focus Session Complete!', {
            body: 'Great job! Take a short break. 🎉',
            icon: 'study.png'
          });
        } else if (Notification.permission !== 'denied') {
          Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
              new Notification('Focus Session Complete!', {
                body: 'Great job! Take a short break. 🎉'
              });
            }
          });
        }
      }
      showToast('Focus Session', 'Great job! Take a short break. 🎉');
    }

    function updateFocusRing() {
      if (!focusRingFill) return;
      const fraction = focusRemaining / focusTotalSeconds;
      focusRingFill.style.strokeDashoffset = focusCircumference * (1 - fraction);
      const m = String(Math.floor(focusRemaining / 60)).padStart(2, '0');
      const s = String(focusRemaining % 60).padStart(2, '0');
      focusTimeEl.textContent = `${m}:${s}`;
    }

    if (focusRingFill) {
      focusRingFill.style.strokeDasharray = focusCircumference;
    }

    async function finishFocusSession() {
      clearInterval(focusInterval);
      focusRunning = false;
      focusPaused = false;
      focusPauseBtn.disabled = true;
      focusStartBtn.innerHTML = '<i class="bi bi-play-fill"></i> Start Session';
      focusStatusEl.textContent = 'Great job! Take a short break.';

      const mins = focusDurationMin || 25;

      // Database Source of Truth Flow: API call -> DB saves -> DB Response -> StateManager update
      if (typeof window.studyApiService !== 'undefined') {
        try {
          await window.studyApiService.createSession(mins, "Pomodoro Focus Session");
          showToast('Database Sync', `Session saved to database! (${mins} mins)`);
        } catch (err) {
          console.warn('[Study API] DB recording fallback:', err);
        }
      }

      const sessions = load(LS.focusSessions, []);
      sessions.push({ id: uid(), duration: mins, date: new Date().toISOString() });
      save(LS.focusSessions, sessions);

      // Calculate total study focus minutes today and update StateManager
      const todayTotalMins = sessions.reduce((sum, s) => sum + (Number(s.duration) || 0), 0);
      if (typeof window.StateManager !== 'undefined') {
        window.StateManager.updateToday('study', {
          focusMinutes: todayTotalMins,
          sessionsCount: sessions.length,
          sessions: sessions
        });
      }

      notifySessionEnd();
      
      focusRemaining = focusTotalSeconds;
      updateFocusRing();
      saveTimerState();
    }

    document.getElementById('focusDurationSelect').addEventListener('click', (e) => {
      const btn = e.target.closest('.dur-btn');
      if (!btn || focusRunning) return;
      document.querySelectorAll('.dur-btn').forEach(b => b.classList.remove('active'));

      if (btn.dataset.min === 'custom') {
        const val = prompt('Custom focus duration (minutes):', '30');
        const mins = parseInt(val, 10);
        if (!mins || mins <= 0) return;
        focusDurationMin = mins;
      } else {
        focusDurationMin = parseInt(btn.dataset.min, 10);
      }
      btn.classList.add('active');
      focusTotalSeconds = focusDurationMin * 60;
      focusRemaining = focusTotalSeconds;
      focusMetaEl.textContent = `Pomodoro • ${focusDurationMin} Min Focus`;
      updateFocusRing();
      saveTimerState();
    });

    focusStartBtn.addEventListener('click', () => {
      if (focusRunning && !focusPaused) return;
      focusRunning = true;
      focusPaused = false;
      focusStatusEl.textContent = "Stay focused! You've got this.";
      focusPauseBtn.disabled = false;
      focusPauseBtn.innerHTML = '<i class="bi bi-pause-fill"></i> Pause';
      focusStartBtn.innerHTML = '<i class="bi bi-play-fill"></i> Running...';
      clearInterval(focusInterval);
      focusInterval = setInterval(() => {
        if (!focusPaused) {
          if (focusRemaining > 0) {
            focusRemaining--;
            updateFocusRing();
            saveTimerState();
          } else {
            finishFocusSession();
          }
        }
      }, 1000);
      saveTimerState();
    });

    focusPauseBtn.addEventListener('click', () => {
      if (!focusRunning) return;
      focusPaused = !focusPaused;
      focusPauseBtn.innerHTML = focusPaused ? '<i class="bi bi-play-fill"></i> Resume' : '<i class="bi bi-pause-fill"></i> Pause';
      focusStatusEl.textContent = focusPaused ? 'Paused — resume when ready.' : "Stay focused! You've got this.";
      saveTimerState();
    });

    focusResetBtn.addEventListener('click', () => {
      clearInterval(focusInterval);
      focusRunning = false;
      focusPaused = false;
      focusRemaining = focusTotalSeconds;
      focusPauseBtn.disabled = true;
      focusPauseBtn.innerHTML = '<i class="bi bi-pause-fill"></i> Pause';
      focusStartBtn.innerHTML = '<i class="bi bi-play-fill"></i> Start Session';
      focusStatusEl.textContent = "Stay focused! You've got this.";
      updateFocusRing();
      saveTimerState();
    });

    function loadTimerState() {
      const saved = localStorage.getItem(LS_TIMER);
      if (!saved) return;
      try {
        const state = JSON.parse(saved);
        focusDurationMin = state.focusDurationMin || 25;
        focusTotalSeconds = state.focusTotalSeconds || focusDurationMin * 60;
        focusRunning = state.focusRunning || false;
        focusPaused = state.focusPaused || false;
        focusRemaining = state.focusRemaining;

        document.querySelectorAll('.dur-btn').forEach(b => {
          const val = parseInt(b.dataset.min, 10);
          b.classList.toggle('active', val === focusDurationMin || (b.dataset.min === 'custom' && ![25, 45, 60, 90].includes(focusDurationMin)));
        });
        focusMetaEl.textContent = `Pomodoro • ${focusDurationMin} Min Focus`;

        if (focusRunning) {
          focusPauseBtn.disabled = false;
          if (focusPaused) {
            focusPauseBtn.innerHTML = '<i class="bi bi-play-fill"></i> Resume';
            focusStatusEl.textContent = 'Paused — resume when ready.';
            focusStartBtn.innerHTML = '<i class="bi bi-play-fill"></i> Start Session';
            updateFocusRing();
          } else {
            const now = Date.now();
            const target = state.targetTimestamp || now;
            const diff = Math.round((target - now) / 1000);
            if (diff > 0) {
              focusRemaining = diff;
              updateFocusRing();
              focusPauseBtn.innerHTML = '<i class="bi bi-pause-fill"></i> Pause';
              focusStartBtn.innerHTML = '<i class="bi bi-play-fill"></i> Running...';
              clearInterval(focusInterval);
              focusInterval = setInterval(() => {
                if (!focusPaused) {
                  if (focusRemaining > 0) {
                    focusRemaining--;
                    updateFocusRing();
                    saveTimerState();
                  } else {
                    finishFocusSession();
                  }
                }
              }, 1000);
            } else {
              finishFocusSession();
            }
          }
        } else {
          focusRemaining = focusTotalSeconds;
          updateFocusRing();
        }
      } catch (e) {
        console.error('Error loading Pomodoro state:', e);
      }
    }

    document.getElementById('sessionHistoryBtn').addEventListener('click', () => {
      const sessions = load(LS.focusSessions, []);
      showToast('Session History', `${sessions.length} focus session(s) completed so far.`);
    });

    /* =========================================================
       AI STUDY COACH PANEL (CHATBOT)
       ========================================================= */
    const coachThread = document.getElementById('coachThread');
    const coachGreeting = document.getElementById('coachGreeting');
    const coachQuickActions = document.getElementById('coachQuickActions');
    const coachRecent = document.getElementById('coachRecent');

    function openCoachThread() {
      coachGreeting.style.display = 'none';
      coachQuickActions.style.display = 'none';
      coachRecent.style.display = 'none';
      coachThread.style.display = 'flex';
      restoreCoach();
    }

    function addChatBubble(who, text) {
      const bubble = document.createElement('div');
      bubble.className = 'chat-bubble ' + who;
      bubble.textContent = text;
      coachThread.appendChild(bubble);
      coachThread.scrollIntoView({ behavior: 'smooth', block: 'end' });
      const coachBody = document.getElementById('coachBody');
      if (coachBody) coachBody.scrollTop = coachBody.scrollHeight;
    }

    const actionPrompts = {
      explain: 'Explain the most complex topic in my subjects list.',
      quiz: 'Generate a 5-question multiple choice quiz on my recent subjects.',
      flashcards: 'Create 5 flashcards for active recall study.',
      summarize: 'Summarize my study guide and notes.',
      plan: 'Create a highly optimized 7-day study plan.'
    };

    async function triggerAiResponse(message, action = "general") {
      openCoachThread();

      const typingEl = document.createElement('div');
      typingEl.className = 'chat-bubble bot typing-indicator-bubble';
      typingEl.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
      coachThread.appendChild(typingEl);
      coachThread.scrollIntoView({ behavior: 'smooth', block: 'end' });

      try {
        const { aiService } = await import('./services/ai.js');
        const res = await aiService.chat('study', message, action);
        typingEl.remove();
        addChatBubble('bot', res.reply || res.response || "No response received from Study Hub AI.");
      } catch (err) {
        typingEl.remove();
        console.error(err);
        addChatBubble('bot', "I'm having trouble connecting. Make sure the backend server is running.");
      }
    }

    if (coachQuickActions) {
      coachQuickActions.addEventListener('click', async (e) => {
        const card = e.target.closest('.coach-action-card');
        if (!card) return;
        const action = card.dataset.action;
        const label = card.querySelector('.coach-action-title')?.textContent || action;
        addChatBubble('user', label);
        await triggerAiResponse(actionPrompts[action] || 'How can I help?', action);
      });
    }

    if (coachRecent) {
      coachRecent.addEventListener('click', async (e) => {
        const item = e.target.closest('.coach-recent-item');
        if (!item) return;
        const text = item.dataset.chat;
        addChatBubble('user', text);
        await triggerAiResponse(text);
      });
    }

    document.getElementById('viewAllChatsBtn').addEventListener('click', () => {
      showToast('AI Coach', 'Opening full chat history...');
      window.location.href = 'ai-coach.html';
    });

    document.getElementById('coachSendBtn').addEventListener('click', sendCoachMessage);
    document.getElementById('coachInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendCoachMessage();
    });

    async function sendCoachMessage() {
      const input = document.getElementById('coachInput');
      const text = input.value.trim();
      if (!text) return;
      addChatBubble('user', text);
      input.value = '';
      await triggerAiResponse(text);
    }

    document.getElementById('aiGeneratePlanBtn').addEventListener('click', async () => {
      showToast('AI Generate Plan', 'Your AI Study Coach is preparing a plan.');
      await triggerAiResponse("Create a 7-day study plan based on my subjects.");
    });

    /* =========================================================
       AI STUDY COACH MINIMIZE & DRAGGABLE FLOATING ICON
       ========================================================= */
    const coachCloseBtn = document.getElementById('coachCloseBtn');
    const aiFloatingIcon = document.getElementById('aiFloatingIcon');
    const LS_MINIMIZED_KEY = 'lifeassist-coach-minimized';
    const LS_POSITION_KEY = 'lifeassist-coach-floating-position';

    let isMinimized = localStorage.getItem(LS_MINIMIZED_KEY) === 'true';

    function initFloatingIcon() {
      const savedPos = localStorage.getItem(LS_POSITION_KEY);
      if (savedPos && aiFloatingIcon) {
        try {
          const pos = JSON.parse(savedPos);
          const iconWidth = 56;
          const iconHeight = 56;
          const clampedX = Math.max(0, Math.min(pos.left, window.innerWidth - iconWidth));
          const clampedY = Math.max(0, Math.min(pos.top, window.innerHeight - iconHeight));
          aiFloatingIcon.style.left = clampedX + 'px';
          aiFloatingIcon.style.top = clampedY + 'px';
          aiFloatingIcon.style.right = 'auto';
          aiFloatingIcon.style.bottom = 'auto';
        } catch (e) {
          console.error('Error parsing saved floating position:', e);
        }
      }

      if (isMinimized) {
        document.body.classList.add('coach-minimized');
        if (aiFloatingIcon) aiFloatingIcon.classList.remove('d-none');
      } else {
        document.body.classList.remove('coach-minimized');
        if (aiFloatingIcon) aiFloatingIcon.classList.add('d-none');
      }
    }

    function minimizeCoach() {
      isMinimized = true;
      localStorage.setItem(LS_MINIMIZED_KEY, 'true');
      document.body.classList.add('coach-minimized');
      if (aiFloatingIcon) {
        aiFloatingIcon.classList.remove('d-none');
        if (!aiFloatingIcon.style.left) {
          aiFloatingIcon.style.right = '30px';
          aiFloatingIcon.style.bottom = '30px';
          aiFloatingIcon.style.left = 'auto';
          aiFloatingIcon.style.top = 'auto';
        }
      }
    }

    function restoreCoach() {
      isMinimized = false;
      localStorage.setItem(LS_MINIMIZED_KEY, 'false');
      document.body.classList.remove('coach-minimized');
      if (aiFloatingIcon) {
        aiFloatingIcon.classList.add('d-none');
      }
      const coachBody = document.getElementById('coachBody');
      if (coachBody) {
        coachBody.scrollTop = coachBody.scrollHeight;
      }
    }

    if (coachCloseBtn) {
      coachCloseBtn.addEventListener('click', minimizeCoach);
    }

    // Dragging support
    if (aiFloatingIcon) {
      let startX = 0;
      let startY = 0;
      let initialLeft = 0;
      let initialTop = 0;
      let hasDragged = false;
      const dragThreshold = 5;

      function onPointerDown(e) {
        const clientX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX;
        const clientY = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY;

        startX = clientX;
        startY = clientY;

        const rect = aiFloatingIcon.getBoundingClientRect();
        initialLeft = rect.left;
        initialTop = rect.top;

        hasDragged = false;

        if (e.type.startsWith('touch')) {
          document.addEventListener('touchmove', onPointerMove, { passive: false });
          document.addEventListener('touchend', onPointerUp);
        } else {
          document.addEventListener('mousemove', onPointerMove);
          document.addEventListener('mouseup', onPointerUp);
        }

        if (e.cancelable) e.preventDefault();
      }

      function onPointerMove(e) {
        const clientX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX;
        const clientY = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY;

        const dx = clientX - startX;
        const dy = clientY - startY;

        if (Math.abs(dx) > dragThreshold || Math.abs(dy) > dragThreshold) {
          hasDragged = true;
        }

        let newLeft = initialLeft + dx;
        let newTop = initialTop + dy;

        const iconWidth = aiFloatingIcon.offsetWidth;
        const iconHeight = aiFloatingIcon.offsetHeight;
        const maxLeft = window.innerWidth - iconWidth;
        const maxTop = window.innerHeight - iconHeight;

        newLeft = Math.max(0, Math.min(newLeft, maxLeft));
        newTop = Math.max(0, Math.min(newTop, maxTop));

        aiFloatingIcon.style.left = newLeft + 'px';
        aiFloatingIcon.style.top = newTop + 'px';
        aiFloatingIcon.style.right = 'auto';
        aiFloatingIcon.style.bottom = 'auto';

        if (e.cancelable) e.preventDefault();
      }

      function onPointerUp() {
        document.removeEventListener('touchmove', onPointerMove);
        document.removeEventListener('touchend', onPointerUp);
        document.removeEventListener('mousemove', onPointerMove);
        document.removeEventListener('mouseup', onPointerUp);

        if (hasDragged) {
          const rect = aiFloatingIcon.getBoundingClientRect();
          localStorage.setItem(LS_POSITION_KEY, JSON.stringify({
            left: rect.left,
            top: rect.top
          }));
        } else {
          restoreCoach();
        }
      }

      aiFloatingIcon.addEventListener('mousedown', onPointerDown);
      aiFloatingIcon.addEventListener('touchstart', onPointerDown, { passive: false });
    }

    window.addEventListener('resize', () => {
      if (aiFloatingIcon && aiFloatingIcon.style.left && !aiFloatingIcon.classList.contains('d-none')) {
        const iconWidth = aiFloatingIcon.offsetWidth || 56;
        const iconHeight = aiFloatingIcon.offsetHeight || 56;
        const currentLeft = parseFloat(aiFloatingIcon.style.left);
        const currentTop = parseFloat(aiFloatingIcon.style.top);
        const clampedX = Math.max(0, Math.min(currentLeft, window.innerWidth - iconWidth));
        const clampedY = Math.max(0, Math.min(currentTop, window.innerHeight - iconHeight));
        aiFloatingIcon.style.left = clampedX + 'px';
        aiFloatingIcon.style.top = clampedY + 'px';
      }
    });

    initFloatingIcon();

    /* =========================================================
       SET GOAL BUTTON & DYNAMIC LABELS UPDATE
       ========================================================= */
    const setGoalBtn = document.getElementById('setGoalBtn');
    const LS_DAILY_GOAL = 'lifeassist-daily-study-goal';
    let dailyGoalHours = parseFloat(localStorage.getItem(LS_DAILY_GOAL)) || 6.0;

    const dailyGoalValEl = document.getElementById('dailyGoalValueLabel');
    if (dailyGoalValEl) {
      dailyGoalValEl.textContent = `${String(Math.floor(dailyGoalHours)).padStart(2, '0')}:${String(Math.round((dailyGoalHours % 1) * 60)).padStart(2, '0')} hrs`;
    }

    if (setGoalBtn) {
      setGoalBtn.addEventListener('click', () => {
        const valStr = prompt('Enter your target daily study hours:', dailyGoalHours);
        if (valStr !== null) {
          const val = parseFloat(valStr);
          if (!isNaN(val) && val > 0) {
            dailyGoalHours = val;
            localStorage.setItem(LS_DAILY_GOAL, val);
            if (dailyGoalValEl) {
              dailyGoalValEl.textContent = `${String(Math.floor(val)).padStart(2, '0')}:${String(Math.round((val % 1) * 60)).padStart(2, '0')} hrs`;
            }
            showToast('Goals Updated', `Daily study target set to ${val} hours!`);
          } else {
            showToast('Invalid Input', 'Please enter a valid positive number.');
          }
        }
      });
    }

    /* =========================================================
       SEARCH INPUT: FILTER SUBJECTS BY NAME
       ========================================================= */
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        const cards = subjectsRow.querySelectorAll('.subject-card');
        const emptyStateEl = subjectsRow.querySelector('.empty-state');
        let visibleCount = 0;

        cards.forEach(card => {
          const nameEl = card.querySelector('.subject-name');
          if (nameEl) {
            const name = nameEl.textContent.toLowerCase();
            if (name.includes(query)) {
              card.style.display = '';
              visibleCount++;
            } else {
              card.style.display = 'none';
            }
          }
        });

        // Toggle matching empty state message if query has zero matches and we are not natively empty
        if (subjects.length > 0) {
          let searchEmpty = document.getElementById('searchEmptyMessage');
          if (visibleCount === 0) {
            if (!searchEmpty) {
              searchEmpty = document.createElement('div');
              searchEmpty.id = 'searchEmptyMessage';
              searchEmpty.className = 'empty-state py-3';
              searchEmpty.innerHTML = `
                <div class="empty-state-title fs-6">No matching subjects</div>
                <div class="empty-state-desc">Try searching for a different keyword.</div>
              `;
              subjectsRow.appendChild(searchEmpty);
            }
          } else {
            if (searchEmpty) searchEmpty.remove();
          }
        }
      });
    }

    /* Restore today's study time from LocalStorage */
    const savedTodayTime = localStorage.getItem('lifeassist-today-time');
    if (savedTodayTime && document.getElementById('totalStudyTimeLabel')) {
      document.getElementById('totalStudyTimeLabel').textContent = savedTodayTime;
    }

    /* Initializers for Study Hub */
    renderSubjects();
    onSubjectSelected();
    renderResources();
    renderTasks();
    loadTimerState();
  }

});
