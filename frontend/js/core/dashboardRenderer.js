/**
 * LifeAssist AI — Dashboard Renderer
 * Subscribes to StateManager and dynamically updates Dashboard widgets, counters, and Chart.js graphics.
 * Guarantees zero baseline stats for new users and live sync with backend SQLite DB.
 */

import { StateManager } from "./stateManager.js";
import { NotificationManager } from "./notificationManager.js";
import { Utils } from "./utils.js";
import { DateManager } from "./dateManager.js";

function getWeeklyChartData(daysMap = {}) {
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
}

class DashboardRendererClass {
  constructor() {
    this.chartInstance = null;
    this.isBound = false;
  }

  /**
   * Initializes Dashboard bindings, loads backend summary if logged in, and subscribes to StateManager.
   */
  async init() {
    await StateManager.init();

    // Bind date display
    const dateEl = document.getElementById("currentDate");
    if (dateEl) {
      dateEl.textContent = DateManager.formatDisplayDate(new Date());
    }

    // Bind user profile name
    try {
      const rawUser = localStorage.getItem("user");
      if (rawUser) {
        const u = JSON.parse(rawUser);
        const nameEl = document.getElementById("welcomeUserName");
        if (nameEl && u.full_name) {
          nameEl.textContent = u.full_name.split(" ")[0];
        }
      }
    } catch (e) {}

    // Bind dark mode
    const darkModeBtn = document.getElementById("darkModeBtn");
    const LS_DARK_MODE = "lifeassist-dark-mode";
    const applyDarkMode = (isDark) => {
      document.body.classList.toggle("dark-mode", isDark);
      const icon = darkModeBtn ? darkModeBtn.querySelector("i") : null;
      if (icon) {
        icon.className = isDark ? "bi bi-sun" : "bi bi-moon-stars";
      }
    };
    applyDarkMode(localStorage.getItem(LS_DARK_MODE) === "true");
    if (darkModeBtn) {
      darkModeBtn.addEventListener("click", () => {
        const isDark = document.body.classList.toggle("dark-mode");
        localStorage.setItem(LS_DARK_MODE, isDark ? "true" : "false");
        applyDarkMode(isDark);
        // Dispatch themechange so Chart.js redraws on theme toggle
        document.dispatchEvent(new CustomEvent("themechange", { detail: { isDark } }));
      });
    }

    // Fetch fresh dashboard data from backend SQLite if token exists
    await this.fetchBackendSummary();

    // Render initial state
    this.render(StateManager.getState());

    // Subscribe to state changes
    if (!this.isBound) {
      StateManager.subscribe((state) => this.render(state));
      this.isBound = true;
    }

    // Task toggle click delegation
    this.bindTaskToggleListeners();
  }

  /**
   * Attempts to fetch backend SQLite dashboard summary for authenticated user.
   */
  async fetchBackendSummary() {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) return;
      const res = await fetch("http://127.0.0.1:8000/dashboard/summary", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const summary = await res.json();
        // Update today's state tree with backend figures (Study Hub is fully backend backed)
        await StateManager.updateToday("study", {
          focusMinutes: Math.round(summary.study_hours * 60),
          recentSubject: summary.recent_subject
        });
        
        // Only update fitness if backend returned actual workouts
        if (summary.workout_minutes > 0 || (summary.workout_title && summary.workout_title !== "None")) {
          await StateManager.updateToday("fitness", {
            workoutName: summary.workout_title,
            durationMinutes: summary.workout_minutes
          });
        }
        
        // Only update nutrition if backend returned actual meal/water logging
        if (summary.calories > 0 || summary.protein > 0 || summary.water_liters > 0) {
          await StateManager.updateToday("nutrition", {
            calories: summary.calories,
            calorieGoal: summary.calorie_goal || 2200,
            protein: summary.protein,
            proteinGoal: summary.protein_goal || 150,
            carbs: summary.carbs,
            fats: summary.fat,
            water: summary.water_liters,
            waterGoal: summary.water_goal || 3.0
          });
        }
        
        // Only update journal mood if backend returned logged entries
        if (summary.journal_entries_count > 0) {
          await StateManager.updateToday("journal", {
            mood: summary.journal_mood
          });
        }
      }
    } catch (e) {
      console.warn("[DashboardRenderer] Backend summary sync offline or unavailable:", e);
    }
  }

  /**
   * Renders all dynamic components on the Dashboard.
   */
  render(state) {
    if (!state || !state.days) return;

    const todayState = StateManager.getToday();
    const settings = state.settings || {};
    const weeklyData = getWeeklyChartData(state.days);
    const notifications = NotificationManager.generateNotifications(state);
    const tasks = todayState.planner?.tasks || [];

    // 1. Render Statistical Metric Cards
    this.renderStatsCards(todayState, settings);

    // 2. Render Today's Tasks
    this.renderTasks(tasks);

    // 3. Render Weekly Progress Chart
    this.renderWeeklyChart(weeklyData);

    // 4. Render Notifications Badge
    this.renderNotifications(notifications);
  }

  /**
   * Updates metric cards (Study Hours, Workout, Protein, Water, Journal).
   */
  renderStatsCards(todayState, settings) {
    // 1. Study Hub
    const focusMins = Number(todayState.study?.focusMinutes) || 0;
    const studyHours = Number((focusMins / 60).toFixed(1));
    const studyGoalHours = Number(settings.dailyStudyGoalHours) || 6.0;
    const recentSubject = todayState.study?.recentSubject || "None";
    
    const studyHoursEl = document.getElementById("studyHoursValue");
    if (studyHoursEl) studyHoursEl.textContent = studyHours;
    const studyGoalEl = document.getElementById("studyGoalValue");
    if (studyGoalEl) studyGoalEl.textContent = focusMins > 0 ? `/ ${studyGoalHours} hrs goal` : "No data yet";
    const studyFill = document.getElementById("studyProgressFill");
    if (studyFill) studyFill.style.width = `${Math.min(100, Utils.calcPercentage(studyHours, studyGoalHours))}%`;
    const recentSubEl = document.getElementById("recentSubjectLabel");
    if (recentSubEl) recentSubEl.textContent = `Recent: ${recentSubject}`;

    // 2. Fitness Hub
    const workoutName = todayState.fitness?.workoutName || "No workout completed";
    const workoutDuration = Number(todayState.fitness?.durationMinutes) || 0;
    const workoutsList = todayState.fitness?.workouts || [];
    let setsCompleted = 0;
    workoutsList.forEach(w => {
      if (w.sets) {
        setsCompleted += w.sets.filter(s => s.completed).length;
      }
    });
    const exerciseCount = workoutsList.length;

    const workoutDurationEl = document.getElementById("workoutDurationValue");
    if (workoutDurationEl) workoutDurationEl.textContent = workoutDuration;
    const workoutGoalEl = document.getElementById("workoutGoalValue");
    if (workoutGoalEl) workoutGoalEl.textContent = workoutDuration > 0 ? `Workout: ${workoutName}` : "No workout completed";
    const workoutFill = document.getElementById("workoutProgressFill");
    if (workoutFill) workoutFill.style.width = `${workoutDuration > 0 ? 100 : 0}%`;
    const fitnessMetaEl = document.getElementById("fitnessMetaLabel");
    if (fitnessMetaEl) fitnessMetaEl.textContent = `${setsCompleted} sets · ${exerciseCount} exercises`;

    // 3. Nutrition Hub
    const calories = Number(todayState.nutrition?.calories) || 0;
    const calorieGoal = Number(settings.dailyCalorieGoal) || 2000;
    const protein = Number(todayState.nutrition?.protein) || 0;
    const proteinGoal = Number(settings.dailyProteinGoal) || 150;
    const carbs = Number(todayState.nutrition?.carbs) || 0;
    const fats = Number(todayState.nutrition?.fats) || 0;
    const mealsCount = todayState.nutrition?.meals ? todayState.nutrition.meals.length : 0;

    const nutritionCaloriesEl = document.getElementById("nutritionCaloriesValue");
    if (nutritionCaloriesEl) nutritionCaloriesEl.textContent = calories;
    const nutritionGoalEl = document.getElementById("nutritionGoalValue");
    if (nutritionGoalEl) nutritionGoalEl.textContent = `/ ${calorieGoal} kcal goal`;
    const nutritionFill = document.getElementById("nutritionProgressFill");
    if (nutritionFill) nutritionFill.style.width = `${Math.min(100, Utils.calcPercentage(calories, calorieGoal))}%`;
    const nutritionMetaEl = document.getElementById("nutritionMetaLabel");
    if (nutritionMetaEl) nutritionMetaEl.textContent = `P: ${protein}g / ${proteinGoal}g · C: ${carbs}g · F: ${fats}g · Meals: ${mealsCount}`;

    // 4. Water Intake
    const water = Number(todayState.nutrition?.water) || 0;
    const waterGoal = Number(settings.dailyWaterGoal) || 3.0;

    const waterIntakeEl = document.getElementById("waterIntakeValue");
    if (waterIntakeEl) waterIntakeEl.textContent = water;
    const waterGoalEl = document.getElementById("waterGoalValue");
    if (waterGoalEl) waterGoalEl.textContent = `/ ${waterGoal} L goal`;
    const waterFill = document.getElementById("waterProgressFill");
    if (waterFill) waterFill.style.width = `${Math.min(100, Utils.calcPercentage(water, waterGoal))}%`;

    // 5. Journal Hub
    const mood = todayState.journal?.mood || "Neutral";
    const entries = todayState.journal?.entries || [];
    const latestEntry = entries.length > 0 ? entries[entries.length - 1] : null;
    const moodEmojiMap = {
      happy: "😊 Happy",
      sad: "😢 Sad",
      neutral: "😐 Neutral",
      stressed: "😫 Stressed",
      motivated: "🔥 Motivated",
      tired: "😴 Tired"
    };

    const journalMoodEl = document.getElementById("journalMoodValue");
    if (journalMoodEl) journalMoodEl.textContent = moodEmojiMap[mood] || mood;
    const journalGoalEl = document.getElementById("journalMetaLabel");
    if (journalGoalEl) journalGoalEl.textContent = `${entries.length} entries today`;
    const journalFill = document.getElementById("journalProgressFill");
    if (journalFill) journalFill.style.width = `${entries.length > 0 ? 100 : 0}%`;
    const latestEntryEl = document.getElementById("journalLatestEntryLabel");
    if (latestEntryEl) {
      if (latestEntry) {
        latestEntryEl.textContent = `Last: "${latestEntry.title || latestEntry.content.slice(0, 20) + '...'}"`;
      } else {
        latestEntryEl.textContent = "No entries logged today";
      }
    }
  }

  /**
   * Renders today's task list in dashboard.
   */
  renderTasks(tasks = []) {
    const container = document.getElementById("taskList");
    if (!container) return;

    const pendingTasks = tasks.filter(t => !t.completed).length;
    const completedTasks = tasks.filter(t => t.completed).length;
    const plannerSummaryEl = document.getElementById("plannerTasksSummary");
    if (plannerSummaryEl) {
      plannerSummaryEl.textContent = `${pendingTasks} pending · ${completedTasks} completed`;
    }

    if (tasks.length === 0) {
      container.innerHTML = `<li class="task-item"><div class="task-info"><div class="task-title">No tasks scheduled for today</div></div></li>`;
      return;
    }

    container.innerHTML = tasks
      .map((t) => {
        const iconClass = t.completed ? "bi-check-circle-fill" : "bi-circle";
        const doneAttr = t.completed ? "true" : "false";
        let iconBoxBg = "bg-purple-soft";
        let iconColor = "text-purple";

        if (t.category === "fitness") {
          iconBoxBg = "bg-green-soft";
          iconColor = "text-green";
        } else if (t.category === "journal") {
          iconBoxBg = "bg-orange-soft";
          iconColor = "text-orange";
        }

        return `
          <li class="task-item" data-done="${doneAttr}" data-id="${t.id}">
            <div class="task-icon-box ${iconBoxBg}"><i class="bi bi-mortarboard ${iconColor}"></i></div>
            <div class="task-info">
              <div class="task-time">${t.time || "Today"}</div>
              <div class="task-title">${t.title}</div>
            </div>
            <button class="task-status-btn" data-task-id="${t.id}" aria-label="Toggle task complete">
              <i class="bi ${iconClass}"></i>
            </button>
          </li>
        `;
      })
      .join("");
  }

  /**
   * Binds task completion toggles.
   */
  bindTaskToggleListeners() {
    const container = document.getElementById("taskList");
    if (!container) return;

    container.addEventListener("click", async (e) => {
      const btn = e.target.closest(".task-status-btn");
      if (!btn) return;

      const taskId = btn.dataset.taskId;
      const today = StateManager.getToday();
      const tasks = today.planner?.tasks || [];

      const updatedTasks = tasks.map((t) => {
        if (t.id === taskId) {
          return { ...t, completed: !t.completed };
        }
        return t;
      });

      await StateManager.updateToday("planner", { tasks: updatedTasks });
    });
  }

  /**
   * Renders weekly progress Chart.js canvas.
   */
  renderWeeklyChart(weeklyData) {
    const canvas = document.getElementById("weeklyChart");
    if (!canvas || typeof window.Chart === "undefined") return;

    if (this.chartInstance) {
      this.chartInstance.data.labels = weeklyData.labels;
      this.chartInstance.data.datasets[0].data = weeklyData.studyHours;
      this.chartInstance.data.datasets[1].data = weeklyData.workoutHours;
      this.chartInstance.data.datasets[2].data = weeklyData.protein;
      this.chartInstance.update();
      return;
    }

    const ctx = canvas.getContext("2d");
    this.chartInstance = new window.Chart(ctx, {
      type: "bar",
      data: {
        labels: weeklyData.labels,
        datasets: [
          {
            label: "Study (hrs)",
            data: weeklyData.studyHours,
            backgroundColor: "#7C4DFF",
            borderRadius: 6,
          },
          {
            label: "Workout (hrs)",
            data: weeklyData.workoutHours,
            backgroundColor: "#17B26A",
            borderRadius: 6,
          },
          {
            label: "Protein (g)",
            data: weeklyData.protein,
            backgroundColor: "#FF8A3D",
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: "#E4E0F5" } },
        },
      },
    });
  }

  /**
   * Renders notification count badge.
   */
  renderNotifications(notifications = []) {
    const badge = document.getElementById("notifBadge");
    if (badge) {
      badge.textContent = notifications.length;
      badge.style.display = notifications.length > 0 ? "inline-block" : "none";
    }
  }
}

export const DashboardRenderer = new DashboardRendererClass();

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => DashboardRenderer.init());
}
