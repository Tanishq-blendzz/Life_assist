/* ============================================================
   Exercise Library — LifeAssist AI Fitness Hub
   Standalone data file. Loaded before fitness.js.
   Exposes: window.EXERCISE_DB (array), window.EXERCISE_CATEGORIES (array)
============================================================ */

const EXERCISE_CATEGORIES = [
  'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps',
  'Legs', 'Core', 'Cardio', 'Glutes', 'Forearms'
];

const CATEGORY_ICONS = {
  Chest:     'bi-heart-pulse-fill',
  Back:      'bi-person-standing',
  Shoulders: 'bi-triangle-fill',
  Biceps:    'bi-lightning-charge-fill',
  Triceps:   'bi-lightning-fill',
  Legs:      'bi-bicycle',
  Core:      'bi-hexagon-fill',
  Cardio:    'bi-heart-fill',
  Glutes:    'bi-circle-half',
  Forearms:  'bi-hand-index-thumb-fill'
};

/* Each row: [name, equipment] — id + category are generated below */
const RAW_EXERCISES = {
  Chest: [
    ['Barbell Bench Press','Barbell'], ['Incline Barbell Bench Press','Barbell'],
    ['Decline Barbell Bench Press','Barbell'], ['Dumbbell Bench Press','Dumbbell'],
    ['Incline Dumbbell Press','Dumbbell'], ['Decline Dumbbell Press','Dumbbell'],
    ['Dumbbell Flyes','Dumbbell'], ['Incline Dumbbell Flyes','Dumbbell'],
    ['Cable Crossover','Cable'], ['Low Cable Fly','Cable'],
    ['High Cable Fly','Cable'], ['Pec Deck Machine','Machine'],
    ['Chest Press Machine','Machine'], ['Push Ups','Bodyweight'],
    ['Incline Push Ups','Bodyweight'], ['Decline Push Ups','Bodyweight'],
    ['Weighted Dips (Chest Focus)','Bodyweight'], ['Svend Press','Plate'],
    ['Smith Machine Bench Press','Smith Machine'], ['Landmine Chest Press','Barbell']
  ],
  Back: [
    ['Deadlift','Barbell'], ['Romanian Deadlift','Barbell'],
    ['Pull Ups','Bodyweight'], ['Chin Ups','Bodyweight'],
    ['Lat Pulldown','Cable'], ['Close-Grip Lat Pulldown','Cable'],
    ['Wide-Grip Pulldown','Cable'], ['Seated Cable Row','Cable'],
    ['Barbell Row','Barbell'], ['Pendlay Row','Barbell'],
    ['T-Bar Row','Machine'], ['One-Arm Dumbbell Row','Dumbbell'],
    ['Chest-Supported Row','Machine'], ['Straight Arm Pulldown','Cable'],
    ['Rack Pulls','Barbell'], ['Hyperextensions','Bodyweight'],
    ['Good Mornings','Barbell'], ['Face Pulls','Cable'],
    ['Meadows Row','Barbell'], ['Inverted Row','Bodyweight']
  ],
  Shoulders: [
    ['Overhead Press','Barbell'], ['Seated Dumbbell Shoulder Press','Dumbbell'],
    ['Arnold Press','Dumbbell'], ['Push Press','Barbell'],
    ['Lateral Raise','Dumbbell'], ['Front Raise','Dumbbell'],
    ['Rear Delt Fly','Dumbbell'], ['Cable Lateral Raise','Cable'],
    ['Cable Rear Delt Fly','Cable'], ['Upright Row','Barbell'],
    ['Machine Shoulder Press','Machine'], ['Bradford Press','Barbell'],
    ['Landmine Press','Barbell'], ['Egyptian Lateral Raise','Cable'],
    ['Reverse Pec Deck','Machine'], ['Shrugs','Dumbbell'],
    ['Cable Shrugs','Cable'], ['Barbell Shrugs','Barbell']
  ],
  Biceps: [
    ['Barbell Curl','Barbell'], ['EZ Bar Curl','Barbell'],
    ['Dumbbell Curl','Dumbbell'], ['Hammer Curl','Dumbbell'],
    ['Incline Dumbbell Curl','Dumbbell'], ['Concentration Curl','Dumbbell'],
    ['Preacher Curl','Barbell'], ['Cable Curl','Cable'],
    ['Cable Hammer Curl','Cable'], ['Spider Curl','Barbell'],
    ['Zottman Curl','Dumbbell'], ['Drag Curl','Barbell'],
    ['21s Bicep Curl','Barbell'], ['Reverse Curl','Barbell']
  ],
  Triceps: [
    ['Close-Grip Bench Press','Barbell'], ['Tricep Pushdown','Cable'],
    ['Rope Pushdown','Cable'], ['Overhead Tricep Extension','Dumbbell'],
    ['Skull Crushers','Barbell'], ['Dumbbell Kickback','Dumbbell'],
    ['Tricep Dips','Bodyweight'], ['Bench Dips','Bodyweight'],
    ['Diamond Push Ups','Bodyweight'], ['Cable Overhead Extension','Cable'],
    ['JM Press','Barbell'], ['One-Arm Tricep Extension','Dumbbell'],
    ['French Press','Barbell'], ['Tate Press','Dumbbell']
  ],
  Legs: [
    ['Barbell Back Squat','Barbell'], ['Front Squat','Barbell'],
    ['Goblet Squat','Dumbbell'], ['Leg Press','Machine'],
    ['Hack Squat','Machine'], ['Bulgarian Split Squat','Dumbbell'],
    ['Walking Lunges','Dumbbell'], ['Reverse Lunges','Dumbbell'],
    ['Step Ups','Dumbbell'], ['Leg Extension','Machine'],
    ['Lying Leg Curl','Machine'], ['Seated Leg Curl','Machine'],
    ['Stiff-Leg Deadlift','Barbell'], ['Standing Calf Raise','Machine'],
    ['Seated Calf Raise','Machine'], ['Smith Machine Squat','Smith Machine'],
    ['Sissy Squat','Bodyweight'], ['Box Squat','Barbell'],
    ['Belt Squat','Machine'], ['Pistol Squat','Bodyweight']
  ],
  Core: [
    ['Plank','Bodyweight'], ['Side Plank','Bodyweight'],
    ['Crunches','Bodyweight'], ['Bicycle Crunches','Bodyweight'],
    ['Russian Twists','Bodyweight'], ['Hanging Leg Raise','Bodyweight'],
    ['Hanging Knee Raise','Bodyweight'], ['Cable Crunch','Cable'],
    ['Ab Wheel Rollout','Ab Wheel'], ['Mountain Climbers','Bodyweight'],
    ['Flutter Kicks','Bodyweight'], ['V-Ups','Bodyweight'],
    ['Sit Ups','Bodyweight'], ['Toe Touches','Bodyweight'],
    ['Dead Bug','Bodyweight'], ['Cable Woodchopper','Cable'],
    ['Reverse Crunch','Bodyweight'], ['Weighted Sit Up','Plate']
  ],
  Cardio: [
    ['Treadmill Run','Machine'], ['Treadmill Incline Walk','Machine'],
    ['Stationary Bike','Machine'], ['Rowing Machine','Machine'],
    ['Jump Rope','Jump Rope'], ['Stair Climber','Machine'],
    ['Elliptical Trainer','Machine'], ['Sprint Intervals','Bodyweight'],
    ['Burpees','Bodyweight'], ['Battle Ropes','Rope'],
    ['Assault Bike','Machine'], ['Shadow Boxing','Bodyweight'],
    ['Swimming Laps','Bodyweight'], ['Outdoor Cycling','Bicycle'],
    ['Jogging','Bodyweight'], ['Jumping Jacks','Bodyweight']
  ],
  Glutes: [
    ['Hip Thrust','Barbell'], ['Barbell Glute Bridge','Barbell'],
    ['Cable Kickback','Cable'], ['Glute Bridge March','Bodyweight'],
    ['Sumo Deadlift','Barbell'], ['Cable Pull Through','Cable'],
    ['Frog Pumps','Bodyweight'], ['Fire Hydrant','Bodyweight'],
    ['Donkey Kicks','Bodyweight'], ['Single-Leg Hip Thrust','Bodyweight'],
    ['Banded Lateral Walk','Band'], ['Curtsy Lunge','Dumbbell'],
    ['Sumo Squat','Dumbbell'], ['Step-Up with Knee Drive','Dumbbell'],
    ['Glute Ham Raise','Machine'], ['B-Stance Hip Thrust','Barbell']
  ],
  Forearms: [
    ['Wrist Curl','Barbell'], ['Reverse Wrist Curl','Barbell'],
    ["Farmer's Carry",'Dumbbell'], ['Plate Pinch Hold','Plate'],
    ['Barbell Wrist Roller','Barbell'], ['Reverse Forearm Curl','Dumbbell'],
    ['Dead Hang','Bodyweight'], ['Towel Pull Ups','Bodyweight'],
    ['Grip Crusher','Grip Trainer'], ['Behind-the-Back Wrist Curl','Barbell'],
    ['Zottman Forearm Curl','Dumbbell'], ['Fat Grip Hold','Dumbbell']
  ]
};

function buildExerciseDB(){
  const db = [];
  let counter = 1;
  EXERCISE_CATEGORIES.forEach(cat=>{
    const prefix = cat.slice(0,3).toLowerCase();
    (RAW_EXERCISES[cat] || []).forEach(([name, equipment])=>{
      db.push({
        id: `${prefix}${String(counter).padStart(3,'0')}`,
        name,
        category: cat,
        equipment,
        icon: CATEGORY_ICONS[cat] || 'bi-lightning-charge-fill'
      });
      counter++;
    });
  });
  return db;
}

const EXERCISE_DB = buildExerciseDB();
