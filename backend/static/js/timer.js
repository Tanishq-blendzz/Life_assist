/* ============================================================
   Timer Module — LifeAssist AI Fitness Hub
   Handles active workout timer state, calculation, and UI updates.
============================================================ */

const Timer = {
  intervalId: null,
  startTime: null,

  start(savedStartTime) {
    this.stop();
    this.startTime = savedStartTime || Date.now();
    this.update();
    this.intervalId = setInterval(() => this.update(), 1000);
  },

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  },

  getDurationMin() {
    if (!this.startTime) return 0;
    const elapsedSec = Math.max(0, Math.floor((Date.now() - this.startTime) / 1000));
    return Math.max(1, Math.round(elapsedSec / 60)); // minimum 1 min
  },

  update() {
    if (!this.startTime) return;
    const elapsedSec = Math.max(0, Math.floor((Date.now() - this.startTime) / 1000));
    
    const h = String(Math.floor(elapsedSec / 3600)).padStart(2, '0');
    const m = String(Math.floor((elapsedSec % 3600) / 60)).padStart(2, '0');
    const s = String(elapsedSec % 60).padStart(2, '0');
    
    const timerEl = document.getElementById('wwTimer');
    if (timerEl) {
      timerEl.textContent = `${h}:${m}:${s}`;
    }

    const durMin = Math.round(elapsedSec / 60);
    const durText = `${durMin} min`;
    
    const durEl = document.getElementById('wwDuration');
    if (durEl) durEl.textContent = durText;
    
    const sumDurEl = document.getElementById('wwSumDuration');
    if (sumDurEl) sumDurEl.textContent = durText;
  }
};

window.Timer = Timer;
