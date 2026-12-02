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

    // Seed dashboard with whatever the nutrition page already saved in its LS keys
    // (handles the case where the user visits Nutrition first then opens Dashboard)
    this.syncFromNutritionLocalStorage();

    // Fetch fresh dashboard data from backend SQLite if token exists
    await this.fetchBackendSummary();

    // Render initial state
    this.render(StateManager.getState());

    // Subscribe to state changes
    if (!this.isBound) {
      StateManager.subscribe((state) => this.render(state));
      this.isBound = true;
    }

    // Cross-tab sync: Nutrition page writes nh_meals / nh_water → pick up instantly
    window.addEventListener("storage", (e) => {
      if (e.key === "nh_meals" || e.key === "nh_water" || e.key === "nh_goals") {
        this.syncFromNutritionLocalStorage();
      }
    });

    // Same-tab sync: if Nutrition Hub is somehow open in the same tab context,
    // the nutrition:updated custom event carries the fresh payload directly.
    window.addEventListener("nutrition:updated", (e) => {
      if (e.detail) {
        StateManager.updateToday("nutrition", e.detail);
      }
    });

    // Periodic polling: re-fetch backend summary every 30 s for live sync
    setInterval(() => this.fetchBackendSummary(), 30000);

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
      const apiBase = (typeof window !== "undefined" && window.location && window.location.origin && window.location.origin !== "null") ? window.location.origin : "http://127.0.0.1:8000";
      const res = await fetch(`${apiBase}/dashboard/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const summary = await res.json();

        // Study Hub is fully backend-backed — always sync
        await StateManager.updateToday("study", {
          focusMinutes: Math.round(summary.study_hours * 60),
          recentSubject: summary.recent_subject
        });

        // Only update fitness if backend returned actual workouts
        if (summary.workout_minutes > 0 || (summary.workout_title && summary.workout_title !== "None")) {
          await StateManager.updateToday("fitness", {
            workoutName: summary.workout_title,
            durationMinutes: summary.workout_minutes,
            totalSets: summary.workout_sets || 0,
            exercisesCount: summary.workout_exercises_count || 0
          });
        }

        // Only overwrite nutrition from backend if the backend actually has meal/water data.
        // The nutrition page saves to LocalStorage only (nh_meals, nh_water) — not the backend
        // SQLite DB — so summary.calories/protein/water are 0 for most users. Overwriting with
        // zeros here is what caused the Dashboard to always show 0 after page load.
        if (summary.calories > 0 || summary.protein > 0 || summary.water_liters > 0) {
          await StateManager.updateToday("nutrition", {
            calories: summary.calories,
            calorieGoal: summary.calorie_goal || 2400,
            protein: summary.protein,
            proteinGoal: summary.protein_goal || 150,
            carbs: summary.carbs,
            carbsGoal: 300,
            fats: summary.fat,
            water: summary.water_liters,
            waterGoal: summary.water_goal || 3.0
          });
        }
      }
    } catch (e) {
      console.warn("[DashboardRenderer] Backend summary sync offline or unavailable:", e);
    }
  }

  /**
   * Reads nutrition values directly from the Nutrition Hub's own LocalStorage keys
   * (nh_meals, nh_water, nh_goals) and syncs them into StateManager.
   * This bypasses the module-load race condition where nutrition.js runs before
   * stateManager.js is initialised on the nutrition page.
   */
  syncFromNutritionLocalStorage() {
    try {
      // Use local date (same formula as nutrition.js todayKey()) — NOT toISOString()
      // which returns UTC and mismatches for users in timezones ahead of UTC.
      const _d = new Date();
      const today = _d.getFullYear() + "-" +
                    String(_d.getMonth() + 1).padStart(2, "0") + "-" +
                    String(_d.getDate()).padStart(2, "0");

      // Read goals
      let goals = { calories: 2400, protein: 150, carbs: 250, fat: 80, water: 3 };
      try {
        const rawGoals = localStorage.getItem("nh_goals");
        if (rawGoals) goals = { ...goals, ...JSON.parse(rawGoals) };
      } catch (e) {}

      // Read meals for today
      let meals = [];
      let cal = 0, protein = 0, carbs = 0, fat = 0;
      try {
        const rawMeals = localStorage.getItem("nh_meals");
        if (rawMeals) {
          const mealsByDate = JSON.parse(rawMeals);
          meals = mealsByDate[today] || [];
          meals.forEach(m => {
            cal     += Number(m.totals?.cal)     || 0;
            protein += Number(m.totals?.protein) || 0;
            carbs   += Number(m.totals?.carbs)   || 0;
            fat     += Number(m.totals?.fat)      || 0;
          });
        }
      } catch (e) {}

      // Read water for today
      let waterLiters = 0;
      try {
        const rawWater = localStorage.getItem("nh_water");
        if (rawWater) {
          const waterByDate = JSON.parse(rawWater);
          const waterMl = waterByDate[today] || 0;
          waterLiters = Number((waterMl / 1000).toFixed(1));
        }
      } catch (e) {}

      StateManager.updateToday("nutrition", {
        calories:    Math.round(cal * 10) / 10,
        calorieGoal: goals.calories || 2400,
        protein:     Math.round(protein * 10) / 10,
        proteinGoal: goals.protein  || 150,
        carbs:       Math.round(carbs   * 10) / 10,
        carbsGoal:   goals.carbs    || 300,
        fats:        Math.round(fat     * 10) / 10,
        water:       waterLiters,
        waterGoal:   goals.water    || 3.0,
        meals
      });
    } catch (e) {
      console.warn("[DashboardRenderer] syncFromNutritionLocalStorage failed:", e);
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
   * Updates metric cards (Study Hours, Workout, Protein, Calories, Water).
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
    // totalSets and exercisesCount are now stored directly by syncFitnessToCentralStore
    const totalSets = Number(todayState.fitness?.totalSets) || 0;
    const exercisesCount = Number(todayState.fitness?.exercisesCount) || 0;

    const workoutDurationEl = document.getElementById("workoutDurationValue");
    if (workoutDurationEl) workoutDurationEl.textContent = workoutDuration;
    const workoutGoalEl = document.getElementById("workoutGoalValue");
    if (workoutGoalEl) workoutGoalEl.textContent = workoutDuration > 0 ? `Workout: ${workoutName}` : "No workout completed";
    const workoutFill = document.getElementById("workoutProgressFill");
    if (workoutFill) workoutFill.style.width = `${workoutDuration > 0 ? 100 : 0}%`;
    const fitnessMetaEl = document.getElementById("fitnessMetaLabel");
    if (fitnessMetaEl) fitnessMetaEl.textContent = `${totalSets} sets · ${exercisesCount} exercises`;

    // 3. Protein Card
    const protein = Number(todayState.nutrition?.protein) || 0;
    const proteinGoal = Number(todayState.nutrition?.proteinGoal) || Number(settings.dailyProteinGoal) || 150;
    const mealsCount = todayState.nutrition?.meals ? todayState.nutrition.meals.length : 0;

    const proteinEl = document.getElementById("proteinValue");
    if (proteinEl) proteinEl.textContent = protein;
    const proteinGoalEl = document.getElementById("proteinGoalValue");
    if (proteinGoalEl) proteinGoalEl.textContent = `/ ${proteinGoal}g goal`;
    const proteinFill = document.getElementById("proteinProgressFill");
    if (proteinFill) proteinFill.style.width = `${Math.min(100, Utils.calcPercentage(protein, proteinGoal))}%`;
    const proteinMetaEl = document.getElementById("proteinMetaLabel");
    if (proteinMetaEl) proteinMetaEl.textContent = `${mealsCount} meal${mealsCount !== 1 ? "s" : ""} logged`;

    // 4. Water Intake
    const water = Number(todayState.nutrition?.water) || 0;
    const waterGoal = Number(todayState.nutrition?.waterGoal) || Number(settings.dailyWaterGoal) || 3.0;

    const waterIntakeEl = document.getElementById("waterIntakeValue");
    if (waterIntakeEl) waterIntakeEl.textContent = water;
    const waterGoalEl = document.getElementById("waterGoalValue");
    if (waterGoalEl) waterGoalEl.textContent = `/ ${waterGoal} L goal`;
    const waterFill = document.getElementById("waterProgressFill");
    if (waterFill) waterFill.style.width = `${Math.min(100, Utils.calcPercentage(water, waterGoal))}%`;

    // 5. Calories Card
    const calories = Number(todayState.nutrition?.calories) || 0;
    const calorieGoal = Number(todayState.nutrition?.calorieGoal) || Number(settings.dailyCalorieGoal) || 2400;

    const calEl = document.getElementById("caloriesValue");
    if (calEl) calEl.textContent = calories;
    const calGoalEl = document.getElementById("caloriesGoalValue");
    if (calGoalEl) calGoalEl.textContent = `/ ${calorieGoal} kcal goal`;
    const calFill = document.getElementById("caloriesProgressFill");
    if (calFill) calFill.style.width = `${Math.min(100, Utils.calcPercentage(calories, calorieGoal))}%`;
    const calMetaEl = document.getElementById("caloriesMetaLabel");
    if (calMetaEl) calMetaEl.textContent = `${mealsCount} meal${mealsCount !== 1 ? "s" : ""} today`;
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
