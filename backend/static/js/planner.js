/* ============================================================
   LifeAssist AI — Planner Dashboard
   Vanilla JS + LocalStorage. Modular, reusable functions.
   ============================================================ */

const LS_KEYS = {
  PLANS: 'la_plans',
  NOTIFS: 'la_notifications',
  CHATS: 'la_chat_history',
  STATS: 'la_stats',
  TASKS_LOG: 'la_today_log'
};

/* ---------------- Generic LocalStorage helpers ---------------- */
function lsGet(key, fallback){
  try{
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  }catch(e){
    console.error('lsGet error', key, e);
    return fallback;
  }
}
function lsSet(key, value){
  try{
    localStorage.setItem(key, JSON.stringify(value));
    if (key === LS_KEYS.PLANS) {
      syncPlannerToCentralStore();
    }
  }catch(e){
    console.error('lsSet error', key, e);
  }
}

function syncPlannerToCentralStore() {
  if (typeof window.StateManager !== 'undefined') {
    try {
      const plans = lsGet(LS_KEYS.PLANS, []);
      const allTasks = [];
      plans.forEach(p => {
        if (p.items) {
          p.items.forEach(item => {
            allTasks.push({
              id: item.id,
              title: item.name,
              time: item.time || 'Today',
              category: (p.category || 'Study').toLowerCase(),
              completed: !!item.completed
            });
          });
        }
      });
      if (allTasks.length > 0) {
        window.StateManager.updateToday('planner', { tasks: allTasks });
      }
    } catch(e) {}
  }
}
function uid(prefix='id'){
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,7)}`;
}
function formatDate(d){
  const date = new Date(d);
  return date.toLocaleDateString('en-US',{ day:'numeric', month:'short', year:'numeric' });
}
function timeAgo(d){
  const diff = Date.now() - new Date(d).getTime();
  const min = Math.floor(diff/60000);
  if(min < 1) return 'just now';
  if(min < 60) return `${min}m ago`;
  const hr = Math.floor(min/60);
  if(hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr/24);
  return `${day}d ago`;
}

/* ============================================================
   SEED DATA
   ============================================================ */
function seedIfEmpty(){
  if(!localStorage.getItem(LS_KEYS.PLANS)){
    const now = Date.now();
    const plans = [
      {
        id: uid('plan'),
        name: 'DBMS Preparation Plan',
        category: 'Study',
        duration: '7 Days',
        studyHours: '4 Hours',
        goal: 'Exam Prep',
        totalTasks: 5,
        completedTasks: 2,
        status: 'active',
        favorite: false,
        archived: false,
        createdAt: now - 6*86400000,
        modifiedAt: now - 3600000,
        items: [
          { id: uid('item'), name: 'DBMS - Chapter 3: SQL', detail: '2 Hours', time: 'Today', completed: true },
          { id: uid('item'), name: 'DSA Practice - Arrays', detail: '1.5 Hours', time: 'Today', completed: true },
          { id: uid('item'), name: 'Java Revision - OOPs', detail: '1 Hour', time: 'Tomorrow', completed: false },
          { id: uid('item'), name: 'DBMS - Chapter 4: Normalization', detail: '1.5 Hours', time: 'Tomorrow', completed: false },
          { id: uid('item'), name: 'Mock Test - DBMS', detail: '1.5 Hours', time: 'Day 3', completed: false }
        ]
      },
      {
        id: uid('plan'),
        name: 'Upper Body Focus',
        category: 'Fitness',
        duration: '4 Weeks',
        goal: 'Build Muscle',
        totalTasks: 4,
        completedTasks: 1,
        status: 'active',
        favorite: false,
        archived: false,
        createdAt: now - 4*86400000,
        modifiedAt: now - 7200000,
        items: [
          { id: uid('item'), name: 'Push Day (Chest, Shoulders, Triceps)', detail: '6 Exercises', time: 'Today', completed: true },
          { id: uid('item'), name: 'Pull Day (Back, Biceps)', detail: '6 Exercises', time: 'Tomorrow', completed: false },
          { id: uid('item'), name: 'Leg Day (Quads, Hamstrings, Calves)', detail: '5 Exercises', time: 'Day 3', completed: false },
          { id: uid('item'), name: 'Rest & Core', detail: '3 Exercises', time: 'Day 4', completed: false }
        ]
      },
      {
        id: uid('plan'),
        name: 'High Protein Plan',
        category: 'Meal',
        calories: '2200 kcal',
        goal: 'Muscle Gain',
        totalTasks: 4,
        completedTasks: 1,
        status: 'active',
        favorite: false,
        archived: false,
        createdAt: now - 2*86400000,
        modifiedAt: now - 1800000,
        items: [
          { id: uid('item'), name: 'Breakfast', detail: 'Oats, Eggs, Banana, Milk', time: '8:00 AM', completed: true },
          { id: uid('item'), name: 'Lunch', detail: 'Chicken, Rice, Salad', time: '1:00 PM', completed: false },
          { id: uid('item'), name: 'Evening Snack', detail: 'Greek Yogurt, Almonds', time: '5:00 PM', completed: false },
          { id: uid('item'), name: 'Dinner', detail: 'Paneer, Roti, Veggies', time: '8:00 PM', completed: false }
        ]
      }
    ];
    lsSet(LS_KEYS.PLANS, plans);
  }

  if(!localStorage.getItem(LS_KEYS.NOTIFS)){
    const now = Date.now();
    const notifs = [
      { id: uid('ntf'), type:'study', title:'Study Reminder', desc:'Revise Chapter 4 before 6 PM', time: now - 1800000, read:false },
      { id: uid('ntf'), type:'workout', title:'Workout Time', desc:'Leg day scheduled at 5:00 PM', time: now - 3600000, read:false },
      { id: uid('ntf'), type:'meal', title:'Meal Logged', desc:'Breakfast logged successfully', time: now - 5400000, read:true },
      { id: uid('ntf'), type:'deadline', title:'Deadline Approaching', desc:'Assignment due tomorrow', time: now - 9000000, read:false }
    ];
    lsSet(LS_KEYS.NOTIFS, notifs);
  }

  if(!localStorage.getItem(LS_KEYS.STATS)){
    lsSet(LS_KEYS.STATS, {
      plansCreated: 3,
      plansCompleted: 0,
      tasksCompleted: 4,
      currentStreak: 5,
      weekly: [40, 55, 35, 70, 65, 80, 60]
    });
  }

  if(!localStorage.getItem(LS_KEYS.TASKS_LOG)){
    lsSet(LS_KEYS.TASKS_LOG, {
      studyDone: 2, studyTotal: 5,
      workoutDone: 1, workoutTotal: 4,
      mealDone: 1, mealTotal: 4
    });
  }

  if(!localStorage.getItem(LS_KEYS.CHATS)){
    lsSet(LS_KEYS.CHATS, []);
  }
}

/* ============================================================
   NAVIGATION STUB — Workspace opening
   ============================================================ */
function openPlannerWorkspace(type, planId = null) {
  // If no planId is passed, find the first active plan of this category or create a dummy one
  let plans = getPlans();
  let plan = plans.find(p => p.id === planId);
  if (!plan) {
    plan = plans.find(p => p.category === type && !p.archived);
  }
  if (!plan) {
    plan = createPlan(`${type} Plan`, type);
  }

  // Show workspace popup modal, keeping main dashboard visible underneath
  const workspace = document.getElementById('plannerWorkspace');
  workspace.classList.remove('d-none');

  renderWorkspaceView(plan);
}

function renderWorkspaceView(plan) {
  const workspace = document.getElementById('plannerWorkspace');
  const modalContent = workspace.querySelector('.ws-modal-content');
  const type = plan.category;
  
  // Ensure default items exist
  if (!plan.items) {
    plan.items = [];
    if (type === 'Study') {
      plan.items = [
        { id: uid('item'), name: 'DBMS - Chapter 3: SQL', detail: '2 Hours', time: 'Today', completed: true },
        { id: uid('item'), name: 'DSA Practice - Arrays', detail: '1.5 Hours', time: 'Today', completed: true },
        { id: uid('item'), name: 'Java Revision - OOPs', detail: '1 Hour', time: 'Tomorrow', completed: false },
        { id: uid('item'), name: 'DBMS - Chapter 4: Normalization', detail: '1.5 Hours', time: 'Tomorrow', completed: false },
        { id: uid('item'), name: 'Mock Test - DBMS', detail: '1.5 Hours', time: 'Day 3', completed: false }
      ];
    } else if (type === 'Fitness') {
      plan.items = [
        { id: uid('item'), name: 'Push Day (Chest, Shoulders, Triceps)', detail: '6 Exercises', time: 'Today', completed: true },
        { id: uid('item'), name: 'Pull Day (Back, Biceps)', detail: '6 Exercises', time: 'Tomorrow', completed: false },
        { id: uid('item'), name: 'Leg Day (Quads, Hamstrings, Calves)', detail: '5 Exercises', time: 'Day 3', completed: false },
        { id: uid('item'), name: 'Rest & Core', detail: '3 Exercises', time: 'Day 4', completed: false }
      ];
    } else if (type === 'Meal') {
      plan.items = [
        { id: uid('item'), name: 'Breakfast', detail: 'Oats, Eggs, Banana, Milk', time: '8:00 AM', completed: true },
        { id: uid('item'), name: 'Lunch', detail: 'Chicken, Rice, Salad', time: '1:00 PM', completed: false },
        { id: uid('item'), name: 'Evening Snack', detail: 'Greek Yogurt, Almonds', time: '5:00 PM', completed: false },
        { id: uid('item'), name: 'Dinner', detail: 'Paneer, Roti, Veggies', time: '8:00 PM', completed: false }
      ];
    }
    savePlanState(plan);
  }

  const completedCount = plan.items.filter(it => it.completed).length;
  const totalCount = plan.items.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Render SVG circular progress matching screenshot
  const size = 110;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;
  const themeColor = type === 'Study' ? '#6C5CE7' : type === 'Fitness' ? '#22C55E' : '#ea580c';

  const progressCircleHtml = `
    <div class="ws-progress-circle-wrap">
      <div class="ws-svg-progress">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
          <circle cx="${size/2}" cy="${size/2}" r="${radius}" stroke="#f1f5f9" stroke-width="${strokeWidth}" fill="none" />
          <circle cx="${size/2}" cy="${size/2}" r="${radius}" stroke="${themeColor}" stroke-width="${strokeWidth}" fill="none"
                  stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"
                  stroke-linecap="round" transform="rotate(-90 ${size/2} ${size/2})"
                  style="transition: stroke-dashoffset 0.35s ease-out;" />
          <text x="${size/2}" y="${size/2 + 7}" text-anchor="middle" font-weight="bold" font-size="20" fill="#1e293b" font-family="'Inter', sans-serif">${pct}%</text>
        </svg>
      </div>
      <span style="font-size: 13px; color: var(--text-mid); font-weight: 600; margin-top: 6px;">
        ${completedCount}/${totalCount} ${type === 'Study' ? 'Tasks Completed' : type === 'Fitness' ? 'Workouts Done' : 'Logged'}
      </span>
    </div>
  `;

  let subtitle = '';
  let iconClass = '';
  let detailsInputsHtml = '';
  let listTitle = '';
  let addBtnHtml = '';
  let bottomActionLabel = '';
  let sidebarHtml = '';

  if (type === 'Study') {
    subtitle = 'Plan your study sessions and track progress';
    iconClass = 'bi-journal-bookmark-fill';
    listTitle = 'Tasks';
    
    // Bottom add task button style in screenshot
    addBtnHtml = `
      <div class="ws-add-task-btn-row">
        <button class="ws-add-task-btn" id="wsAddItemBtn"><i class="bi bi-plus-lg"></i> Add Task</button>
      </div>
    `;
    bottomActionLabel = 'Start Study Session';
    
    detailsInputsHtml = `
      <div class="ws-input-group">
        <label>Plan Name</label>
        <input type="text" id="wsPlanName" value="${escapeHtml(plan.name || 'DBMS Preparation Plan')}">
      </div>
      <div class="ws-input-group">
        <label>Duration</label>
        <select id="wsDuration">
          <option value="7 Days" ${plan.duration === '7 Days' ? 'selected' : ''}>7 Days</option>
          <option value="14 Days" ${plan.duration === '14 Days' ? 'selected' : ''}>14 Days</option>
          <option value="30 Days" ${plan.duration === '30 Days' ? 'selected' : ''}>30 Days</option>
        </select>
      </div>
      <div class="ws-input-group">
        <label>Daily Study Goal</label>
        <select id="wsStudyHours">
          <option value="2 Hours" ${plan.studyHours === '2 Hours' ? 'selected' : ''}>2 Hours</option>
          <option value="4 Hours" ${plan.studyHours === '4 Hours' ? 'selected' : ''}>4 Hours</option>
          <option value="6 Hours" ${plan.studyHours === '6 Hours' ? 'selected' : ''}>6 Hours</option>
          <option value="8 Hours" ${plan.studyHours === '8 Hours' ? 'selected' : ''}>8 Hours</option>
        </select>
      </div>
    `;

    sidebarHtml = `
      <div class="ws-card">
        <h3 class="ws-card-title"><i class="bi bi-pie-chart-fill" style="color:#6C5CE7"></i> Plan Progress</h3>
        ${progressCircleHtml}
      </div>
      <div class="ws-card">
        <h3 class="ws-card-title"><i class="bi bi-tag-fill" style="color:#6C5CE7"></i> Focus Subjects</h3>
        <div class="ws-subject-pills">
          <span class="ws-subject-pill">DBMS</span>
          <span class="ws-subject-pill">DSA</span>
          <span class="ws-subject-pill">Java</span>
        </div>
      </div>
    `;
  } else if (type === 'Fitness') {
    subtitle = 'Plan your workouts and track your fitness';
    iconClass = 'bi-suit-heart-fill';
    listTitle = 'Workouts';
    
    // Top right add workout button style in screenshot
    addBtnHtml = `
      <button class="ws-add-btn Fitness" id="wsAddItemBtn"><i class="bi bi-plus-lg"></i> Add Workout</button>
    `;
    bottomActionLabel = 'Start Workout';

    detailsInputsHtml = `
      <div class="ws-input-group">
        <label>Plan Name</label>
        <input type="text" id="wsPlanName" value="${escapeHtml(plan.name || 'Upper Body Focus')}">
      </div>
      <div class="ws-input-group">
        <label>Duration</label>
        <select id="wsDuration">
          <option value="2 Weeks" ${plan.duration === '2 Weeks' ? 'selected' : ''}>2 Weeks</option>
          <option value="4 Weeks" ${plan.duration === '4 Weeks' ? 'selected' : ''}>4 Weeks</option>
          <option value="8 Weeks" ${plan.duration === '8 Weeks' ? 'selected' : ''}>8 Weeks</option>
        </select>
      </div>
      <div class="ws-input-group">
        <label>Goal</label>
        <select id="wsPlanGoal">
          <option value="Build Muscle" ${plan.goal === 'Build Muscle' ? 'selected' : ''}>Build Muscle</option>
          <option value="Weight Loss" ${plan.goal === 'Weight Loss' ? 'selected' : ''}>Weight Loss</option>
          <option value="Endurance" ${plan.goal === 'Endurance' ? 'selected' : ''}>Endurance</option>
        </select>
      </div>
    `;

    sidebarHtml = `
      <div class="ws-card">
        <h3 class="ws-card-title"><i class="bi bi-pie-chart-fill" style="color:#22C55E"></i> Plan Progress</h3>
        ${progressCircleHtml}
      </div>
      <div class="ws-card">
        <h3 class="ws-card-title"><i class="bi bi-bullseye" style="color:#22C55E"></i> Targets</h3>
        <div class="ws-target-row">
          <span class="ws-target-label">Workouts/Week</span>
          <span class="ws-target-val">4</span>
        </div>
        <div class="ws-target-row">
          <span class="ws-target-label">Days/Week</span>
          <span class="ws-target-val">4</span>
        </div>
        <div class="ws-target-row">
          <span class="ws-target-label">Focus</span>
          <span class="ws-target-val">${escapeHtml(plan.goal || 'Build Muscle')}</span>
        </div>
      </div>
    `;
  } else if (type === 'Meal') {
    subtitle = 'Plan your meals and track nutrition';
    iconClass = 'bi-egg-fried';
    listTitle = 'Meals';
    
    // Top right add meal button style in screenshot
    addBtnHtml = `
      <button class="ws-add-btn Meal" id="wsAddItemBtn"><i class="bi bi-plus-lg"></i> Add Meal</button>
    `;
    bottomActionLabel = "View Today's Intake";

    detailsInputsHtml = `
      <div class="ws-input-group">
        <label>Plan Name</label>
        <input type="text" id="wsPlanName" value="${escapeHtml(plan.name || 'High Protein Plan')}">
      </div>
      <div class="ws-input-group">
        <label>Daily Calories</label>
        <select id="wsCalories">
          <option value="1800 kcal" ${plan.calories === '1800 kcal' ? 'selected' : ''}>1800 kcal</option>
          <option value="2000 kcal" ${plan.calories === '2000 kcal' ? 'selected' : ''}>2000 kcal</option>
          <option value="2200 kcal" ${plan.calories === '2200 kcal' ? 'selected' : ''}>2200 kcal</option>
        </select>
      </div>
      <div class="ws-input-group">
        <label>Goal</label>
        <select id="wsPlanGoal">
          <option value="Muscle Gain" ${plan.goal === 'Muscle Gain' ? 'selected' : ''}>Muscle Gain</option>
          <option value="Maintenance" ${plan.goal === 'Maintenance' ? 'selected' : ''}>Maintenance</option>
          <option value="Fat Loss" ${plan.goal === 'Fat Loss' ? 'selected' : ''}>Fat Loss</option>
        </select>
      </div>
    `;

    sidebarHtml = `
      <div class="ws-card">
        <h3 class="ws-card-title"><i class="bi bi-fire" style="color:#ea580c"></i> Nutrition Summary</h3>
        <div style="margin-top: 20px;">
          <div class="ws-nutrition-bar">
            <div class="ws-nutrition-head">
              <span class="ws-nutrition-label">Calories</span>
              <span class="ws-nutrition-val">2200 / 2200 kcal</span>
            </div>
            <div class="ws-progress-track"><div class="ws-progress-fill Calories" style="width: 100%"></div></div>
          </div>
          <div class="ws-nutrition-bar">
            <div class="ws-nutrition-head">
              <span class="ws-nutrition-label">Protein</span>
              <span class="ws-nutrition-val">150 / 150 g</span>
            </div>
            <div class="ws-progress-track"><div class="ws-progress-fill Protein" style="width: 100%"></div></div>
          </div>
          <div class="ws-nutrition-bar">
            <div class="ws-nutrition-head">
              <span class="ws-nutrition-label">Carbs</span>
              <span class="ws-nutrition-val">250 / 250 g</span>
            </div>
            <div class="ws-progress-track"><div class="ws-progress-fill Carbs" style="width: 100%"></div></div>
          </div>
          <div class="ws-nutrition-bar">
            <div class="ws-nutrition-head">
              <span class="ws-nutrition-label">Fats</span>
              <span class="ws-nutrition-val">65 / 65 g</span>
            </div>
            <div class="ws-progress-track"><div class="ws-progress-fill Fats" style="width: 100%"></div></div>
          </div>
        </div>
      </div>
    `;
  }

  const listItemsHtml = plan.items.map(it => {
    return `
      <li class="ws-item-row ${it.completed ? 'completed' : ''}" data-item-id="${it.id}">
        <button class="ws-item-checkbox ${it.completed ? 'checked' : ''} ${type}" aria-label="Toggle completed">
          ${it.completed ? '<i class="bi bi-check-lg text-white"></i>' : ''}
        </button>
        <div class="ws-item-body">
          <p class="ws-item-title">${escapeHtml(it.name)}</p>
          <p class="ws-item-desc">${escapeHtml(it.detail || '')}</p>
        </div>
        <span class="ws-item-badge ${type}">${escapeHtml(it.time || '')}</span>
        <button class="ws-item-menu" data-action="delete-item"><i class="bi bi-trash"></i></button>
      </li>
    `;
  }).join('');

  modalContent.innerHTML = `
    <div class="ws-header-row">
      <button class="ws-back-btn" id="wsBackBtn"><i class="bi bi-arrow-left"></i> Back</button>
      <div class="date-pill"><i class="bi bi-calendar3"></i> <span>${formatDate(Date.now())}</span></div>
    </div>

    <div class="ws-top-info">
      <div class="ws-large-icon ${type}"><i class="bi ${iconClass}"></i></div>
      <div class="ws-title-group">
        <h2>${escapeHtml(plan.name)}</h2>
        <p>${subtitle}</p>
      </div>
    </div>

    <div class="ws-layout">
      <div>
        <div class="ws-card">
          <h3 class="ws-card-title"><i class="bi bi-info-circle-fill" style="color: var(--text-light)"></i> Plan Details</h3>
          <div class="ws-form-grid mt-3">
            ${detailsInputsHtml}
          </div>
        </div>

        <div class="ws-card">
          <div class="ws-card-title-row">
            <h3 class="ws-card-title"><i class="bi bi-list-task" style="color: var(--text-light)"></i> ${listTitle}</h3>
            ${type !== 'Study' ? addBtnHtml : ''}
          </div>
          <ul class="ws-items-list" id="wsItemsList">
            ${listItemsHtml || `<div class="text-muted p-2" style="font-size: 13px;">No items added yet. Click Add to insert.</div>`}
          </ul>
          ${type === 'Study' ? addBtnHtml : ''}
        </div>
      </div>

      <div class="ws-sidebar-col">
        ${sidebarHtml}
        <button class="ws-action-btn-full ${type}" id="wsActionBtn">${bottomActionLabel}</button>
      </div>
    </div>
  `;

  // Attach event listeners
  document.getElementById('wsBackBtn').addEventListener('click', () => {
    workspace.classList.add('d-none');
    renderAll();
  });

  // Close when clicking outside of modalContent on workspace (overlay backdrop)
  workspace.onclick = (e) => {
    if (e.target === workspace) {
      workspace.classList.add('d-none');
      renderAll();
    }
  };

  const planNameInput = document.getElementById('wsPlanName');
  if (planNameInput) {
    planNameInput.addEventListener('change', () => {
      const name = planNameInput.value.trim();
      if (name) {
        plan.name = name;
        plan.modifiedAt = Date.now();
        savePlanState(plan);
        modalContent.querySelector('.ws-title-group h2').textContent = name;
      }
    });
  }

  const durationSelect = document.getElementById('wsDuration');
  if (durationSelect) {
    durationSelect.addEventListener('change', () => {
      plan.duration = durationSelect.value;
      plan.modifiedAt = Date.now();
      savePlanState(plan);
      renderWorkspaceView(plan);
    });
  }

  const studyHoursSelect = document.getElementById('wsStudyHours');
  if (studyHoursSelect) {
    studyHoursSelect.addEventListener('change', () => {
      plan.studyHours = studyHoursSelect.value;
      plan.modifiedAt = Date.now();
      savePlanState(plan);
      renderWorkspaceView(plan);
    });
  }

  const caloriesSelect = document.getElementById('wsCalories');
  if (caloriesSelect) {
    caloriesSelect.addEventListener('change', () => {
      plan.calories = caloriesSelect.value;
      plan.modifiedAt = Date.now();
      savePlanState(plan);
      renderWorkspaceView(plan);
    });
  }

  const goalSelect = document.getElementById('wsPlanGoal');
  if (goalSelect) {
    goalSelect.addEventListener('change', () => {
      plan.goal = goalSelect.value;
      plan.modifiedAt = Date.now();
      savePlanState(plan);
      renderWorkspaceView(plan);
    });
  }

  modalContent.querySelectorAll('.ws-item-checkbox').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const row = btn.closest('.ws-item-row');
      const itemId = row.dataset.itemId;
      const item = plan.items.find(it => it.id === itemId);
      if (item) {
        item.completed = !item.completed;
        plan.completedTasks = plan.items.filter(it => it.completed).length;
        plan.totalTasks = plan.items.length;
        plan.modifiedAt = Date.now();
        savePlanState(plan);
        renderWorkspaceView(plan);
      }
    });
  });

  modalContent.querySelectorAll('[data-action="delete-item"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const row = btn.closest('.ws-item-row');
      const itemId = row.dataset.itemId;
      plan.items = plan.items.filter(it => it.id !== itemId);
      plan.completedTasks = plan.items.filter(it => it.completed).length;
      plan.totalTasks = plan.items.length;
      plan.modifiedAt = Date.now();
      savePlanState(plan);
      renderWorkspaceView(plan);
    });
  });

  document.getElementById('wsAddItemBtn').addEventListener('click', () => {
    const itemName = prompt(`Enter ${type === 'Fitness' ? 'Workout' : type === 'Meal' ? 'Meal' : 'Task'} Name:`);
    if (!itemName) return;
    const itemDetail = prompt(`Enter details (e.g. reps/ingredients):`);
    const itemTime = prompt(`Enter Schedule (e.g. Today / 8:00 AM / 2 Hours):`, type === 'Fitness' ? 'Today' : type === 'Meal' ? '8:00 AM' : 'Today');

    plan.items.push({
      id: uid('item'),
      name: itemName,
      detail: itemDetail || '',
      time: itemTime || '',
      completed: false
    });

    plan.completedTasks = plan.items.filter(it => it.completed).length;
    plan.totalTasks = plan.items.length;
    plan.modifiedAt = Date.now();
    savePlanState(plan);
    renderWorkspaceView(plan);
    showToast('Item added successfully');
  });

  document.getElementById('wsActionBtn').addEventListener('click', () => {
    showToast(`${bottomActionLabel} session activated! ✨`);
  });
}

function savePlanState(plan) {
  const plans = getPlans();
  const idx = plans.findIndex(p => p.id === plan.id);
  if (idx !== -1) {
    plans[idx] = plan;
    savePlans(plans);
  }
  syncOverviewFromPlans();
}

/* ============================================================
   TOASTS
   ============================================================ */
function showToast(message, type='success'){
  const stack = document.getElementById('toastStack');
  const el = document.createElement('div');
  el.className = `app-toast ${type === 'error' ? 'error' : ''}`;
  el.innerHTML = `<i class="bi ${type==='error' ? 'bi-x-circle' : 'bi-check-circle'}"></i><span>${message}</span>`;
  stack.appendChild(el);
  setTimeout(()=>{
    el.style.opacity = '0';
    el.style.transition = 'opacity .3s ease';
    setTimeout(()=> el.remove(), 300);
  }, 2600);
}

/* ============================================================
   PLANS — CRUD
   ============================================================ */
function getPlans(){ return lsGet(LS_KEYS.PLANS, []); }
function savePlans(plans){ lsSet(LS_KEYS.PLANS, plans); }

function createPlan(name, category){
  const plans = getPlans();
  const now = Date.now();
  const newPlan = {
    id: uid('plan'),
    name: name || `${category} Plan`,
    category,
    totalTasks: Math.floor(Math.random()*3)+2,
    completedTasks: 0,
    status: 'active',
    favorite: false,
    archived: false,
    createdAt: now,
    modifiedAt: now
  };
  plans.unshift(newPlan);
  savePlans(plans);
  bumpStat('plansCreated', 1);
  renderAll();
  showToast('Plan created successfully');
  return newPlan;
}

function renamePlan(id, newName){
  const plans = getPlans();
  const plan = plans.find(p=>p.id===id);
  if(!plan) return;
  plan.name = newName;
  plan.modifiedAt = Date.now();
  savePlans(plans);
  renderAll();
  showToast('Plan renamed');
}

function duplicatePlan(id){
  const plans = getPlans();
  const plan = plans.find(p=>p.id===id);
  if(!plan) return;
  const copy = { ...plan, id: uid('plan'), name: `${plan.name} (Copy)`, createdAt: Date.now(), modifiedAt: Date.now(), favorite:false };
  plans.unshift(copy);
  savePlans(plans);
  bumpStat('plansCreated', 1);
  renderAll();
  showToast('Plan duplicated');
}

function toggleFavoritePlan(id){
  const plans = getPlans();
  const plan = plans.find(p=>p.id===id);
  if(!plan) return;
  plan.favorite = !plan.favorite;
  plan.modifiedAt = Date.now();
  savePlans(plans);
  renderAll();
  showToast(plan.favorite ? 'Added to favorites' : 'Removed from favorites');
}

function toggleArchivePlan(id){
  const plans = getPlans();
  const plan = plans.find(p=>p.id===id);
  if(!plan) return;
  plan.archived = !plan.archived;
  plan.status = plan.archived ? 'archived' : 'active';
  plan.modifiedAt = Date.now();
  savePlans(plans);
  renderAll();
  showToast(plan.archived ? 'Plan archived' : 'Plan unarchived');
}

function deletePlan(id){
  let plans = getPlans();
  plans = plans.filter(p=>p.id !== id);
  savePlans(plans);
  renderAll();
  showToast('Plan deleted');
}

function bumpStat(key, amount){
  const stats = lsGet(LS_KEYS.STATS, {});
  stats[key] = (stats[key] || 0) + amount;
  lsSet(LS_KEYS.STATS, stats);
}

/* ============================================================
   RENDER — PLANS GRID
   ============================================================ */
const CATEGORY_ICON = {
  Study: 'bi-journal-bookmark-fill',
  Fitness: 'bi-suit-heart-fill',
  Meal: 'bi-egg-fried'
};

function renderPlans(){
  const grid = document.getElementById('plansGrid');
  const plans = getPlans();
  grid.innerHTML = '';

  if(plans.length === 0){
    grid.innerHTML = `<div class="plan-empty"><i class="bi bi-inbox" style="font-size:28px;"></i><p class="mt-2 mb-0">No plans yet. Create your first plan!</p></div>`;
    return;
  }

  plans.forEach(plan=>{
    const pct = plan.totalTasks > 0 ? Math.round((plan.completedTasks/plan.totalTasks)*100) : 0;
    const statusLabel = plan.archived ? 'archived' : (pct === 100 ? 'completed' : 'active');
    const unitLabel = plan.category === 'Fitness' ? 'Workouts' : (plan.category === 'Meal' ? 'Meals' : 'Tasks');

    const card = document.createElement('div');
    card.className = `plan-card ${plan.favorite ? 'favorite' : ''}`;
    card.dataset.id = plan.id;
    card.innerHTML = `
      <div class="plan-top">
        <div class="plan-icon ${plan.category}"><i class="bi ${CATEGORY_ICON[plan.category] || 'bi-clipboard'}"></i></div>
        <div class="plan-name-row">
          <p class="plan-name">${escapeHtml(plan.name)} ${plan.favorite ? '<i class="bi bi-star-fill fav-star"></i>' : ''}</p>
          <div class="plan-meta">
            <span>${plan.completedTasks}/${plan.totalTasks} ${unitLabel}</span>
            <span class="plan-status-badge ${statusLabel}">${statusLabel}</span>
          </div>
        </div>
        <button class="plan-menu-btn" data-action="menu" title="More options"><i class="bi bi-three-dots-vertical"></i></button>
      </div>

      <div class="plan-progress-row">
        <div class="progress-track"><div class="progress-fill ${plan.category}" style="width:${pct}%"></div></div>
        <div class="plan-pct"><span>${pct}% complete</span><span>Modified ${timeAgo(plan.modifiedAt)}</span></div>
      </div>

      <div class="plan-dates">Created ${formatDate(plan.createdAt)}</div>

      <div class="plan-footer-row">
        <button class="btn-view-plan ${plan.category}" data-action="view">View Plan</button>
      </div>

      <div class="plan-dropdown-menu">
        <button data-action="rename"><i class="bi bi-pencil"></i> Rename</button>
        <button data-action="duplicate"><i class="bi bi-files"></i> Duplicate</button>
        <button data-action="favorite"><i class="bi bi-star"></i> ${plan.favorite ? 'Unfavorite' : 'Favorite'}</button>
        <button data-action="archive"><i class="bi bi-archive"></i> ${plan.archived ? 'Unarchive' : 'Archive'}</button>
        <hr>
        <button data-action="delete" class="danger"><i class="bi bi-trash"></i> Delete</button>
      </div>
    `;
    grid.appendChild(card);
  });
}

function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* Plan card click delegation */
function bindPlanGridEvents(){
  const grid = document.getElementById('plansGrid');
  grid.addEventListener('click', (e)=>{
    const card = e.target.closest('.plan-card');
    if(!card) return;
    const id = card.dataset.id;
    const actionBtn = e.target.closest('[data-action]');
    const menu = card.querySelector('.plan-dropdown-menu');

    if(!actionBtn){ return; }
    const action = actionBtn.dataset.action;

    // close other menus
    document.querySelectorAll('.plan-dropdown-menu.show').forEach(m=>{
      if(m !== menu) m.classList.remove('show');
    });

    switch(action){
      case 'menu':
        menu.classList.toggle('show');
        break;
      case 'view': {
        const plan = getPlans().find(p=>p.id===id);
        if(plan) openPlannerWorkspace(plan.category, plan.id);
        break;
      }
      case 'rename': {
        const plan = getPlans().find(p=>p.id===id);
        openPlanModal('rename', plan);
        menu.classList.remove('show');
        break;
      }
      case 'duplicate':
        duplicatePlan(id);
        break;
      case 'favorite':
        toggleFavoritePlan(id);
        break;
      case 'archive':
        toggleArchivePlan(id);
        break;
      case 'delete':
        if(confirm('Delete this plan? This cannot be undone.')) deletePlan(id);
        break;
    }
  });

  // close dropdowns on outside click
  document.addEventListener('click', (e)=>{
    if(!e.target.closest('.plan-card')){
      document.querySelectorAll('.plan-dropdown-menu.show').forEach(m=>m.classList.remove('show'));
    }
  });
}

/* ============================================================
   CREATE / RENAME PLAN MODAL
   ============================================================ */
let planModalMode = 'create'; // 'create' | 'rename'
let planModalInstance = null;

function openPlanModal(mode, plan=null){
  planModalMode = mode;
  const modalEl = document.getElementById('planModal');
  if(!planModalInstance) planModalInstance = new bootstrap.Modal(modalEl);

  document.getElementById('planModalTitle').textContent = mode === 'rename' ? 'Rename Plan' : 'Create Plan';
  document.getElementById('planModalId').value = plan ? plan.id : '';
  document.getElementById('planModalName').value = plan ? plan.name : '';
  document.getElementById('planModalCategory').value = plan ? plan.category : 'Study';
  document.getElementById('planModalCategory').disabled = mode === 'rename';

  planModalInstance.show();
}

function bindPlanModal(){
  document.getElementById('createPlanBtn').addEventListener('click', ()=> openPlanModal('create'));

  document.getElementById('planModalSaveBtn').addEventListener('click', ()=>{
    const name = document.getElementById('planModalName').value.trim();
    const category = document.getElementById('planModalCategory').value;
    const id = document.getElementById('planModalId').value;

    if(!name){
      showToast('Please enter a plan name', 'error');
      return;
    }

    if(planModalMode === 'rename' && id){
      renamePlan(id, name);
    } else {
      createPlan(name, category);
    }
    planModalInstance.hide();
  });
}

/* ============================================================
   CATEGORY CARDS — click / arrow / hover-click animation
   ============================================================ */
function bindCategoryCards(){
  document.querySelectorAll('.category-card').forEach(card=>{
    const type = card.dataset.type;

    function trigger(){
      card.classList.add('clicked');
      setTimeout(()=> card.classList.remove('clicked'), 180);
      openPlannerWorkspace(type);
    }

    card.querySelector('.cat-arrow').addEventListener('click', (e)=>{
      e.stopPropagation();
      trigger();
    });

    card.addEventListener('click', trigger);
    card.addEventListener('keypress', (e)=>{
      if(e.key === 'Enter' || e.key === ' ') trigger();
    });
  });
}

/* ============================================================
   TODAY'S OVERVIEW
   ============================================================ */
function renderOverview(){
  const log = lsGet(LS_KEYS.TASKS_LOG, {studyDone:0,studyTotal:0,workoutDone:0,workoutTotal:0,mealDone:0,mealTotal:0});
  const grid = document.getElementById('overviewGrid');

  const items = [
    { key:'study', icon:'bi-journal-bookmark', label:'Study', done:log.studyDone, total:log.studyTotal, suffix:'Tasks' },
    { key:'workout', icon:'bi-suit-heart', label:'Workout', done:log.workoutDone, total:log.workoutTotal, suffix:'Completed' },
    { key:'meal', icon:'bi-egg-fried', label:'Meals', done:log.mealDone, total:log.mealTotal, suffix:'Logged' }
  ];

  grid.innerHTML = items.map(it=>{
    const pct = it.total > 0 ? Math.round((it.done/it.total)*100) : 0;
    return `
      <div class="overview-card">
        <div class="overview-top">
          <div class="overview-icon ${it.key}"><i class="bi ${it.icon}"></i></div>
          <div>
            <div class="overview-title">${it.label}</div>
            <div class="overview-count">${it.done} / ${it.total} ${it.suffix}</div>
          </div>
        </div>
        <div class="progress-track"><div class="progress-fill ${it.key==='study'?'Study':it.key==='workout'?'Fitness':'Meal'}" style="width:${pct}%"></div></div>
      </div>
    `;
  }).join('');
}

/* Recompute overview from plans (keeps things "auto-updating") */
function syncOverviewFromPlans(){
  const plans = getPlans();
  const log = { studyDone:0, studyTotal:0, workoutDone:0, workoutTotal:0, mealDone:0, mealTotal:0 };
  plans.forEach(p=>{
    if(p.archived) return;
    if(p.category === 'Study'){ log.studyDone += p.completedTasks; log.studyTotal += p.totalTasks; }
    if(p.category === 'Fitness'){ log.workoutDone += p.completedTasks; log.workoutTotal += p.totalTasks; }
    if(p.category === 'Meal'){ log.mealDone += p.completedTasks; log.mealTotal += p.totalTasks; }
  });
  lsSet(LS_KEYS.TASKS_LOG, log);
}

/* ============================================================
   PLANNER STATISTICS
   ============================================================ */
let weeklyChartInstance = null;

function renderStats(){
  const stats = lsGet(LS_KEYS.STATS, {plansCreated:0,plansCompleted:0,tasksCompleted:0,currentStreak:0,weekly:[0,0,0,0,0,0,0]});
  const plans = getPlans();
  stats.plansCreated = plans.length;
  stats.plansCompleted = plans.filter(p=> p.totalTasks>0 && p.completedTasks >= p.totalTasks).length;
  stats.tasksCompleted = plans.reduce((sum,p)=> sum + p.completedTasks, 0);
  lsSet(LS_KEYS.STATS, stats);

  const grid = document.getElementById('statsGrid');
  const cards = [
    { label:'Plans Created', value: stats.plansCreated },
    { label:'Plans Completed', value: stats.plansCompleted },
    { label:'Tasks Completed', value: stats.tasksCompleted },
    { label:'Current Streak', value: stats.currentStreak, suffix:' days' }
  ];

  grid.innerHTML = cards.map((c,i)=>`
    <div class="stat-card">
      <div class="stat-value" data-count="${c.value}" id="statVal${i}">0</div>
      <div class="stat-label">${c.label}</div>
    </div>
  `).join('');

  cards.forEach((c,i)=> animateCounter(document.getElementById(`statVal${i}`), c.value, c.suffix || ''));

  renderWeeklyChart(stats.weekly);
}

function animateCounter(el, target, suffix=''){
  if(!el) return;
  let current = 0;
  const duration = 900;
  const stepTime = Math.max(15, duration / Math.max(target,1));
  const increment = Math.max(1, Math.ceil(target/40));
  const timer = setInterval(()=>{
    current += increment;
    if(current >= target){
      current = target;
      clearInterval(timer);
    }
    el.textContent = current + suffix;
  }, stepTime);
}

function renderWeeklyChart(weeklyData){
  const ctx = document.getElementById('weeklyChart');
  if(!ctx || typeof Chart === 'undefined') return;

  if(weeklyChartInstance) weeklyChartInstance.destroy();

  weeklyChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
      datasets: [{
        label: 'Weekly Progress',
        data: weeklyData,
        backgroundColor: '#6b4ee6',
        borderRadius: 8,
        maxBarThickness: 28
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display:false } },
      scales: {
        y: { beginAtZero:true, max:100, grid:{ color:'#f0f1f7' }, ticks:{ callback:(v)=>v+'%' } },
        x: { grid:{ display:false } }
      }
    }
  });
}

/* ============================================================
   NOTIFICATIONS
   ============================================================ */
const NOTIF_ICON = {
  study:'bi-journal-bookmark', workout:'bi-suit-heart', meal:'bi-egg-fried',
  deadline:'bi-exclamation-circle', reminder:'bi-alarm'
};

function getNotifs(){ return lsGet(LS_KEYS.NOTIFS, []); }
function saveNotifs(list){ lsSet(LS_KEYS.NOTIFS, list); }

function renderNotifications(){
  const notifs = getNotifs().sort((a,b)=> b.time - a.time);
  const list = document.getElementById('notifList');
  const badge = document.getElementById('notifBadge');
  const unread = notifs.filter(n=>!n.read).length;

  badge.textContent = unread;
  badge.classList.toggle('hide', unread === 0);

  if(notifs.length === 0){
    list.innerHTML = `<div class="notif-empty">No notifications</div>`;
    return;
  }

  list.innerHTML = notifs.map(n=>`
    <div class="notif-item ${n.read ? '' : 'unread'}" data-id="${n.id}">
      <div class="notif-icon type-${n.type}"><i class="bi ${NOTIF_ICON[n.type] || 'bi-bell'}"></i></div>
      <div class="notif-text">
        <p class="n-title">${escapeHtml(n.title)}</p>
        <p class="n-desc">${escapeHtml(n.desc)}</p>
        <p class="n-time">${timeAgo(n.time)}</p>
      </div>
      <button class="notif-del" data-action="del-notif" title="Delete"><i class="bi bi-x"></i></button>
    </div>
  `).join('');
}

function addNotification(type, title, desc){
  const notifs = getNotifs();
  notifs.unshift({ id: uid('ntf'), type, title, desc, time: Date.now(), read:false });
  saveNotifs(notifs);
  renderNotifications();
}

function bindNotifications(){
  const notifBtn = document.getElementById('notifBtn');
  const dropdown = document.getElementById('notifDropdown');

  notifBtn.addEventListener('click', (e)=>{
    e.stopPropagation();
    dropdown.classList.toggle('show');
  });

  document.addEventListener('click', (e)=>{
    if(!e.target.closest('.notif-wrap')) dropdown.classList.remove('show');
  });

  document.getElementById('notifList').addEventListener('click', (e)=>{
    const item = e.target.closest('.notif-item');
    if(!item) return;
    const id = item.dataset.id;

    if(e.target.closest('[data-action="del-notif"]')){
      let notifs = getNotifs().filter(n=>n.id !== id);
      saveNotifs(notifs);
      renderNotifications();
      return;
    }
    // mark single as read
    const notifs = getNotifs();
    const n = notifs.find(x=>x.id===id);
    if(n){ n.read = true; saveNotifs(notifs); renderNotifications(); }
  });

  document.getElementById('markAllReadBtn').addEventListener('click', ()=>{
    const notifs = getNotifs().map(n=> ({...n, read:true}));
    saveNotifs(notifs);
    renderNotifications();
    showToast('All notifications marked as read');
  });

  document.getElementById('clearAllNotifBtn').addEventListener('click', ()=>{
    saveNotifs([]);
    renderNotifications();
    showToast('Notifications cleared');
  });
}

/* ============================================================
   SEARCH
   ============================================================ */
function bindSearch(){
  const input = document.getElementById('globalSearch');
  const results = document.getElementById('searchResults');

  input.addEventListener('input', ()=>{
    const q = input.value.trim().toLowerCase();
    if(!q){ results.classList.remove('show'); results.innerHTML=''; return; }

    const plans = getPlans().filter(p=> p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
    const notifs = getNotifs().filter(n=> n.title.toLowerCase().includes(q) || n.desc.toLowerCase().includes(q));

    const planItems = plans.map(p=>`
      <div class="search-result-item" data-type="plan" data-id="${p.id}">
        <i class="bi ${CATEGORY_ICON[p.category] || 'bi-clipboard'}"></i>
        <span>${escapeHtml(p.name)} <small class="text-muted">— Plan</small></span>
      </div>`).join('');

    const notifItems = notifs.map(n=>`
      <div class="search-result-item" data-type="notif" data-id="${n.id}">
        <i class="bi bi-bell"></i>
        <span>${escapeHtml(n.title)} <small class="text-muted">— Notification</small></span>
      </div>`).join('');

    const combined = planItems + notifItems;
    results.innerHTML = combined || `<div class="search-result-empty">No results for "${escapeHtml(q)}"</div>`;
    results.classList.add('show');
  });

  results.addEventListener('click', (e)=>{
    const item = e.target.closest('.search-result-item');
    if(!item) return;
    if(item.dataset.type === 'plan'){
      const plan = getPlans().find(p=>p.id===item.dataset.id);
      if(plan) openPlannerWorkspace(plan.category);
    } else {
      document.getElementById('notifDropdown').classList.add('show');
    }
    results.classList.remove('show');
    input.value = '';
  });

  document.addEventListener('click', (e)=>{
    if(!e.target.closest('.search-wrap')) results.classList.remove('show');
  });
}

/* ============================================================
   AI PLANNER COACH — Chat
   ============================================================ */
const AI_RESPONSES = {
  study: "Great! Let's build a Study Plan. I'll break your subjects into focused sessions with revision slots.",
  workout: "Awesome! I'll create a Workout Plan tailored to your fitness goals and available equipment.",
  meal: "Sure thing! I'll suggest a balanced Meal Plan based on your calorie targets.",
  routine: "Let's design your Daily Routine — wake time, work blocks, workouts, and wind-down.",
  schedule: "I'll optimize your Smart Schedule to balance study, fitness, and rest.",
  default: "Got it! Let me think about the best way to help you plan that."
};

function getChats(){ return lsGet(LS_KEYS.CHATS, []); }
function saveChats(list){ lsSet(LS_KEYS.CHATS, list); }

let currentChatId = null;

function appendChatMessage(role, text){
  const body = document.getElementById('aiChatBody');
  const msg = document.createElement('div');
  msg.className = `ai-msg ${role === 'user' ? 'ai-msg-user' : 'ai-msg-bot'}`;
  msg.innerHTML = `<p>${escapeHtml(text)}</p>`;
  body.appendChild(msg);
  body.scrollTop = body.scrollHeight;
}

function showTypingIndicator(){
  const body = document.getElementById('aiChatBody');
  const el = document.createElement('div');
  el.className = 'ai-msg ai-msg-typing';
  el.id = 'typingIndicator';
  el.innerHTML = `<span class="typing-dots"><span></span><span></span><span></span></span>`;
  body.appendChild(el);
  body.scrollTop = body.scrollHeight;
}
function removeTypingIndicator(){
  const el = document.getElementById('typingIndicator');
  if(el) el.remove();
}

function persistChatTurn(userText, botText){
  const chats = getChats();
  if(!currentChatId){
    currentChatId = uid('chat');
    chats.unshift({ id: currentChatId, title: userText.slice(0,40), messages: [], createdAt: Date.now() });
  }
  const chat = chats.find(c=>c.id === currentChatId);
  chat.messages.push({ role:'user', text:userText, time:Date.now() });
  chat.messages.push({ role:'bot', text:botText, time:Date.now() });
  saveChats(chats);
  renderChatHistoryList();
}

async function getLivePlannerCoachReply(text, actionKey) {
  showTypingIndicator();
  try {
    const { aiService } = await import('./services/ai.js');
    const res = await aiService.chat('planner', text);
    removeTypingIndicator();
    const reply = res.reply || res.response || "No response received from Planner AI.";
    appendChatMessage('bot', reply);
    persistChatTurn(text, reply);

    const map = { study:'Study', workout:'Fitness', meal:'Meal' };
    if(actionKey && map[actionKey]) openPlannerWorkspace(map[actionKey]);
  } catch (err) {
    console.error(err);
    removeTypingIndicator();
    const msg = err && (err.message || err.detail) || "";
    let responseText = "";
    if (msg.includes("429") || msg.includes("rate limit") || msg.includes("quota")) {
      responseText = "AI rate limit reached. The service is temporarily busy — please try again in a few moments.";
    } else {
      responseText = AI_RESPONSES[actionKey || 'default'] || AI_RESPONSES.default || "I can help you build study, workout, or meal plans. Tell me what you'd like to schedule!";
      responseText += "\n\n*(Note: Showing local offline response)*";
    }
    appendChatMessage('bot', responseText);
    persistChatTurn(text, responseText);

    const map = { study:'Study', workout:'Fitness', meal:'Meal' };
    if(actionKey && map[actionKey]) openPlannerWorkspace(map[actionKey]);
  }
}

function handleAiAction(actionKey, labelText){
  appendChatMessage('user', labelText);
  getLivePlannerCoachReply(labelText, actionKey);
}

function bindAiCoach(){
  document.querySelectorAll('.ai-suggestion').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const action = btn.dataset.action;
      const label = btn.querySelector('strong').textContent;
      handleAiAction(action, label);
    });
  });

  const input = document.getElementById('aiChatInput');
  const sendBtn = document.getElementById('aiChatSendBtn');

  function sendUserMessage(){
    const text = input.value.trim();
    if(!text) return;
    appendChatMessage('user', text);
    input.value = '';

    let key = 'default';
    const lower = text.toLowerCase();
    if(lower.includes('study')) key = 'study';
    else if(lower.includes('workout') || lower.includes('fitness')) key = 'workout';
    else if(lower.includes('meal') || lower.includes('food') || lower.includes('diet')) key = 'meal';
    else if(lower.includes('routine')) key = 'routine';
    else if(lower.includes('schedule')) key = 'schedule';

    getLivePlannerCoachReply(text, key);
  }

  sendBtn.addEventListener('click', sendUserMessage);
  input.addEventListener('keypress', (e)=>{ if(e.key === 'Enter') sendUserMessage(); });

  document.getElementById('closeAiPanel').addEventListener('click', ()=>{
    document.querySelector('.ai-coach-panel').style.display = 'none';
  });

  document.getElementById('searchChatBtn').addEventListener('click', ()=>{
    document.getElementById('aiChatSearchBar').classList.toggle('d-none');
  });

  document.getElementById('aiChatSearchInput').addEventListener('input', (e)=>{
    const q = e.target.value.trim().toLowerCase();
    renderChatHistoryList(q);
  });

  document.getElementById('exportChatBtn').addEventListener('click', exportCurrentChat);
}

function renderChatHistoryList(filter=''){
  const container = document.getElementById('aiChatHistoryList');
  let chats = getChats();
  if(filter){
    chats = chats.filter(c=> c.title.toLowerCase().includes(filter) ||
      c.messages.some(m=> m.text.toLowerCase().includes(filter)));
  }

  container.innerHTML = chats.map(c=>`
    <div class="chat-history-item" data-id="${c.id}">
      <i class="bi bi-chat-left-text"></i>
      <span>${escapeHtml(c.title)}</span>
      <button data-action="rename-chat" title="Rename"><i class="bi bi-pencil"></i></button>
      <button data-action="delete-chat" title="Delete"><i class="bi bi-trash"></i></button>
    </div>
  `).join('');

  container.querySelectorAll('.chat-history-item').forEach(item=>{
    const id = item.dataset.id;
    item.querySelector('[data-action="rename-chat"]').addEventListener('click', (e)=>{
      e.stopPropagation();
      const chats = getChats();
      const chat = chats.find(c=>c.id===id);
      const newTitle = prompt('Rename chat:', chat.title);
      if(newTitle){
        chat.title = newTitle.trim();
        saveChats(chats);
        renderChatHistoryList();
      }
    });
    item.querySelector('[data-action="delete-chat"]').addEventListener('click', (e)=>{
      e.stopPropagation();
      let chats = getChats();
      chats = chats.filter(c=>c.id !== id);
      saveChats(chats);
      renderChatHistoryList();
      showToast('Chat deleted');
    });
  });
}

function exportCurrentChat(){
  const chats = getChats();
  const chat = chats.find(c=>c.id === currentChatId) || chats[0];
  if(!chat){
    showToast('No chat to export', 'error');
    return;
  }
  const text = chat.messages.map(m=> `${m.role === 'user' ? 'You' : 'AI Coach'}: ${m.text}`).join('\n');
  const blob = new Blob([text], { type:'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${chat.title.replace(/[^a-z0-9]/gi,'_')}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Chat exported');
}

/* ============================================================
   SIDEBAR / RESPONSIVE
   ============================================================ */
function bindSidebar(){
  const sidebar = document.getElementById('sidebar');
  const burger = document.getElementById('burgerBtn');

  let backdrop = document.querySelector('.sidebar-backdrop');
  if(!backdrop){
    backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop';
    document.body.appendChild(backdrop);
  }

  function openSidebar(){
    sidebar.classList.add('open');
    backdrop.classList.add('show');
  }
  function closeSidebar(){
    sidebar.classList.remove('open');
    backdrop.classList.remove('show');
  }

  burger.addEventListener('click', ()=>{
    sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
  });
  backdrop.addEventListener('click', closeSidebar);

  document.querySelectorAll('.side-link').forEach(link=>{
    link.addEventListener('click', (e)=>{
      const page = link.dataset.page;
      const implementedPages = ['Dashboard', 'Study Hub', 'Fitness Hub', 'Planner', 'Nutrition', 'Journal'];
      if (!implementedPages.includes(page)) {
        e.preventDefault();
        document.querySelectorAll('.side-link').forEach(l=>l.classList.remove('active'));
        link.classList.add('active');
        closeSidebar();
        showToast(`${page} page not implemented yet`);
      }
    });
  });

}

/* ============================================================
   DATE DISPLAY
   ============================================================ */
function renderDate(){
  const el = document.querySelector('#dateToday span');
  const today = new Date();
  el.textContent = today.toLocaleDateString('en-US', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
}

/* ============================================================
   MASTER RENDER
   ============================================================ */
function renderAll(){
  syncOverviewFromPlans();
  renderPlans();
  renderOverview();
  renderStats();
  renderNotifications();
}

/* ============================================================
   INIT
   ============================================================ */
function initPlanner() {
  seedIfEmpty();
  renderDate();
  bindSidebar();
  bindCategoryCards();
  bindPlanModal();
  bindPlanGridEvents();
  bindNotifications();
  bindSearch();
  bindAiCoach();
  renderChatHistoryList();
  renderAll();
  syncPlannerToCentralStore();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPlanner);
} else {
  initPlanner();
}
