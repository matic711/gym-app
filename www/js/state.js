import { SL_TO_EN } from './exercises.js';
import { lockRanges } from './progression.js';
import { statsChanged } from './stats.js';
import { dropOldTrash } from './trash.js';
import { updateYear } from './yearState.js';

const STORAGE_KEY = 'gymapp:v1';
const DAILY_KEY = 'gymapp:v1:daily';     // last good copy, at most one a day
const DAILY_DATE = 'gymapp:v1:dailyDate';
const BROKEN_KEY = 'gymapp:v1:broken';   // unreadable data, kept for a rescue

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function isoDate(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

// Monday-first day-of-week index (0=Mon .. 6=Sun)
function dowMon(d) {
  return (d.getDay() + 6) % 7;
}

// The example templates of a brand-new install.
function seedTemplates() {
  return [
    { id: uid(), name: 'Push', summary: 'prsa, rame, triceps', exercises: [
      { name: 'Bench Press', muscle: 'Chest' },
      { name: 'Incline Bench Press', muscle: 'Chest' },
      { name: 'Overhead Press', muscle: 'Shoulders' },
      { name: 'Lateral Raise', muscle: 'Shoulders' },
      { name: 'Triceps Pushdown', muscle: 'Triceps' },
      { name: 'Skullcrusher', muscle: 'Triceps' }
    ] },
    { id: uid(), name: 'Pull', summary: 'hrbet, biceps', exercises: [
      { name: 'Deadlift', muscle: 'Back' },
      { name: 'Pull-ups', muscle: 'Back' },
      { name: 'Barbell Row', muscle: 'Back' },
      { name: 'Face Pull', muscle: 'Back' },
      { name: 'Dumbbell Curl', muscle: 'Biceps' },
      { name: 'Concentration Curl', muscle: 'Biceps' }
    ] },
    { id: uid(), name: 'Noge', summary: 'noge, zadnjica', exercises: [
      { name: 'Squat', muscle: 'Quads' },
      { name: 'Romanian Deadlift', muscle: 'Hamstrings & Glutes' },
      { name: 'Leg Press', muscle: 'Quads' },
      { name: 'Lunges', muscle: 'Quads' },
      { name: 'Standing Calf Raise', muscle: 'Calves' }
    ] }
  ];
}

// A brand-new install (nothing in localStorage yet). Only the example templates:
// made-up workouts and check-ins would end up in the user's own statistics.
function seedData() {
  return { ...emptyData(), templates: seedTemplates() };
}

// Nothing in it that the user made: no logs, no programs, only the example
// templates (or none). Such data can be replaced without asking.
export function isPristine(data) {
  const any = o => !!o && Object.keys(o).length > 0;
  const runs = st => !!st && (any(st.active) || any(st.history));
  const sig = list => list.map(t => [t.name, ...t.exercises.map(e => e.name)].join('|')).join('\n');
  if (data.workouts.length || any(data.wellness) || data.activeWorkout || any(data.photos) || any(data.trash)) return false;
  if (data.nutrition && (any(data.nutrition.log) || any(data.nutrition.products))) return false;
  if ((data.programs && data.programs.waiting) || runs(data.programs) || runs(data.liftPrograms) || runs(data.experiment)) return false;
  if (data.weekPlan && data.weekPlan.days.some(d => d.templateId || any(d.lifts))) return false;
  return !data.templates.length || sig(data.templates) === sig(seedTemplates());
}

// Nobody has answered the intro (screens/uvod.js) yet. Data with anything of the
// user's in it is never covered by it.
export const needsIntro = data => !!(data.meta && data.meta.intro) && isPristine(data);

// Also fills in what older data and backups lack, so a value here must stay as it
// was for people who already use the app. What a new user starts with: QUIET.
export function defaultSettings() {
  return {
    userName: '',
    themePick: null,
    accent: '#1F63E8',
    textSize: 'M',
    goalPerWeek: 4,
    goalWeightKg: null,
    defaultRestSec: 90,
    restByExercise: {},            // exercise (lower case) → seconds
    loadStep: 2.5,                 // smallest weight step of program weights
    barKg: 20,
    plates: [25, 20, 15, 10, 5, 2.5, 1.25],
    morningTime: '07:30',
    plateauWeeks: 4,
    toggles: {
      sound: true, vibe: true, prevValues: true, rpe: true, keepAwake: true,
      trackWeight: true, trackSleep: true, trackMood: true, trackEnergy: true, trackStress: true, trackWaist: false,
      remindMood: true, remindWeigh: false, remindTraining: true,
      remindMorning: true, morningGate: true, morningAlarm: true, morningSkip: true,
      reportWeekly: true, reportMonthly: true,
      nutrition: false,
      autoBackup: true
    },
    lastBackupAt: null,
    lastAutoBackupAt: null
  };
}

// Nothing rings, locks or asks for a permission until the user turns it on.
const QUIET = { remindMorning: false, morningAlarm: false, morningGate: false, remindTraining: false, reportWeekly: false, reportMonthly: false };

// A true blank slate: a new install, or after the user deletes everything.
function emptyData() {
  const settings = defaultSettings();
  Object.assign(settings.toggles, QUIET);
  return {
    settings,
    templates: [],
    workouts: [],
    wellness: {},
    activeWorkout: null,
    meta: { englishExerciseNames: true, intro: true }
  };
}

// Fill in settings added in newer versions so older saved data keeps working.
function migrate(data) {
  const def = defaultSettings();
  data.settings = { ...def, ...data.settings, toggles: { ...def.toggles, ...(data.settings && data.settings.toggles) } };
  // Options that never did anything: lb, miles, feet, 12-hour clock.
  for (const k of ['weightUnit', 'distUnit', 'heightUnit', 'heightCm', 'clock', 'firstDayMonday']) delete data.settings[k];
  data.meta = data.meta || {};
  if (!data.wellness) data.wellness = {};
  if (!data.templates) data.templates = [];
  if (!data.meta.englishExerciseNames) {
    const rename = ex => {
      const hit = SL_TO_EN[String(ex.name || '').trim().toLowerCase()];
      if (hit) { ex.name = hit[0]; ex.muscle = hit[1]; }
    };
    for (const w of data.workouts || []) (w.exercises || []).forEach(rename);
    for (const t of data.templates || []) (t.exercises || []).forEach(rename);
    if (data.activeWorkout) (data.activeWorkout.exercises || []).forEach(rename);
    data.meta.englishExerciseNames = true;
  }
  if (data.settings && data.workouts) lockRanges(data);
  dropOldTrash(data);
  updateYear(data);
  return data;
}

const usable = d => !!d && typeof d === 'object' && !Array.isArray(d) && Array.isArray(d.workouts);

class Store {
  constructor() {
    this.listeners = new Set();
    this.recovery = null;   // { from: 'daily' | 'none', dateISO, missing } after the data was unreadable or gone
    this.saveError = null;  // the last save failed (storage full)
    this.onSaveState = null; // called when saving starts or stops failing
    this.noCopy = false;     // saved, but there is no room left for the daily copy
    this.onNoCopy = null;
    this.data = this.load();
    // The recovered data becomes the saved one, once the unreadable text is kept.
    if (this.recovery && this.recovery.kept) this.persist(this.data);
  }
  load() {
    const raw = localStorage.getItem(STORAGE_KEY);
    let parsed = this.parse(raw);
    if (!raw) {
      // Either a new install, or the data disappeared: deleting everything in the
      // app also deletes the daily copy, so a copy that is still there is used.
      parsed = this.parse(localStorage.getItem(DAILY_KEY));
      if (!parsed) {
        const seeded = seedData();
        this.persist(seeded);
        return seeded;
      }
      this.recovery = { from: 'daily', missing: true, dateISO: localStorage.getItem(DAILY_DATE) || '', kept: true };
    } else if (!parsed) {
      // Unreadable data is never thrown away or replaced silently: the raw text
      // is kept, and the last daily copy takes over.
      const dateISO = localStorage.getItem(DAILY_DATE) || '';
      parsed = this.parse(localStorage.getItem(DAILY_KEY));
      this.recovery = { from: parsed ? 'daily' : 'none', dateISO, kept: false };
      if (!parsed) localStorage.removeItem(DAILY_KEY);
      try { localStorage.setItem(BROKEN_KEY, raw); this.recovery.kept = true; } catch (e) { console.warn('Poškodovanih podatkov ni bilo mogoče shraniti posebej:', e); }
      if (!parsed) parsed = emptyData();
    }
    // A failed migration must never fall through to reseeding real data.
    try {
      const data = migrate(parsed);
      if (this.recovery && this.recovery.missing && isPristine(data)) this.recovery = null; // nothing was lost
      return data;
    } catch (e) { console.warn('Migracija ni uspela:', e); return parsed; }
  }
  parse(raw) {
    if (!raw) return null;
    try { const d = JSON.parse(raw); return usable(d) ? d : null; } catch (e) { return null; }
  }
  // Writes the data. A full storage must not stop the app: the error is shown
  // and the data stays in memory until a later save works.
  persist(data) {
    statsChanged();
    let error = null;
    try {
      const json = JSON.stringify(data);
      try {
        localStorage.setItem(STORAGE_KEY, json);
      } catch (e) {
        // Make room by dropping the daily copy, then try once more.
        localStorage.removeItem(DAILY_KEY);
        localStorage.removeItem(DAILY_DATE);
        localStorage.setItem(STORAGE_KEY, json);
      }
      this.keepDailyCopy(json);
    } catch (e) { error = e; console.warn('Shranjevanje ni uspelo:', e); }
    const changed = !!error !== !!this.saveError;
    this.saveError = error;
    if (changed && this.onSaveState) this.onSaveState(error);
    return !error;
  }
  keepDailyCopy(json) {
    const today = isoDate(new Date());
    if (localStorage.getItem(DAILY_DATE) === today) return;
    try {
      localStorage.setItem(DAILY_KEY, json);
      localStorage.setItem(DAILY_DATE, today);
      this.noCopy = false;
    } catch (e) {
      localStorage.removeItem(DAILY_KEY); localStorage.removeItem(DAILY_DATE);
      const first = !this.noCopy;
      this.noCopy = true;
      if (first && this.onNoCopy) this.onNoCopy();
    }
  }
  brokenRaw() { return localStorage.getItem(BROKEN_KEY); }
  save() {
    const ok = this.persist(this.data);
    for (const fn of [...this.listeners]) fn(this.data);
    return ok;
  }
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  reset() {
    for (const k of [STORAGE_KEY, DAILY_KEY, DAILY_DATE, BROKEN_KEY]) localStorage.removeItem(k);
    this.data = emptyData();
    this.save();
  }
}

export const store = new Store();
export { uid, isoDate, addDays, dowMon, migrate, usable, emptyData };
