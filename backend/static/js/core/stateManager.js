/**
 * LifeAssist AI — State Manager
 * Central reactive state store with date-indexed history, midnight rollover, and pub/sub broadcasting.
 */

import { storageAdapter } from "./storageAdapter.js";
import { DateManager } from "./dateManager.js";
import { Utils } from "./utils.js";

const STATE_EVENT = "lifeassist:statechange";

class StateManagerClass {
  constructor() {
    this.state = this.getInitialStateTree();
    this.isInitialized = false;
  }

  /**
   * Default initial state tree structure.
   */
  getInitialStateTree() {
    const todayKey = DateManager.getTodayKey();
    return {
      lastActiveDate: todayKey,
      days: {
        [todayKey]: this.createEmptyDay(todayKey),
      },
      settings: {
        dailyCalorieGoal: 2200,
        dailyProteinGoal: 150,
        dailyWaterGoal: 3.0,
        dailyStudyGoalHours: 6.0,
      },
    };
  }

  /**
   * Creates a fresh daily record structure.
   */
  createEmptyDay(dateKey) {
    return {
      date: dateKey,
      nutrition: {
        calories: 0,
        calorieGoal: 2200,
        protein: 0,
        proteinGoal: 150,
        carbs: 0,
        fats: 0,
        water: 0,
        waterGoal: 3.0,
        meals: [],
      },
      fitness: {
        workoutName: "No workout completed",
        status: "pending", // 'pending' | 'completed' | 'skipped'
        durationMinutes: 0,
        workouts: [],
      },
      study: {
        focusMinutes: 0,
        studyGoalMinutes: 360,
        sessionsCount: 0,
        sessions: [],
        recentSubject: "None"
      },
      planner: {
        tasks: [],
      },
      journal: {
        entries: [],
        mood: "Neutral",
      },
    };
  }

  /**
   * Initializes state manager, loading saved data and executing midnight rollover if needed.
   */
  async init() {
    if (this.isInitialized) return this.state;

    const saved = await storageAdapter.loadState();
    if (saved && saved.days) {
      this.state = saved;
    }

    // Check midnight rollover
    this.checkMidnightRollover();

    // Listen for changes from other tabs/pages
    if (typeof window !== "undefined") {
      window.addEventListener("storage", async (e) => {
        if (e.key && (e.key.startsWith("lifeassist_state_user_") || e.key === "lifeassist_global_state_guest")) {
          const freshState = await storageAdapter.loadState();
          if (freshState) {
            this.state = freshState;
            this.notify();
          }
        }
      });
    }

    this.isInitialized = true;
    this.notify();
    return this.state;
  }

  /**
   * Checks if local date rolled over to a new date and initializes fresh counters for today.
   */
  checkMidnightRollover() {
    const todayKey = DateManager.getTodayKey();

    if (!this.state.days) {
      this.state.days = {};
    }

    // If today's key does not exist yet, create a fresh daily record while preserving all past history
    if (!this.state.days[todayKey]) {
      this.state.days[todayKey] = this.createEmptyDay(todayKey);
    }

    this.state.lastActiveDate = todayKey;
    this.persist();
  }

  /**
   * Returns a deep clone of the global state.
   */
  getState() {
    return Utils.deepClone(this.state);
  }

  /**
   * Returns current today's daily record object.
   */
  getToday() {
    const todayKey = DateManager.getTodayKey();
    if (!this.state.days[todayKey]) {
      this.checkMidnightRollover();
    }
    return Utils.deepClone(this.state.days[todayKey]);
  }

  /**
   * Updates today's metrics for a category ('nutrition', 'fitness', 'study', 'planner', 'journal').
   */
  async updateToday(category, updates) {
    if (!this.isInitialized) {
      await this.init();
    }
    const todayKey = DateManager.getTodayKey();
    this.checkMidnightRollover();

    if (!this.state.days[todayKey][category]) {
      this.state.days[todayKey][category] = {};
    }

    // Merge updates into category
    if (typeof updates === "object") {
      this.state.days[todayKey][category] = {
        ...this.state.days[todayKey][category],
        ...updates,
      };
    } else {
      this.state.days[todayKey][category] = updates;
    }

    await this.persist();
    this.notify();
    return this.getToday();
  }

  /**
   * Persists state to storage adapter.
   */
  async persist() {
    await storageAdapter.saveState(this.state);
  }

  /**
   * Emits state change event to subscribers.
   */
  notify() {
    const event = new CustomEvent(STATE_EVENT, { detail: this.getState() });
    window.dispatchEvent(event);
  }

  /**
   * Subscribes a callback listener function to state changes.
   */
  subscribe(callback) {
    const handler = (e) => callback(e.detail);
    window.addEventListener(STATE_EVENT, handler);
    return () => window.removeEventListener(STATE_EVENT, handler);
  }
}

// Global Singleton Export
export const StateManager = new StateManagerClass();
// Assign to window and fire a ready event so non-module scripts can detect availability
if (typeof window !== "undefined") {
  window.StateManager = StateManager;
  // Dispatch after the current module script finishes executing
  // so any non-module <script> that queued a storage flush can now call StateManager
  window.dispatchEvent(new CustomEvent("statemanager:ready"));
}
