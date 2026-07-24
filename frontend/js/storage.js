/* ============================================================
   Storage Module — LifeAssist AI Fitness Hub
   Handles all LocalStorage persistence using unique keys.
============================================================ */

const KEYS = {
  CURRENT_WORKOUT: 'fitness_currentWorkout',
  WORKOUT_PLANS: 'fitness_workoutPlans',
  WORKOUT_HISTORY: 'fitness_workoutHistory',
  PERSONAL_RECORDS: 'fitness_personalRecords',
  RECENT_EXERCISES: 'fitness_recentExercises',
  SETTINGS: 'fitness_settings'
};

const Storage = {
  getCurrentWorkout() {
    try {
      const raw = localStorage.getItem(KEYS.CURRENT_WORKOUT);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.error("Error reading current workout from storage", e);
      return null;
    }
  },
  saveCurrentWorkout(workout) {
    try {
      if (workout) {
        localStorage.setItem(KEYS.CURRENT_WORKOUT, JSON.stringify(workout));
      } else {
        localStorage.removeItem(KEYS.CURRENT_WORKOUT);
      }
    } catch (e) {
      console.error("Error saving current workout to storage", e);
    }
  },

  getWorkoutPlans() {
    try {
      const raw = localStorage.getItem(KEYS.WORKOUT_PLANS);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error("Error reading workout plans from storage", e);
      return [];
    }
  },
  saveWorkoutPlans(plans) {
    try {
      localStorage.setItem(KEYS.WORKOUT_PLANS, JSON.stringify(plans));
    } catch (e) {
      console.error("Error saving workout plans to storage", e);
    }
  },

  getWorkoutHistory() {
    try {
      const raw = localStorage.getItem(KEYS.WORKOUT_HISTORY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error("Error reading workout history from storage", e);
      return [];
    }
  },
  saveWorkoutHistory(history) {
    try {
      localStorage.setItem(KEYS.WORKOUT_HISTORY, JSON.stringify(history));
    } catch (e) {
      console.error("Error saving workout history to storage", e);
    }
  },

  getPersonalRecords() {
    try {
      const raw = localStorage.getItem(KEYS.PERSONAL_RECORDS);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      console.error("Error reading personal records from storage", e);
      return {};
    }
  },
  savePersonalRecords(records) {
    try {
      localStorage.setItem(KEYS.PERSONAL_RECORDS, JSON.stringify(records));
    } catch (e) {
      console.error("Error saving personal records to storage", e);
    }
  },

  getRecentExercises() {
    try {
      const raw = localStorage.getItem(KEYS.RECENT_EXERCISES);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error("Error reading recent exercises from storage", e);
      return [];
    }
  },
  saveRecentExercises(recent) {
    try {
      localStorage.setItem(KEYS.RECENT_EXERCISES, JSON.stringify(recent));
    } catch (e) {
      console.error("Error saving recent exercises to storage", e);
    }
  },

  getSettings() {
    try {
      const raw = localStorage.getItem(KEYS.SETTINGS);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      console.error("Error reading settings from storage", e);
      return {};
    }
  },
  saveSettings(settings) {
    try {
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.error("Error saving settings to storage", e);
    }
  }
};

window.Storage = Storage;
