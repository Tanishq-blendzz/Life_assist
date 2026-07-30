/* ============================================================
   UI Module — LifeAssist AI Fitness Hub
   Handles modals, transitions, toasts, and styling triggers.
============================================================ */

const UI = {
  toastTimer: null,

  showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.remove('hidden');
    t.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      t.classList.remove('show');
      t.classList.add('hidden');
    }, 2400);
  },

  openModal(modalId) {
    const m = document.getElementById(modalId);
    if (m) {
      m.classList.remove('hidden');
      m.classList.add('show');
    }
  },

  closeModal(modalId) {
    const m = document.getElementById(modalId);
    if (m) {
      m.classList.remove('show');
      m.classList.add('hidden');
      
      // Unload animated GIF/video when details modal is closed
      if (modalId === 'exerciseLoggerModal') {
        const gifPreview = document.getElementById('loggerGifPreview');
        const videoPreview = document.getElementById('loggerVideoPreview');
        if (gifPreview) gifPreview.src = '';
        if (videoPreview) {
          videoPreview.pause();
          videoPreview.src = '';
        }
      }
    }
  },

  showWorkoutWorkspace() {
    const dash = document.getElementById('dashboardView');
    const ww = document.getElementById('workoutWorkspace');
    if (dash && ww) {
      dash.classList.add('hidden');
      ww.classList.remove('hidden');
    }
  },

  hideWorkoutWorkspace() {
    const dash = document.getElementById('dashboardView');
    const ww = document.getElementById('workoutWorkspace');
    if (dash && ww) {
      ww.classList.add('hidden');
      dash.classList.remove('hidden');
    }
  }
};

window.UI = UI;
