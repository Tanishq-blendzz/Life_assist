/**
 * LifeAssist AI — Dashboard Renderer
 * Subscribes to StateManager and dynamically updates Dashboard widgets, counters, and Chart.js graphics.
 * Guarantees zero baseline stats for new users and live sync with backend SQLite DB.
 */

import { StateManager } from "./stateManager.js";
import { NotificationManager } from "./notificationManager.js";
import { Utils } from "./utils.js";
import { DateManager } from "./dateManager.js";

function getWeeklyChartData(daysMap = {}, range = "This Week") {
  const count = range === "Last 30 Days" ? 30 : 7;
  let pastDates = DateManager.getPastDates(range === "Last Week" ? 14 : count);
  if (range === "Last Week") {
    pastDates = pastDates.slice(0, 7);
  }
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

const COACH_PERSONAS = {
  study: {
    key: "study",
    mode: "study",
    name: "Study Coach",
    icon: "bi-mortarboard-fill",
    badgeClass: "bg-purple-soft text-purple",
    welcome: "Hi! I'm your Study Coach. Ask me to explain a topic, build a study plan, or quiz you."
  },
  fitness: {
    key: "fitness",
    mode: "fitness",
    name: "Fitness Coach",
    icon: "bi-lightning-charge-fill",
    badgeClass: "bg-green-soft text-green",
    welcome: "Let's train smart! Ask me for a workout routine, exercise form cues, or recovery tips."
  },
  nutrition: {
    key: "nutrition",
    mode: "nutrition",
    name: "Nutrition Coach",
    icon: "bi-egg-fried",
    badgeClass: "bg-orange-soft text-orange",
    welcome: "Let's fuel your day! Ask me for high-protein meal ideas, macro targets, or snack swaps."
  },
  productivity: {
    key: "productivity",
    mode: "coach",
    name: "Productivity Coach",
    icon: "bi-bullseye",
    badgeClass: "bg-blue-soft text-blue",
    welcome: "Ready to stay consistent! Ask me how to structure your day, beat procrastination, or build habits."
  }
};

const LEGACY_MOCK_TASK_TITLES = new Set([
  "dbms - chapter 3: sql",
  "dsa practice - arrays",
  "java revision - oops",
  "dbms - chapter 4: normalization",
  "mock test - dbms",
  "dbms chapter 3",
  "push day (chest, shoulders, triceps)",
  "pull day (back, biceps)",
  "leg day (quads, hamstrings, calves)",
  "rest & core",
  "push/pull/leg day"
]);

const LEGACY_MOCK_PLAN_NAMES = new Set([
  "dbms preparation plan",
  "upper body focus",
  "high protein plan"
]);

const DASHBOARD_RECIPES = [
  {
    id: "chicken-bowl",
    name: "High Protein Chicken Bowl",
    calories: 520,
    protein: 42,
    carbs: 48,
    fat: 14,
    time: "20 mins",
    image: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=400&h=260&fit=crop",
    ingredients: [
      "180g grilled chicken breast, sliced",
      "1 cup cooked quinoa or brown rice",
      "1/2 cup roasted chickpeas",
      "1 cup mixed greens & cherry tomatoes",
      "1 tbsp olive oil + lemon-garlic dressing"
    ],
    steps: [
      "Season chicken breast with paprika, garlic powder, salt, and pepper, then grill 6-7 mins per side.",
      "Cook quinoa or brown rice according to package directions.",
      "Assemble greens, grains, chickpeas, and sliced chicken in a bowl.",
      "Drizzle with lemon-garlic olive oil dressing and serve warm."
    ]
  },
  {
    id: "paneer-tikka-bowl",
    name: "Spiced Paneer & Quinoa Bowl",
    calories: 480,
    protein: 32,
    carbs: 42,
    fat: 18,
    time: "18 mins",
    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=260&fit=crop",
    ingredients: [
      "150g low-fat paneer cubes",
      "3/4 cup cooked quinoa",
      "1/2 cup sautéed bell peppers & onions",
      "2 tbsp Greek yogurt mint chutney"
    ],
    steps: [
      "Toss paneer cubes with turmeric, cumin, chili flakes, and a pinch of salt.",
      "Pan-sear paneer and bell peppers on medium heat for 5-6 minutes until golden.",
      "Serve over warm quinoa and top with Greek yogurt mint dressing."
    ]
  },
  {
    id: "protein-oats",
    name: "Berry Protein Power Oats",
    calories: 390,
    protein: 30,
    carbs: 46,
    fat: 9,
    time: "10 mins",
    image: "https://images.unsplash.com/photo-1517673400267-0251440c45dc?w=400&h=260&fit=crop",
    ingredients: [
      "60g rolled oats",
      "1 scoop whey or plant protein",
      "200ml milk or almond milk",
      "1/2 cup mixed berries & 1 tsp chia seeds"
    ],
    steps: [
      "Simmer oats with milk for 4-5 minutes until creamy.",
      "Remove from heat and stir in protein powder thoroughly.",
      "Top with fresh berries and chia seeds."
    ]
  }
];

class DashboardRendererClass {
  constructor() {
    this.chartInstance = null;
    this.isBound = false;
    this.activeCoachKey = "productivity";
    this.coachMessages = [];
    this.coachSending = false;
    this.coachMinimized = false;
    this.coachExpanded = false;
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

    // AI Coach widget interactions
    this.initCoachWidget();

    // Bottom cards interactions (Log Workout, Write Journal, AI Summary, View Recipe)
    this.bindBottomCardListeners();

    // Header notifications, weekly range selector, and Set New Goals modal
    this.bindDashboardControls();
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
    const weekSelect = document.getElementById("weekSelect");
    const chartRange = weekSelect ? weekSelect.value : "This Week";
    const weeklyData = getWeeklyChartData(state.days, chartRange);
    const notifications = NotificationManager.generateNotifications(state);
    const tasks = todayState.planner?.tasks || [];

    // 1. Render Statistical Metric Cards
    this.renderStatsCards(todayState, settings);

    // 2. Render Today's Tasks (real user tasks + dynamic daily essentials)
    this.renderTasks(tasks, todayState, settings);

    // 3. Render Weekly Progress Chart
    this.renderWeeklyChart(weeklyData);

    // 4. Render Notifications Badge
    this.renderNotifications(notifications);

    // 5. Render Bottom Cards (Recent Workout, Journal Entry, Top Recipe)
    this.renderRecentWorkout();
    this.renderLatestJournal();
    this.renderTopRecipe(todayState, settings);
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
   * Reads custom user tasks from Planner LocalStorage, excluding legacy mock seeds.
   */
  getCustomPlannerTasks(stateTasks = []) {
    const merged = [];
    const seen = new Set();

    const addIfValid = (task) => {
      if (!task || !task.title) return;
      const normalized = task.title.trim().toLowerCase();
      if (!normalized || LEGACY_MOCK_TASK_TITLES.has(normalized)) return;
      if (task.id && String(task.id).startsWith("essential_")) return;
      if (["complete daily protein goal", "hit daily water intake", "log today's workout", "write daily journal reflection"].includes(normalized)) {
        return;
      }
      if (seen.has(normalized)) return;
      seen.add(normalized);
      merged.push(task);
    };

    try {
      const rawPlans = localStorage.getItem("la_plans");
      if (rawPlans) {
        const plans = JSON.parse(rawPlans);
        if (Array.isArray(plans)) {
          plans.forEach((plan) => {
            if (!plan || plan.archived) return;
            const planName = (plan.name || "").trim().toLowerCase();
            const isLegacySeedPlan = LEGACY_MOCK_PLAN_NAMES.has(planName);
            (plan.items || []).forEach((item) => {
              if (isLegacySeedPlan && LEGACY_MOCK_TASK_TITLES.has((item.name || "").trim().toLowerCase())) {
                return;
              }
              if (isLegacySeedPlan && ["breakfast", "lunch", "evening snack", "dinner"].includes((item.name || "").trim().toLowerCase())) {
                return;
              }
              addIfValid({
                id: item.id,
                title: item.name,
                time: item.time || "Today",
                category: (plan.category || "study").toLowerCase(),
                completed: Boolean(item.completed),
                source: "planner"
              });
            });
          });
        }
      }
    } catch (e) {}

    (stateTasks || []).forEach(addIfValid);
    return merged;
  },

  /**
   * Checks whether the user logged at least one journal reflection today.
   */
  hasTodayJournalEntry(todayState) {
    if (todayState?.journal?.entries && todayState.journal.entries.length > 0) {
      return true;
    }
    try {
      const raw = localStorage.getItem("lifeassist_journals_v1");
      if (!raw) return false;
      const entries = JSON.parse(raw);
      if (!Array.isArray(entries)) return false;
      const todayKey = DateManager.getTodayKey();
      return entries.some((entry) => {
        const rawDate = entry.date || entry.createdAt || entry.updatedAt || "";
        return String(rawDate).slice(0, 10) === todayKey;
      });
    } catch (e) {
      return false;
    }
  },

  /**
   * Builds practical daily essentials whose status updates dynamically with user progress.
   */
  buildDailyEssentials(todayState, settings) {
    const manual = todayState?.planner?.manualEssentials || {};

    const protein = Number(todayState?.nutrition?.protein) || 0;
    const proteinGoal = Number(todayState?.nutrition?.proteinGoal) || Number(settings?.dailyProteinGoal) || 150;
    const proteinDone = (proteinGoal > 0 && protein >= proteinGoal) || Boolean(manual["essential_protein"]);

    const water = Number(todayState?.nutrition?.water) || 0;
    const waterGoal = Number(todayState?.nutrition?.waterGoal) || Number(settings?.dailyWaterGoal) || 3.0;
    const waterDone = (waterGoal > 0 && water >= waterGoal) || Boolean(manual["essential_water"]);

    const workoutMins = Number(todayState?.fitness?.durationMinutes) || 0;
    const workoutName = todayState?.fitness?.workoutName || "";
    const workoutLogged = workoutMins > 0 || todayState?.fitness?.status === "completed";
    const workoutDone = workoutLogged || Boolean(manual["essential_workout"]);

    const hasJournal = this.hasTodayJournalEntry(todayState);
    const journalDone = hasJournal || Boolean(manual["essential_journal"]);

    return [
      {
        id: "essential_protein",
        title: "Complete daily protein goal",
        time: `${protein}g / ${proteinGoal}g logged`,
        category: "nutrition",
        icon: "bi-egg-fried",
        completed: proteinDone,
        isEssential: true
      },
      {
        id: "essential_water",
        title: "Hit daily water intake",
        time: `${water} L / ${waterGoal} L`,
        category: "water",
        icon: "bi-droplet-fill",
        completed: waterDone,
        isEssential: true
      },
      {
        id: "essential_workout",
        title: "Log today's workout",
        time: workoutLogged ? `${workoutName || "Workout"} · ${workoutMins} min` : "Not logged yet",
        category: "fitness",
        icon: "bi-lightning-charge-fill",
        completed: workoutDone,
        isEssential: true
      },
      {
        id: "essential_journal",
        title: "Write daily journal reflection",
        time: hasJournal ? "Reflection saved today" : "Take 2 min to reflect",
        category: "journal",
        icon: "bi-journal-text",
        completed: journalDone,
        isEssential: true
      }
    ];
  },

  /**
   * Renders today's task list in dashboard (user tasks + dynamic daily essentials).
   */
  renderTasks(tasks = [], todayState = StateManager.getToday(), settings = {}) {
    const container = document.getElementById("taskList");
    if (!container) return;

    const customTasks = this.getCustomPlannerTasks(tasks);
    const essentials = this.buildDailyEssentials(todayState, settings);
    const combinedTasks = [...customTasks, ...essentials];

    const pendingTasks = combinedTasks.filter(t => !t.completed).length;
    const completedTasks = combinedTasks.filter(t => t.completed).length;
    const plannerSummaryEl = document.getElementById("plannerTasksSummary");
    if (plannerSummaryEl) {
      plannerSummaryEl.textContent = `${pendingTasks} pending · ${completedTasks} completed`;
    }

    container.innerHTML = combinedTasks
      .map((t) => {
        const iconClass = t.completed ? "bi-check-circle-fill" : "bi-circle";
        const doneAttr = t.completed ? "true" : "false";
        let iconBoxBg = "bg-purple-soft";
        let iconColor = "text-purple";
        let categoryIcon = t.icon || "bi-check2-square";

        if (t.category === "fitness") {
          iconBoxBg = "bg-green-soft";
          iconColor = "text-green";
          if (!t.icon) categoryIcon = "bi-lightning-charge-fill";
        } else if (t.category === "nutrition" || t.category === "meal") {
          iconBoxBg = "bg-orange-soft";
          iconColor = "text-orange";
          if (!t.icon) categoryIcon = "bi-egg-fried";
        } else if (t.category === "water") {
          iconBoxBg = "bg-blue-soft";
          iconColor = "text-blue";
        } else if (t.category === "journal") {
          iconBoxBg = "bg-orange-soft";
          iconColor = "text-orange";
          if (!t.icon) categoryIcon = "bi-journal-text";
        } else if (t.category === "study" && !t.icon) {
          categoryIcon = "bi-mortarboard";
        }

        return `
          <li class="task-item" data-done="${doneAttr}" data-id="${t.id}">
            <div class="task-icon-box ${iconBoxBg}"><i class="bi ${categoryIcon} ${iconColor}"></i></div>
            <div class="task-info">
              <div class="task-time">${t.time || "Today"}</div>
              <div class="task-title">${t.title}</div>
            </div>
            <button type="button" class="task-status-btn" data-task-id="${t.id}" data-essential="${t.isEssential ? "true" : "false"}" aria-label="Toggle task complete">
              <i class="bi ${iconClass}"></i>
            </button>
          </li>
        `;
      })
      .join("");
  },

  /**
   * Binds task completion toggles for both daily essentials and custom planner tasks.
   */
  bindTaskToggleListeners() {
    const container = document.getElementById("taskList");
    if (!container) return;

    container.addEventListener("click", async (e) => {
      const btn = e.target.closest(".task-status-btn");
      if (!btn) return;

      const taskId = btn.dataset.taskId;
      const isEssential = btn.dataset.essential === "true";
      const today = StateManager.getToday();

      if (isEssential) {
        const manual = { ...(today.planner?.manualEssentials || {}) };
        manual[taskId] = !manual[taskId];
        await StateManager.updateToday("planner", { manualEssentials: manual });
        return;
      }

      const tasks = today.planner?.tasks || [];
      let foundInState = false;
      const updatedTasks = tasks.map((t) => {
        if (t.id === taskId) {
          foundInState = true;
          return { ...t, completed: !t.completed };
        }
        return t;
      });

      try {
        const rawPlans = localStorage.getItem("la_plans");
        if (rawPlans) {
          const plans = JSON.parse(rawPlans);
          let changed = false;
          plans.forEach((plan) => {
            (plan.items || []).forEach((item) => {
              if (item.id === taskId) {
                item.completed = !item.completed;
                changed = true;
              }
            });
            if (plan.items) {
              plan.completedTasks = plan.items.filter((i) => i.completed).length;
            }
          });
          if (changed) {
            localStorage.setItem("la_plans", JSON.stringify(plans));
          }
        }
      } catch (err) {}

      if (foundInState) {
        await StateManager.updateToday("planner", { tasks: updatedTasks });
      } else {
        this.render(StateManager.getState());
      }
    });
  },

  /**
   * Wires up Dashboard AI Coach cards, Start New Chat, Expand/Maximize, Close/Minimize, and inline AI chat.
   */
  initCoachWidget() {
    const panel = document.getElementById("dashboardCoachPanel");
    if (!panel) return;

    const expandBtn = document.getElementById("coachExpandBtn");
    const closeBtn = document.getElementById("coachCloseBtn");
    const startChatBtn = document.getElementById("startChatBtn");
    const backBtn = document.getElementById("coachBackBtn");
    const chatForm = document.getElementById("dashboardCoachForm");
    const coachCards = panel.querySelectorAll(".coach-card[data-coach]");

    let backdrop = document.getElementById("coachExpandBackdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "coachExpandBackdrop";
      backdrop.className = "coach-expand-backdrop d-none";
      document.body.appendChild(backdrop);
    }

    const syncWindowState = () => {
      panel.classList.toggle("coach-panel-expanded", this.coachExpanded);
      panel.classList.toggle("coach-panel-minimized", this.coachMinimized && !this.coachExpanded);
      backdrop.classList.toggle("d-none", !this.coachExpanded);

      if (expandBtn) {
        const icon = expandBtn.querySelector("i");
        if (icon) {
          icon.className = this.coachExpanded ? "bi bi-arrows-angle-contract" : "bi bi-arrows-angle-expand";
        }
        expandBtn.title = this.coachExpanded ? "Restore size" : "Expand AI Coach";
        expandBtn.setAttribute("aria-label", expandBtn.title);
      }

      if (closeBtn) {
        const icon = closeBtn.querySelector("i");
        if (icon) {
          icon.className = this.coachMinimized && !this.coachExpanded ? "bi bi-chevron-down" : "bi bi-x-lg";
        }
        closeBtn.title = this.coachExpanded
          ? "Close expanded view"
          : (this.coachMinimized ? "Open AI Coach" : "Minimize AI Coach");
        closeBtn.setAttribute("aria-label", closeBtn.title);
      }
    };

    const showSelectorView = () => {
      document.getElementById("coachSelectorView")?.classList.remove("d-none");
      document.getElementById("dashboardCoachChatView")?.classList.add("d-none");
      const titleEl = document.getElementById("coachPanelTitle");
      if (titleEl) titleEl.textContent = "AI Coach";
      const subEl = document.getElementById("coachPanelSubtitle");
      if (subEl) subEl.textContent = "Always here to help you!";
    };

    const openCoachChat = (coachKey = "productivity", resetHistory = true) => {
      const persona = COACH_PERSONAS[coachKey] || COACH_PERSONAS.productivity;
      this.activeCoachKey = persona.key;
      if (this.coachMinimized) {
        this.coachMinimized = false;
        syncWindowState();
      }

      if (resetHistory || this.coachMessages.length === 0) {
        this.coachMessages = [{ sender: "ai", text: persona.welcome }];
      }

      document.getElementById("coachSelectorView")?.classList.add("d-none");
      document.getElementById("dashboardCoachChatView")?.classList.remove("d-none");

      const titleEl = document.getElementById("coachPanelTitle");
      if (titleEl) titleEl.textContent = persona.name;
      const subEl = document.getElementById("coachPanelSubtitle");
      if (subEl) subEl.textContent = "Active AI session";
      const badgeEl = document.getElementById("coachActiveBadge");
      if (badgeEl) badgeEl.textContent = persona.name;
      const fullLinkEl = document.getElementById("coachOpenFullLink");
      if (fullLinkEl) fullLinkEl.href = `/ai-coach?mode=${persona.key}&new=1`;

      this.renderCoachMessages();
      const inputEl = document.getElementById("dashboardCoachInput");
      if (inputEl) {
        inputEl.placeholder = `Message ${persona.name}...`;
        inputEl.focus();
      }
    };

    coachCards.forEach((card) => {
      card.addEventListener("click", () => {
        const key = card.dataset.coach || "productivity";
        openCoachChat(key, true);
      });
    });

    if (startChatBtn) {
      startChatBtn.addEventListener("click", () => {
        openCoachChat(this.activeCoachKey || "productivity", true);
      });
    }

    if (backBtn) {
      backBtn.addEventListener("click", () => {
        showSelectorView();
      });
    }

    if (expandBtn) {
      expandBtn.addEventListener("click", () => {
        if (this.coachMinimized) this.coachMinimized = false;
        this.coachExpanded = !this.coachExpanded;
        syncWindowState();
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        if (this.coachExpanded) {
          this.coachExpanded = false;
        } else {
          this.coachMinimized = !this.coachMinimized;
        }
        syncWindowState();
      });
    }

    backdrop.addEventListener("click", () => {
      if (this.coachExpanded) {
        this.coachExpanded = false;
        syncWindowState();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.coachExpanded) {
        this.coachExpanded = false;
        syncWindowState();
      }
    });

    if (chatForm) {
      chatForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (this.coachSending) return;
        const inputEl = document.getElementById("dashboardCoachInput");
        const sendBtn = document.getElementById("dashboardCoachSendBtn");
        if (!inputEl) return;

        const message = inputEl.value.trim();
        if (!message) return;

        const persona = COACH_PERSONAS[this.activeCoachKey] || COACH_PERSONAS.productivity;
        inputEl.value = "";
        this.coachMessages.push({ sender: "user", text: message });
        this.renderCoachMessages(true);

        this.coachSending = true;
        if (sendBtn) sendBtn.disabled = true;

        try {
          const token = localStorage.getItem("access_token");
          const apiBase = (typeof window !== "undefined" && window.location && window.location.origin && window.location.origin !== "null")
            ? window.location.origin
            : "http://127.0.0.1:8000";

          const headers = { "Content-Type": "application/json" };
          if (token) headers["Authorization"] = `Bearer ${token}`;

          const res = await fetch(`${apiBase}/ai/chat`, {
            method: "POST",
            headers,
            body: JSON.stringify({
              mode: persona.mode,
              action: "general",
              message
            })
          });

          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.detail || `Error ${res.status}`);
          }

          this.coachMessages.push({
            sender: "ai",
            text: data.reply || "I'm ready to help—could you rephrase that?"
          });
        } catch (err) {
          this.coachMessages.push({
            sender: "ai",
            text: err?.message || "Unable to reach the AI Coach right now. Please try again shortly."
          });
        } finally {
          this.coachSending = false;
          if (sendBtn) sendBtn.disabled = false;
          this.renderCoachMessages(false);
          inputEl.focus();
        }
      });
    }
  },

  /**
   * Renders messages inside the Dashboard AI Coach chat view safely.
   */
  renderCoachMessages(isThinking = false) {
    const listEl = document.getElementById("dashboardCoachMessages");
    if (!listEl) return;

    const escapeHtml = (str) => String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

    const formatReply = (text) => escapeHtml(text)
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br>");

    let html = this.coachMessages.map((msg) => {
      const cls = msg.sender === "user" ? "coach-msg user" : "coach-msg ai";
      return `<div class="${cls}"><div class="coach-msg-bubble">${formatReply(msg.text)}</div></div>`;
    }).join("");

    if (isThinking) {
      html += `<div class="coach-msg ai"><div class="coach-msg-bubble coach-msg-thinking">Thinking...</div></div>`;
    }

    listEl.innerHTML = html;
    listEl.scrollTop = listEl.scrollHeight;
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
   * Renders notification count badge and dropdown list.
   */
  renderNotifications(notifications = []) {
    const badge = document.getElementById("notifBadge");
    if (badge) {
      badge.textContent = notifications.length;
      badge.style.display = notifications.length > 0 ? "inline-block" : "none";
    }

    const dropdown = document.getElementById("notifDropdown");
    if (dropdown) {
      if (notifications.length === 0) {
        dropdown.innerHTML = `
          <div class="notif-dropdown-header">Notifications</div>
          <div class="notif-item"><div class="notif-text" style="color:var(--text-muted);">No notifications yet.</div></div>
        `;
      } else {
        dropdown.innerHTML = `<div class="notif-dropdown-header">Notifications</div>` + notifications.map((n) => `
          <div class="notif-item">
            <i class="bi ${n.icon || "bi-bell-fill"} notif-icon text-purple"></i>
            <div>
              <div class="notif-text">${n.title || n.message || ""}</div>
              <div class="notif-time">${n.time || "Just now"}</div>
            </div>
          </div>
        `).join("");
      }
    }
  }

  /**
   * Wires #notifBtn, #weekSelect, and #setGoalsBtn on the Dashboard.
   */
  bindDashboardControls() {
    const notifBtn = document.getElementById("notifBtn");
    const notifDropdown = document.getElementById("notifDropdown");
    if (notifBtn && notifDropdown) {
      notifBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        notifDropdown.classList.toggle("show");
      });
      document.addEventListener("click", (e) => {
        if (!e.target.closest("#notifDropdown") && !e.target.closest("#notifBtn")) {
          notifDropdown.classList.remove("show");
        }
      });
    }

    const weekSelect = document.getElementById("weekSelect");
    if (weekSelect) {
      weekSelect.addEventListener("change", () => {
        const state = StateManager.getState();
        this.renderWeeklyChart(getWeeklyChartData(state.days, weekSelect.value));
      });
    }

    const setGoalsBtn = document.getElementById("setGoalsBtn");
    if (setGoalsBtn) {
      setGoalsBtn.addEventListener("click", () => this.openSetGoalsModal());
    }
  }

  openSetGoalsModal() {
    const state = StateManager.getState();
    const settings = state.settings || {};
    const modalEl = this.ensureDashboardModal("dashboardSetGoalsModal", "Set Daily Goals");
    const bodyEl = document.getElementById("dashboardSetGoalsModalBody");
    const footerEl = document.getElementById("dashboardSetGoalsModalFooter");

    bodyEl.innerHTML = `
      <form id="dashboardGoalsForm" class="d-flex flex-column gap-3">
        <div>
          <label class="form-label fw-semibold small">Daily Study Goal (hours)</label>
          <input type="number" step="0.5" min="0.5" max="16" class="form-control" id="goalStudyInput" value="${settings.dailyStudyGoalHours || 6}">
        </div>
        <div>
          <label class="form-label fw-semibold small">Daily Protein Goal (g)</label>
          <input type="number" min="20" max="400" class="form-control" id="goalProteinInput" value="${settings.dailyProteinGoal || 150}">
        </div>
        <div>
          <label class="form-label fw-semibold small">Daily Calorie Goal (kcal)</label>
          <input type="number" min="800" max="6000" class="form-control" id="goalCalorieInput" value="${settings.dailyCalorieGoal || 2400}">
        </div>
        <div>
          <label class="form-label fw-semibold small">Daily Water Goal (L)</label>
          <input type="number" step="0.5" min="0.5" max="10" class="form-control" id="goalWaterInput" value="${settings.dailyWaterGoal || 3}">
        </div>
      </form>
    `;
    footerEl.innerHTML = `
      <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
      <button type="button" class="btn btn-primary" id="saveDashboardGoalsBtn" style="background:var(--purple); border-color:var(--purple);">Save Goals</button>
    `;

    const bsModal = window.bootstrap?.Modal.getOrCreateInstance(modalEl);
    bsModal?.show();

    document.getElementById("saveDashboardGoalsBtn")?.addEventListener("click", async () => {
      const studyH = parseFloat(document.getElementById("goalStudyInput")?.value) || 6;
      const proteinG = parseInt(document.getElementById("goalProteinInput")?.value, 10) || 150;
      const calK = parseInt(document.getElementById("goalCalorieInput")?.value, 10) || 2400;
      const waterL = parseFloat(document.getElementById("goalWaterInput")?.value) || 3;

      StateManager.state.settings = {
        ...(StateManager.state.settings || {}),
        dailyStudyGoalHours: studyH,
        dailyProteinGoal: proteinG,
        dailyCalorieGoal: calK,
        dailyWaterGoal: waterL
      };
      await StateManager.persist();

      // Sync to Nutrition Hub goals too
      try {
        const rawGoals = localStorage.getItem("nh_goals");
        const nhGoals = rawGoals ? JSON.parse(rawGoals) : {};
        nhGoals.protein = proteinG;
        nhGoals.calories = calK;
        nhGoals.water = waterL;
        localStorage.setItem("nh_goals", JSON.stringify(nhGoals));
      } catch (e) {}

      await StateManager.updateToday("nutrition", {
        proteinGoal: proteinG,
        calorieGoal: calK,
        waterGoal: waterL
      });

      bsModal?.hide();
    });
  }

  /**
   * Renders the most recent logged workout exercises from Fitness Hub history.
   */
  renderRecentWorkout() {
    const listEl = document.getElementById("dashboardWorkoutList");
    if (!listEl) return;

    let history = [];
    try {
      const raw = localStorage.getItem("fitness_workoutHistory");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          history = parsed.filter((h) => h && h.name !== "10 min Cardio");
        }
      }
    } catch (e) {}

    if (history.length === 0) {
      listEl.innerHTML = `
        <li class="workout-item">
          <div class="workout-info">
            <div class="workout-name">No workouts logged yet</div>
            <div class="workout-meta">Start a session in Fitness Hub to see your exercises here.</div>
          </div>
        </li>
      `;
      return;
    }

    const latest = history[history.length - 1];
    const exercises = (latest.exercises || []).slice(0, 3);
    if (exercises.length === 0) {
      listEl.innerHTML = `
        <li class="workout-item">
          <div class="workout-info">
            <div class="workout-name">${latest.name || "Completed Workout"}</div>
            <div class="workout-meta">${latest.durationMin || 0} min · ${latest.date || "Recent"}</div>
          </div>
        </li>
      `;
      return;
    }

    listEl.innerHTML = exercises.map((ex) => {
      const sets = ex.sets || [];
      const setCount = sets.length;
      const topSet = sets[0] || {};
      const meta = setCount > 0
        ? `${topSet.weight || 0} kg × ${topSet.reps || 0} reps × ${setCount} set${setCount !== 1 ? "s" : ""}`
        : (ex.category || "Strength");
      return `
        <li class="workout-item">
          <div class="task-icon-box bg-purple-soft"><i class="bi ${ex.icon || "bi-lightning-charge-fill"} text-purple"></i></div>
          <div class="workout-info">
            <div class="workout-name">${ex.name}</div>
            <div class="workout-meta">${meta}</div>
          </div>
          <div class="workout-delta">
            <span class="delta-value text-green">${setCount} sets</span>
            <span class="delta-label">${latest.date || "Recent"}</span>
          </div>
        </li>
      `;
    }).join("");
  }

  /**
   * Returns the latest saved journal entry from LocalStorage.
   */
  getLatestJournalEntry() {
    try {
      const raw = localStorage.getItem("lifeassist_journals_v1");
      if (!raw) return null;
      const entries = JSON.parse(raw);
      if (!Array.isArray(entries) || entries.length === 0) return null;
      const sorted = entries
        .filter((e) => e && !e.archived && ((e.title && e.title.trim()) || (e.content && e.content.trim())))
        .slice()
        .sort((a, b) => {
          const tA = new Date(a.updatedAt || a.createdAt || a.date || 0).getTime();
          const tB = new Date(b.updatedAt || b.createdAt || b.date || 0).getTime();
          return tB - tA;
        });
      return sorted[0] || entries[0];
    } catch (e) {
      return null;
    }
  }

  /**
   * Renders the latest real journal entry on the Dashboard card.
   */
  renderLatestJournal() {
    const dateEl = document.getElementById("dashboardJournalDate");
    const moodEl = document.getElementById("dashboardJournalMood");
    const previewEl = document.getElementById("journalPreview");
    if (!previewEl) return;

    const latest = this.getLatestJournalEntry();
    if (!latest) {
      if (dateEl) dateEl.textContent = "No entries yet";
      if (moodEl) moodEl.classList.add("d-none");
      previewEl.textContent = "No journal entries yet. Take a moment to write your first reflection.";
      return;
    }

    const rawDate = latest.updatedAt || latest.createdAt || latest.date;
    if (dateEl) {
      try {
        dateEl.textContent = rawDate
          ? new Date(rawDate).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })
          : "Recent";
      } catch (e) {
        dateEl.textContent = "Recent";
      }
    }

    if (moodEl) {
      if (latest.mood && (latest.mood.name || typeof latest.mood === "string")) {
        const moodText = typeof latest.mood === "string"
          ? latest.mood
          : `${latest.mood.emoji || "🙂"} ${latest.mood.name}`;
        moodEl.textContent = moodText;
        moodEl.classList.remove("d-none");
      } else {
        moodEl.classList.add("d-none");
      }
    }

    const snippet = (latest.title ? `${latest.title} — ` : "") + (latest.content || "");
    previewEl.textContent = snippet.trim() || "Reflection logged.";
  }

  /**
   * Selects a dynamic top recipe based on remaining daily protein and calorie goals.
   */
  getRecommendedRecipe(todayState = StateManager.getToday(), settings = {}) {
    const protein = Number(todayState?.nutrition?.protein) || 0;
    const proteinGoal = Number(todayState?.nutrition?.proteinGoal) || Number(settings?.dailyProteinGoal) || 150;
    const calories = Number(todayState?.nutrition?.calories) || 0;
    const calorieGoal = Number(todayState?.nutrition?.calorieGoal) || Number(settings?.dailyCalorieGoal) || 2400;

    const remainingProtein = Math.max(0, proteinGoal - protein);
    const remainingCal = Math.max(0, calorieGoal - calories);

    if (remainingCal > 0 && remainingCal < 430) {
      return DASHBOARD_RECIPES[2]; // Berry Protein Power Oats (390 kcal)
    }
    if (remainingProtein >= 35) {
      return DASHBOARD_RECIPES[0]; // High Protein Chicken Bowl (42g protein)
    }
    return DASHBOARD_RECIPES[1]; // Spiced Paneer & Quinoa Bowl
  }

  /**
   * Renders the Top Recipe For You card dynamically.
   */
  renderTopRecipe(todayState, settings) {
    const recipe = this.getRecommendedRecipe(todayState, settings);
    this.activeRecipe = recipe;

    const imgEl = document.getElementById("dashboardRecipeImg");
    const nameEl = document.getElementById("dashboardRecipeName");
    const statsEl = document.getElementById("dashboardRecipeStats");

    if (imgEl) {
      imgEl.src = recipe.image;
      imgEl.alt = recipe.name;
    }
    if (nameEl) nameEl.textContent = recipe.name;
    if (statsEl) {
      statsEl.innerHTML = `
        <span><i class="bi bi-fire"></i> ${recipe.calories} kcal</span>
        <span><i class="bi bi-egg-fried"></i> ${recipe.protein}g Protein</span>
        <span><i class="bi bi-clock"></i> ${recipe.time}</span>
      `;
    }
  }

  /**
   * Wires bottom card action buttons (Log Workout, Write Journal, AI Summary, View Recipe).
   */
  bindBottomCardListeners() {
    document.getElementById("logWorkoutBtn")?.addEventListener("click", () => {
      window.location.href = "/fitness?action=new-workout";
    });

    document.getElementById("writeJournalBtn")?.addEventListener("click", () => {
      window.location.href = "/journal?action=write";
    });

    document.getElementById("aiSummaryBtn")?.addEventListener("click", () => {
      this.openJournalAISummaryModal();
    });

    document.getElementById("viewRecipeBtn")?.addEventListener("click", () => {
      this.openRecipeModal(this.activeRecipe || this.getRecommendedRecipe());
    });
  }

  ensureDashboardModal(id, title) {
    let modalEl = document.getElementById(id);
    if (!modalEl) {
      modalEl = document.createElement("div");
      modalEl.id = id;
      modalEl.className = "modal fade";
      modalEl.tabIndex = -1;
      modalEl.innerHTML = `
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content" style="border-radius:16px; border:1px solid var(--border); background:var(--surface); color:var(--text-primary);">
            <div class="modal-header" style="border-bottom:1px solid var(--border);">
              <h5 class="modal-title fw-bold" id="${id}Title">${title}</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body" id="${id}Body"></div>
            <div class="modal-footer" id="${id}Footer" style="border-top:1px solid var(--border);"></div>
          </div>
        </div>
      `;
      document.body.appendChild(modalEl);
    } else {
      const titleEl = document.getElementById(`${id}Title`);
      if (titleEl) titleEl.textContent = title;
    }
    return modalEl;
  }

  async openJournalAISummaryModal() {
    const latest = this.getLatestJournalEntry();
    const modalEl = this.ensureDashboardModal("dashboardJournalSummaryModal", "AI Journal Summary");
    const bodyEl = document.getElementById("dashboardJournalSummaryModalBody");
    const footerEl = document.getElementById("dashboardJournalSummaryModalFooter");

    if (!latest || !(latest.content || latest.title)) {
      bodyEl.innerHTML = `<p class="mb-0" style="color:var(--text-secondary);">You haven't written a journal entry yet. Write your first reflection to generate an AI summary.</p>`;
      footerEl.innerHTML = `<a href="/journal?action=write" class="btn btn-primary" style="background:var(--purple); border-color:var(--purple);">Write Journal</a>`;
      window.bootstrap?.Modal.getOrCreateInstance(modalEl).show();
      return;
    }

    bodyEl.innerHTML = `
      <div class="d-flex align-items-center gap-2 py-3">
        <span class="spinner-border spinner-border-sm text-primary" role="status"></span>
        <span>Generating AI reflection summary...</span>
      </div>
    `;
    footerEl.innerHTML = `<a href="/journal" class="btn btn-outline-secondary btn-sm">Open Journal</a>`;
    window.bootstrap?.Modal.getOrCreateInstance(modalEl).show();

    try {
      const token = localStorage.getItem("access_token");
      const apiBase = (typeof window !== "undefined" && window.location && window.location.origin && window.location.origin !== "null")
        ? window.location.origin
        : "http://127.0.0.1:8000";
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const prompt = `Summarize this journal entry in 3 concise bullet points (key takeaway, mood/theme, and 1 gentle next step):\n\nTitle: ${latest.title || "Untitled"}\nContent: ${latest.content || ""}`;
      const res = await fetch(`${apiBase}/ai/chat`, {
        method: "POST",
        headers,
        body: JSON.stringify({ mode: "journal", action: "reflection", message: prompt })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Unable to generate summary");
      const escaped = String(data.reply || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");
      bodyEl.innerHTML = `<div style="font-size:14px; line-height:1.55;">${escaped}</div>`;
    } catch (err) {
      bodyEl.innerHTML = `<p class="text-danger mb-0">${err?.message || "Could not summarize right now. Please try again."}</p>`;
    }
  }

  openRecipeModal(recipe) {
    if (!recipe) return;
    const modalEl = this.ensureDashboardModal("dashboardRecipeModal", recipe.name);
    const bodyEl = document.getElementById("dashboardRecipeModalBody");
    const footerEl = document.getElementById("dashboardRecipeModalFooter");

    bodyEl.innerHTML = `
      <img src="${recipe.image}" alt="${recipe.name}" style="width:100%; height:180px; object-fit:cover; border-radius:12px; margin-bottom:14px;">
      <div class="d-flex flex-wrap gap-3 mb-3" style="font-size:13px; font-weight:600;">
        <span><i class="bi bi-fire text-warning"></i> ${recipe.calories} kcal</span>
        <span><i class="bi bi-egg-fried text-success"></i> ${recipe.protein}g Protein</span>
        <span><i class="bi bi-clock text-primary"></i> ${recipe.time}</span>
      </div>
      <h6 class="fw-bold mb-2">Ingredients</h6>
      <ul class="mb-3" style="font-size:13.5px; padding-left:18px;">
        ${recipe.ingredients.map((i) => `<li>${i}</li>`).join("")}
      </ul>
      <h6 class="fw-bold mb-2">Preparation</h6>
      <ol class="mb-0" style="font-size:13.5px; padding-left:18px;">
        ${recipe.steps.map((s) => `<li>${s}</li>`).join("")}
      </ol>
    `;
    footerEl.innerHTML = `
      <button type="button" class="btn btn-light" data-bs-dismiss="modal">Close</button>
      <a href="/nutrition" class="btn btn-primary" style="background:var(--purple); border-color:var(--purple);">Open Nutrition Hub</a>
    `;
    window.bootstrap?.Modal.getOrCreateInstance(modalEl).show();
  }
}

export const DashboardRenderer = new DashboardRendererClass();

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => DashboardRenderer.init());
}
