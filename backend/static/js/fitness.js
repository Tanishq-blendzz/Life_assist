/* ============================================================
   Fitness Hub — LifeAssist AI
   Vanilla JS + Chart.js + localStorage
============================================================ */

const LS_PLAN = 'fitnessHub.plan.v1';
const LS_LOG  = 'fitnessHub.log.v1';
const LS_MISC = 'fitnessHub.misc.v1';

const MUSCLE_ORDER = ['Chest','Arms','Shoulders','Back','Legs','Abs'];

const EXERCISE_LIBRARY = [
  { name:'Bench Press', meta:'4 Sets · 8-12 Reps', value:'1550 kg', unit:'Total Volume', emoji:'🏋️' },
  { name:'Push Ups',    meta:'4 Sets · 12 Reps',   value:'480 reps', unit:'Total Reps',  emoji:'💪' },
  { name:'Dumbbell Curl', meta:'3 Sets · 10 Reps', value:'300 kg',   unit:'Total Volume', emoji:'🏋️' },
  { name:'Squats',      meta:'4 Sets · 12 Reps',   value:'1800 kg',  unit:'Total Volume', emoji:'🦵' },
];

/* ---------------- Utilities ---------------- */

function uid(){ return 'w' + Math.random().toString(36).slice(2,10); }

function todayISO(){
  const d = new Date();
  return d.toISOString().slice(0,10);
}

function startOfWeek(date){
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  d.setHours(0,0,0,0);
  return d;
}

function fmtDate(dStr){
  const d = new Date(dStr);
  return d.toLocaleDateString('en-US', { day:'2-digit', month:'short', year:'numeric' });
}

function fmtHM(mins){
  const h = Math.floor(mins/60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(()=> t.classList.add('hidden'), 2400);
}

/* ---------------- Seed Data ---------------- */

function seedPlan(){
  return [];
}

function seedLog(){
  const history = typeof Storage !== 'undefined' && Storage.getWorkoutHistory ? Storage.getWorkoutHistory() : [];
  if (Array.isArray(history) && history.length > 0) {
    return history.map(h => ({
      id: h.id,
      date: h.date,
      name: h.name,
      muscle: (h.exercises && h.exercises[0]?.category) || 'Chest',
      duration: h.durationMin || 0,
      calories: h.estCalories || 0,
      exercises: (h.exercises || []).length,
      sets: h.totalSets || 0,
      workouts: 1
    }));
  }
  return [];
}

/* ---------------- State ---------------- */

let plan = loadPlan();
let log = loadLog();
let misc = loadMisc();
let notifications = misc.notifications;

function loadPlan(){
  const raw = localStorage.getItem(LS_PLAN);
  if(raw){
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const legacyNames = new Set(['Chest Workout', '10 min Cardio', 'Abs Workout', 'Stretching']);
        const isPureLegacySeed = parsed.length === 4 && parsed.every(item => legacyNames.has(item.name));
        if (!isPureLegacySeed) return parsed;
      }
    } catch(e){}
  }
  const seeded = seedPlan();
  localStorage.setItem(LS_PLAN, JSON.stringify(seeded));
  return seeded;
}

function loadLog(){
  const raw = localStorage.getItem(LS_LOG);
  if(raw){ try { return JSON.parse(raw); } catch(e){} }
  const seeded = seedLog();
  localStorage.setItem(LS_LOG, JSON.stringify(seeded));
  return seeded;
}

function loadMisc(){
  const raw = localStorage.getItem(LS_MISC);
  if(raw){ try { return JSON.parse(raw); } catch(e){} }
  const seeded = {
    protein: { current: 0, goal: 150 },
    notifications: []
  };
  localStorage.setItem(LS_MISC, JSON.stringify(seeded));
  return seeded;
}

function syncFitnessToCentralStore() {
  if (typeof window.StateManager !== 'undefined') {
    try {
      const todayLogs = log ? log.filter(l => l.date === todayISO()) : [];
      const completedCount = todayLogs.length;
      const totalDuration = todayLogs.reduce((acc, l) => acc + (l.duration || 0), 0);
      const latestName = todayLogs.length > 0 ? todayLogs[todayLogs.length - 1].name : "No workout completed";
      // Sum exercises across all completed workouts today (each log entry has an exercises count)
      const totalExercises = todayLogs.reduce((acc, l) => acc + (l.exercises || 0), 0);
      // Each completed workout plan item represents a number of sets (default 3 per exercise if not stored)
      const totalSets = todayLogs.reduce((acc, l) => acc + (l.sets || (l.exercises || 0) * 3), 0);

      window.StateManager.updateToday('fitness', {
        workoutName: latestName,
        status: completedCount > 0 ? "completed" : "pending",
        durationMinutes: totalDuration,
        totalSets: totalSets,
        exercisesCount: totalExercises,
        workouts: todayLogs
      });
    } catch(e) {}
  }
}

function savePlan(){ localStorage.setItem(LS_PLAN, JSON.stringify(plan)); syncFitnessToCentralStore(); }
function saveLog(){ localStorage.setItem(LS_LOG, JSON.stringify(log)); syncFitnessToCentralStore(); }
function saveMisc(){ localStorage.setItem(LS_MISC, JSON.stringify(misc)); syncFitnessToCentralStore(); }

/* ---------------- Rendering: Header ---------------- */

function renderDate(){
  const el = document.getElementById('todayDate');
  const d = new Date();
  el.textContent = d.toLocaleDateString('en-US', { weekday:'long', day:'2-digit', month:'long', year:'numeric' });
}

function renderNotifications(){
  const list = document.getElementById('notifList');
  const badge = document.getElementById('notifBadge');
  list.innerHTML = '';
  if(notifications.length === 0){
    list.innerHTML = '<div class="notif-empty">You\'re all caught up 🎉</div>';
    badge.classList.add('hidden');
  } else {
    badge.classList.remove('hidden');
    badge.textContent = notifications.length;
    notifications.forEach(n=>{
      const item = document.createElement('div');
      item.className = 'notif-item';
      item.innerHTML = `<strong>${n.title}</strong>${n.text}<br><span>${n.time}</span>`;
      list.appendChild(item);
    });
  }
}

/* ---------------- Rendering: Plan ---------------- */

function renderPlan(filterText){
  const container = document.getElementById('planList');
  container.innerHTML = '';

  let items = plan;
  if(filterText){
    const f = filterText.toLowerCase();
    items = plan.filter(p => p.name.toLowerCase().includes(f));
  }

  if(items.length === 0){
    container.innerHTML = '<div class="plan-empty">No workouts match your search.</div>';
    return;
  }

  items.forEach(item=>{
    const row = document.createElement('div');
    row.className = 'plan-item';

    const checkClass = item.status === 'completed' ? 'done' : item.status === 'skipped' ? 'skipped' : '';
    const checkGlyph = item.status === 'completed' ? '✓' : item.status === 'skipped' ? '–' : '';
    const subLabel = item.kind === 'warmup' ? 'Warm up'
      : item.kind === 'stretch' ? `${item.duration} min`
      : `${item.exercises} Exercises`;

    let actionHTML = '';
    if(item.status === 'completed'){
      actionHTML = `<span class="chip-btn done-label">Completed</span>`;
    } else if(item.status === 'skipped'){
      actionHTML = `<span class="chip-btn done-label" style="background:#F1EEFB;color:var(--muted);">Skipped</span>`;
    } else {
      actionHTML = `<button class="chip-btn start" data-action="start" data-id="${item.id}">Start</button>`;
    }

    row.innerHTML = `
      <div class="plan-check ${checkClass}" data-action="toggle" data-id="${item.id}">${checkGlyph}</div>
      <div class="plan-info">
        <strong>${item.name}</strong>
        <span>${subLabel} · ${item.calories} kcal</span>
      </div>
      <div class="plan-actions">
        ${actionHTML}
        ${item.status === 'pending' ? `<button class="icon-mini" data-action="skip" data-id="${item.id}" title="Skip">⏭</button>` : ''}
        <button class="icon-mini" data-action="edit" data-id="${item.id}" title="Edit">✎</button>
        <button class="icon-mini danger" data-action="delete" data-id="${item.id}" title="Delete">🗑</button>
      </div>
    `;
    container.appendChild(row);
  });
}

function handlePlanAction(action, id){
  const item = plan.find(p => p.id === id);
  if(!item) return;

  if(action === 'toggle' || action === 'start'){
    completeWorkout(item);
  } else if(action === 'skip'){
    item.status = 'skipped';
    savePlan();
    renderPlan();
    showToast(`${item.name} skipped`);
  } else if(action === 'edit'){
    openModal(item);
  } else if(action === 'delete'){
    plan = plan.filter(p => p.id !== id);
    savePlan();
    renderPlan();
    renderAll();
    showToast(`${item.name} deleted`);
  }
}

function completeWorkout(item){
  if(item.status === 'completed'){
    // toggle back to pending, remove today's log entry for this item
    item.status = 'pending';
    log = log.filter(l => !(l.date === todayISO() && l.linkId === item.id));
    savePlan(); saveLog();
    renderPlan();
    renderAll();
    return;
  }
  item.status = 'completed';
  log.push({
    id: uid(),
    linkId: item.id,
    date: todayISO(),
    name: item.name,
    muscle: item.muscle === 'Cardio' ? 'Legs' : item.muscle,
    duration: item.duration,
    calories: item.calories,
    exercises: item.exercises || 6,
    workouts: 1
  });
  savePlan(); saveLog();
  renderPlan();
  renderAll();
  showToast(`${item.name} marked complete 💪`);
}

/* ---------------- Rendering: Stats ---------------- */

function getWeekEntries(offsetWeeks = 0){
  const monday = startOfWeek(new Date());
  monday.setDate(monday.getDate() - offsetWeeks*7);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return log.filter(l=>{
    const d = new Date(l.date);
    return d >= monday && d <= sunday;
  });
}

function renderStats(){
  const a = computeAnalytics();
  const thisWeek = getWeekEntries(0);

  // Workout Streak
  document.getElementById('statStreak').textContent = a.streak;
  document.getElementById('statStreakNote').textContent = a.streak > 0
    ? `On fire — don't break the chain 🔥`
    : `Log a workout today to start a streak.`;

  // Exercises This Week (sum of exercises per logged session, default 6 if untracked)
  const exercisesThisWeek = thisWeek.reduce((s,e)=> s + (e.exercises || 6), 0);
  document.getElementById('statExercises').textContent = exercisesThisWeek;
  document.getElementById('statSessions').textContent = thisWeek.length;

  // Current Plan (next pending item in today's plan)
  const next = plan.find(p => p.status === 'pending');
  const currentPlanEl = document.getElementById('statCurrentPlan');
  const currentPlanNoteEl = document.getElementById('statCurrentPlanNote');
  if(next){
    currentPlanEl.textContent = next.name;
    currentPlanNoteEl.textContent = `${next.exercises} exercises · ${next.duration} min`;
  } else {
    currentPlanEl.textContent = 'All done!';
    currentPlanNoteEl.textContent = 'Nothing left for today';
  }

  // Personal Record
  const prEl = document.getElementById('statPR');
  const prNoteEl = document.getElementById('statPRNote');
  if(a.personalBest.calories > 0){
    prEl.textContent = a.personalBest.name;
    prNoteEl.textContent = `${a.personalBest.calories} kcal in one session`;
  } else {
    prEl.textContent = '—';
    prNoteEl.textContent = 'Log workouts to unlock a PR';
  }
}

/* ---------------- Rendering: Muscle Group Focus ---------------- */

function mapTextToMuscleGroups(text) {
  if (!text) return [];
  const t = String(text).toLowerCase();
  const hits = new Set();

  if (/\b(bicep|biceps|tricep|triceps|forearm|forearms|arm|arms|curl|pushdown|skullcrusher|dip|extension)\b/.test(t)) {
    hits.add('Arms');
  }
  if (/\b(chest|pectoral|pectorals|pec|pecs|bench press|fly|flye|push up|push-up|pushup|crossover)\b/.test(t)) {
    hits.add('Chest');
  }
  if (/\b(shoulder|shoulders|deltoid|deltoids|delt|delts|lateral raise|overhead press|military press|arnold press|face pull|shrug)\b/.test(t)) {
    hits.add('Shoulders');
  }
  if (/\b(back|lat|lats|latissimus|trap|traps|trapezius|rhomboid|rhomboids|erector|deadlift|row|pulldown|pull up|pull-up|chin up|chin-up)\b/.test(t)) {
    hits.add('Back');
  }
  if (/\b(leg|legs|quad|quads|quadricep|quadriceps|hamstring|hamstrings|glute|glutes|calf|calves|thigh|squat|lunge|leg press|leg curl|leg extension|hip thrust|rdl)\b/.test(t)) {
    hits.add('Legs');
  }
  if (/\b(ab|abs|abdominal|abdominals|core|oblique|obliques|crunch|plank|sit up|sit-up|russian twist|leg raise)\b/.test(t)) {
    hits.add('Abs');
  }

  return Array.from(hits);
}

function detectExerciseMuscles(ex) {
  if (!ex) return [];
  const baseEx = (window.EXERCISES || []).find(e => e.id === (ex.exerciseId || ex.id)) || ex;
  const groups = new Set();

  // 1. Primary Muscle, Secondary Muscles, Target Area / Category
  const primarySources = [
    baseEx.primaryMuscle,
    baseEx.muscle,
    baseEx.category,
    baseEx.targetArea
  ];
  primarySources.forEach(src => {
    mapTextToMuscleGroups(src).forEach(g => groups.add(g));
  });

  if (Array.isArray(baseEx.secondaryMuscles)) {
    baseEx.secondaryMuscles.forEach(m => mapTextToMuscleGroups(m).forEach(g => groups.add(g)));
  } else if (typeof baseEx.secondary === 'string' && baseEx.secondary !== 'None') {
    mapTextToMuscleGroups(baseEx.secondary).forEach(g => groups.add(g));
  }

  // 2. Keyword fallback on exercise name if still empty
  if (groups.size === 0 && (baseEx.name || ex.name)) {
    mapTextToMuscleGroups(baseEx.name || ex.name).forEach(g => groups.add(g));
  }

  return Array.from(groups);
}
window.detectExerciseMuscles = detectExerciseMuscles;

function computeWorkoutMuscleCalories(exercises = [], totalCalories = 0) {
  const weights = {};
  let totalWeight = 0;

  (exercises || []).forEach(ex => {
    const setsCount = Math.max(1, (ex.sets && ex.sets.length) || 1);
    const detected = detectExerciseMuscles(ex);
    if (detected.length === 0) return;
    // Primary gets slightly more weight if multiple detected, or split evenly
    detected.forEach((m, idx) => {
      const w = setsCount * (idx === 0 ? 1.0 : 0.5);
      weights[m] = (weights[m] || 0) + w;
      totalWeight += w;
    });
  });

  const breakdown = {};
  if (totalWeight > 0 && totalCalories > 0) {
    Object.entries(weights).forEach(([m, w]) => {
      breakdown[m] = Math.round((w / totalWeight) * totalCalories);
    });
  }
  return breakdown;
}
window.computeWorkoutMuscleCalories = computeWorkoutMuscleCalories;

function renderMuscleFocus(range){
  range = range || document.getElementById('muscleRange').value;
  const container = document.getElementById('muscleList');
  container.innerHTML = '';

  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setHours(0, 0, 0, 0);
  if(range === 'week') cutoff.setDate(cutoff.getDate() - 7);
  else cutoff.setDate(cutoff.getDate() - 30);

  const grouped = {};
  MUSCLE_ORDER.forEach(m => grouped[m] = { calories: 0, lastDate: null });

  // Build from real persisted Workout History first
  const history = typeof Storage !== 'undefined' && Storage.getWorkoutHistory ? Storage.getWorkoutHistory() : [];
  const seenIds = new Set();

  history.forEach(h => {
    if (!h || h.name === '10 min Cardio') return;
    if (new Date(h.date) < cutoff) return;
    seenIds.add('legacy-' + h.id);

    const breakdown = (h.muscleCalories && Object.keys(h.muscleCalories).length > 0)
      ? h.muscleCalories
      : computeWorkoutMuscleCalories(h.exercises || [], h.estCalories || 0);

    Object.entries(breakdown).forEach(([m, cal]) => {
      if (!grouped[m] || !cal) return;
      grouped[m].calories += cal;
      if (!grouped[m].lastDate || h.date > grouped[m].lastDate) grouped[m].lastDate = h.date;
    });
  });

  // Also include any manually logged entries in `log` that aren't duplicates of history
  log.forEach(l => {
    if (!l || seenIds.has(l.id) || l.name === '10 min Cardio') return;
    if (new Date(l.date) < cutoff) return;

    if (l.muscleCalories && Object.keys(l.muscleCalories).length > 0) {
      Object.entries(l.muscleCalories).forEach(([m, cal]) => {
        if (!grouped[m] || !cal) return;
        grouped[m].calories += cal;
        if (!grouped[m].lastDate || l.date > grouped[m].lastDate) grouped[m].lastDate = l.date;
      });
    } else {
      const detected = mapTextToMuscleGroups(l.muscle || l.name);
      const targetGroup = detected[0];
      if (targetGroup && grouped[targetGroup]) {
        grouped[targetGroup].calories += (Number(l.calories) || 0);
        if (!grouped[targetGroup].lastDate || l.date > grouped[targetGroup].lastDate) {
          grouped[targetGroup].lastDate = l.date;
        }
      }
    }
  });

  const maxCal = Math.max(1, ...Object.values(grouped).map(g=>g.calories));

  MUSCLE_ORDER.forEach(m=>{
    const g = grouped[m];
    const pct = g.calories > 0 ? Math.round((g.calories / maxCal) * 100) : 0;
    const row = document.createElement('div');
    row.className = 'muscle-row';
    row.innerHTML = `
      <span class="muscle-name"><i></i>${m}</span>
      <div class="muscle-bar-track"><div class="muscle-bar-fill" style="width:${g.calories > 0 ? Math.max(pct, 6) : 0}%"></div></div>
      <div class="muscle-meta">
        <strong>${g.calories} kcal</strong>
        <span>${g.lastDate ? fmtDate(g.lastDate) : '—'}</span>
      </div>
    `;
    container.appendChild(row);
  });

  // Drive the SVG mannequin glow intensity + tooltip data from the same grouped stats
  document.querySelectorAll('.m-part').forEach(part=>{
    const m = part.dataset.muscle;
    const g = grouped[m];
    if(!g || g.calories <= 0){
      part.style.fill = 'rgba(122,117,145,.18)';
      part.style.opacity = '';
      part.dataset.calories = 0;
      part.dataset.last = 'Not trained yet';
      return;
    }
    const pct = Math.max(Math.round((g.calories / maxCal) * 100), 15);
    const intensity = pct / 100;
    part.style.fill = `rgba(108,92,231,${0.30 + intensity * 0.65})`;
    part.style.opacity = '';
    part.dataset.calories = g.calories;
    part.dataset.last = g.lastDate ? fmtDate(g.lastDate) : 'Not trained yet';
  });
}

/* ---------------- Mannequin: front/back toggle + hover tooltips ---------------- */

document.querySelectorAll('.mannequin-toggle button').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.mannequin-toggle button').forEach(b=> b.classList.remove('active'));
    btn.classList.add('active');
    const view = btn.dataset.view;
    document.querySelectorAll('.m-view').forEach(v=> v.classList.remove('active'));
    document.querySelector(`.m-view.${view}`).classList.add('active');
  });
});

(function initMannequinTooltip(){
  const figure = document.getElementById('mannequinFigure');
  const tooltip = document.getElementById('mannequinTooltip');
  if(!figure || !tooltip) return;

  figure.addEventListener('mouseover', (e)=>{
    const part = e.target.closest('.m-part');
    if(!part) return;
    const rect = figure.getBoundingClientRect();
    const pRect = part.getBoundingClientRect();
    const x = pRect.left + pRect.width/2 - rect.left;
    const y = pRect.top - rect.top;
    tooltip.style.left = x + 'px';
    tooltip.style.top = y + 'px';
    tooltip.innerHTML = `<strong>${part.dataset.muscle}</strong>${part.dataset.calories || 0} kcal · Last: ${part.dataset.last || '—'}`;
    tooltip.classList.add('show');
  });
  figure.addEventListener('mouseout', (e)=>{
    if(e.target.closest('.m-part')) tooltip.classList.remove('show');
  });
})();

/* ---------------- Rendering: Top Exercises ---------------- */

function renderExercises(){
  const container = document.getElementById('exerciseList');
  container.innerHTML = '';
  EXERCISE_LIBRARY.forEach(ex=>{
    const row = document.createElement('div');
    row.className = 'exercise-item';
    row.innerHTML = `
      <div class="exercise-emoji">${ex.emoji}</div>
      <div class="exercise-info">
        <strong>${ex.name}</strong>
        <span>${ex.meta}</span>
      </div>
      <div class="exercise-stat">
        <strong>${ex.value}</strong>
        <span>${ex.unit}</span>
      </div>
    `;
    container.appendChild(row);
  });
}

/* ---------------- Chart ---------------- */

let chartInstance = null;

function getChartData(range){
  if(range === 'week'){
    const monday = startOfWeek(new Date());
    const labels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const workouts = [], calories = [], duration = [];
    for(let i=0;i<7;i++){
      const d = new Date(monday);
      d.setDate(monday.getDate()+i);
      const iso = d.toISOString().slice(0,10);
      const entries = log.filter(l=>l.date === iso);
      workouts.push(entries.reduce((s,e)=>s+e.workouts,0) * 200); // scaled for visual parity w/ cal axis
      calories.push(entries.reduce((s,e)=>s+e.calories,0));
      duration.push(entries.reduce((s,e)=>s+e.duration,0));
    }
    return { labels, workouts, calories, duration };
  }

  if(range === 'month'){
    const labels = [], workouts = [], calories = [], duration = [];
    const now = new Date();
    for(let w=3; w>=0; w--){
      const monday = startOfWeek(now);
      monday.setDate(monday.getDate() - w*7);
      const sunday = new Date(monday); sunday.setDate(monday.getDate()+6);
      const entries = log.filter(l=>{
        const d = new Date(l.date);
        return d >= monday && d <= sunday;
      });
      labels.push(`Wk ${4-w}`);
      workouts.push(entries.reduce((s,e)=>s+e.workouts,0) * 200);
      calories.push(entries.reduce((s,e)=>s+e.calories,0));
      duration.push(entries.reduce((s,e)=>s+e.duration,0));
    }
    return { labels, workouts, calories, duration };
  }

  // year
  const labels = [], workouts = [], calories = [], duration = [];
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const now = new Date();
  for(let m=5; m>=0; m--){
    const target = new Date(now.getFullYear(), now.getMonth()-m, 1);
    const entries = log.filter(l=>{
      const d = new Date(l.date);
      return d.getFullYear() === target.getFullYear() && d.getMonth() === target.getMonth();
    });
    labels.push(monthNames[target.getMonth()]);
    workouts.push(entries.reduce((s,e)=>s+e.workouts,0) * 200);
    calories.push(entries.reduce((s,e)=>s+e.calories,0));
    duration.push(entries.reduce((s,e)=>s+e.duration,0));
  }
  return { labels, workouts, calories, duration };
}

function renderChart(range){
  range = range || document.getElementById('chartRange').value;
  const data = getChartData(range);
  const ctx = document.getElementById('progressChart').getContext('2d');

  const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  const config = {
    type:'line',
    data:{
      labels:data.labels,
      datasets:[
        {
          label:'Workouts',
          data:data.workouts,
          borderColor:cssVar('--purple'),
          backgroundColor:cssVar('--purple'),
          tension:0.35,
          pointRadius:4,
          pointBackgroundColor:cssVar('--purple'),
        },
        {
          label:'Calories Burned (kcal)',
          data:data.calories,
          borderColor:cssVar('--green'),
          backgroundColor:cssVar('--green'),
          tension:0.35,
          pointRadius:4,
          pointBackgroundColor:cssVar('--green'),
        },
        {
          label:'Duration (min)',
          data:data.duration,
          borderColor:cssVar('--orange'),
          backgroundColor:cssVar('--orange'),
          tension:0.35,
          pointRadius:4,
          pointBackgroundColor:cssVar('--orange'),
        }
      ]
    },
    options:{
      responsive:true,
      maintainAspectRatio:false,
      plugins:{ legend:{ display:false } },
      scales:{
        y:{ beginAtZero:true, grid:{ color:'#ECE9F5' }, ticks:{ color:'#7A7591', font:{size:11} } },
        x:{ grid:{ display:false }, ticks:{ color:'#7A7591', font:{size:11} } }
      },
      interaction:{ intersect:false, mode:'index' }
    }
  };

  if(chartInstance){
    chartInstance.data = config.data;
    chartInstance.update();
  } else {
    chartInstance = new Chart(ctx, config);
  }

  // Totals (all-time)
  const totalWorkouts = log.length;
  const totalCalories = log.reduce((s,e)=>s+e.calories,0);
  const totalDuration = log.reduce((s,e)=>s+e.duration,0);
  document.getElementById('totalWorkouts').textContent = totalWorkouts;
  document.getElementById('totalCalories').textContent = totalCalories.toLocaleString() + ' kcal';
  document.getElementById('totalDuration').textContent = fmtHM(totalDuration);
}

/* ---------------- Hero Card ---------------- */

function renderHero(){
  const titleEl = document.getElementById('heroTitle');
  const subEl = document.getElementById('heroSub');
  const startBtn = document.getElementById('heroStartBtn');
  if(!titleEl) return;
  const next = plan.find(p => p.status === 'pending');

  if(next){
    titleEl.textContent = `Ready for ${next.name}?`;
    subEl.textContent = `${next.exercises} exercises · ${next.duration} min · ~${next.calories} kcal`;
    startBtn.dataset.suggested = next.name;
  } else {
    titleEl.textContent = `Ready when you are`;
    subEl.textContent = `Start a workout and build it up exercise by exercise.`;
    startBtn.dataset.suggested = '';
  }
}

document.getElementById('heroStartBtn').addEventListener('click', (e)=>{
  const suggested = e.currentTarget.dataset.suggested;
  WorkoutBuilder.startNewSession(suggested || 'New Workout');
});

document.getElementById('continueLastBtn').addEventListener('click', ()=>{
  WorkoutBuilder.resumeSession();
});

document.getElementById('viewPlansBtn').addEventListener('click', ()=>{
  document.getElementById('workoutPlansSection').scrollIntoView({ behavior:'smooth', block:'start' });
});

document.getElementById('viewHistoryBtn').addEventListener('click', ()=>{
  renderWorkoutHistoryModal();
  document.getElementById('workoutHistoryModal').classList.remove('hidden');
});

document.getElementById('openCoachFromInsight').addEventListener('click', ()=>{
  document.getElementById('aiCoachLauncher').click();
});

/* ---------------- AI Coach Insights (dashboard card) ---------------- */

function computeMuscleRecovery(){
  const now = new Date();
  const recovery = {};
  MUSCLE_ORDER.forEach(m=>{
    const entries = log.filter(l => (MUSCLE_ORDER.includes(l.muscle) ? l.muscle : 'Legs') === m);
    if(entries.length === 0){ recovery[m] = { days:null, pct:100 }; return; }
    const last = entries.reduce((max,e)=> e.date > max ? e.date : max, entries[0].date);
    const days = Math.floor((now - new Date(last)) / (1000*60*60*24));
    const pct = Math.min(100, Math.round((days / 2) * 100));
    recovery[m] = { days, pct };
  });
  return recovery;
}

function renderCoachInsights(){
  const list = document.getElementById('coachInsightList');
  if(!list) return;
  const a = computeAnalytics();
  const recovery = computeMuscleRecovery();

  const byRecovery = Object.entries(recovery).sort((x,y)=> x[1].pct - y[1].pct);
  const leastRecovered = byRecovery[0];
  const mostRecovered = byRecovery[byRecovery.length - 1];

  const items = [];

  if(a.personalBest.calories > 0){
    items.push({ icon:'bi-trophy-fill', color:'green',
      title:`New personal best: ${a.personalBest.name}`,
      sub:`${a.personalBest.calories} kcal burned in a single session` });
  } else {
    items.push({ icon:'bi-flag-fill', color:'purple',
      title:`Log your first workout to unlock insights`,
      sub:`Your coach learns from every session you complete` });
  }

  items.push({ icon:'bi-battery-charging', color: mostRecovered[1].pct >= 100 ? 'green' : 'orange',
    title:`Recovery ${mostRecovered[1].pct}% — ${mostRecovered[0]}`,
    sub: mostRecovered[1].pct >= 100 ? `Fully recovered and ready to train` : `Almost there, give it a little more time` });

  if(leastRecovered[1].days !== null && leastRecovered[1].pct < 100){
    const hoursLeft = Math.max(0, 48 - leastRecovered[1].days*24);
    items.push({ icon:'bi-hourglass-split', color:'orange',
      title:`${leastRecovered[0]} requires ${hoursLeft}h more recovery`,
      sub:`Trained ${leastRecovered[1].days} day${leastRecovered[1].days===1?'':'s'} ago — avoid overloading it today` });
  }

  items.push({ icon:'bi-magic', color:'purple',
    title:`Suggested workout: ${a.weakest} Focus`,
    sub: a.suggestion });

  list.innerHTML = items.slice(0,4).map(it => `
    <div class="coach-insight-item">
      <div class="coach-insight-ico ${it.color}"><i class="bi ${it.icon}"></i></div>
      <div class="coach-insight-text">
        <strong>${it.title}</strong>
        <span>${it.sub}</span>
      </div>
    </div>
  `).join('');
}

/* ---------------- My Workout Plans (horizontal cards) ---------------- */

const WORKOUT_PLANS_LIBRARY = [
  { id:'wp1', name:'Push Day',   icon:'bi-arrow-up-circle-fill',   exercises:6, duration:50, difficulty:'Intermediate', muscle:'Chest',     categories:['Chest', 'Shoulders', 'Triceps'] },
  { id:'wp2', name:'Pull Day',   icon:'bi-arrow-down-circle-fill', exercises:6, duration:45, difficulty:'Intermediate', muscle:'Back',      categories:['Back', 'Biceps'] },
  { id:'wp3', name:'Leg Day',    icon:'bi-lightning-charge-fill',  exercises:7, duration:55, difficulty:'Advanced',     muscle:'Legs',      categories:['Legs', 'Glutes'] },
  { id:'wp4', name:'Chest Day',  icon:'bi-heart-pulse-fill',       exercises:5, duration:40, difficulty:'Beginner',     muscle:'Chest',     categories:['Chest'] },
  { id:'wp5', name:'Upper Body', icon:'bi-person-arms-up',         exercises:8, duration:60, difficulty:'Intermediate', muscle:'Arms',      categories:['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps'] },
];

let workoutPlansLibrary = WORKOUT_PLANS_LIBRARY.map(p => ({ ...p }));

function buildPresetExercises(categories = [], count = 6) {
  const pool = window.EXERCISES || [];
  if (!pool.length) return [];
  const chosen = [];
  const usedIds = new Set();

  // Round-robin across requested categories so multi-muscle plans are balanced
  let round = 0;
  while (chosen.length < count && round < 20) {
    let addedInRound = false;
    for (const cat of categories) {
      if (chosen.length >= count) break;
      const matches = pool.filter(ex => (ex.category || '').toLowerCase() === cat.toLowerCase() && !usedIds.has(ex.id));
      if (matches.length > 0) {
        const ex = matches[0];
        usedIds.add(ex.id);
        chosen.push({
          exerciseId: ex.id,
          name: ex.name,
          category: ex.category,
          primaryMuscle: ex.primaryMuscle || ex.category,
          equipment: ex.equipment,
          icon: ex.icon || 'bi-lightning-charge-fill',
          sets: Array.from({ length: ex.sets || 3 }, () => ({ reps: 10, weight: 20, notes: '' }))
        });
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }
  return chosen;
}

function lastCompletedForMuscle(muscle){
  const entries = log.filter(l => (MUSCLE_ORDER.includes(l.muscle) ? l.muscle : 'Legs') === muscle);
  if(entries.length === 0) return null;
  return entries.reduce((max,e)=> e.date > max ? e.date : max, entries[0].date);
}

document.addEventListener('click', (e)=>{
  if(!e.target.closest('.wp-menu') && !e.target.closest('.wp-menu-btn')){
    document.querySelectorAll('.wp-menu').forEach(m=> m.remove());
  }
});

/* ---------------- Modal ---------------- */

const modal = document.getElementById('workoutModal');
const form = document.getElementById('workoutForm');

function openModal(item){
  document.getElementById('modalTitle').textContent = item ? 'Edit Workout' : 'Log New Workout';
  document.getElementById('modalSubmit').textContent = item ? 'Update Workout' : 'Save Workout';
  document.getElementById('workoutId').value = item ? item.id : '';
  document.getElementById('workoutName').value = item ? item.name : '';
  document.getElementById('workoutExercises').value = item ? item.exercises : '';
  document.getElementById('workoutDuration').value = item ? item.duration : '';
  document.getElementById('workoutCalories').value = item ? item.calories : '';
  document.getElementById('workoutMuscle').value = item ? item.muscle : 'Chest';
  document.getElementById('workoutStatus').value = item ? item.status : 'pending';
  modal.classList.remove('hidden');
}

function closeModal(){
  modal.classList.add('hidden');
  form.reset();
}

form.addEventListener('submit', (e)=>{
  e.preventDefault();
  const id = document.getElementById('workoutId').value;
  const name = document.getElementById('workoutName').value.trim();
  const exercises = parseInt(document.getElementById('workoutExercises').value, 10) || 1;
  const duration = parseInt(document.getElementById('workoutDuration').value, 10) || 1;
  const calories = parseInt(document.getElementById('workoutCalories').value, 10) || 0;
  const muscle = document.getElementById('workoutMuscle').value;
  const status = document.getElementById('workoutStatus').value;

  if(!name) return;

  if(id){
    const item = plan.find(p => p.id === id);
    if(item){
      const wasCompleted = item.status === 'completed';
      Object.assign(item, { name, exercises, duration, calories, muscle, status, kind:'exercises' });
      // sync log entry if it was/ is completed
      log = log.filter(l => !(l.linkId === id));
      if(status === 'completed'){
        log.push({ id: uid(), linkId:id, date: todayISO(), name, muscle, duration, calories, workouts:1 });
      }
      showToast(`${name} updated`);
    }
  } else {
    const newItem = { id: uid(), name, exercises, duration, calories, muscle, status, kind:'exercises' };
    plan.push(newItem);
    if(status === 'completed'){
      log.push({ id: uid(), linkId:newItem.id, date: todayISO(), name, muscle, duration, calories, workouts:1 });
    }
    showToast(`${name} added to today's plan`);
  }

  savePlan(); saveLog();
  closeModal();
  renderAll();
});

document.getElementById('modalClose').addEventListener('click', closeModal);
document.getElementById('modalCancel').addEventListener('click', closeModal);
modal.addEventListener('click', (e)=>{ if(e.target === modal) closeModal(); });

/* ---------------- Event delegation for plan actions ---------------- */

document.getElementById('planList').addEventListener('click', (e)=>{
  const target = e.target.closest('[data-action]');
  if(!target) return;
  handlePlanAction(target.dataset.action, target.dataset.id);
});

/* ---------------- Search ---------------- */

document.getElementById('searchInput').addEventListener('input', (e)=>{
  renderPlan(e.target.value);
});

/* ---------------- Notifications ---------------- */

const notifBtn = document.getElementById('notifBtn');
const notifDropdown = document.getElementById('notifDropdown');

notifBtn.addEventListener('click', (e)=>{
  e.stopPropagation();
  notifDropdown.classList.toggle('hidden');
});

document.addEventListener('click', (e)=>{
  if(!notifDropdown.contains(e.target) && e.target !== notifBtn){
    notifDropdown.classList.add('hidden');
  }
});

document.getElementById('clearNotifs').addEventListener('click', ()=>{
  notifications = [];
  misc.notifications = [];
  saveMisc();
  renderNotifications();
  showToast('Notifications cleared');
});

/* ---------------- Muscle range control ---------------- */

document.getElementById('muscleRange').addEventListener('change', (e)=>{
  renderMuscleFocus(e.target.value);
});

/* ---------------- View All buttons (placeholder) ---------------- */

document.getElementById('viewAllPlanBtn').addEventListener('click', ()=>{
  showToast('Showing full workout plan history');
});
document.getElementById('viewAllMuscleBtn').addEventListener('click', ()=>{
  showToast('Showing full muscle group breakdown');
});

/* ---------------- Init ---------------- */

function renderAll(){
  renderPlan();
  renderStats();
  renderMuscleFocus();
  renderHero();
  renderCoachInsights();
  renderWorkoutPlans();
}

function init(){
  renderDate();
  renderNotifications();
  renderAll();
}

/* ============================================================
   APPENDED — AI Coach, Browse Exercises, Calorie Calculator,
   Analyze Progress, Favorites, Export History
   (Reuses existing: plan, log, misc, savePlan, saveLog, saveMisc,
    renderAll, showToast, uid, todayISO, fmtDate, fmtHM, MUSCLE_ORDER)
============================================================ */

const LS_FAVORITES = 'fitnessHub.favorites.v1';
const LS_CHATS      = 'fitnessHub.chats.v1';
const LS_CALHIST    = 'fitnessHub.calorieHistory.v1';

/* ---------------- Exercise Library ---------------- */

var EXERCISES = window.EXERCISES || [
  { id:'ex01', name:'Barbell Bench Press', emoji:'🏋️', muscle:'Chest', secondary:'Arms', equipment:'Barbell', difficulty:'Intermediate', category:'Strength', calories:280, sets:4, reps:'8-12',
    instructions:['Lie flat on the bench with feet planted firmly on the floor.','Grip the bar slightly wider than shoulder-width.','Lower the bar to mid-chest with control.','Press the bar back up until arms are extended.'],
    mistakes:['Bouncing the bar off the chest','Flaring elbows past 90°','Lifting hips off the bench'],
    breathing:'Inhale as you lower the bar, exhale forcefully as you press up.',
    safety:['Always use a spotter or safety bars for heavy sets','Keep wrists straight, not bent back','Warm up shoulders before loading heavy weight'] },

  { id:'ex02', name:'Push Ups', emoji:'💪', muscle:'Chest', secondary:'Shoulders', equipment:'Bodyweight', difficulty:'Beginner', category:'Strength', calories:120, sets:3, reps:'12-20',
    instructions:['Start in a plank position, hands under shoulders.','Lower your chest to the floor keeping elbows at 45°.','Push back up to full arm extension.','Keep core tight throughout.'],
    mistakes:['Letting hips sag','Flaring elbows too wide','Partial range of motion'],
    breathing:'Inhale on the way down, exhale as you push up.',
    safety:['Keep neck neutral, eyes slightly ahead','Stop if shoulders pinch'] },

  { id:'ex03', name:'Dumbbell Curl', emoji:'🏋️', muscle:'Arms', secondary:'Shoulders', equipment:'Dumbbell', difficulty:'Beginner', category:'Strength', calories:90, sets:3, reps:'10-12',
    instructions:['Stand tall holding dumbbells at your sides, palms forward.','Curl the weights up toward your shoulders.','Squeeze the biceps at the top.','Lower slowly back to start.'],
    mistakes:['Swinging the torso for momentum','Not fully extending at the bottom'],
    breathing:'Exhale as you curl up, inhale as you lower.',
    safety:['Keep elbows pinned to your sides','Use a weight you can control for the full range'] },

  { id:'ex04', name:'Squats', emoji:'🦵', muscle:'Legs', secondary:'Abs', equipment:'Barbell', difficulty:'Intermediate', category:'Strength', calories:260, sets:4, reps:'10-12',
    instructions:['Stand with feet shoulder-width apart, bar on upper back.','Brace your core and sit hips back and down.','Descend until thighs are parallel to the floor.','Drive through the heels to stand back up.'],
    mistakes:['Knees caving inward','Rounding the lower back','Rising onto toes'],
    breathing:'Inhale and brace before descending, exhale as you drive up.',
    safety:['Use a rack with safety pins for heavy loads','Keep chest up and spine neutral throughout'] },

  { id:'ex05', name:'Deadlift', emoji:'🏋️', muscle:'Back', secondary:'Legs', equipment:'Barbell', difficulty:'Advanced', category:'Strength', calories:300, sets:4, reps:'6-8',
    instructions:['Stand with feet hip-width apart, bar over mid-foot.','Hinge at the hips and grip the bar just outside your knees.','Keep back flat, chest up, and drive through the floor.','Stand tall, then reverse the motion with control.'],
    mistakes:['Rounding the back','Jerking the bar off the floor','Hyperextending at lockout'],
    breathing:'Take a deep breath and brace before the pull, exhale after passing the knees.',
    safety:['Master form with light weight first','Keep the bar close to your shins and thighs'] },

  { id:'ex06', name:'Pull Ups', emoji:'🧗', muscle:'Back', secondary:'Arms', equipment:'Pull-up Bar', difficulty:'Advanced', category:'Strength', calories:150, sets:3, reps:'6-10',
    instructions:['Hang from the bar with an overhand grip, slightly wider than shoulders.','Pull your chest toward the bar, driving elbows down.','Pause briefly at the top.','Lower with control to a full hang.'],
    mistakes:['Using momentum/kipping','Not achieving a full hang at the bottom'],
    breathing:'Exhale as you pull up, inhale as you lower.',
    safety:['Use a resistance band for assistance if needed','Avoid dropping suddenly from the bar'] },

  { id:'ex07', name:'Plank', emoji:'🧘', muscle:'Abs', secondary:'Back', equipment:'Bodyweight', difficulty:'Beginner', category:'Core', calories:60, sets:3, reps:'30-60 sec',
    instructions:['Rest on forearms and toes, elbows under shoulders.','Keep body in a straight line from head to heels.','Brace your core and hold the position.'],
    mistakes:['Letting hips sag or pike up','Holding your breath'],
    breathing:'Breathe steadily and evenly throughout the hold.',
    safety:['Stop if lower back begins to ache','Keep neck neutral'] },

  { id:'ex08', name:'Bicycle Crunches', emoji:'🔥', muscle:'Abs', secondary:'Legs', equipment:'Bodyweight', difficulty:'Beginner', category:'Core', calories:100, sets:3, reps:'15-20',
    instructions:['Lie on your back, hands behind your head.','Bring opposite elbow to opposite knee in a pedaling motion.','Keep lower back pressed into the floor.'],
    mistakes:['Pulling on the neck','Moving too fast with poor control'],
    breathing:'Exhale as you crunch toward each knee.',
    safety:['Keep the motion slow and controlled to protect the neck and spine'] },

  { id:'ex09', name:'Shoulder Press', emoji:'🏋️', muscle:'Shoulders', secondary:'Arms', equipment:'Dumbbell', difficulty:'Intermediate', category:'Strength', calories:150, sets:4, reps:'8-10',
    instructions:['Sit or stand holding dumbbells at shoulder height.','Press the weights overhead until arms are extended.','Lower back to shoulder height with control.'],
    mistakes:['Arching the lower back excessively','Flaring elbows too far back'],
    breathing:'Exhale as you press up, inhale as you lower.',
    safety:['Brace your core to protect the spine','Choose a weight that allows full control'] },

  { id:'ex10', name:'Lateral Raises', emoji:'💪', muscle:'Shoulders', secondary:'Back', equipment:'Dumbbell', difficulty:'Beginner', category:'Strength', calories:80, sets:3, reps:'12-15',
    instructions:['Stand holding light dumbbells at your sides.','Raise arms out to shoulder height, slight bend in elbows.','Lower back down with control.'],
    mistakes:['Using momentum to swing the weights','Raising above shoulder height'],
    breathing:'Exhale as you raise, inhale as you lower.',
    safety:['Use lighter weights — this is a shoulder isolation move'] },

  { id:'ex11', name:'Lunges', emoji:'🦵', muscle:'Legs', secondary:'Abs', equipment:'Bodyweight', difficulty:'Beginner', category:'Strength', calories:140, sets:3, reps:'10-12 per leg',
    instructions:['Step forward and lower your hips until both knees are at 90°.','Keep front knee over the ankle.','Push back to the starting position.'],
    mistakes:['Front knee traveling past the toes','Leaning the torso too far forward'],
    breathing:'Inhale as you step and lower, exhale as you push back up.',
    safety:['Keep steps controlled to avoid knee strain'] },

  { id:'ex12', name:'Treadmill Run', emoji:'🏃', muscle:'Legs', secondary:'Cardio', equipment:'Machine', difficulty:'Beginner', category:'Cardio', calories:320, sets:1, reps:'20-30 min',
    instructions:['Warm up with a 5 minute brisk walk.','Gradually increase pace to a steady run.','Maintain an upright posture and relaxed shoulders.'],
    mistakes:['Overstriding','Looking down at feet instead of ahead'],
    breathing:'Use rhythmic breathing — inhale for 2-3 steps, exhale for 2-3 steps.',
    safety:['Stay hydrated and cool down with a 5 minute walk'] },

  { id:'ex13', name:'Jump Rope', emoji:'🪢', muscle:'Legs', secondary:'Cardio', equipment:'Jump Rope', difficulty:'Intermediate', category:'Cardio', calories:200, sets:1, reps:'10-15 min',
    instructions:['Hold rope handles at hip height.','Jump just high enough to clear the rope.','Land softly on the balls of your feet.'],
    mistakes:['Jumping too high','Landing flat-footed'],
    breathing:'Keep breathing steady and rhythmic — avoid holding your breath.',
    safety:['Use a mat or soft surface to reduce joint impact'] },

  { id:'ex14', name:'Russian Twists', emoji:'🔄', muscle:'Abs', secondary:'Back', equipment:'Bodyweight', difficulty:'Intermediate', category:'Core', calories:90, sets:3, reps:'20 twists',
    instructions:['Sit with knees bent, lean back slightly to engage the core.','Rotate your torso side to side, tapping the floor.','Keep chest lifted throughout.'],
    mistakes:['Rounding the back','Moving only the arms instead of rotating the torso'],
    breathing:'Exhale with each twist.',
    safety:['Add weight only once bodyweight form is solid'] },

  { id:'ex15', name:'Dumbbell Rows', emoji:'🏋️', muscle:'Back', secondary:'Arms', equipment:'Dumbbell', difficulty:'Intermediate', category:'Strength', calories:160, sets:4, reps:'10-12',
    instructions:['Hinge forward with a flat back, one hand supported on a bench.','Pull the dumbbell toward your hip, elbow close to the body.','Lower with control.'],
    mistakes:['Rotating the torso to cheat the weight up','Rounding the back'],
    breathing:'Exhale as you row, inhale as you lower.',
    safety:['Keep a neutral spine throughout the movement'] },

  { id:'ex16', name:'Stretching Routine', emoji:'🧘‍♂️', muscle:'Legs', secondary:'Back', equipment:'Bodyweight', difficulty:'Beginner', category:'Flexibility', calories:30, sets:1, reps:'5-10 min',
    instructions:['Move slowly into each stretch, holding 20-30 seconds.','Target hamstrings, quads, hips, and shoulders.','Never stretch to the point of pain.'],
    mistakes:['Bouncing in the stretch','Holding your breath'],
    breathing:'Breathe slowly and deeply into each stretch.',
    safety:['Only stretch warm muscles — never a cold body'] },

  { id:'ex17', name:'Cycling', emoji:'🚴', muscle:'Legs', secondary:'Cardio', equipment:'Machine', difficulty:'Beginner', category:'Cardio', calories:250, sets:1, reps:'20-30 min',
    instructions:['Adjust seat height so knees have a slight bend at full extension.','Maintain a steady, controlled cadence.','Keep a light grip on the handlebars.'],
    mistakes:['Seat too low, causing knee strain','Rocking hips side to side'],
    breathing:'Breathe rhythmically, matching effort to intensity.',
    safety:['Increase resistance gradually to protect the knees'] },

  { id:'ex18', name:'Tricep Dips', emoji:'💪', muscle:'Arms', secondary:'Chest', equipment:'Bench', difficulty:'Intermediate', category:'Strength', calories:110, sets:3, reps:'10-15',
    instructions:['Support yourself on a bench with hands beside your hips.','Lower your body by bending the elbows to about 90°.','Push back up to full extension.'],
    mistakes:['Flaring elbows outward','Shrugging shoulders toward the ears'],
    breathing:'Inhale as you lower, exhale as you push up.',
    safety:['Keep hips close to the bench to protect the shoulders'] },
];

/* ---------------- Favorites ---------------- */

function loadFavorites(){
  const raw = localStorage.getItem(LS_FAVORITES);
  if(raw){ try { return JSON.parse(raw); } catch(e){} }
  localStorage.setItem(LS_FAVORITES, JSON.stringify([]));
  return [];
}
let favorites = loadFavorites();
function saveFavorites(){ localStorage.setItem(LS_FAVORITES, JSON.stringify(favorites)); }
function isFavorite(id){ return favorites.includes(id); }
function toggleFavorite(id){
  if(isFavorite(id)) favorites = favorites.filter(f => f !== id);
  else favorites.push(id);
  saveFavorites();
}

/* ---------------- Browse Exercises: Redundant Legacy Code Removed ---------------- */
// Consolidated into js/exerciseLibrary.js to prevent event conflicts and thread locks


function addExerciseToWorkout(exId){
  const ex = EXERCISES.find(e => e.id === exId);
  if(!ex) return;
  const newItem = {
    id: uid(),
    name: ex.name,
    exercises: ex.sets,
    duration: 15 + ex.sets*5,
    calories: ex.calories,
    muscle: MUSCLE_ORDER.includes(ex.muscle) ? ex.muscle : 'Legs',
    status: 'pending',
    kind: 'exercises'
  };
  plan.push(newItem);
  savePlan();
  renderAll();
  showToast(`${ex.name} added to today's plan`);
}

/* ---------------- Exercise Detail Modal ---------------- */

function openExerciseDetail(exId){
  const ex = EXERCISES.find(e => e.id === exId);
  if(!ex) return;
  document.getElementById('detailName').textContent = ex.name;
  const fav = isFavorite(ex.id);

  document.getElementById('detailBody').innerHTML = `
    <div class="detail-hero">
      <div class="detail-emoji">${ex.emoji}</div>
      <div>
        <div class="detail-tags">
          <span class="ex-tag diff-${ex.difficulty}">${ex.difficulty}</span>
          <span class="ex-tag">${ex.equipment}</span>
          <span class="ex-tag">${ex.category}</span>
        </div>
      </div>
    </div>

    <div class="detail-stats-row">
      <div class="detail-stat"><span>Sets</span><strong>${ex.sets}</strong></div>
      <div class="detail-stat"><span>Reps</span><strong>${ex.reps}</strong></div>
      <div class="detail-stat"><span>Calories</span><strong>${ex.calories} kcal</strong></div>
    </div>

    <div class="detail-stats-row">
      <div class="detail-stat"><span>Target Muscle</span><strong>${ex.muscle}</strong></div>
      <div class="detail-stat"><span>Secondary</span><strong>${ex.secondary}</strong></div>
      <div class="detail-stat"><span>Equipment</span><strong>${ex.equipment}</strong></div>
    </div>

    <div class="detail-section">
      <h5>📋 Instructions</h5>
      <ul>${ex.instructions.map(i=>`<li>${i}</li>`).join('')}</ul>
    </div>

    <div class="detail-section">
      <h5>⚠️ Common Mistakes</h5>
      <ul>${ex.mistakes.map(i=>`<li>${i}</li>`).join('')}</ul>
    </div>

    <div class="detail-section">
      <h5>🫁 Breathing Technique</h5>
      <p>${ex.breathing}</p>
    </div>

    <div class="detail-section">
      <h5>🛡️ Safety Tips</h5>
      <ul>${ex.safety.map(i=>`<li>${i}</li>`).join('')}</ul>
    </div>

    <div class="modal-actions">
      <button class="secondary-btn" id="detailFavBtn" data-fav="${ex.id}">${fav ? '♥ Remove Favorite' : '♡ Add Favorite'}</button>
      <button class="primary-btn" id="detailAddBtn" data-add="${ex.id}">+ Add To Workout</button>
    </div>
  `;

  document.getElementById('detailFavBtn').addEventListener('click', ()=>{
    toggleFavorite(ex.id);
    openExerciseDetail(ex.id);
    renderExerciseGrid(false);
  });
  document.getElementById('detailAddBtn').addEventListener('click', ()=>{
    addExerciseToWorkout(ex.id);
  });

  document.getElementById('exerciseDetailModal').classList.remove('hidden');
}

document.getElementById('detailClose').addEventListener('click', ()=>{
  document.getElementById('exerciseDetailModal').classList.add('hidden');
});
document.getElementById('exerciseDetailModal').addEventListener('click', (e)=>{
  if(e.target.id === 'exerciseDetailModal') e.currentTarget.classList.add('hidden');
});

/* ---------------- Browse Exercises: open/close & controls ---------------- */

const exerciseBrowserModal = document.getElementById('exerciseBrowserModal');

document.getElementById('browseExercisesBtn').addEventListener('click', ()=>{
  if(window.ExerciseLibrary){
    window.ExerciseLibrary.init();
  }
  exerciseBrowserModal.classList.remove('hidden');
});
document.getElementById('browserClose').addEventListener('click', ()=> exerciseBrowserModal.classList.add('hidden'));
exerciseBrowserModal.addEventListener('click', (e)=>{ if(e.target === exerciseBrowserModal) exerciseBrowserModal.classList.add('hidden'); });


/* ---------------- Export Workout History ---------------- */

document.getElementById('exportHistoryBtn').addEventListener('click', ()=>{
  const rows = [['Date','Workout','Muscle Group','Duration (min)','Calories (kcal)']];
  log.slice().sort((a,b)=> a.date.localeCompare(b.date)).forEach(l=>{
    rows.push([l.date, l.name, l.muscle, l.duration, l.calories]);
  });
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type:'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `workout-history-${todayISO()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Workout history exported ⬇️');
});

/* ---------------- Calorie Calculator ---------------- */

function loadCalorieHistory(){
  const raw = localStorage.getItem(LS_CALHIST);
  if(raw){ try { return JSON.parse(raw); } catch(e){} }
  localStorage.setItem(LS_CALHIST, JSON.stringify([]));
  return [];
}
let calorieHistory = loadCalorieHistory();
function saveCalorieHistory(){ localStorage.setItem(LS_CALHIST, JSON.stringify(calorieHistory)); }

function computeCalorieResult({ age, gender, height, weight, activity, goal }){
  const bmi = weight / ((height/100) ** 2);
  const bmr = gender === 'male'
    ? (10*weight) + (6.25*height) - (5*age) + 5
    : (10*weight) + (6.25*height) - (5*age) - 161;
  const tdee = bmr * activity;

  let target = tdee;
  if(goal === 'lose') target = tdee - 500;
  if(goal === 'gain') target = tdee + 350;

  const protein = (target * 0.30) / 4;
  const carbs   = (target * 0.40) / 4;
  const fat     = (target * 0.30) / 9;
  const water   = weight * 0.033;

  return {
    bmi: Math.round(bmi*10)/10,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    target: Math.round(target),
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
    water: Math.round(water*10)/10
  };
}

function bmiLabel(bmi){
  if(bmi < 18.5) return 'Underweight';
  if(bmi < 25) return 'Normal';
  if(bmi < 30) return 'Overweight';
  return 'Obese';
}

function renderCalorieResult(result, inputs){
  const el = document.getElementById('calorieResult');
  el.classList.remove('hidden');
  document.getElementById('calorieHistoryPanel').classList.add('hidden');

  el.innerHTML = `
    <div class="calorie-summary">
      <div class="calorie-summary-card"><span>BMI</span><strong>${result.bmi}</strong><div style="font-size:11px;color:var(--muted);">${bmiLabel(result.bmi)}</div></div>
      <div class="calorie-summary-card"><span>BMR</span><strong>${result.bmr}</strong><div style="font-size:11px;color:var(--muted);">kcal/day at rest</div></div>
      <div class="calorie-summary-card"><span>TDEE</span><strong>${result.tdee}</strong><div style="font-size:11px;color:var(--muted);">kcal/day maintenance</div></div>
      <div class="calorie-summary-card"><span>Target Calories</span><strong>${result.target}</strong><div style="font-size:11px;color:var(--muted);">kcal/day for your goal</div></div>
    </div>

    <div class="detail-section" style="margin-top:16px;">
      <h5>🍽️ Recommended Macros</h5>
      <div class="macro-row">
        <div class="macro-item"><span class="macro-name">Protein</span><div class="macro-bar-track"><div class="macro-bar-fill protein" style="width:90%"></div></div><span class="macro-value">${result.protein} g</span></div>
        <div class="macro-item"><span class="macro-name">Carbs</span><div class="macro-bar-track"><div class="macro-bar-fill carbs" style="width:100%"></div></div><span class="macro-value">${result.carbs} g</span></div>
        <div class="macro-item"><span class="macro-name">Fat</span><div class="macro-bar-track"><div class="macro-bar-fill fat" style="width:70%"></div></div><span class="macro-value">${result.fat} g</span></div>
      </div>
    </div>

    <div class="detail-stat" style="margin-top:14px;"><span>💧 Recommended Water Intake</span><strong>${result.water} L / day</strong></div>

    <div class="modal-actions">
      <button class="primary-btn full" id="saveCalorieBtn">Save Result</button>
    </div>
  `;

  document.getElementById('saveCalorieBtn').addEventListener('click', ()=>{
    calorieHistory.unshift({ id: uid(), date: todayISO(), inputs, result });
    saveCalorieHistory();
    showToast('Calorie result saved ✅');
    renderCalorieHistoryPanel();
  });
}

function renderCalorieHistoryPanel(){
  const panel = document.getElementById('calorieHistoryPanel');
  panel.classList.remove('hidden');
  document.getElementById('calorieResult').classList.add('hidden');

  if(calorieHistory.length === 0){
    panel.innerHTML = '<div class="exercise-empty">No saved results yet. Calculate and save your first result.</div>';
    return;
  }
  panel.innerHTML = calorieHistory.map(h => `
    <div class="calorie-history-item">
      <div><strong>${h.result.target} kcal/day</strong><br><span>BMI ${h.result.bmi} · BMR ${h.result.bmr} · TDEE ${h.result.tdee}</span></div>
      <span>${fmtDate(h.date)}</span>
    </div>
  `).join('');
}

document.getElementById('calorieForm').addEventListener('submit', (e)=>{
  e.preventDefault();
  const inputs = {
    age: parseInt(document.getElementById('calAge').value,10),
    gender: document.getElementById('calGender').value,
    height: parseFloat(document.getElementById('calHeight').value),
    weight: parseFloat(document.getElementById('calWeight').value),
    activity: parseFloat(document.getElementById('calActivity').value),
    goal: document.getElementById('calGoal').value
  };
  const result = computeCalorieResult(inputs);
  renderCalorieResult(result, inputs);
});

document.getElementById('calorieHistoryBtn').addEventListener('click', renderCalorieHistoryPanel);
document.getElementById('calorieClose').addEventListener('click', ()=>{
  document.getElementById('calorieModal').classList.add('hidden');
});
document.getElementById('calorieModal').addEventListener('click', (e)=>{
  if(e.target.id === 'calorieModal') e.currentTarget.classList.add('hidden');
});

function openCalorieModal(){
  document.getElementById('calorieResult').classList.add('hidden');
  document.getElementById('calorieHistoryPanel').classList.add('hidden');
  document.getElementById('calorieModal').classList.remove('hidden');
}

/* ---------------- Analyze Progress ---------------- */

function computeAnalytics(){
  const now = new Date();
  const weekEntries = getWeekEntries(0);
  const monthCutoff = new Date(now); monthCutoff.setDate(now.getDate()-30);
  const monthEntries = log.filter(l => new Date(l.date) >= monthCutoff);

  const totalCaloriesWeek = weekEntries.reduce((s,e)=>s+e.calories,0);
  const avgDuration = log.length ? Math.round(log.reduce((s,e)=>s+e.duration,0)/log.length) : 0;

  let streak = 0;
  for(let i=0;i<365;i++){
    const d = new Date(now); d.setDate(now.getDate()-i);
    const iso = d.toISOString().slice(0,10);
    const has = log.some(l => l.date === iso);
    if(has) streak++;
    else if(i===0) continue;
    else break;
  }

  const muscleTotals = {};
  MUSCLE_ORDER.forEach(m => muscleTotals[m] = 0);
  log.forEach(l=>{
    const m = MUSCLE_ORDER.includes(l.muscle) ? l.muscle : 'Legs';
    muscleTotals[m] += l.calories;
  });
  const sortedMuscles = Object.entries(muscleTotals).sort((a,b)=>b[1]-a[1]);
  const mostTrained = sortedMuscles[0];
  const weakest = sortedMuscles[sortedMuscles.length-1];

  const daysElapsed = 30;
  const daysTrained = new Set(monthEntries.map(l=>l.date)).size;
  const consistency = Math.round((daysTrained/daysElapsed)*100);

  const personalBest = log.reduce((max,e)=> e.calories > max.calories ? e : max, { calories:0, name:'—', date:null });

  let suggestion = '';
  if(weakest && weakest[1] === 0){
    suggestion = `You haven't trained ${weakest[0]} yet — consider adding a ${weakest[0].toLowerCase()} session this week for balanced development.`;
  } else if(consistency < 40){
    suggestion = `Your consistency is at ${consistency}% this month. Try scheduling 3 fixed workout days to build momentum.`;
  } else if(streak >= 3){
    suggestion = `You're on a ${streak}-day streak 🔥 — keep it going, but make sure to include a rest day for recovery.`;
  } else {
    suggestion = `Solid effort! Consider progressively increasing ${weakest[0].toLowerCase()} volume to balance your training.`;
  }

  return {
    weeklyWorkouts: weekEntries.length,
    monthlyWorkouts: monthEntries.length,
    caloriesWeek: totalCaloriesWeek,
    frequency: `${weekEntries.length}x / week`,
    streak,
    avgDuration,
    mostTrained: mostTrained ? mostTrained[0] : '—',
    weakest: weakest ? weakest[0] : '—',
    consistency,
    personalBest,
    suggestion
  };
}

function renderProgressAnalysis(){
  const a = computeAnalytics();
  const body = document.getElementById('progressBody');
  body.innerHTML = `
    <div class="progress-grid">
      <div class="progress-metric"><span>Workouts This Week</span><strong>${a.weeklyWorkouts}</strong></div>
      <div class="progress-metric"><span>Workouts This Month</span><strong>${a.monthlyWorkouts}</strong></div>
      <div class="progress-metric"><span>Calories This Week</span><strong>${a.caloriesWeek} kcal</strong></div>
      <div class="progress-metric"><span>Current Streak</span><strong>${a.streak} days</strong></div>
      <div class="progress-metric"><span>Avg. Duration</span><strong>${a.avgDuration} min</strong></div>
      <div class="progress-metric"><span>Weekly Frequency</span><strong>${a.frequency}</strong></div>
    </div>

    <div class="detail-section" style="margin-top:18px;">
      <h5>🏆 Training Balance</h5>
      <div class="progress-bar-section">
        <div class="muscle-row">
          <span class="muscle-name"><i></i>Most Trained</span>
          <div class="muscle-bar-track"><div class="muscle-bar-fill" style="width:100%"></div></div>
          <div class="muscle-meta"><strong>${a.mostTrained}</strong></div>
        </div>
        <div class="muscle-row">
          <span class="muscle-name"><i></i>Needs Focus</span>
          <div class="muscle-bar-track"><div class="muscle-bar-fill" style="width:25%;background:var(--orange);"></div></div>
          <div class="muscle-meta"><strong>${a.weakest}</strong></div>
        </div>
      </div>
    </div>

    <div class="detail-section" style="margin-top:16px;">
      <h5>📈 Consistency (last 30 days)</h5>
      <div class="progress-track" style="height:10px;"><div class="progress-fill purple" style="width:${a.consistency}%;"></div></div>
      <p style="margin-top:8px;">${a.consistency}% of days trained in the last month.</p>
    </div>

    <div class="detail-section" style="margin-top:16px;">
      <h5>🥇 Personal Best</h5>
      <p>${a.personalBest.calories > 0 ? `${a.personalBest.name} — ${a.personalBest.calories} kcal in a single session (${fmtDate(a.personalBest.date)})` : 'Log a few more workouts to unlock your personal best.'}</p>
    </div>

    <div class="progress-suggestion" style="margin-top:16px;">
      <span class="ico">💡</span>
      <span>${a.suggestion}</span>
    </div>
  `;
  document.getElementById('progressModal').classList.remove('hidden');
}

document.getElementById('progressClose').addEventListener('click', ()=>{
  document.getElementById('progressModal').classList.add('hidden');
});
document.getElementById('progressModal').addEventListener('click', (e)=>{
  if(e.target.id === 'progressModal') e.currentTarget.classList.add('hidden');
});

/* ============================================================
   AI FITNESS COACH
============================================================ */

function loadChats(){
  const raw = localStorage.getItem(LS_CHATS);
  if(raw){ try { return JSON.parse(raw); } catch(e){} }
  const welcome = [{
    id: uid(),
    title: 'Welcome Chat',
    updatedAt: Date.now(),
    messages: [
      { role:'ai', text:"Hi Tanishq! 👋 I'm your AI Fitness Coach. Ask me anything, or tap a suggestion below to get started.", time: nowTime() }
    ]
  }];
  localStorage.setItem(LS_CHATS, JSON.stringify(welcome));
  return welcome;
}
function saveChats(){ localStorage.setItem(LS_CHATS, JSON.stringify(chats)); }

let chats = loadChats();
let activeChatId = chats[0].id;
let chatSearchTerm = '';

function nowTime(){
  return new Date().toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' });
}

function getActiveChat(){
  return chats.find(c => c.id === activeChatId) || chats[0];
}

function renderMessages(){
  const wrap = document.getElementById('coachMessages');
  const chat = getActiveChat();
  wrap.innerHTML = '';
  chat.messages.forEach(m=>{
    const row = document.createElement('div');
    row.className = `msg-row ${m.role}`;
    row.innerHTML = `
      <div class="msg-avatar">${m.role === 'ai' ? '🤖' : '🙂'}</div>
      <div class="msg-bubble-wrap">
        <div class="msg-bubble">${escapeHTML(m.text)}</div>
        <div class="msg-time">${m.time}</div>
      </div>
    `;
    wrap.appendChild(row);
  });
  wrap.scrollTop = wrap.scrollHeight;
}

function escapeHTML(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function showTyping(){
  const wrap = document.getElementById('coachMessages');
  const row = document.createElement('div');
  row.className = 'msg-row ai';
  row.id = 'typingRow';
  row.innerHTML = `
    <div class="msg-avatar">🤖</div>
    <div class="msg-bubble-wrap">
      <div class="msg-bubble typing-bubble">
        <span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>
      </div>
    </div>
  `;
  wrap.appendChild(row);
  wrap.scrollTop = wrap.scrollHeight;
}
function hideTyping(){
  const row = document.getElementById('typingRow');
  if(row) row.remove();
}

function addMessage(role, text){
  const chat = getActiveChat();
  chat.messages.push({ role, text, time: nowTime() });
  chat.updatedAt = Date.now();
  if(role === 'user' && chat.title === 'Welcome Chat' && chat.messages.filter(m=>m.role==='user').length === 1){
    chat.title = text.slice(0,32) + (text.length > 32 ? '…' : '');
  }
  saveChats();
  renderMessages();
}

function sendCoachReply(text, delay){
  showTyping();
  setTimeout(()=>{
    hideTyping();
    addMessage('ai', text);
    renderHistoryList();
  }, delay || 700 + Math.random()*500);
}

function replySuggestWorkout(){
  const a = computeAnalytics();
  const target = EXERCISES.filter(e => e.muscle === a.weakest);
  const pick = target[Math.floor(Math.random()*target.length)] || EXERCISES[Math.floor(Math.random()*EXERCISES.length)];
  return `Based on your training history, ${a.weakest} needs the most attention. Try "${pick.name}" — ${pick.sets} sets of ${pick.reps} (${pick.equipment}, ${pick.difficulty}). It burns roughly ${pick.calories} kcal per session. Want me to add it to today's plan? Just say "add ${pick.name}".`;
}

function replyAnalyzeProgress(){
  const a = computeAnalytics();
  renderProgressAnalysis();
  return `Here's your snapshot: ${a.weeklyWorkouts} workouts this week, ${a.caloriesWeek} kcal burned, and a ${a.streak}-day streak. Your most trained muscle is ${a.mostTrained}, while ${a.weakest} could use more focus. I've opened the full Analyze Progress panel for details.`;
}

function replyCheckForm(userText){
  const match = EXERCISES.find(e => userText && userText.toLowerCase().includes(e.name.toLowerCase()));
  const ex = match || EXERCISES[Math.floor(Math.random()*EXERCISES.length)];
  return `Form check for ${ex.name}:\n• ${ex.instructions[0]}\n• Common mistake to avoid: ${ex.mistakes[0]}\n• Breathing: ${ex.breathing}\nOpen "Browse All Exercises" → Details for the full breakdown and safety tips.`;
}

function replyCalorieCalc(){
  openCalorieModal();
  return `I've opened the Calorie Calculator for you. Enter your age, gender, height, weight, activity level, and goal, and I'll calculate your BMI, BMR, TDEE, and a recommended macro split.`;
}

function replyAskAnything(text){
  const t = text.toLowerCase();
  const a = computeAnalytics();
  if(t.includes('protein')){
    return `You're currently at ${misc.protein.current}g of your ${misc.protein.goal}g protein goal today. A good rule of thumb is 1.6–2.2g of protein per kg of bodyweight for muscle building.`;
  }
  if(t.includes('sore') || t.includes('pain') || t.includes('hurt')){
    return `Muscle soreness 24-48 hours after training is normal (DOMS). Light movement, hydration, and protein help recovery. Sharp joint pain is different — if that happens, rest and consider seeing a professional.`;
  }
  if(t.includes('sleep') || t.includes('rest') || t.includes('recover')){
    return `Recovery is where the gains actually happen. Aim for 7-9 hours of sleep, and keep at least one full rest day between heavy sessions on the same muscle group.`;
  }
  if(t.includes('motivat')){
    return `You've logged ${log.length} workouts total and you're on a ${a.streak}-day streak — that's real progress. Set a small, specific goal for this week and build from there.`;
  }
  if(t.includes('weight loss') || t.includes('fat loss') || t.includes('lose weight')){
    return `Fat loss comes down to a consistent calorie deficit plus resistance training to preserve muscle. Try the Calorie Calculator with the "Fat Loss" goal to get a target — I can open it if you'd like.`;
  }
  if(t.includes('muscle gain') || t.includes('bulk')){
    return `For muscle gain, aim for a modest calorie surplus (~300-400 kcal above maintenance) with progressive overload on your lifts and enough protein. Try the Calorie Calculator with the "Muscle Gain" goal for exact numbers.`;
  }
  if(t.includes('add ')){
    const name = text.split(/add /i)[1];
    const found = EXERCISES.find(e => name && e.name.toLowerCase().includes(name.toLowerCase().trim()));
    if(found){
      addExerciseToWorkout(found.id);
      return `Added "${found.name}" to today's workout plan ✅`;
    }
  }
  return `Great question! Based on your stats — ${a.weeklyWorkouts} workouts this week and ${a.caloriesWeek} kcal burned — you're making progress. Try one of the suggestion chips below for a focused answer, or ask me about protein, recovery, fat loss, or muscle gain.`;
}

async function getLiveCoachReply(text) {
  showTyping();
  try {
    const { aiService } = await import('./services/ai.js');
    const res = await aiService.chat('fitness', text);
    hideTyping();
    const reply = res.reply || res.response || "No response received from Fitness AI.";
    addMessage('ai', reply);
    renderHistoryList();
  } catch (err) {
    console.error(err);
    hideTyping();
    const msg = err && (err.message || err.detail) || "";
    if (msg.includes("429") || msg.includes("rate limit") || msg.includes("quota")) {
      addMessage('ai', "AI rate limit reached. The service is temporarily busy — please try again in a few moments.");
    } else {
      let reply = replyAskAnything(text);
      addMessage('ai', reply + "\n\n*(Note: Showing local offline response)*");
    }
    renderHistoryList();
  }
}

document.getElementById('coachSuggestions').addEventListener('click', async (e)=>{
  const btn = e.target.closest('.suggestion-chip');
  if(!btn) return;
  const action = btn.dataset.action;

  const labelMap = {
    suggestWorkout:'Suggest a workout for me',
    analyzeProgress:'Analyze my progress',
    checkForm:'Check my exercise form',
    calorieCalc:'Open the calorie calculator',
    askAnything:'I have a question'
  };
  addMessage('user', labelMap[action]);

  if(action === 'askAnything') {
    document.getElementById('coachInput').focus();
  } else {
    if(action === 'analyzeProgress') replyAnalyzeProgress();
    else if(action === 'calorieCalc') replyCalorieCalc();
    await getLiveCoachReply(labelMap[action]);
  }
});

document.getElementById('coachForm').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const input = document.getElementById('coachInput');
  const text = input.value.trim();
  if(!text) return;
  addMessage('user', text);
  input.value = '';

  const t = text.toLowerCase();
  if(t.includes('progress') || t.includes('analy')) replyAnalyzeProgress();
  else if(t.includes('calorie calc') || t.includes('bmr') || t.includes('tdee')) replyCalorieCalc();
  else if(t.includes('add ')){
    const name = text.split(/add /i)[1];
    const found = EXERCISES.find(ex => name && ex.name.toLowerCase().includes(name.toLowerCase().trim()));
    if(found){
      addExerciseToWorkout(found.id);
    }
  }

  await getLiveCoachReply(text);
});

function renderHistoryList(){
  const list = document.getElementById('coachHistoryList');
  let items = chats.slice().sort((a,b)=> b.updatedAt - a.updatedAt);
  if(chatSearchTerm){
    const s = chatSearchTerm.toLowerCase();
    items = items.filter(c =>
      c.title.toLowerCase().includes(s) ||
      c.messages.some(m => m.text.toLowerCase().includes(s))
    );
  }

  if(items.length === 0){
    list.innerHTML = '<div class="chat-history-empty">No conversations found.</div>';
    return;
  }

  list.innerHTML = '';
  items.forEach(c=>{
    const row = document.createElement('div');
    row.className = `chat-history-item ${c.id === activeChatId ? 'active' : ''}`;
    const lastMsg = c.messages[c.messages.length-1];
    row.innerHTML = `
      <div class="chat-history-icon">💬</div>
      <div class="chat-history-info" data-select="${c.id}">
        <strong>${escapeHTML(c.title)}</strong>
        <span>${lastMsg ? escapeHTML(lastMsg.text.slice(0,36)) : 'New conversation'}</span>
      </div>
      <div class="chat-history-actions">
        <button data-rename="${c.id}" title="Rename">✎</button>
        <button data-delete="${c.id}" title="Delete">🗑</button>
      </div>
    `;
    list.appendChild(row);
  });
}

document.getElementById('coachHistoryList').addEventListener('click', (e)=>{
  const selectEl = e.target.closest('[data-select]');
  const renameBtn = e.target.closest('[data-rename]');
  const deleteBtn = e.target.closest('[data-delete]');

  if(renameBtn){
    const id = renameBtn.dataset.rename;
    const chat = chats.find(c => c.id === id);
    const container = renameBtn.closest('.chat-history-item').querySelector('.chat-history-info');
    container.innerHTML = `<input type="text" class="rename-input" value="${escapeHTML(chat.title)}" />`;
    const input = container.querySelector('input');
    input.focus();
    input.select();
    const commit = ()=>{
      const val = input.value.trim();
      if(val) chat.title = val;
      saveChats();
      renderHistoryList();
    };
    input.addEventListener('blur', commit);
    input.addEventListener('keydown', (ev)=>{ if(ev.key === 'Enter') input.blur(); });
    return;
  }

  if(deleteBtn){
    const id = deleteBtn.dataset.delete;
    if(chats.length === 1){
      showToast("Can't delete your only conversation");
      return;
    }
    chats = chats.filter(c => c.id !== id);
    saveChats();
    if(activeChatId === id){
      activeChatId = chats[0].id;
      renderMessages();
    }
    renderHistoryList();
    showToast('Conversation deleted');
    return;
  }

  if(selectEl){
    activeChatId = selectEl.dataset.select;
    renderMessages();
    renderHistoryList();
    document.getElementById('coachHistory').classList.add('hidden');
  }
});

document.getElementById('chatSearchInput').addEventListener('input', (e)=>{
  chatSearchTerm = e.target.value;
  renderHistoryList();
});

document.getElementById('newChatBtn').addEventListener('click', ()=>{
  const newChat = { id: uid(), title:'New Chat', updatedAt: Date.now(), messages:[
    { role:'ai', text:"New conversation started. How can I help with your fitness journey today?", time: nowTime() }
  ]};
  chats.unshift(newChat);
  activeChatId = newChat.id;
  saveChats();
  renderMessages();
  renderHistoryList();
  document.getElementById('coachHistory').classList.add('hidden');
});

const coachOverlay = document.getElementById('coachOverlay');

document.getElementById('aiCoachLauncher').addEventListener('click', ()=>{
  coachOverlay.classList.remove('hidden');
  renderMessages();
  renderHistoryList();
});
document.getElementById('coachCloseBtn').addEventListener('click', ()=> coachOverlay.classList.add('hidden'));
coachOverlay.addEventListener('click', (e)=>{ if(e.target === coachOverlay) coachOverlay.classList.add('hidden'); });

document.getElementById('coachHistoryToggle').addEventListener('click', ()=>{
  document.getElementById('coachHistory').classList.toggle('hidden');
  renderHistoryList();
});

document.getElementById('coachClearBtn').addEventListener('click', ()=>{
  const chat = getActiveChat();
  chat.messages = [{ role:'ai', text:'Chat cleared. What would you like to talk about?', time: nowTime() }];
  saveChats();
  renderMessages();
  showToast('Chat cleared');
});

document.getElementById('coachExportBtn').addEventListener('click', ()=>{
  const chat = getActiveChat();
  const text = chat.messages.map(m => `[${m.time}] ${m.role === 'ai' ? 'Coach' : 'You'}: ${m.text}`).join('\n');
  const blob = new Blob([text], { type:'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${chat.title.replace(/[^a-z0-9]/gi,'_')}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Chat exported ⬇️');
});

/* ============================================================
   WORKOUT MANAGEMENT SYSTEM (MODULAR BINDINGS)
============================================================ */

// Connect dashboard plan card & Start button clicks to WorkoutBuilder
document.getElementById('workoutPlansList').addEventListener('click', (e)=>{
  const menuBtn = e.target.closest('[data-menu]');
  const removeBtn = e.target.closest('[data-remove]');
  const viewExBtn = e.target.closest('[data-view-ex]');
  const startBtn = e.target.closest('[data-start]');
  const card = e.target.closest('.wp-card');

  if (menuBtn) {
    e.stopPropagation();
    document.querySelectorAll('.wp-menu').forEach(m => m.remove());
    const menu = document.createElement('div');
    menu.className = 'wp-menu';
    menu.innerHTML = `
      <button type="button" data-view-ex="${menuBtn.dataset.menu}"><i class="bi bi-eye"></i> View Exercises</button>
      <button type="button" class="danger" data-remove="${menuBtn.dataset.menu}"><i class="bi bi-trash3"></i> Remove Plan</button>
    `;
    card.appendChild(menu);
    return;
  }

  if (viewExBtn) {
    e.stopPropagation();
    WorkoutBuilder.loadWorkoutFromPlan(viewExBtn.dataset.viewEx);
    document.querySelectorAll('.wp-menu').forEach(m => m.remove());
    return;
  }

  if (removeBtn) {
    e.stopPropagation();
    let plans = Storage.getWorkoutPlans();
    plans = plans.filter(x => x.id !== removeBtn.dataset.remove);
    Storage.saveWorkoutPlans(plans);
    if (window.workoutPlansLibrary) {
      window.workoutPlansLibrary = window.workoutPlansLibrary.filter(x => x.id !== removeBtn.dataset.remove);
    }
    renderWorkoutPlans();
    UI.showToast("Plan removed");
    return;
  }

  if (e.target.closest('.wp-menu')) return;

  if (startBtn) {
    WorkoutBuilder.loadWorkoutFromPlan(startBtn.dataset.start);
    return;
  }

  if (card && card.dataset.planId) {
    WorkoutBuilder.loadWorkoutFromPlan(card.dataset.planId);
  }
});

// Remove menus on document click
document.addEventListener('click', (e)=>{
  if(!e.target.closest('.wp-menu') && !e.target.closest('.wp-menu-btn')){
    document.querySelectorAll('.wp-menu').forEach(m=> m.remove());
  }
});

// Date render & Notifications integration
function renderWorkoutHistoryModal() {
  const container = document.getElementById('workoutHistoryList');
  if (!container) return;
  const rawHistory = Storage.getWorkoutHistory();
  const history = (rawHistory || []).filter(h => h && h.name !== '10 min Cardio');
  if (history.length === 0) {
    container.innerHTML = '<div class="wh-empty">No completed workouts yet. Finish a workout to see it here.</div>';
    return;
  }
  const items = history.slice().reverse();
  container.innerHTML = items.map(h => `
    <div class="wh-card" data-history="${h.id}">
      <div class="wh-card-icon"><i class="bi bi-clipboard2-pulse-fill"></i></div>
      <div class="wh-card-info">
        <strong>${h.name}</strong>
        <span>${fmtDate(h.date)}</span>
      </div>
      <div class="wh-card-stats">
        <div><span>Duration</span><strong>${h.durationMin} min</strong></div>
        <div><span>Exercises</span><strong>${(h.exercises || []).length}</strong></div>
      </div>
    </div>
  `).join('');

  // History detail modal binding
  container.querySelectorAll('.wh-card').forEach(card => {
    card.addEventListener('click', () => {
      const h = history.find(x => x.id === card.dataset.history);
      if (!h) return;
      document.getElementById('historyDetailName').textContent = `${h.name} — ${fmtDate(h.date)}`;
      document.getElementById('historyDetailBody').innerHTML = (h.exercises || []).map(ex => `
        <div class="hd-exercise">
          <strong>${ex.name}</strong>
          ${(ex.sets || []).map((s, i) => `<div class="hd-set-row"><span>Set ${i + 1}</span><span>${s.weight || 0} kg × ${s.reps || 0} reps</span></div>`).join('') || '<div class="hd-set-row"><span>No sets logged</span></div>'}
        </div>
      `).join('') + `<div class="progress-suggestion" style="margin-top:14px;"><span class="ico">📊</span><span>${h.totalSets || 0} total sets · ${h.totalReps || 0} total reps · ~${h.estCalories || 0} kcal</span></div>`;
      UI.openModal('historyDetailModal');
    });
  });
}
window.renderWorkoutHistoryModal = renderWorkoutHistoryModal;

document.getElementById('historyCloseBtn').addEventListener('click', () => UI.closeModal('workoutHistoryModal'));
document.getElementById('historyDetailCloseBtn').addEventListener('click', () => UI.closeModal('historyDetailModal'));

// Page integration initialization
function initModularSystem() {
  WorkoutBuilder.init();
  ExerciseLibrary.init();
}

function lastCompletedForPlan(p) {
  const history = Storage.getWorkoutHistory();
  const byName = history.filter(h => h.name === p.name);
  if (byName.length) {
    return byName.reduce((max, h) => h.date > max ? h.date : max, byName[0].date);
  }
  return null;
}

function renderWorkoutPlans() {
  const container = document.getElementById('workoutPlansList');
  if(!container) return;

  const customPlans = Storage.getWorkoutPlans();
  const allPlans = WORKOUT_PLANS_LIBRARY.map(p => {
    const exerciseList = buildPresetExercises(p.categories || [p.muscle], p.exercises || 6);
    return {
      ...p,
      exercises: exerciseList.length || p.exercises,
      exerciseList
    };
  }).concat(customPlans);

  window.workoutPlansLibrary = allPlans;

  container.innerHTML = allPlans.map(p => {
    const last = lastCompletedForPlan(p);
    const exCount = (p.exerciseList && p.exerciseList.length) || p.exercises || 0;
    return `
      <div class="wp-card" data-plan-id="${p.id}" style="cursor:pointer;">
        <div class="wp-card-top">
          <div class="wp-icon"><i class="bi ${p.icon}"></i></div>
          <button type="button" class="wp-menu-btn" data-menu="${p.id}" aria-label="Plan options"><i class="bi bi-three-dots"></i></button>
        </div>
        <div>
          <div class="wp-name">${p.name}</div>
          <div class="wp-meta-row" style="margin-top:8px;">
            <span class="wp-tag"><i class="bi bi-list-check"></i>${exCount} exercises</span>
            <span class="wp-tag"><i class="bi bi-stopwatch"></i>${p.duration} min</span>
            <span class="wp-tag diff-${p.difficulty}">${p.difficulty}</span>
          </div>
        </div>
        <div class="wp-last">Last completed: <strong>${last ? fmtDate(last) : 'Never'}</strong></div>
        <button type="button" class="wp-start-btn" data-start="${p.id}"><i class="bi bi-play-fill"></i>Start</button>
      </div>
    `;
  }).join('');
}

// Initialize everything on load
init();
initModularSystem();
renderWorkoutPlans();

document.addEventListener("DOMContentLoaded", () => {
  syncFitnessToCentralStore();
  const params = new URLSearchParams(window.location.search);
  const view = params.get("view");
  const action = params.get("action");
  if (view === "history") {
    renderWorkoutHistoryModal();
    document.getElementById("workoutHistoryModal")?.classList.remove("hidden");
  } else if (action === "new-workout") {
    WorkoutBuilder.startNewSession("New Workout");
  }
});
