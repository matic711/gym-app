// How the days of the one-year program were laid out before its third revision
// (app up to 1.1.50). Weeks trained that way stay as they were: workouts name
// their session by its place in the list, so the list of those weeks must not
// change. The lines themselves are the same, only on other days (yearProgram.js).
import { readAccessory } from './yearProgram.js';

export const OLD_DAYS = [
  { id: 'o1', name: 'Težek bench in deadlift' },
  { id: 'o2', name: 'Noge' },
  { id: 'o3', name: 'Drugi bench dan in hrbet' },
  { id: 'o4', name: 'OHP, rame in roke' },
  { id: 'o5', name: 'Šibke točke', optional: true }
];
// Free days between them, and before the first week in the new layout.
export const OLD_GAPS = [
  { from: 'o1', to: 'o2', days: 1 }, { from: 'o3', to: 'o4', days: 1 }, { from: 'o4', to: 'o1', days: 1 },
  { from: 'o2', to: 'd1', days: 2 }, { from: 'o4', to: 'd1', days: 1 }, { from: 'o5', to: 'd1', days: 1 }
];

export const OLD_ACCESSORIES = [
  ['o1', 'One-arm Dumbbell Row', '3x10-12', '2x8-10', 'S podporo, da spodnji hrbet počiva'],
  ['o1', 'Plank', '3x', '2x'],
  ['o2', 'Romanian Deadlift', '3x8', '2x6', 'Začni pri 55 % deadlift maksa, 3 ponovitve v rezervi'],
  ['o2', 'Leg Curl', '4x10-12', '3x8-10'],
  ['o2', 'Leg Extension', '3x12-15', '2x12-15', '2 do 3 ponovitve v rezervi'],
  ['o2', 'Leg Press Calf Raise', '4x10-15', '3x10-15'],
  ['o3', 'Close-grip Lat Pulldown', '4x8-10', '4x6-8'],
  ['o3', 'Incline Dumbbell Press', '3x8-12', '2x8-10'],
  ['o3', 'Seated Cable Row', '3x10-12', '3x8-10'],
  ['o3', 'Face Pull', '3x15-20', '3x15-20'],
  ['o4', 'Lateral Raise', '4x12-15', '3x12-15'],
  ['o4', 'Close-grip Lat Pulldown', '3x8-10', '3x8'],
  ['o4', 'Triceps Pushdown', '4x8-12', '3x8-10'],
  ['o4', 'Dumbbell Curl', '4x8-12', '3x8-10'],
  ['o4', 'Rear Delt Fly', '3x15-20', '2x15-20'],
  ['o5', 'Lateral Raise', '3x15', '2x15'],
  ['o5', 'Overhead Triceps Extension', '3x10-15', '2x10-15'],
  ['o5', 'Hammer Curl Cable', '3x10-15', '2x10-15']
].map(readAccessory);

// The items of a week (as in the program now) on their old days. In a week with a
// bench test the lighter bench was on the first day, otherwise on the third.
export function oldItems(sessions) {
  const of = (day, lift) => (sessions.find(s => s.day === day) || { items: [] }).items.filter(i => i.lift === lift);
  const light = of('d1', 'bench'), heavy = of('d2', 'bench'), test = heavy.some(i => i.kind === 'test');
  return {
    o1: [...(test ? light : heavy), ...of('d1', 'deadlift')], o2: of('d3', 'hack'), o3: test ? heavy : light,
    o4: of('d5', 'ohp'), o5: of('d2', 'ohp')
  };
}
