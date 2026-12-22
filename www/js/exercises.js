// A broad built-in exercise library, grouped by muscle group, used by the
// "Dodaj vajo" picker. Not an exhaustive registry — the standard free-weight,
// machine, bodyweight and cable variants plus the powerlifting variations that
// the programs use.
export const EXERCISE_LIBRARY = [
  {
    group: 'Chest',
    exercises: [
      'Bench Press', 'Pause Bench Press', 'Wide Grip Bench Press', 'Incline Bench Press',
      'Decline Bench Press', 'Spoto Press', 'Larsen Press', 'Feet-up Bench Press', 'Tempo Bench Press',
      'Pin Press', 'Board Press', 'Floor Press', 'Slingshot Bench Press', 'Touch and Go Bench',
      'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Neutral Grip Dumbbell Press',
      'Dumbbell Floor Press', 'Machine Chest Press', 'Incline Machine Press', 'Smith Machine Bench Press',
      'Smith Machine Incline Press', 'Dumbbell Fly', 'Incline Dumbbell Fly', 'Cable Fly',
      'Incline Cable Fly', 'Low-to-high Cable Fly', 'Cable Crossover', 'Pec Deck (Butterfly)', 'Push-ups',
      'Deficit Push-ups', 'Chest Dips', 'Dumbbell Pullover'
    ]
  },
  {
    group: 'Back',
    exercises: [
      'Deadlift', 'Block Pull', 'Rack Pull', 'Pull-ups', 'Chin-ups', 'Wide-grip Pull-ups',
      'Neutral-grip Pull-ups', 'Assisted Pull-ups', 'Barbell Row', 'Pendlay Row', 'Seal Row',
      'Chest-supported Row', 'One-arm Dumbbell Row', 'T-Bar Row', 'Meadows Row', 'Seated Cable Row',
      'Wide-grip Seated Row', 'Machine Row', 'One-arm Cable Row', 'Inverted Row', 'Lat Pulldown',
      'Close-grip Lat Pulldown', 'Neutral-grip Lat Pulldown', 'One-arm Lat Pulldown',
      'Straight-arm Pulldown', 'Cable Pullover', 'Face Pull', 'Back Extension'
    ]
  },
  {
    group: 'Shoulders',
    exercises: [
      'Overhead Press', 'Seated Overhead Press', 'Pause Overhead Press', 'Push Press', 'Overhead Pin Press',
      'Z Press', 'Behind-the-neck Press', 'Dumbbell Shoulder Press', 'Arnold Press',
      'Machine Shoulder Press', 'Smith Machine Shoulder Press', 'Landmine Press', 'Lateral Raise',
      'Cable Lateral Raise', 'Machine Lateral Raise', 'Lying Lateral Raise', 'Front Raise',
      'Plate Front Raise', 'Rear Delt Fly', 'Reverse Pec Deck', 'Cable Rear Delt Fly', 'Upright Row',
      'Shrugs', 'Dumbbell Shrugs', 'External Rotation', 'Pike Push-ups', 'Handstand Push-ups'
    ]
  },
  {
    group: 'Biceps',
    exercises: [
      'Barbell Curl', 'EZ-Bar Curl', 'Dumbbell Curl', 'Incline Dumbbell Curl', 'Concentration Curl',
      'Hammer Curl', 'Cable Hammer Curl', 'Preacher Curl', 'Machine Preacher Curl', 'Spider Curl',
      'Cable Curl', 'Bayesian Curl', 'Drag Curl'
    ]
  },
  {
    group: 'Triceps',
    exercises: [
      'Close-grip Bench Press', 'JM Press', 'Skullcrusher', 'Dumbbell Skullcrusher', 'Tate Press',
      'DB Rolling Triceps Extension', 'Triceps Pushdown', 'Rope Pushdown', 'One-arm Pushdown',
      'Overhead Triceps Extension', 'Cable Overhead Extension', 'Machine Triceps Extension',
      'Triceps Kickback', 'Dips', 'Bench Dips', 'Diamond Push-ups'
    ]
  },
  {
    group: 'Forearms',
    exercises: [
      'Wrist Curl', 'Reverse Wrist Curl', 'Reverse Curl', 'Grip Trainer', 'Plate Pinch', 'Dead Hang',
      "Farmer's Walk"
    ]
  },
  {
    group: 'Quads',
    exercises: [
      'Squat', 'High Bar Squat', 'Pause Squat', 'Tempo Squat', 'Pin Squat', 'Box Squat', 'Front Squat',
      'Safety Bar Squat', 'Zercher Squat', 'Overhead Squat', 'Hack Squat', 'Pendulum Squat', 'Belt Squat',
      'Smith Machine Squat', 'Goblet Squat', 'Leg Press', 'Single-leg Leg Press', 'Bulgarian Split Squat',
      'Split Squat', 'Lunges', 'Walking Lunges', 'Reverse Lunge', 'Step-ups', 'Leg Extension', 'Sissy Squat'
    ]
  },
  {
    group: 'Hamstrings & Glutes',
    exercises: [
      'Romanian Deadlift', 'Dumbbell Romanian Deadlift', 'Stiff-leg Deadlift', 'Sumo Deadlift',
      'Deficit Deadlift', 'Pause Deadlift', 'Trap Bar Deadlift', 'Snatch Grip Deadlift',
      'Single-leg Deadlift', 'Leg Curl', 'Lying Leg Curl', 'Seated Leg Curl', 'Nordic Curl',
      'Glute-ham Raise', 'Reverse Hyper', 'Hip Thrust', 'Machine Hip Thrust', 'Glute Bridge',
      'Cable Pull-through', 'Cable Kickback', 'Good Morning', 'Hip Abduction', 'Hip Adduction'
    ]
  },
  {
    group: 'Calves',
    exercises: [
      'Standing Calf Raise', 'Seated Calf Raise', 'Leg Press Calf Raise', 'Smith Machine Calf Raise',
      'Donkey Calf Raise', 'Single-leg Calf Raise', 'Tibialis Raise'
    ]
  },
  {
    group: 'Core',
    exercises: [
      'Crunch', 'Cable Crunch', 'Machine Crunch', 'Decline Crunch', 'Sit-ups', 'Leg Raise',
      'Hanging Leg Raise', 'Plank', 'Side Plank', 'Copenhagen Plank', 'Russian Twist', 'Ab Wheel Rollout',
      'Pallof Press', 'Cable Woodchopper', 'Jackknife Sit-up', 'Dead Bug', 'Bird Dog', 'Mountain Climbers'
    ]
  },
  {
    group: 'Full Body',
    exercises: [
      'Snatch', 'Power Snatch', 'Clean and Jerk', 'Power Clean', 'Hang Clean', 'Dumbbell Clean', 'Thruster',
      'Kettlebell Swing', 'Sled Push', 'Sandbag Carry', 'Burpees', 'Turkish Get-up'
    ]
  },
  {
    group: 'Cardio',
    exercises: [
      'Treadmill Run', 'Incline Walk', 'Cycling', 'Assault Bike', 'Rowing Machine', 'Ski Erg',
      'Stair Climber', 'Jump Rope', 'Elliptical', 'Swimming'
    ]
  }
];

// Slovenian names used by earlier versions of the app → library name and group.
// Old data is renamed once (state.js migrate) so stats don't split per language.
export const SL_TO_EN = {
  'potisk s prsi': ['Bench Press', 'Chest'],
  'poševni potisk': ['Incline Bench Press', 'Chest'],
  'potisk nad glavo': ['Overhead Press', 'Shoulders'],
  'odmiki v stran': ['Lateral Raise', 'Shoulders'],
  'triceps na škripcu': ['Triceps Pushdown', 'Triceps'],
  'francoski potisk': ['Skullcrusher', 'Triceps'],
  'mrtvi dvig': ['Deadlift', 'Back'],
  'zgibi': ['Pull-ups', 'Back'],
  'veslanje': ['Barbell Row', 'Back'],
  'face pull': ['Face Pull', 'Back'],
  'biceps upogibi': ['Dumbbell Curl', 'Biceps'],
  'koncentracijski upogibi': ['Concentration Curl', 'Biceps'],
  'počep': ['Squat', 'Quads'],
  'romunski mrtvi dvig': ['Romanian Deadlift', 'Hamstrings & Glutes'],
  'potisk z nogami': ['Leg Press', 'Quads'],
  'izpadni koraki': ['Lunges', 'Quads'],
  'meča': ['Standing Calf Raise', 'Calves']
};

// Extra Slovenian search words, so "počep" or "prsa" still finds the English name.
const SL_GROUPS = {
  Chest: 'prsa', Back: 'hrbet', Shoulders: 'rame ramena', Biceps: 'biceps', Triceps: 'triceps',
  Forearms: 'podlakti', Quads: 'noge kvadriceps', 'Hamstrings & Glutes': 'zadnja stegna zadnjica',
  Calves: 'meča', Core: 'trebuh core', 'Full Body': 'celo telo', Cardio: 'kardio'
};
const SL_ALIASES = {};
for (const [sl, [en]] of Object.entries(SL_TO_EN)) SL_ALIASES[en] = (SL_ALIASES[en] ? SL_ALIASES[en] + ' ' : '') + sl;
// Slovenian words for whole families, and names lifters use for the same thing.
const FAMILIES = [
  [/squat/i, 'počep počepi'], [/deadlift|block pull|rack pull/i, 'mrtvi dvig'], [/bench/i, 'potisk s prsi bench'],
  [/overhead press|shoulder press|z press|military/i, 'potisk nad glavo ohp military'], [/ row|^row/i, 'veslanje'], [/pull-ups|chin-ups/i, 'zgibi'],
  [/pulldown/i, 'poteg na prsi lat'], [/lunge|split squat|step-ups/i, 'izpadni korak'], [/curl/i, 'upogib'], [/raise/i, 'dvig odmik'], [/fly|crossover|pec deck/i, 'metuljček odmiki'],
  [/push-ups/i, 'sklece'], [/dips/i, 'sklece na bradlji'], [/plank/i, 'deska'], [/crunch|sit-up/i, 'trebušnjaki'], [/calf/i, 'meča'], [/hip thrust|glute/i, 'zadnjica dvig bokov'],
  [/romanian/i, 'rdl'], [/safety bar/i, 'ssb'], [/trap bar/i, 'hex bar'], [/adduction/i, 'adductor privodilke'], [/abduction/i, 'abductor odmikalke'], [/bayesian/i, 'behind body cable'],
  [/treadmill run/i, 'tek tekalna steza'], [/walk/i, 'hoja'], [/cycling|bike/i, 'kolo'], [/swimming/i, 'plavanje'], [/jump rope/i, 'kolebnica'], [/skullcrusher/i, 'francoski potisk']
];
const plain = t => t.toLowerCase().replace(/[čć]/g, 'c').replace(/š/g, 's').replace(/ž/g, 'z').replace(/[-’']/g, ' ');
const searchText = (name, group) => plain([name, group, SL_GROUPS[group] || '', SL_ALIASES[name] || '', ...FAMILIES.filter(([re]) => re.test(name)).map(f => f[1])].join(' '));

export const GROUP_NAMES = EXERCISE_LIBRARY.map(g => g.group);
export function groupOfExercise(name) {
  const n = String(name || '').trim().toLowerCase();
  for (const g of EXERCISE_LIBRARY) if (g.exercises.some(e => e.toLowerCase() === n)) return g.group;
  return '';
}

// Every word of the query has to match (name, group or a Slovenian word for it).
export function searchExercises(query, library = EXERCISE_LIBRARY) {
  const words = plain(query).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return library;
  return library
    .map(g => ({ group: g.group, exercises: g.exercises.filter(e => { const t = searchText(e, g.group); return words.every(w => t.includes(w)); }) }))
    .filter(g => g.exercises.length);
}
