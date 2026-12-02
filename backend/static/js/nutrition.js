/* =========================================================
   LifeAssist AI — Nutrition Hub — Application Logic
   Vanilla JS + Bootstrap 5 + Chart.js + LocalStorage
   ========================================================= */
(function(){
"use strict";

/* Shared backend base URL — override via window.API_BASE_URL if api.js is loaded first */
const API_BASE = (typeof window !== 'undefined' && window.API_BASE_URL) || (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin !== 'null' ? window.location.origin : "http://127.0.0.1:8000");


/* ---------------------------------------------------------
   1. FOOD DATABASE  (per stated unit)
--------------------------------------------------------- */
const FOOD_DB = {
  "egg":        {unit:"piece", cal:78,  protein:6.3, carbs:0.6, fat:5.3, fiber:0,   sugar:0.6, aliases:["eggs","boiled egg","boiled eggs"]},
  "paneer":     {unit:"100g",  cal:265, protein:18,  carbs:6,   fat:20,  fiber:0,   sugar:6,   aliases:["cottage cheese"]},
  "roti":       {unit:"piece", cal:120, protein:3,   carbs:18,  fat:3.5, fiber:2,   sugar:0.5, aliases:["chapati","chapatti"]},
  "banana":     {unit:"piece", cal:105, protein:1.3, carbs:27,  fat:0.4, fiber:3.1, sugar:14,  aliases:["bananas"]},
  "chicken":    {unit:"100g",  cal:165, protein:31,  carbs:0,   fat:3.6, fiber:0,   sugar:0,   aliases:["chicken breast","grilled chicken"]},
  "rice":       {unit:"cup",   cal:206, protein:4.3, carbs:45,  fat:0.4, fiber:0.6, sugar:0.1, aliases:["cooked rice","white rice"]},
  "almonds":    {unit:"10pc",  cal:70,  protein:2.6, carbs:2.6, fat:6,   fiber:1.5, sugar:0.5, aliases:["almond"]},
  "apple":      {unit:"piece", cal:95,  protein:0.5, carbs:25,  fat:0.3, fiber:4.4, sugar:19,  aliases:["apples"]},
  "milk":       {unit:"glass", cal:122, protein:8,   carbs:12,  fat:5,   fiber:0,   sugar:12,  aliases:["glass milk","milk glass"]},
  "salad":      {unit:"bowl",  cal:50,  protein:2,   carbs:10,  fat:0.5, fiber:3,   sugar:4,   aliases:["veg salad","green salad"]},
  "oats":       {unit:"100g",  cal:389, protein:17,  carbs:66,  fat:7,   fiber:10,  sugar:1,   aliases:["oatmeal"]},
  "bread":      {unit:"slice", cal:79,  protein:2.7, carbs:14,  fat:1,   fiber:1.2, sugar:1.5, aliases:["toast","bread slice"]},
  "peanut butter": {unit:"tbsp", cal:94, protein:3.6, carbs:3.1, fat:8,  fiber:1,   sugar:1.5, aliases:["pb"]},
  "yogurt":     {unit:"cup",   cal:150, protein:8,   carbs:11,  fat:8,   fiber:0,   sugar:11,  aliases:["curd","dahi"]},
  "potato":     {unit:"100g",  cal:87,  protein:1.9, carbs:20,  fat:0.1, fiber:2.2, sugar:0.9, aliases:["potatoes","aloo"]},
  "paneer wrap":{unit:"piece", cal:390, protein:28,  carbs:38,  fat:14,  fiber:5,   sugar:4,   aliases:["veg wrap"]},
  "dal":        {unit:"bowl",  cal:180, protein:9,   carbs:27,  fat:4,   fiber:8,   sugar:2,   aliases:["lentils","daal"]},
  "paratha":    {unit:"piece", cal:210, protein:4.5, carbs:27,  fat:9,   fiber:2.5, sugar:1,   aliases:["parantha"]},
  "cheese":     {unit:"slice", cal:70,  protein:4.5, carbs:0.5, fat:5.5, fiber:0,   sugar:0.2, aliases:[]},
  "orange":     {unit:"piece", cal:62,  protein:1.2, carbs:15.4,fat:0.2, fiber:3.1, sugar:12,  aliases:["oranges"]},
  "walnuts":    {unit:"10pc",  cal:130, protein:3,   carbs:2.7, fat:13,  fiber:1.4, sugar:0.5, aliases:["walnut"]},
  "avocado":    {unit:"piece", cal:240, protein:3,   carbs:12,  fat:22,  fiber:10,  sugar:1,   aliases:[]},
  "olive oil":  {unit:"tbsp",  cal:119, protein:0,   carbs:0,   fat:13.5,fiber:0,   sugar:0,   aliases:[]},
  "veggies":    {unit:"cup",   cal:50,  protein:2,   carbs:10,  fat:0.3, fiber:4,   sugar:3,   aliases:["vegetables","mixed veggies"]},
  "sweet potato":{unit:"100g", cal:86,  protein:1.6, carbs:20,  fat:0.1, fiber:3,   sugar:4.2, aliases:[]},
  "quinoa":     {unit:"100g",  cal:120, protein:4.4, carbs:21,  fat:1.9, fiber:2.8, sugar:0.9, aliases:[]},
  "salmon":     {unit:"100g",  cal:208, protein:20,  carbs:0,   fat:13,  fiber:0,   sugar:0,   aliases:[]},
  "tofu":       {unit:"100g",  cal:76,  protein:8,   carbs:1.9, fat:4.8, fiber:0.3, sugar:0.5, aliases:[]},
  "honey":      {unit:"tbsp",  cal:64,  protein:0.1, carbs:17,  fat:0,   fiber:0,   sugar:17,  aliases:[]},
  "chicken & rice bowl": {unit:"bowl", cal:550, protein:45, carbs:55, fat:13, fiber:4, sugar:3, aliases:["chicken rice bowl"]},
};

const UNIT_WORDS = ["g","kg","ml","l","cup","cups","bowl","bowls","glass","glasses","slice","slices","tbsp","piece","pieces","pc"];

/* Recommended / featured meals (shown in "Recommended for You") */
const RECO_MEALS = [
  {name:"High Protein Breakfast", img:"https://images.unsplash.com/photo-1525351484163-7529414344d8?w=400&h=300&fit=crop", protein:32, cal:420, time:"10 min", items:["2 eggs","1 slice cheese","1 avocado"], recipe:"Whisk eggs, fold in cheese, pan-fry on medium heat. Serve with sliced avocado on the side."},
  {name:"Paneer Veg Wrap", img:"https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400&h=300&fit=crop", protein:28, cal:390, time:"15 min", items:["1 paneer wrap","1 salad"], recipe:"Grill paneer cubes with spices, wrap in roti with fresh salad and mint chutney."},
  {name:"Chicken & Rice Bowl", img:"https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop", protein:45, cal:550, time:"20 min", items:["150g chicken","1 cup rice","1 cup veggies"], recipe:"Grill seasoned chicken, serve over steamed rice with sautéed vegetables."},
  {name:"Overnight Oats", img:"https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=400&h=300&fit=crop", protein:14, cal:340, time:"5 min", items:["100g oats","1 cup milk","1 banana"], recipe:"Combine oats and milk, refrigerate overnight, top with sliced banana."},
];

/* ---------------------------------------------------------
   2. STATE / STORAGE
--------------------------------------------------------- */
const LS = {
  goals:   "nh_goals",
  meals:   "nh_meals",
  water:   "nh_water",
  search:  "nh_search_history",
  favmeals:"nh_favorite_meals",
  theme:   "nh_theme",
  chats:   "nh_recent_chats",
};

const DEFAULT_GOALS = {calories:2400, protein:150, carbs:250, fat:80, water:3};

function load(key, fallback){
  try{
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch(e) {
    return fallback;
  }
}

function save(key, val){
  localStorage.setItem(key, JSON.stringify(val));
  syncToCentralStore();
}

function syncToCentralStore() {
  try {
    const totals = totalsForDate(todayKey());
    const waterVal = waterByDate[todayKey()] || 0;
    const waterLiters = Number((waterVal / 1000).toFixed(1));
    const todayMeals = mealsByDate[todayKey()] || [];
    const payload = {
      calories:    totals.cal,
      calorieGoal: goals ? goals.calories : 2400,
      protein:     totals.protein,
      proteinGoal: goals ? goals.protein  : 150,
      carbs:       totals.carbs,
      carbsGoal:   goals ? goals.carbs    : 300,
      fats:        totals.fat,
      water:       waterLiters,
      waterGoal:   goals ? goals.water    : 3.0,
      meals:       todayMeals
    };
    if (typeof window.StateManager !== 'undefined') {
      window.StateManager.updateToday('nutrition', payload);
    }
    // Also broadcast a custom event so the dashboard (same tab) can react immediately
    window.dispatchEvent(new CustomEvent('nutrition:updated', { detail: payload }));
  } catch(e) {}
}

// When stateManager.js module finishes loading it fires 'statemanager:ready'.
// At that point nutrition.js may already have saved meals — flush them into the store now.
window.addEventListener('statemanager:ready', function() {
  try { window.StateManager.init().then(() => syncToCentralStore()); } catch(e) {}
});

function syncFromCentralStore() {
  if (typeof window.StateManager !== 'undefined') {
    try {
      const todayState = window.StateManager.getToday();
      if (todayState && todayState.nutrition) {
        const nut = todayState.nutrition;
        const tKey = todayKey();
        let changed = false;

        if (nut.meals && Array.isArray(nut.meals)) {
          if (JSON.stringify(mealsByDate[tKey]) !== JSON.stringify(nut.meals)) {
            mealsByDate[tKey] = nut.meals;
            localStorage.setItem(LS.meals, JSON.stringify(mealsByDate));
            changed = true;
          }
        }

        if (typeof nut.water === 'number') {
          const waterMl = Math.round(nut.water * 1000);
          if (waterByDate[tKey] !== waterMl) {
            waterByDate[tKey] = waterMl;
            localStorage.setItem(LS.water, JSON.stringify(waterByDate));
            changed = true;
          }
        }

        if (nut.calorieGoal && goals) {
          if (goals.calories !== nut.calorieGoal || 
              goals.protein !== (nut.proteinGoal || goals.protein) || 
              goals.water !== (nut.waterGoal || goals.water)) {
            goals.calories = nut.calorieGoal;
            goals.protein = nut.proteinGoal || goals.protein;
            goals.water = nut.waterGoal || goals.water;
            localStorage.setItem(LS.goals, JSON.stringify(goals));
            changed = true;
          }
        }
        return changed;
      }
    } catch(e) {}
  }
  return false;
}

let goals = load(LS.goals, DEFAULT_GOALS);
let mealsByDate = load(LS.meals, {});
let waterByDate = load(LS.water, {});
let searchHistory = load(LS.search, []);
let favoriteMeals = load(LS.favmeals, []);
let recentChats = load(LS.chats, [
  {q:"I have eggs, paneer, bread...", t:"Today, 09:30 AM"},
  {q:"Suggest high protein dinner", t:"Yesterday, 08:15 PM"},
  {q:"How many calories in 2 bananas?", t:"14 May 2026, 07:20 PM"},
]);

function todayKey(){
  const d = new Date();
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function dateKeyOffset(offset){
  const d = new Date();
  d.setDate(d.getDate()+offset);
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function prettyDate(d){
  return d.toLocaleDateString("en-US",{weekday:"long", day:"numeric", month:"long", year:"numeric"});
}

function ensureToday(){
  if(!mealsByDate[todayKey()]) mealsByDate[todayKey()] = [];
  if(waterByDate[todayKey()] === undefined) waterByDate[todayKey()] = 0;
}

/* ---------------------------------------------------------
   3. TOAST
--------------------------------------------------------- */
function toast(msg, type){
  type = type || "success";
  const box = document.createElement("div");
  box.className = "nh-toast "+type;
  const icon = type==="success" ? "bi-check-circle-fill" : (type==="error" ? "bi-x-circle-fill" : "bi-info-circle-fill");
  box.innerHTML = '<i class="bi '+icon+'"></i><span>'+msg+"</span>";
  document.getElementById("nhToastContainer").appendChild(box);
  setTimeout(()=>{ box.style.opacity="0"; box.style.transition="opacity .3s"; setTimeout(()=>box.remove(),300); }, 2600);
}

/* ---------------------------------------------------------
   4. MEAL TEXT PARSER
--------------------------------------------------------- */
function findFood(name){
  name = name.toLowerCase().trim();
  if(FOOD_DB[name]) return {key:name, ...FOOD_DB[name]};
  for(const key in FOOD_DB){
    const f = FOOD_DB[key];
    if(f.aliases && f.aliases.includes(name)) return {key, ...f};
  }
  // fuzzy: partial contains
  for(const key in FOOD_DB){
    if(name.includes(key) || key.includes(name)) return {key, ...FOOD_DB[key]};
  }
  for(const key in FOOD_DB){
    const f = FOOD_DB[key];
    if(f.aliases && f.aliases.some(a=> name.includes(a) || a.includes(name))) return {key, ...f};
  }
  return null;
}

function parseMealText(text){
  const parts = text.split(",").map(s=>s.trim()).filter(Boolean);
  const result = [];
  parts.forEach(part=>{
    let qty = 1, rest = part;
    const m = part.match(/^(\d+(?:\.\d+)?)\s*(g|kg|ml|l|cups|cup|bowls|bowl|glasses|glass|slices|slice|tbsp|pieces|piece|pc)?\s+(.*)$/i);
    let unitToken = null;
    if(m){
      qty = parseFloat(m[1]);
      unitToken = m[2] ? m[2].toLowerCase() : null;
      rest = m[3].trim();
    }
    const food = findFood(rest);
    if(!food){
      result.push({raw:part, name:rest || part, matched:false, qty:qty, unit:unitToken||"", cal:0,protein:0,carbs:0,fat:0,fiber:0,sugar:0});
      return;
    }
    // scale factor
    let factor = qty;
    if(food.unit === "100g" && unitToken === "g"){ factor = qty/100; }
    else if(food.unit === "100g" && !unitToken){ factor = qty; } // treat qty as multiples of 100g serving
    else if(food.unit === "10pc"){ factor = qty/10; }
    else if(food.unit==="cup" && unitToken==="cup"){ factor = qty; }
    else { factor = qty; }

    result.push({
      raw: part, name: food.key, matched:true, qty:qty, unit: unitToken || food.unit, key:food.key,
      cal: round1(food.cal*factor), protein: round1(food.protein*factor), carbs: round1(food.carbs*factor),
      fat: round1(food.fat*factor), fiber: round1(food.fiber*factor), sugar: round1(food.sugar*factor)
    });
  });
  return result;
}
function round1(n){ return Math.round(n*10)/10; }

function sumItems(items){
  const t = {cal:0,protein:0,carbs:0,fat:0,fiber:0,sugar:0};
  items.forEach(it=>{
    t.cal+=it.cal; t.protein+=it.protein; t.carbs+=it.carbs; t.fat+=it.fat; t.fiber+=it.fiber; t.sugar+=it.sugar;
  });
  Object.keys(t).forEach(k=>t[k]=round1(t[k]));
  return t;
}

/* ---------------------------------------------------------
   5. MEAL SCORING
--------------------------------------------------------- */
function scoreMeal(totals){
  let score = 50;
  const proteinCalRatio = totals.cal>0 ? (totals.protein*4)/totals.cal : 0;
  if(proteinCalRatio > 0.25) score += 20;
  else if(proteinCalRatio > 0.15) score += 10;
  if(totals.fiber >= 5) score += 15;
  else if(totals.fiber >= 2) score += 7;
  if(totals.sugar > 25) score -= 15;
  else if(totals.sugar < 10) score += 5;
  const fatCalRatio = totals.cal>0 ? (totals.fat*9)/totals.cal : 0;
  if(fatCalRatio > 0.45) score -= 10;
  if(totals.cal > 900) score -= 10;
  if(totals.cal < 50) score -= 10;
  score = Math.max(0, Math.min(100, Math.round(score)));

  let rating, cls;
  if(score>=80){ rating="Excellent"; cls="great"; }
  else if(score>=60){ rating="Good"; cls="good"; }
  else if(score>=40){ rating="Okay"; cls="okay"; }
  else { rating="Needs Work"; cls="poor"; }

  const suggestions = [];
  const missing = [];
  if(proteinCalRatio < 0.15){ suggestions.push("Add a protein source like eggs, paneer, or chicken."); missing.push("Protein"); }
  if(totals.fiber < 3){ suggestions.push("Add veggies, fruit, or whole grains for more fiber."); missing.push("Fiber"); }
  if(totals.sugar > 20){ suggestions.push("This meal is high in sugar — consider a lower-sugar swap."); }
  if(totals.cal < 150){ suggestions.push("This looks light — you may want to add more to this meal."); }
  if(suggestions.length===0){ suggestions.push("Well balanced meal — keep it up!"); }

  return {score, rating, cls, suggestions, missing};
}

/* ---------------------------------------------------------
   6. MEAL CRUD
--------------------------------------------------------- */
function addMealRecord(type, items, totals, opts){
  opts = opts || {};
  ensureToday();
  const rec = {
    id: "m_"+Date.now()+"_"+Math.floor(Math.random()*1000),
    type: type,
    time: opts.time || new Date().toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"}),
    items: items,
    totals: totals,
    score: opts.score || null,
    rating: opts.rating || null,
    favorite: opts.favorite || false,
    name: opts.name || null,
  };
  mealsByDate[todayKey()].push(rec);
  save(LS.meals, mealsByDate);
  return rec;
}
function getTodayMeals(){ ensureToday(); return mealsByDate[todayKey()]; }
function findMeal(id){
  for(const d in mealsByDate){
    const m = mealsByDate[d].find(x=>x.id===id);
    if(m) return {meal:m, date:d};
  }
  return null;
}
function deleteMeal(id){
  const found = findMeal(id);
  if(!found) return;
  mealsByDate[found.date] = mealsByDate[found.date].filter(x=>x.id!==id);
  save(LS.meals, mealsByDate);
}
function duplicateMeal(id){
  const found = findMeal(id);
  if(!found) return;
  ensureToday();
  const copy = JSON.parse(JSON.stringify(found.meal));
  copy.id = "m_"+Date.now()+"_"+Math.floor(Math.random()*1000);
  copy.time = new Date().toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
  mealsByDate[todayKey()].push(copy);
  save(LS.meals, mealsByDate);
}
function toggleFavoriteMeal(id){
  const found = findMeal(id);
  if(!found) return;
  found.meal.favorite = !found.meal.favorite;
  save(LS.meals, mealsByDate);
  if(found.meal.favorite){
    favoriteMeals.unshift({name: found.meal.name || found.meal.items.map(i=>i.name).join(", "), totals: found.meal.totals, items: found.meal.items});
    favoriteMeals = favoriteMeals.slice(0,20);
    save(LS.favmeals, favoriteMeals);
  }
}
function moveMeal(id, newType){
  const found = findMeal(id);
  if(!found) return;
  found.meal.type = newType;
  save(LS.meals, mealsByDate);
}

/* ---------------------------------------------------------
   7. AGGREGATION (day/week/month/year)
--------------------------------------------------------- */
function totalsForDate(dateKey){
  const meals = mealsByDate[dateKey] || [];
  const t = {cal:0,protein:0,carbs:0,fat:0,fiber:0,sugar:0};
  meals.forEach(m=>{
    t.cal+=m.totals.cal; t.protein+=m.totals.protein; t.carbs+=m.totals.carbs;
    t.fat+=m.totals.fat; t.fiber+=m.totals.fiber; t.sugar+=m.totals.sugar;
  });
  return t;
}
function rangeAverage(days){
  const totals = [];
  for(let i=0;i<days;i++){
    const key = dateKeyOffset(-i);
    if(mealsByDate[key] && mealsByDate[key].length){ totals.push(totalsForDate(key)); }
  }
  if(totals.length===0) return {cal:0,protein:0,carbs:0,fat:0,fiber:0,sugar:0};
  const avg = {cal:0,protein:0,carbs:0,fat:0,fiber:0,sugar:0};
  totals.forEach(t=>{ Object.keys(avg).forEach(k=>avg[k]+=t[k]); });
  Object.keys(avg).forEach(k=>avg[k]=round1(avg[k]/totals.length));
  return avg;
}

/* ---------------------------------------------------------
   8. RENDER: STAT CARDS
--------------------------------------------------------- */
const STAT_DEFS = [
  {key:"calories", label:"Calories", icon:"bi-fire", cls:"orange", suffix:"kcal", metricKey:"cal"},
  {key:"protein",  label:"Protein",  icon:"bi-lightning-charge-fill", cls:"green", suffix:"g", metricKey:"protein"},
  {key:"carbs",    label:"Carbs",    icon:"bi-egg-fried", cls:"blue", suffix:"g", metricKey:"carbs"},
  {key:"fat",      label:"Fats",     icon:"bi-droplet-half", cls:"yellow", suffix:"g", metricKey:"fat"},
];

function renderStats(){
  const todayTotals = totalsForDate(todayKey());
  const weekAvg = rangeAverage(7);
  const monthAvg = rangeAverage(30);
  const row = document.getElementById("nhStatsRow");
  let html = "";

  STAT_DEFS.forEach(def=>{
    const current = todayTotals[def.metricKey] || 0;
    const goal = goals[def.key] || 1;
    const pct = Math.min(100, Math.round((current/goal)*100));
    html += `
      <div class="nh-stat-card" data-stat="${def.key}">
        <div class="nh-stat-top">
          <div class="nh-stat-icon ${def.cls}"><i class="bi ${def.icon}"></i></div>
          <div class="nh-stat-label">${def.label}</div>
        </div>
        <div class="nh-stat-value">${round1(current)} <small>/ ${goal} ${def.suffix}</small></div>
        <div class="nh-progress ${def.cls}"><div style="width:0%" data-target="${pct}"></div></div>
        <div class="nh-stat-foot">${pct}% of goal</div>
      </div>`;
  });

  // Water card
  const waterMl = waterByDate[todayKey()] || 0;
  const waterL = round1(waterMl/1000);
  const waterPct = Math.min(100, Math.round((waterL/goals.water)*100));
  html += `
    <div class="nh-stat-card" data-stat="water">
      <div class="nh-stat-top">
        <div class="nh-stat-icon water"><i class="bi bi-droplet-fill"></i></div>
        <div class="nh-stat-label">Water</div>
      </div>
      <div class="nh-stat-value">${waterL} <small>/ ${goals.water} L</small></div>
      <div class="nh-progress water"><div style="width:0%" data-target="${waterPct}"></div></div>
      <div class="nh-stat-foot">${waterPct}% of goal</div>
    </div>`;

  row.innerHTML = html;
  requestAnimationFrame(()=>{
    row.querySelectorAll(".nh-progress > div").forEach(bar=>{
      bar.style.width = bar.dataset.target+"%";
    });
  });

  row.querySelectorAll(".nh-stat-card").forEach(card=>{
    card.addEventListener("click", ()=>openStatDetail(card.dataset.stat, todayTotals, weekAvg, monthAvg));
  });
}

function openStatDetail(statKey, todayTotals, weekAvg, monthAvg){
  const modalEl = document.getElementById("nhStatDetailModal");
  const title = document.getElementById("nhStatDetailTitle");
  const body = document.getElementById("nhStatDetailBody");

  if(statKey === "water"){
    const waterMl = waterByDate[todayKey()]||0;
    title.textContent = "Water Intake";
    body.innerHTML = `
      <div class="row g-3 mb-3">
        <div class="col-4"><div class="nh-modal-macro"><b>${round1(waterMl/1000)} L</b><span>Today</span></div></div>
        <div class="col-4"><div class="nh-modal-macro"><b>${goals.water} L</b><span>Daily Goal</span></div></div>
        <div class="col-4"><div class="nh-modal-macro"><b id="nhStatStreakVal">${computeWaterStreak()}</b><span>Day Streak</span></div></div>
      </div>
      <button class="btn btn-primary btn-sm" id="nhEditGoalsFromStat"><i class="bi bi-pencil"></i> Edit Goal</button>
      <hr>
      <b style="font-size:13px;">Last 7 Days</b>
      <div class="nh-water-history mt-2" id="nhStatWaterHistory" style="height:60px;"></div>
    `;
    const bsModal = new bootstrap.Modal(modalEl);
    bsModal.show();
    renderWaterHistoryInto("nhStatWaterHistory");
    document.getElementById("nhEditGoalsFromStat").onclick = ()=>{ bsModal.hide(); openGoalModal(); };
    return;
  }

  const def = STAT_DEFS.find(d=>d.key===statKey);
  const current = todayTotals[def.metricKey]||0;
  const goal = goals[statKey];
  const remaining = Math.max(0, round1(goal-current));

  title.textContent = def.label+" Details";
  let extra = "";
  if(statKey==="fat"){
    extra = `<div class="mt-3"><b style="font-size:13px;">Healthy Fat Suggestions</b>
      <div class="mt-2">
        <span class="nh-ingredient-tag">Avocado</span><span class="nh-ingredient-tag">Almonds</span>
        <span class="nh-ingredient-tag">Olive Oil</span><span class="nh-ingredient-tag">Walnuts</span>
        <span class="nh-ingredient-tag">Salmon</span>
      </div></div>`;
  }

  body.innerHTML = `
    <div class="row g-3 mb-2">
      <div class="col-3"><div class="nh-modal-macro"><b>${round1(current)}</b><span>Current</span></div></div>
      <div class="col-3"><div class="nh-modal-macro"><b>${remaining}</b><span>Remaining</span></div></div>
      <div class="col-3"><div class="nh-modal-macro"><b>${goal}</b><span>Daily Goal</span></div></div>
      <div class="col-3"><div class="nh-modal-macro"><b>${weekAvg[def.metricKey]||0}</b><span>Weekly Avg</span></div></div>
    </div>
    <div class="row g-3">
      <div class="col-6"><div class="nh-modal-macro"><b>${monthAvg[def.metricKey]||0}</b><span>Monthly Avg</span></div></div>
      <div class="col-6"><div class="nh-modal-macro"><b>${Math.round((current/goal)*100)}%</b><span>of Goal Today</span></div></div>
    </div>
    <div style="position:relative;height:180px;" class="mt-3"><canvas id="nhStatDetailChart"></canvas></div>
    <button class="btn btn-primary btn-sm mt-3" id="nhEditGoalsFromStat2"><i class="bi bi-pencil"></i> Edit Goal</button>
    ${extra}
  `;
  const bsModal = new bootstrap.Modal(modalEl);
  bsModal.show();
  document.getElementById("nhEditGoalsFromStat2").onclick = ()=>{ bsModal.hide(); openGoalModal(); };

  // weekly bar chart for this metric
  const labels = [];
  const data = [];
  for(let i=6;i>=0;i--){
    const key = dateKeyOffset(-i);
    const d = new Date(); d.setDate(d.getDate()-i);
    labels.push(d.toLocaleDateString("en-US",{weekday:"short"}));
    data.push(totalsForDate(key)[def.metricKey]||0);
  }
  const ctx = document.getElementById("nhStatDetailChart");
  new Chart(ctx, {
    type:"bar",
    data:{ labels, datasets:[{ label:def.label, data, backgroundColor: getComputedStyle(document.documentElement).getPropertyValue("--nh-purple").trim(), borderRadius:6 }]},
    options:{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{y:{beginAtZero:true}} }
  });
}

function computeWaterStreak(){
  let streak = 0;
  for(let i=0;i<365;i++){
    const key = dateKeyOffset(-i);
    const amt = waterByDate[key]||0;
    if(amt/1000 >= goals.water){ streak++; } else { if(i===0) continue; break; }
  }
  return streak;
}

/* ---------------------------------------------------------
   9. RENDER: TODAY'S MEALS
--------------------------------------------------------- */
const MEAL_ICON = {Breakfast:"bi-sun", Lunch:"bi-cup-hot", Snack:"bi-cup-straw", Dinner:"bi-moon-stars"};
const MEAL_ICON_CLS = {Breakfast:"breakfast", Lunch:"lunch", Snack:"snack", Dinner:"dinner"};

function renderMeals(){
  const list = document.getElementById("nhMealsList");
  const meals = getTodayMeals();
  if(meals.length===0){
    list.innerHTML = `<div class="nh-empty"><i class="bi bi-inbox" style="font-size:24px;"></i><div class="mt-2">No meals logged yet today.</div></div>`;
    return;
  }
  list.innerHTML = meals.map(m=>{
    const name = m.name || m.items.map(i=>i.name).join(", ");
    return `
    <div class="nh-meal-row" data-id="${m.id}">
      <div class="nh-meal-icon ${MEAL_ICON_CLS[m.type]||'dinner'}"><i class="bi ${MEAL_ICON[m.type]||'bi-egg-fried'}"></i></div>
      <div class="nh-meal-info nh-editable" data-action="view">
        <b>${m.type} ${m.favorite? '<i class="bi bi-star-fill text-warning" style="font-size:10px;"></i>':''}</b>
        <span>${capFirst(name)} · ${m.time}</span>
      </div>
      <div class="nh-meal-right">
        <b>${m.totals.cal} kcal</b>
        <span>${m.totals.protein}g Protein</span>
      </div>
      <div class="dropdown">
        <button class="nh-meal-menu-btn" data-bs-toggle="dropdown"><i class="bi bi-three-dots-vertical"></i></button>
        <ul class="dropdown-menu dropdown-menu-end nh-meal-menu">
          <li><a class="dropdown-item" href="#" data-action="view" data-id="${m.id}"><i class="bi bi-eye me-2"></i>View Details</a></li>
          <li><a class="dropdown-item" href="#" data-action="edit" data-id="${m.id}"><i class="bi bi-pencil me-2"></i>Edit</a></li>
          <li><a class="dropdown-item" href="#" data-action="duplicate" data-id="${m.id}"><i class="bi bi-files me-2"></i>Duplicate</a></li>
          <li><a class="dropdown-item" href="#" data-action="favorite" data-id="${m.id}"><i class="bi bi-star me-2"></i>${m.favorite?'Unfavorite':'Favorite'}</a></li>
          <li class="dropdown-submenu">
            <a class="dropdown-item" href="#" data-action="move-breakfast" data-id="${m.id}"><i class="bi bi-arrow-right me-2"></i>Move to Breakfast</a>
          </li>
          <li><a class="dropdown-item" href="#" data-action="move-lunch" data-id="${m.id}"><i class="bi bi-arrow-right me-2"></i>Move to Lunch</a></li>
          <li><a class="dropdown-item" href="#" data-action="move-snack" data-id="${m.id}"><i class="bi bi-arrow-right me-2"></i>Move to Snack</a></li>
          <li><a class="dropdown-item" href="#" data-action="move-dinner" data-id="${m.id}"><i class="bi bi-arrow-right me-2"></i>Move to Dinner</a></li>
          <li><hr class="dropdown-divider"></li>
          <li><a class="dropdown-item text-danger" href="#" data-action="delete" data-id="${m.id}"><i class="bi bi-trash me-2"></i>Delete</a></li>
        </ul>
      </div>
    </div>`;
  }).join("");

  list.querySelectorAll("[data-action]").forEach(el=>{
    el.addEventListener("click", (e)=>{
      e.preventDefault();
      const action = el.dataset.action;
      const id = el.dataset.id || el.closest(".nh-meal-row").dataset.id;
      handleMealAction(action, id);
    });
  });
}

function capFirst(s){ return s.charAt(0).toUpperCase()+s.slice(1); }

function handleMealAction(action, id){
  if(action==="view"){ openMealDetail(id); }
  else if(action==="edit"){ openMealDetail(id, true); }
  else if(action==="duplicate"){ duplicateMeal(id); refreshAll(); toast("Meal duplicated"); }
  else if(action==="favorite"){ toggleFavoriteMeal(id); refreshAll(); toast("Favorite updated"); }
  else if(action==="delete"){ deleteMeal(id); refreshAll(); toast("Meal deleted","error"); }
  else if(action.startsWith("move-")){
    const type = capFirst(action.split("-")[1]);
    moveMeal(id, type); refreshAll(); toast("Moved to "+type);
  }
}

/* ---------------------------------------------------------
   10. MEAL DETAIL MODAL
--------------------------------------------------------- */
let currentDetailId = null;
function openMealDetail(id, editMode){
  const found = findMeal(id);
  if(!found) return;
  currentDetailId = id;
  const m = found.meal;
  const name = m.name || m.items.map(i=>i.name).join(", ");
  document.getElementById("nhMealDetailTitle").textContent = capFirst(name);

  const ingredientTags = m.items.map(i=> `<span class="nh-ingredient-tag">${i.qty||''} ${i.unit||''} ${capFirst(i.name)}</span>`).join("");
  const micro = computeMicronutrients(m.items);
  const cookTime = estimateCookTime(m.items);
  const tips = generateRecipeTip(m.items);

  document.getElementById("nhMealDetailBody").innerHTML = `
    <img src="${getMealImage(m)}" class="w-100 mb-3" style="border-radius:14px; max-height:180px; object-fit:cover;" onerror="this.style.display='none'">
    <div class="d-flex align-items-center gap-2 mb-3 flex-wrap">
      <span class="badge rounded-pill" style="background:var(--nh-purple-light); color:var(--nh-purple);">${m.type}</span>
      <span style="font-size:12px; color:var(--nh-text-soft);"><i class="bi bi-clock"></i> ${m.time}</span>
      <span style="font-size:12px; color:var(--nh-text-soft);"><i class="bi bi-stopwatch"></i> ${cookTime} prep</span>
      ${m.score!==null? `<span class="nh-score-badge ${m.cls||'good'}">${m.rating||''} · ${m.score}/100</span>`:''}
    </div>
    <div class="row g-2 mb-3">
      <div class="col-4 col-md-2"><div class="nh-modal-macro"><b>${m.totals.cal}</b><span>Calories</span></div></div>
      <div class="col-4 col-md-2"><div class="nh-modal-macro"><b>${m.totals.protein}g</b><span>Protein</span></div></div>
      <div class="col-4 col-md-2"><div class="nh-modal-macro"><b>${m.totals.carbs}g</b><span>Carbs</span></div></div>
      <div class="col-4 col-md-2"><div class="nh-modal-macro"><b>${m.totals.fat}g</b><span>Fat</span></div></div>
      <div class="col-4 col-md-2"><div class="nh-modal-macro"><b>${m.totals.fiber}g</b><span>Fiber</span></div></div>
      <div class="col-4 col-md-2"><div class="nh-modal-macro"><b>${m.totals.sugar}g</b><span>Sugar</span></div></div>
    </div>
    <b style="font-size:13px;">Ingredients</b>
    <div class="mb-2">${ingredientTags || '<span style="font-size:12px;color:var(--nh-text-soft);">No structured ingredients</span>'}</div>
    <b style="font-size:13px;">Micronutrients</b>
    <div class="mb-2">
      <span class="nh-ingredient-tag">Sodium ${micro.sodium}mg</span>
      <span class="nh-ingredient-tag">Potassium ${micro.potassium}mg</span>
      <span class="nh-ingredient-tag">Calcium ${micro.calcium}mg</span>
      <span class="nh-ingredient-tag">Iron ${micro.iron}mg</span>
      <span class="nh-ingredient-tag">Vitamin C ${micro.vitaminC}mg</span>
    </div>
    <b style="font-size:13px;">Recipe Tips</b>
    <ul class="nh-suggestion-list">${tips.map(t=>`<li>${t}</li>`).join("")}</ul>
    ${m.suggestions? `<b style="font-size:13px;">Suggestions</b><ul class="nh-suggestion-list">${m.suggestions.map(s=>`<li>${s}</li>`).join("")}</ul>` : ""}
    ${editMode ? `<hr><b style="font-size:13px;">Edit Meal Text</b>
      <textarea class="nh-meal-input mt-2" id="nhEditMealText" rows="2">${m.items.map(i=>i.raw||i.name).join(", ")}</textarea>
      <button class="btn btn-primary btn-sm mt-2" id="nhSaveEditMeal">Save Changes</button>` : ""}
  `;

  document.getElementById("nhModalFavorite").innerHTML = `<i class="bi bi-star${m.favorite?'-fill':''}"></i> ${m.favorite?'Favorited':'Favorite'}`;

  if(editMode){
    setTimeout(()=>{
      const btn = document.getElementById("nhSaveEditMeal");
      if(btn) btn.addEventListener("click", ()=>{
        const text = document.getElementById("nhEditMealText").value;
        const items = parseMealText(text);
        const totals = sumItems(items);
        const s = scoreMeal(totals);
        m.items = items; m.totals = totals; m.score = s.score; m.rating = s.rating; m.cls = s.cls; m.suggestions = s.suggestions;
        save(LS.meals, mealsByDate);
        refreshAll();
        toast("Meal updated");
        bootstrap.Modal.getInstance(document.getElementById("nhMealDetailModal")).hide();
      });
    }, 50);
  }

  new bootstrap.Modal(document.getElementById("nhMealDetailModal")).show();
}

document.addEventListener("DOMContentLoaded", ()=>{
  document.getElementById("nhModalDelete").addEventListener("click", ()=>{
    if(!currentDetailId) return;
    deleteMeal(currentDetailId); refreshAll(); toast("Meal deleted","error");
    bootstrap.Modal.getInstance(document.getElementById("nhMealDetailModal")).hide();
  });
  document.getElementById("nhModalFavorite").addEventListener("click", ()=>{
    if(!currentDetailId) return;
    toggleFavoriteMeal(currentDetailId); refreshAll(); toast("Favorite updated");
    bootstrap.Modal.getInstance(document.getElementById("nhMealDetailModal")).hide();
  });
  document.getElementById("nhModalDuplicate").addEventListener("click", ()=>{
    if(!currentDetailId) return;
    duplicateMeal(currentDetailId); refreshAll(); toast("Meal duplicated");
    bootstrap.Modal.getInstance(document.getElementById("nhMealDetailModal")).hide();
  });
  document.getElementById("nhModalEdit").addEventListener("click", ()=>{
    if(!currentDetailId) return;
    openMealDetail(currentDetailId, true);
  });
});

/* ---------------------------------------------------------
   11. NUTRITION OVERVIEW
--------------------------------------------------------- */
const OVERVIEW_DEFS = [
  {key:"calories", label:"Calories", icon:"bi-fire", cls:"orange", metricKey:"cal", suffix:"kcal"},
  {key:"protein",  label:"Protein",  icon:"bi-lightning-charge-fill", cls:"green", metricKey:"protein", suffix:"g"},
  {key:"carbs",    label:"Carbs",    icon:"bi-egg-fried", cls:"blue", metricKey:"carbs", suffix:"g"},
  {key:"fat",      label:"Fats",     icon:"bi-droplet-half", cls:"yellow", metricKey:"fat", suffix:"g"},
];

function renderOverview(){
  const range = document.getElementById("nhOverviewRange").value;
  let totals;
  if(range==="today") totals = totalsForDate(todayKey());
  else if(range==="week") totals = rangeAverage(7);
  else if(range==="month") totals = rangeAverage(30);
  else totals = rangeAverage(365);

  const list = document.getElementById("nhOverviewList");
  let html = OVERVIEW_DEFS.map(def=>{
    const val = totals[def.metricKey]||0;
    const goal = goals[def.key];
    const pct = Math.min(100, Math.round((val/goal)*100));
    return `
    <div class="nh-overview-item" data-metric="${def.key}">
      <div class="nh-overview-top">
        <div class="nh-mini-icon" style="background:var(--nh-${def.cls}-bg); color:var(--nh-${def.cls});"><i class="bi ${def.icon}"></i></div>
        <b>${def.label}</b>
        <span>${val} / ${goal} ${def.suffix}</span>
        <span class="nh-overview-pct">${pct}%</span>
      </div>
      <div class="nh-progress ${def.cls}"><div style="width:0%" data-target="${pct}"></div></div>
    </div>`;
  }).join("");

  const waterMl = range==="today" ? (waterByDate[todayKey()]||0) : avgWaterMl(range==="week"?7:range==="month"?30:365);
  const waterL = round1(waterMl/1000);
  const waterPct = Math.min(100, Math.round((waterL/goals.water)*100));
  html += `
    <div class="nh-overview-item" data-metric="water">
      <div class="nh-overview-top">
        <div class="nh-mini-icon" style="background:var(--nh-water-bg); color:var(--nh-water);"><i class="bi bi-droplet-fill"></i></div>
        <b>Water</b>
        <span>${waterL} / ${goals.water} L</span>
        <span class="nh-overview-pct">${waterPct}%</span>
      </div>
      <div class="nh-progress water"><div style="width:0%" data-target="${waterPct}"></div></div>
    </div>`;

  list.innerHTML = html;
  requestAnimationFrame(()=>{
    list.querySelectorAll(".nh-progress > div").forEach(bar=>{ bar.style.width = bar.dataset.target+"%"; });
  });
  list.querySelectorAll(".nh-overview-item").forEach(el=>{
    el.addEventListener("click", ()=> openStatDetail(el.dataset.metric, totalsForDate(todayKey()), rangeAverage(7), rangeAverage(30)));
  });
}
function avgWaterMl(days){
  let sum=0, count=0;
  for(let i=0;i<days;i++){
    const key = dateKeyOffset(-i);
    if(waterByDate[key]!==undefined){ sum+=waterByDate[key]; count++; }
  }
  return count? sum/count : 0;
}

/* ---------------------------------------------------------
   12. NUTRIENT BREAKDOWN CHART
--------------------------------------------------------- */
let nutrientChart = null;
let currentChartType = "doughnut";

function renderNutrientChart(){
  const totals = totalsForDate(todayKey());
  const labels = ["Carbs","Protein","Fat","Fiber"];
  const dataVals = [totals.carbs, totals.protein, totals.fat, totals.fiber];
  const colors = ["#3D8BFF","#2ECC71","#F5B93D","#9B7CFF"];

  const hasData = dataVals.some(v => v > 0);
  const finalData = hasData ? dataVals : [1, 1, 1, 1];
  const finalColors = hasData 
    ? (currentChartType === "radar" ? "rgba(108,92,231,0.25)" : colors) 
    : ["#E4E0F5", "#E4E0F5", "#E4E0F5", "#E4E0F5"];
  const finalBorderColors = hasData 
    ? (currentChartType === "radar" ? "#6C5CE7" : colors) 
    : ["#D1CBEF", "#D1CBEF", "#D1CBEF", "#D1CBEF"];

  const ctx = document.getElementById("nhNutrientChart").getContext("2d");
  if(nutrientChart) nutrientChart.destroy();

  const cfg = {
    type: currentChartType==="radar" ? "radar" : (currentChartType==="bar"?"bar":currentChartType),
    data: {
      labels: hasData ? labels : ["No Data", "No Data", "No Data", "No Data"],
      datasets: [{
        label: "grams",
        data: finalData,
        backgroundColor: finalColors,
        borderColor: finalBorderColors,
        borderWidth: currentChartType==="bar" ? 0 : (currentChartType==="radar"?2:2),
        borderRadius: currentChartType==="bar" ? 8 : 0,
        cutout: currentChartType==="doughnut" ? "70%" : undefined,
      }]
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins:{ 
        legend:{ display:false },
        tooltip:{ enabled: hasData }
      },
      scales: (currentChartType==="bar") ? { y:{ beginAtZero:true } } : (currentChartType==="radar" ? { r:{ beginAtZero:true } } : {})
    }
  };
  nutrientChart = new Chart(ctx, cfg);

  const totalCal = totals.cal || 1;
  const legend = document.getElementById("nhChartLegend");
  const items = [
    {label:"Carbs", val:totals.carbs, color:"#3D8BFF", grams:true},
    {label:"Protein", val:totals.protein, color:"#2ECC71", grams:true},
    {label:"Fat", val:totals.fat, color:"#F5B93D", grams:true},
    {label:"Fiber", val:totals.fiber, color:"#9B7CFF", grams:true},
  ];
  legend.innerHTML = items.map(it=>`<div class="nh-legend-row"><span class="nh-dot" style="background:${it.color}"></span>${it.label}: ${it.val}g</div>`).join("")
    + `<div class="mt-1" style="font-size:12.5px;color:var(--nh-text-soft);">Total: <b style="color:var(--nh-text);">${totals.cal} kcal</b></div>`;
}

/* ---------------------------------------------------------
   13. RECOMMENDED
--------------------------------------------------------- */
function renderReco(){
  const row = document.getElementById("nhRecoRow");
  row.innerHTML = RECO_MEALS.map((r,idx)=>`
    <div class="col-6 col-md-3">
      <div class="nh-reco-card" data-idx="${idx}">
        <img src="${r.img}" alt="${r.name}" onerror="this.src='https://placehold.co/400x300/EEECFD/6C5CE7?text=${encodeURIComponent(r.name)}'">
        <div class="nh-reco-body">
          <b>${r.name}</b>
          <span>${r.protein}g Protein · ${r.cal} kcal</span>
          <div class="nh-reco-time"><i class="bi bi-clock"></i> ${r.time}</div>
        </div>
      </div>
    </div>`).join("");
  row.querySelectorAll(".nh-reco-card").forEach(card=>{
    card.addEventListener("click", ()=>{
      const r = RECO_MEALS[card.dataset.idx];
      showRecoModal(r);
    });
  });
}
function showRecoModal(r){
  document.getElementById("nhMealDetailTitle").textContent = r.name;
  document.getElementById("nhMealDetailBody").innerHTML = `
    <img src="${r.img}" class="w-100 mb-3" style="border-radius:14px; max-height:220px; object-fit:cover;" onerror="this.style.display='none'">
    <div class="row g-2 mb-3">
      <div class="col-4"><div class="nh-modal-macro"><b>${r.cal}</b><span>Calories</span></div></div>
      <div class="col-4"><div class="nh-modal-macro"><b>${r.protein}g</b><span>Protein</span></div></div>
      <div class="col-4"><div class="nh-modal-macro"><b>${r.time}</b><span>Cook Time</span></div></div>
    </div>
    <b style="font-size:13px;">Ingredients</b>
    <div class="mb-2">${r.items.map(i=>`<span class="nh-ingredient-tag">${capFirst(i)}</span>`).join("")}</div>
    <b style="font-size:13px;">Recipe</b>
    <p style="font-size:13px; color:var(--nh-text-soft);">${r.recipe}</p>
  `;
  document.getElementById("nhModalFavorite").innerHTML = '<i class="bi bi-star"></i> Favorite';
  currentDetailId = null;
  const modal = new bootstrap.Modal(document.getElementById("nhMealDetailModal"));
  modal.show();
  // wire a one-off "add to today" via edit button
  const editBtn = document.getElementById("nhModalEdit");
  editBtn.innerHTML = '<i class="bi bi-plus-lg"></i> Add to Today';
  editBtn.onclick = ()=>{
    const items = parseMealText(r.items.join(", "));
    const totals = sumItems(items);
    const s = scoreMeal(totals);
    addMealRecord(guessMealType(), items, totals, {score:s.score, rating:s.rating, name:r.name});
    refreshAll();
    toast(r.name+" added to today's meals");
    modal.hide();
    editBtn.innerHTML = '<i class="bi bi-pencil"></i> Edit';
    editBtn.onclick = null;
  };
}
function guessMealType(){
  const h = new Date().getHours();
  if(h<11) return "Breakfast";
  if(h<16) return "Lunch";
  if(h<19) return "Snack";
  return "Dinner";
}

/* ---------------------------------------------------------
   14. WATER
--------------------------------------------------------- */
function addWater(ml){
  ensureToday();
  waterByDate[todayKey()] = (waterByDate[todayKey()]||0) + ml;
  save(LS.water, waterByDate);
  refreshAll();
  toast("+"+ml+"ml water logged");
}
function renderWaterHistoryInto(elId){
  const el = document.getElementById(elId);
  if(!el) return;
  const days = [];
  for(let i=6;i>=0;i--){
    const key = dateKeyOffset(-i);
    const d = new Date(); d.setDate(d.getDate()-i);
    const amt = waterByDate[key]||0;
    const pct = Math.min(100, Math.round((amt/1000/goals.water)*100));
    days.push({label:d.toLocaleDateString("en-US",{weekday:"short"}).slice(0,2), pct});
  }
  el.innerHTML = days.map(d=>`<div class="drop" title="${d.pct}%"><div style="height:${d.pct}%"></div><span>${d.label}</span></div>`).join("");
}
function renderWater(){
  document.getElementById("nhWaterStreak").textContent = computeWaterStreak();
  renderWaterHistoryInto("nhWaterHistory");
}

/* ---------------------------------------------------------
   15. RECENT CHATS / AI COACH
--------------------------------------------------------- */
function renderRecentChats(){
  const el = document.getElementById("nhRecentChats");
  el.innerHTML = recentChats.slice(0,3).map(c=>`
    <div class="nh-recent-chat" style="cursor: pointer;"><i class="bi bi-chat-left-text"></i><div><b>${c.q}</b><span>${c.t}</span></div></div>
  `).join("");

  el.querySelectorAll(".nh-recent-chat").forEach((item, idx) => {
    item.addEventListener("click", () => {
      const chat = recentChats[idx];
      if (chat && chat.q) {
        document.getElementById("nhCoachInput").value = chat.q;
        sendCoachMsg();
      }
    });
  });
}

const COACH_RESPONSES = {
  suggest: ()=> {
    const r = RECO_MEALS[Math.floor(Math.random()*RECO_MEALS.length)];
    return `Based on your goals, try <b>${r.name}</b> — ${r.cal} kcal, ${r.protein}g protein. Want me to add it to your log?`;
  },
  ingredients: ()=> "Tell me what's in your kitchen (e.g. \"eggs, paneer, spinach\") and I'll suggest a meal you can make.",
  calories: ()=> "Type any food or meal into the 'Log Your Meal' box and hit Analyze — I'll calculate calories and nutrients instantly.",
  protein: ()=> "High protein picks: chicken breast, paneer, eggs, Greek yogurt, tofu, salmon, and almonds.",
  weightloss: ()=> "For a lighter meal, try grilled chicken with salad, or a veggie-packed dal bowl — both under 400 kcal.",
};

function coachReply(text){
  document.getElementById("nhCoachMsg").textContent = text.replace(/<\/?b>/g,"");
  document.getElementById("nhCoachMsg").innerHTML = text;
}

/* ---------------------------------------------------------
   16. SEARCH / AUTOCOMPLETE
--------------------------------------------------------- */
const POPULAR_FOODS = ["Eggs","Paneer","Chicken","Rice","Banana","Oats","Roti","Almonds"];

function renderSearchDropdown(query){
  const dd = document.getElementById("nhSearchDropdown");
  query = (query||"").trim().toLowerCase();

  let matches = [];
  if(query){
    Object.keys(FOOD_DB).forEach(key=>{
      if(key.includes(query)) matches.push(key);
    });
    matches = matches.slice(0,6);
  }

  let html = "";
  if(query){
    html += `<div class="nh-search-sec-title">Results</div>`;
    if(matches.length){
      html += matches.map(m=>{
        const f = FOOD_DB[m];
        return `<div class="nh-search-item" data-food="${m}"><span>${capFirst(m)}</span><small>${f.cal} kcal / ${f.unit}</small></div>`;
      }).join("");
    } else {
      html += `<div class="nh-search-item text-muted" style="cursor:default;">No foods found</div>`;
    }
  } else {
    if(searchHistory.length){
      html += `<div class="nh-search-sec-title">Recent Searches</div>`;
      html += searchHistory.slice(0,5).map(s=>`<div class="nh-search-item" data-recent="${s}"><span><i class="bi bi-clock-history me-2"></i>${s}</span></div>`).join("");
    }
    html += `<div class="nh-search-sec-title">Popular Foods</div>`;
    html += POPULAR_FOODS.map(f=>`<div class="nh-search-item" data-food="${f.toLowerCase()}"><span>${f}</span></div>`).join("");
  }
  dd.innerHTML = html;
  dd.classList.add("show");

  dd.querySelectorAll("[data-food]").forEach(el=>{
    el.addEventListener("click", ()=>{
      const foodKey = el.dataset.food;
      addToSearchHistory(foodKey);
      document.getElementById("nhMealInput").value = foodKey;
      dd.classList.remove("show");
      document.getElementById("nhFoodSearch").value = "";
      document.getElementById("nhMealInput").focus();
    });
  });
  dd.querySelectorAll("[data-recent]").forEach(el=>{
    el.addEventListener("click", ()=>{
      document.getElementById("nhFoodSearch").value = el.dataset.recent;
      renderSearchDropdown(el.dataset.recent);
    });
  });
}
function addToSearchHistory(term){
  searchHistory = searchHistory.filter(s=>s.toLowerCase()!==term.toLowerCase());
  searchHistory.unshift(term);
  searchHistory = searchHistory.slice(0,10);
  save(LS.search, searchHistory);
}

/* ---------------------------------------------------------
   17. ANALYZE MEAL FLOW
--------------------------------------------------------- */
let selectedMealType = "Breakfast";

function renderAiAnalysis(aiResult, rawText) {
  const box = document.getElementById("nhAnalysisBox");
  const totals = {
    cal: aiResult.calories || 0,
    protein: aiResult.protein || 0,
    carbs: aiResult.carbohydrates || 0,
    fat: aiResult.fat || 0,
    fiber: aiResult.fiber || 0,
    sugar: aiResult.sugar || 0
  };
  const mealName = aiResult.meal_name || rawText;
  const vitamins = aiResult.estimated_vitamins || [];
  const minerals = aiResult.estimated_minerals || [];
  const quality = aiResult.meal_quality || "Good";
  const suggestions = aiResult.suggestions || [];

  const itemObj = {
    name: mealName,
    raw: rawText,
    matched: true,
    qty: 1,
    unit: "",
    ...totals
  };

  const vitTags = vitamins.length ? vitamins.map(v => `<span class="nh-ingredient-tag">${v}</span>`).join("") : `<span style="font-size:12px;color:var(--nh-text-soft);">N/A</span>`;
  const minTags = minerals.length ? minerals.map(m => `<span class="nh-ingredient-tag">${m}</span>`).join("") : `<span style="font-size:12px;color:var(--nh-text-soft);">N/A</span>`;

  box.innerHTML = `
    <div class="d-flex align-items-center justify-content-between mb-2">
      <b style="font-size:14px;">🤖 Gemini AI Meal Analysis</b>
      <span class="nh-score-badge great"><i class="bi bi-robot"></i> ${quality}</span>
    </div>
    <div class="nh-analysis-grid">
      <div class="nh-analysis-item"><b>${totals.cal}</b><span>Calories (kcal)</span></div>
      <div class="nh-analysis-item"><b>${totals.protein}g</b><span>Protein</span></div>
      <div class="nh-analysis-item"><b>${totals.carbs}g</b><span>Carbs</span></div>
      <div class="nh-analysis-item"><b>${totals.fat}g</b><span>Fat</span></div>
      <div class="nh-analysis-item"><b>${totals.fiber}g</b><span>Fiber</span></div>
      <div class="nh-analysis-item"><b>${totals.sugar}g</b><span>Sugar</span></div>
    </div>
    <div class="mb-1 mt-2"><b style="font-size:12px;">Vitamins:</b> ${vitTags}</div>
    <div class="mb-2"><b style="font-size:12px;">Minerals:</b> ${minTags}</div>
    <b style="font-size:12.5px;">AI Suggestions</b>
    <ul class="nh-suggestion-list">${suggestions.map(x => `<li>${x}</li>`).join("")}</ul>
    <div class="d-flex gap-2 mt-2">
      <button class="btn btn-primary btn-sm flex-fill" id="nhConfirmAddMeal"><i class="bi bi-check-lg"></i> Add to ${selectedMealType}</button>
      <button class="btn btn-outline-secondary btn-sm" id="nhDiscardMeal"><i class="bi bi-x-lg"></i></button>
    </div>
  `;
  box.classList.add("show");

  document.getElementById("nhConfirmAddMeal").addEventListener("click", () => {
    addMealRecord(selectedMealType, [itemObj], totals, {
      score: 85,
      rating: quality,
      cls: "good",
      suggestions: suggestions,
      name: mealName
    });
    document.getElementById("nhMealInput").value = "";
    box.classList.remove("show");
    refreshAll();
    toast("AI Analyzed Meal added to " + selectedMealType);
  });
  document.getElementById("nhDiscardMeal").addEventListener("click", () => {
    box.classList.remove("show");
  });
}

function renderAnalysis(items, totals, s){
  const box = document.getElementById("nhAnalysisBox");
  const missingTags = s.missing.length ? s.missing.map(m=>`<span class="nh-ingredient-tag" style="background:var(--nh-red-bg);color:var(--nh-red);">${m}</span>`).join("") : `<span style="font-size:12px;color:var(--nh-text-soft);">Nothing missing</span>`;

  box.innerHTML = `
    <div class="d-flex align-items-center justify-content-between mb-2">
      <b style="font-size:14px;">Meal Analysis</b>
      <span class="nh-score-badge ${s.cls}"><i class="bi bi-star-fill"></i> ${s.rating} · ${s.score}/100</span>
    </div>
    <div class="nh-analysis-grid">
      <div class="nh-analysis-item"><b>${totals.cal}</b><span>Calories</span></div>
      <div class="nh-analysis-item"><b>${totals.protein}g</b><span>Protein</span></div>
      <div class="nh-analysis-item"><b>${totals.carbs}g</b><span>Carbs</span></div>
      <div class="nh-analysis-item"><b>${totals.fat}g</b><span>Fat</span></div>
      <div class="nh-analysis-item"><b>${totals.fiber}g</b><span>Fiber</span></div>
      <div class="nh-analysis-item"><b>${totals.sugar}g</b><span>Sugar</span></div>
    </div>
    <div class="mb-2"><b style="font-size:12.5px;">Missing Nutrients:</b> ${missingTags}</div>
    <b style="font-size:12.5px;">Suggestions</b>
    <ul class="nh-suggestion-list">${s.suggestions.map(x=>`<li>${x}</li>`).join("")}</ul>
    <div class="d-flex gap-2 mt-2">
      <button class="btn btn-primary btn-sm flex-fill" id="nhConfirmAddMeal"><i class="bi bi-check-lg"></i> Add to ${selectedMealType}</button>
      <button class="btn btn-outline-secondary btn-sm" id="nhDiscardMeal"><i class="bi bi-x-lg"></i></button>
    </div>
  `;
  box.classList.add("show");

  document.getElementById("nhConfirmAddMeal").addEventListener("click", ()=>{
    addMealRecord(selectedMealType, items, totals, {score:s.score, rating:s.rating, cls:s.cls, suggestions:s.suggestions});
    document.getElementById("nhMealInput").value = "";
    box.classList.remove("show");
    refreshAll();
    toast("Meal added to "+selectedMealType);
  });
  document.getElementById("nhDiscardMeal").addEventListener("click", ()=>{
    box.classList.remove("show");
  });
}

/* ---------------------------------------------------------
   18. INIT / EVENTS
--------------------------------------------------------- */
function refreshAll(){
  renderStats();
  renderMeals();
  renderOverview();
  renderNutrientChart();
  renderWater();
}

function openGoalModal(){
  document.getElementById("nhGoalCalories").value = goals.calories;
  document.getElementById("nhGoalProtein").value = goals.protein;
  document.getElementById("nhGoalCarbs").value = goals.carbs;
  document.getElementById("nhGoalFats").value = goals.fat;
  document.getElementById("nhGoalWater").value = goals.water;
  new bootstrap.Modal(document.getElementById("nhGoalModal")).show();
}

document.addEventListener("DOMContentLoaded", function(){
  ensureToday();
  document.getElementById("nhToday").textContent = prettyDate(new Date());

  // theme
  const savedTheme = load(LS.theme, "light");
  if(savedTheme === "dark"){ document.documentElement.setAttribute("data-theme","dark"); document.getElementById("nhThemeBtn").innerHTML='<i class="bi bi-sun"></i>'; }
  document.getElementById("nhThemeBtn").addEventListener("click", ()=>{
    const isDark = document.documentElement.getAttribute("data-theme")==="dark";
    if(isDark){ document.documentElement.removeAttribute("data-theme"); save(LS.theme,"light"); document.getElementById("nhThemeBtn").innerHTML='<i class="bi bi-moon"></i>'; }
    else { document.documentElement.setAttribute("data-theme","dark"); save(LS.theme,"dark"); document.getElementById("nhThemeBtn").innerHTML='<i class="bi bi-sun"></i>'; }
  });

  document.getElementById("nhNotifBtn").addEventListener("click", ()=> toast("You're all caught up! No new notifications.","info"));

  // quick chips
  document.querySelectorAll(".nh-chip").forEach(chip=>{
    chip.addEventListener("click", ()=>{
      const input = document.getElementById("nhMealInput");
      input.value = input.value ? input.value.replace(/\s*$/, "")+ ", " + chip.dataset.food : chip.dataset.food;
    });
  });

  // meal type selector
  document.querySelectorAll(".nh-meal-type-btn").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      document.querySelectorAll(".nh-meal-type-btn").forEach(b=>b.classList.remove("active"));
      btn.classList.add("active");
      selectedMealType = btn.dataset.type;
    });
  });

  // analyze with Gemini AI
  document.getElementById("nhAnalyzeBtn").addEventListener("click", async () => {
    const text = document.getElementById("nhMealInput").value.trim();
    if (!text) { toast("Type what you ate first", "error"); return; }

    const analyzeBtn = document.getElementById("nhAnalyzeBtn");
    const origContent = analyzeBtn.innerHTML;
    analyzeBtn.disabled = true;
    analyzeBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> AI Analyzing...';

    try {
      const res = await fetch(`${API_BASE}/ai/analyze-meal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meal_description: text })
      });
      if (res.ok) {
        const aiData = await res.json();
        renderAiAnalysis(aiData, text);
      } else {
        throw new Error("AI Endpoint returned non-OK status");
      }
    } catch (e) {
      console.warn("[Nutrition] Gemini API offline or failed, falling back to local database parser:", e);
      const items = parseMealText(text);
      const totals = sumItems(items);
      const s = scoreMeal(totals);
      renderAnalysis(items, totals, s);
    } finally {
      analyzeBtn.disabled = false;
      analyzeBtn.innerHTML = origContent;
    }
  });

  // overview range
  document.getElementById("nhOverviewRange").addEventListener("change", renderOverview);

  // chart tabs
  document.querySelectorAll("#nhChartTabs button").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      document.querySelectorAll("#nhChartTabs button").forEach(b=>b.classList.remove("active"));
      btn.classList.add("active");
      currentChartType = btn.dataset.type;
      renderNutrientChart();
    });
  });

  // chart download
  document.getElementById("nhDownloadPng").addEventListener("click", ()=>{
    if(!nutrientChart) return;
    const link = document.createElement("a");
    link.href = nutrientChart.toBase64Image();
    link.download = "nutrient-breakdown.png";
    link.click();
    toast("Chart downloaded as PNG");
  });
  document.getElementById("nhDownloadPdf").addEventListener("click", ()=>{
    if(!nutrientChart) return;
    try{
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({orientation:"portrait", unit:"pt"});
      const img = nutrientChart.toBase64Image();
      pdf.setFontSize(16); pdf.text("Nutrient Breakdown Report", 40, 40);
      pdf.setFontSize(10); pdf.text(prettyDate(new Date()), 40, 58);
      pdf.addImage(img, "PNG", 40, 80, 300, 220);
      const t = totalsForDate(todayKey());
      let y = 320;
      pdf.setFontSize(11);
      [["Calories", t.cal+" kcal"],["Protein", t.protein+"g"],["Carbs", t.carbs+"g"],["Fat", t.fat+"g"],["Fiber", t.fiber+"g"],["Sugar", t.sugar+"g"]].forEach(row=>{
        pdf.text(row[0]+": "+row[1], 40, y); y+=18;
      });
      pdf.save("nutrient-breakdown.pdf");
      toast("Chart downloaded as PDF");
    }catch(e){ toast("PDF generation failed","error"); }
  });

  // water buttons
  document.querySelectorAll(".nh-water-btns button").forEach(btn=>{
    btn.addEventListener("click", ()=> addWater(parseInt(btn.dataset.ml,10)));
  });

  // search
  const searchInput = document.getElementById("nhFoodSearch");
  searchInput.addEventListener("focus", ()=> renderSearchDropdown(searchInput.value));
  searchInput.addEventListener("input", ()=> renderSearchDropdown(searchInput.value));
  document.addEventListener("click", (e)=>{
    if(!e.target.closest(".nh-search-wrap")){ document.getElementById("nhSearchDropdown").classList.remove("show"); }
  });
  searchInput.addEventListener("keydown", (e)=>{
    if(e.key==="Enter" && searchInput.value.trim()){ addToSearchHistory(searchInput.value.trim()); renderSearchDropdown(searchInput.value); }
  });
  document.getElementById("nhVoiceSearchBtn").addEventListener("click", ()=>{
    toast("Voice search is listening... (demo)","info");
  });

  // AI coach quick actions
  document.querySelectorAll(".nh-coach-action").forEach(a=>{
    a.addEventListener("click", async (e)=>{
      e.preventDefault();
      const key = a.dataset.coach;
      const label = a.querySelector("b").textContent;
      recentChats.unshift({q: label, t:"Just now"});
      recentChats = recentChats.slice(0,10);
      save(LS.chats, recentChats);
      renderRecentChats();

      coachReply("Thinking... 🥗");
      try {
        const { aiService } = await import('./services/ai.js');
        const res = await aiService.chat('nutrition', "Tell me about: " + label);
        coachReply(res.reply || res.response || "No response received.");
      } catch (err) {
        console.error(err);
        const resp = COACH_RESPONSES[key] ? COACH_RESPONSES[key]() : "How can I help?";
        coachReply(resp + "\n\n*(Note: Showing local offline response)*");
      }
    });
  });
  document.getElementById("nhCoachSend").addEventListener("click", sendCoachMsg);
  document.getElementById("nhCoachInput").addEventListener("keydown", (e)=>{ if(e.key==="Enter") sendCoachMsg(); });
  async function sendCoachMsg(){
    const inp = document.getElementById("nhCoachInput");
    const val = inp.value.trim();
    if(!val) return;
    recentChats.unshift({q:val, t:"Just now"});
    recentChats = recentChats.slice(0,10);
    save(LS.chats, recentChats);
    renderRecentChats();
    inp.value = "";

    coachReply("Thinking... 🥗");
    try {
      const { aiService } = await import('./services/ai.js');
      const res = await aiService.chat('nutrition', val);
      coachReply(res.reply || res.response || "No response received.");
    } catch(err) {
      console.error(err);
      const msg = err && (err.message || err.detail) || "";
      if (msg.includes("429") || msg.includes("rate limit") || msg.includes("quota")) {
        coachReply("AI rate limit reached. The service is temporarily busy — please try again in a few moments.");
      } else {
        coachReply("Could not connect to Nutrition AI. Please try again shortly.");
      }
    }
  }

  // goal modal
  document.getElementById("nhSaveGoals").addEventListener("click", ()=>{
    goals = {
      calories: parseFloat(document.getElementById("nhGoalCalories").value)||goals.calories,
      protein: parseFloat(document.getElementById("nhGoalProtein").value)||goals.protein,
      carbs: parseFloat(document.getElementById("nhGoalCarbs").value)||goals.carbs,
      fat: parseFloat(document.getElementById("nhGoalFats").value)||goals.fat,
      water: parseFloat(document.getElementById("nhGoalWater").value)||goals.water,
    };
    save(LS.goals, goals);
    refreshAll();
    bootstrap.Modal.getInstance(document.getElementById("nhGoalModal")).hide();
    toast("Goals updated");
  });

  // manual add meal
  document.getElementById("nhAddMealManual").addEventListener("click", ()=>{
    new bootstrap.Modal(document.getElementById("nhManualMealModal")).show();
  });
  document.getElementById("nhSaveManualMeal").addEventListener("click", ()=>{
    const name = document.getElementById("nhManualName").value.trim() || "Custom meal";
    const totals = {
      cal: parseFloat(document.getElementById("nhManualCal").value)||0,
      protein: parseFloat(document.getElementById("nhManualProtein").value)||0,
      carbs: parseFloat(document.getElementById("nhManualCarbs").value)||0,
      fat: parseFloat(document.getElementById("nhManualFat").value)||0,
      fiber:0, sugar:0
    };
    const type = document.getElementById("nhManualType").value;
    const s = scoreMeal(totals);
    addMealRecord(type, [{name, raw:name, matched:false, qty:1, unit:"", ...totals}], totals, {score:s.score, rating:s.rating, cls:s.cls, suggestions:s.suggestions, name});
    refreshAll();
    toast("Meal added manually");
    bootstrap.Modal.getInstance(document.getElementById("nhManualMealModal")).hide();
    document.getElementById("nhManualName").value="";
    ["nhManualCal","nhManualProtein","nhManualCarbs","nhManualFat"].forEach(id=>document.getElementById(id).value="");
  });

  document.getElementById("nhViewAllMeals").addEventListener("click", (e)=>{
    e.preventDefault();
    renderAllMealsModal();
    new bootstrap.Modal(document.getElementById("nhAllMealsModal")).show();
  });

  // double-click stat card label area to edit goal (also via modal button)
  document.getElementById("nhStatsRow").addEventListener("dblclick", openGoalModal);

  renderReco();
  renderRecentChats();
  refreshAll();
  syncToCentralStore();

  if (typeof window.StateManager !== 'undefined') {
    window.StateManager.subscribe(() => {
      const isChanged = syncFromCentralStore();
      if (isChanged) {
        refreshAll();
        syncToCentralStore();
      }
    });
  }
});

/* ---------------------------------------------------------
   19. MICRONUTRIENTS / COOK TIME / RECIPE TIPS / MEAL IMAGE
--------------------------------------------------------- */
const MICRO_DB = {
  egg:{sodium:62,calcium:28,iron:0.9,vitaminC:0,potassium:69},
  paneer:{sodium:18,calcium:480,iron:0.2,vitaminC:0,potassium:110},
  roti:{sodium:220,calcium:10,iron:1.2,vitaminC:0,potassium:80},
  banana:{sodium:1,calcium:6,iron:0.3,vitaminC:10,potassium:422},
  chicken:{sodium:74,calcium:15,iron:1,vitaminC:0,potassium:256},
  rice:{sodium:2,calcium:16,iron:0.4,vitaminC:0,potassium:55},
  almonds:{sodium:0,calcium:38,iron:0.6,vitaminC:0,potassium:120},
  apple:{sodium:2,calcium:11,iron:0.2,vitaminC:8,potassium:195},
  milk:{sodium:100,calcium:300,iron:0.1,vitaminC:0,potassium:380},
  salad:{sodium:20,calcium:30,iron:0.6,vitaminC:15,potassium:200},
  oats:{sodium:2,calcium:54,iron:4.7,vitaminC:0,potassium:429},
  bread:{sodium:150,calcium:30,iron:0.9,vitaminC:0,potassium:50},
  "peanut butter":{sodium:75,calcium:7,iron:0.3,vitaminC:0,potassium:100},
  yogurt:{sodium:80,calcium:280,iron:0.1,vitaminC:1,potassium:350},
  potato:{sodium:6,calcium:8,iron:0.5,vitaminC:12,potassium:420},
  "paneer wrap":{sodium:420,calcium:260,iron:1.8,vitaminC:4,potassium:300},
  dal:{sodium:5,calcium:35,iron:3.3,vitaminC:0,potassium:370},
  paratha:{sodium:250,calcium:15,iron:1.4,vitaminC:0,potassium:90},
  cheese:{sodium:180,calcium:150,iron:0.1,vitaminC:0,potassium:20},
  orange:{sodium:0,calcium:40,iron:0.1,vitaminC:53,potassium:181},
  walnuts:{sodium:1,calcium:28,iron:0.9,vitaminC:0.4,potassium:125},
  avocado:{sodium:11,calcium:12,iron:0.5,vitaminC:10,potassium:487},
  "olive oil":{sodium:0,calcium:0,iron:0,vitaminC:0,potassium:0},
  veggies:{sodium:15,calcium:35,iron:0.8,vitaminC:25,potassium:220},
  "sweet potato":{sodium:36,calcium:30,iron:0.6,vitaminC:19,potassium:337},
  quinoa:{sodium:5,calcium:17,iron:1.5,vitaminC:0,potassium:172},
  salmon:{sodium:59,calcium:9,iron:0.3,vitaminC:0,potassium:363},
  tofu:{sodium:7,calcium:201,iron:1.6,vitaminC:0,potassium:121},
  honey:{sodium:1,calcium:1,iron:0.1,vitaminC:0.1,potassium:11},
  "chicken & rice bowl":{sodium:520,calcium:60,iron:2.4,vitaminC:6,potassium:610},
};
const MICRO_DEFAULT = {sodium:30, calcium:20, iron:0.5, vitaminC:2, potassium:100};

function computeMicronutrients(items){
  const t = {sodium:0, calcium:0, iron:0, vitaminC:0, potassium:0};
  items.forEach(it=>{
    const base = (it.key && MICRO_DB[it.key]) ? MICRO_DB[it.key] : MICRO_DEFAULT;
    const baseFood = it.key && FOOD_DB[it.key];
    const factor = (baseFood && baseFood.cal>0 && it.matched!==false) ? (it.cal / baseFood.cal || 1) : 1;
    t.sodium += base.sodium*factor;
    t.calcium += base.calcium*factor;
    t.iron += base.iron*factor;
    t.vitaminC += base.vitaminC*factor;
    t.potassium += base.potassium*factor;
  });
  Object.keys(t).forEach(k=>t[k]=round1(t[k]));
  return t;
}

const COOK_TIME_DB = {
  egg:8, paneer:12, roti:6, banana:0, chicken:20, rice:20, oats:8, bread:3, dal:25,
  paratha:10, salad:5, yogurt:0, milk:0, potato:15, tofu:10, salmon:15, quinoa:15,
  apple:0, almonds:0, walnuts:0, avocado:0, veggies:8, cheese:0, orange:0,
  "peanut butter":0, "paneer wrap":15, "sweet potato":20, honey:0, "olive oil":0,
  "chicken & rice bowl":25,
};
function estimateCookTime(items){
  let mins = 0;
  items.forEach(it=>{
    mins += (it.key && COOK_TIME_DB[it.key]!==undefined) ? COOK_TIME_DB[it.key] : 5;
  });
  mins = Math.max(0, Math.round(mins/Math.max(1, items.length)) + Math.round(mins*0.3));
  if(mins<=0) return "0 min";
  return mins+" min";
}

const RECIPE_TIP_DB = {
  egg:"Boil or pan-fry until fully cooked; season lightly with salt & pepper.",
  paneer:"Pan-sear paneer cubes in a little oil until golden for extra flavor.",
  chicken:"Cook chicken thoroughly to a safe internal temperature; grilling or baking keeps it lean.",
  rice:"Rinse rice before cooking to remove excess starch for fluffier grains.",
  dal:"Simmer lentils with turmeric and a pinch of salt until soft; temper with cumin for flavor.",
  oats:"Soak oats overnight in milk or water for a quick no-cook breakfast.",
  roti:"Cook on a hot tawa until light brown spots appear on both sides.",
  salad:"Toss with a squeeze of lemon and a pinch of salt right before eating to keep it crisp.",
  banana:"Best eaten fresh; pairs well with oats or a nut butter for extra protein.",
  potato:"Boil or roast with the skin on to retain more fiber and nutrients.",
  yogurt:"Choose plain yogurt and add your own fruit to control added sugar.",
  tofu:"Press tofu to remove excess water, then pan-fry or bake for a firmer texture.",
  salmon:"Bake or pan-sear skin-side down for a crisp finish and moist interior.",
};
function generateRecipeTip(items){
  const seen = new Set();
  const tips = [];
  items.forEach(it=>{
    if(it.key && RECIPE_TIP_DB[it.key] && !seen.has(it.key)){
      seen.add(it.key);
      tips.push(RECIPE_TIP_DB[it.key]);
    }
  });
  if(tips.length===0) tips.push("Prepare fresh, go easy on added oil and salt, and pair with vegetables for a balanced plate.");
  return tips.slice(0,3);
}


function getMealImage(m){
  const name = m.name || m.items.map(i=>i.name).join(", ");
  const primary = m.items.find(i=>i.key)?.key;
  const known = {
    egg:"1525351484163-7529414344d8", banana:"1517673132405-a56a62b18caf",
    chicken:"1512058564366-18510be2db19", "chicken & rice bowl":"1512058564366-18510be2db19",
    "paneer wrap":"1626700051175-6818013e1d4f", oats:"1517673132405-a56a62b18caf",
  };
  if(primary && known[primary]){
    return `https://images.unsplash.com/photo-${known[primary]}?w=600&h=300&fit=crop`;
  }
  return `https://placehold.co/600x300/EEECFD/6C5CE7?text=${encodeURIComponent(capFirst(name))}`;
}

/* ---------------------------------------------------------
   20. ALL MEALS (HISTORY) MODAL
--------------------------------------------------------- */
function renderAllMealsModal(){
  const body = document.getElementById("nhAllMealsBody");
  const dates = Object.keys(mealsByDate).filter(d=>mealsByDate[d] && mealsByDate[d].length).sort((a,b)=> b.localeCompare(a));

  if(dates.length===0){
    body.innerHTML = `<div class="nh-empty"><i class="bi bi-inbox" style="font-size:24px;"></i><div class="mt-2">No meals logged yet.</div></div>`;
    return;
  }

  body.innerHTML = dates.map(d=>{
    const meals = mealsByDate[d];
    const label = d===todayKey() ? "Today" : prettyDate(new Date(d+"T00:00:00"));
    const rows = meals.map(m=>{
      const name = m.name || m.items.map(i=>i.name).join(", ");
      return `
      <div class="nh-meal-row" data-id="${m.id}">
        <div class="nh-meal-icon ${MEAL_ICON_CLS[m.type]||'dinner'}"><i class="bi ${MEAL_ICON[m.type]||'bi-egg-fried'}"></i></div>
        <div class="nh-meal-info nh-editable" data-action="allview" data-id="${m.id}">
          <b>${m.type} ${m.favorite? '<i class="bi bi-star-fill text-warning" style="font-size:10px;"></i>':''}</b>
          <span>${capFirst(name)} · ${m.time}</span>
        </div>
        <div class="nh-meal-right">
          <b>${m.totals.cal} kcal</b>
          <span>${m.totals.protein}g Protein</span>
        </div>
        <div class="dropdown">
          <button class="nh-meal-menu-btn" data-bs-toggle="dropdown"><i class="bi bi-three-dots-vertical"></i></button>
          <ul class="dropdown-menu dropdown-menu-end nh-meal-menu">
            <li><a class="dropdown-item" href="#" data-action="allview" data-id="${m.id}"><i class="bi bi-eye me-2"></i>View Details</a></li>
            <li><a class="dropdown-item" href="#" data-action="allduplicate" data-id="${m.id}"><i class="bi bi-files me-2"></i>Duplicate to Today</a></li>
            <li><a class="dropdown-item" href="#" data-action="allfavorite" data-id="${m.id}"><i class="bi bi-star me-2"></i>${m.favorite?'Unfavorite':'Favorite'}</a></li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item text-danger" href="#" data-action="alldelete" data-id="${m.id}"><i class="bi bi-trash me-2"></i>Delete</a></li>
          </ul>
        </div>
      </div>`;
    }).join("");
    return `<div class="mb-3"><b style="font-size:13px;color:var(--nh-text-soft);">${label}</b><div class="mt-2">${rows}</div></div>`;
  }).join("");

  body.querySelectorAll("[data-action]").forEach(el=>{
    el.addEventListener("click", (e)=>{
      e.preventDefault();
      const action = el.dataset.action;
      const id = el.dataset.id;
      if(action==="allview"){
        const modalEl = document.getElementById("nhAllMealsModal");
        const inst = bootstrap.Modal.getInstance(modalEl);
        if(inst) inst.hide();
        setTimeout(()=> openMealDetail(id), 300);
      } else if(action==="allduplicate"){
        duplicateMeal(id); refreshAll(); renderAllMealsModal(); toast("Duplicated to today");
      } else if(action==="allfavorite"){
        toggleFavoriteMeal(id); refreshAll(); renderAllMealsModal(); toast("Favorite updated");
      } else if(action==="alldelete"){
        deleteMeal(id); refreshAll(); renderAllMealsModal(); toast("Meal deleted","error");
      }
    });
  });
}

})();
