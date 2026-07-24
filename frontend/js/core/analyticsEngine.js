/**
 * LifeAssist AI — Analytics Engine
 * Computes daily, weekly, monthly, and lifetime aggregations, remaining targets, and Chart.js datasets.
 */

import { DateManager } from "./dateManager.js";
import { Utils } from "./utils.js";

export const AnalyticsEngine = {
  /**
   * Returns remaining daily goals for today.
   */
  getRemainingGoals(todayState = {}, settings = {}) {
    const calories = Number(todayState?.nutrition?.calories) || 0;
    const calorieGoal = Number(todayState?.nutrition?.calorieGoal || settings.dailyCalorieGoal) || 2200;

    const protein = Number(todayState?.nutrition?.protein) || 0;
    const proteinGoal = Number(todayState?.nutrition?.proteinGoal || settings.dailyProteinGoal) || 150;

    const water = Number(todayState?.nutrition?.water) || 0;
    const waterGoal = Number(todayState?.nutrition?.waterGoal || settings.dailyWaterGoal) || 3.0;

    const focusMinutes = Number(todayState?.study?.focusMinutes) || 0;
    const studyGoalMinutes = (Number(todayState?.study?.studyGoalMinutes) || Number(settings.dailyStudyGoalHours) * 60) || 360;

    const tasks = todayState?.planner?.tasks || [];
    const pendingTasksCount = tasks.filter((t) => !t.completed).length;

    return {
      remainingCalories: Math.max(0, calorieGoal - calories),
      remainingProtein: Math.max(0, proteinGoal - protein),
      remainingWater: Math.max(0, Number((waterGoal - water).toFixed(1))),
      remainingStudyMinutes: Math.max(0, studyGoalMinutes - focusMinutes),
      remainingStudyHours: Math.max(0, Number(((studyGoalMinutes - focusMinutes) / 60).toFixed(1))),
      pendingTasksCount: pendingTasksCount,
      workoutStatus: todayState?.fitness?.status || "pending",
      workoutName: todayState?.fitness?.workoutName || "Chest Workout"
    };
  },

  /**
   * Returns last 7 days chart datasets for Chart.js (study hrs, workout hrs, protein g).
   */
  getWeeklyChartData(daysMap = {}) {
    const pastDates = DateManager.getPastDates(7);
    const labels = pastDates.map((dateStr) => DateManager.getDayLabel(dateStr));

    const studyHoursData = [];
    const workoutHoursData = [];
    const proteinData = [];

    pastDates.forEach((dateKey) => {
      const day = daysMap[dateKey] || {};

      const studyMins = Number(day?.study?.focusMinutes) || 0;
      studyHoursData.push(Number((studyMins / 60).toFixed(1)));

      const workoutMins = Number(day?.fitness?.durationMinutes) || (day?.fitness?.status === "completed" ? 60 : 0);
      workoutHoursData.push(Number((workoutMins / 60).toFixed(1)));

      const protein = Number(day?.nutrition?.protein) || 0;
      proteinData.push(protein);
    });

    return {
      labels,
      studyHours: studyHoursData,
      workoutHours: workoutHoursData,
      protein: proteinData
    };
  },

  /**
   * Computes lifetime aggregations across all historical days.
   */
  getLifetimeTotals(daysMap = {}) {
    let totalFocusMinutes = 0;
    let totalWorkoutsCompleted = 0;
    let totalWaterLiters = 0;
    let totalCaloriesLogged = 0;
    let totalProteinGrams = 0;
    let totalJournalEntries = 0;

    Object.values(daysMap).forEach((day) => {
      totalFocusMinutes += Number(day?.study?.focusMinutes) || 0;
      if (day?.fitness?.status === "completed") {
        totalWorkoutsCompleted += 1;
      }
      totalWaterLiters += Number(day?.nutrition?.water) || 0;
      totalCaloriesLogged += Number(day?.nutrition?.calories) || 0;
      totalProteinGrams += Number(day?.nutrition?.protein) || 0;
      totalJournalEntries += (day?.journal?.entries || []).length;
    });

    return {
      totalStudyHours: Number((totalFocusMinutes / 60).toFixed(1)),
      totalWorkoutsCompleted,
      totalWaterLiters: Number(totalWaterLiters.toFixed(1)),
      totalCaloriesLogged,
      totalProteinGrams,
      totalJournalEntries
    };
  }
};
