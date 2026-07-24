/**
 * LifeAssist AI — Notification Manager
 * Manages system notification lists, streak alerts, and unread badge counters.
 */

import { StreakManager } from "./streakManager.js";
import { AnalyticsEngine } from "./analyticsEngine.js";

export const NotificationManager = {
  /**
   * Generates dynamic system notifications from state.
   */
  generateNotifications(state = { days: {} }) {
    const notifications = [];
    const studyStreak = StreakManager.getStudyStreak(state.days).currentStreak;
    const todayState = state.days?.[Object.keys(state.days).sort().pop()] || {};
    const goals = AnalyticsEngine.getRemainingGoals(todayState, state.settings || {});

    if (studyStreak >= 1) {
      notifications.push({
        id: "notif_study_streak",
        title: `You hit your ${studyStreak}-day study streak!`,
        time: "10 min ago",
        icon: "bi-trophy-fill text-warning",
        read: false,
      });
    }

    if (goals.remainingWater > 0) {
      notifications.push({
        id: "notif_water_remind",
        title: `Drink ${goals.remainingWater}L more water to hit today's goal`,
        time: "1 hr ago",
        icon: "bi-cup-straw text-info",
        read: false,
      });
    }

    if (goals.workoutStatus !== "completed") {
      notifications.push({
        id: "notif_workout_remind",
        title: `Scheduled Workout: ${goals.workoutName} is pending`,
        time: "3 hrs ago",
        icon: "bi-lightning-charge-fill text-danger",
        read: false,
      });
    }

    return notifications;
  }
};
