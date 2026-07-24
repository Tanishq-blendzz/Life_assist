/**
 * LifeAssist AI — Achievement Manager
 * Evaluates streak and lifetime metrics against unlock criteria to grant badges.
 */

import { StreakManager } from "./streakManager.js";
import { AnalyticsEngine } from "./analyticsEngine.js";

export const AchievementManager = {
  achievements: [
    {
      id: "streak_study_7",
      title: "7-Day Study Master",
      desc: "Maintain a study streak of 7 consecutive days.",
      icon: "bi-trophy-fill",
      category: "study",
      check: (state) => StreakManager.getStudyStreak(state.days).currentStreak >= 7,
    },
    {
      id: "workout_10",
      title: "Iron Will",
      desc: "Complete 10 total workouts.",
      icon: "bi-lightning-charge-fill",
      category: "fitness",
      check: (state) => AnalyticsEngine.getLifetimeTotals(state.days).totalWorkoutsCompleted >= 10,
    },
    {
      id: "water_50",
      title: "Hydration Champion",
      desc: "Log over 50 Liters of water total.",
      icon: "bi-droplet-fill",
      category: "nutrition",
      check: (state) => AnalyticsEngine.getLifetimeTotals(state.days).totalWaterLiters >= 50,
    },
    {
      id: "journal_10",
      title: "Reflective Mind",
      desc: "Write 10 journal entries.",
      icon: "bi-journal-text",
      category: "journal",
      check: (state) => AnalyticsEngine.getLifetimeTotals(state.days).totalJournalEntries >= 10,
    },
  ],

  /**
   * Evaluates state and returns unlocked achievements.
   */
  evaluateAchievements(state = { days: {} }) {
    return this.achievements.map((ach) => {
      const unlocked = ach.check(state);
      return {
        ...ach,
        unlocked,
      };
    });
  }
};
