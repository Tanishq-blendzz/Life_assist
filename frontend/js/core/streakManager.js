/**
 * LifeAssist AI — Streak Manager
 * Computes active and longest streaks across workout, study, and daily activity logs.
 */

import { DateManager } from "./dateManager.js";

export const StreakManager = {
  /**
   * Computes streak metrics for a given criteria function across days history.
   */
  computeStreak(daysMap = {}, criteriaFn = () => false) {
    const todayKey = DateManager.getTodayKey();
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    // Sort date keys in ascending order
    const sortedDates = Object.keys(daysMap).sort();
    if (sortedDates.length === 0) {
      return { currentStreak: 0, longestStreak: 0 };
    }

    for (let i = 0; i < sortedDates.length; i++) {
      const dateKey = sortedDates[i];
      const dayData = daysMap[dateKey];

      if (criteriaFn(dayData)) {
        tempStreak++;
        if (tempStreak > longestStreak) {
          longestStreak = tempStreak;
        }
      } else {
        tempStreak = 0;
      }
    }

    // Determine current streak ending today or yesterday
    const pastDates = DateManager.getPastDates(30).reverse();
    for (const dateKey of pastDates) {
      const dayData = daysMap[dateKey];
      if (dayData && criteriaFn(dayData)) {
        currentStreak++;
      } else if (dateKey === todayKey) {
        // If today hasn't met criteria yet, check yesterday
        continue;
      } else {
        break;
      }
    }

    return { currentStreak, longestStreak };
  },

  /**
   * Calculates workout streak (completed workouts).
   */
  getWorkoutStreak(daysMap = {}) {
    return this.computeStreak(daysMap, (day) => {
      return day?.fitness?.status === "completed" || (day?.fitness?.workouts && day.fitness.workouts.length > 0);
    });
  },

  /**
   * Calculates study streak (study focus minutes >= 30 mins).
   */
  getStudyStreak(daysMap = {}) {
    return this.computeStreak(daysMap, (day) => {
      return (day?.study?.focusMinutes || 0) >= 30;
    });
  },

  /**
   * Calculates overall activity streak (any workout OR study OR meal logged).
   */
  getOverallStreak(daysMap = {}) {
    return this.computeStreak(daysMap, (day) => {
      const hasWorkout = day?.fitness?.status === "completed";
      const hasStudy = (day?.study?.focusMinutes || 0) > 0;
      const hasNutrition = (day?.nutrition?.calories || 0) > 0 || (day?.nutrition?.water || 0) > 0;
      return hasWorkout || hasStudy || hasNutrition;
    });
  }
};
