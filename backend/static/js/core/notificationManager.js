/**
 * LifeAssist AI — Notification Manager
 * Manages system notification lists, streak alerts, and unread badge counters.
 */

import { StreakManager } from "./streakManager.js";

function getRemainingWaterAndWorkout(todayState = {}, settings = {}) {
  const water = Number(todayState?.nutrition?.water) || 0;
  const waterGoal = Number(todayState?.nutrition?.waterGoal || settings.dailyWaterGoal) || 3.0;
  return {
    remainingWater: Math.max(0, Number((waterGoal - water).toFixed(1))),
    workoutStatus: todayState?.fitness?.status || "pending",
    workoutName: todayState?.fitness?.workoutName || "Chest Workout"
  };
}

export const NotificationManager = {
  /**
   * Generates dynamic system notifications from state.
   */
  generateNotifications(state = { days: {} }) {
    const notifications = [];
    const studyStreak = StreakManager.getStudyStreak(state.days).currentStreak;
    const todayState = state.days?.[Object.keys(state.days).sort().pop()] || {};
    const goals = getRemainingWaterAndWorkout(todayState, state.settings || {});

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
