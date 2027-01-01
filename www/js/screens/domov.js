import { store } from '../state.js';
import { computeReminders, logStreak } from '../reminders.js';
import { formReport, sleepMinutes } from '../analysis.js';
import { breaksHtml, wireTools } from '../components/programTools.js';
import { yearCards, wireYearCards } from '../components/yearTest.js';
import { pendingReport } from '../reports.js';
import { nutritionEnabled, dayTotals, goalsOf } from '../nutrition.js';
import { nextSession, sessionPlan as benchSessionPlan } from '../experiment.js';
import { uid } from '../state.js';
import { todayPlan, planConfigured, buildTodayWorkout, comingSessions } from '../weekPlan.js';
import { runningPrograms, sessionWhere } from '../programAdmin.js';
import { openMove } from '../components/moveSheet.js';
import { mayStart } from '../components/yearWeek.js';
import { liftPrescription, activeLiftPrograms } from '../liftPrograms.js';
import { LIFTS, sessionPrescription } from '../programs.js';
import { nextTemplate, templateMinutes } from '../templates.js';
import { isoDate, addDays, startOfWeek, fromIso, fmtWeekday, fmtDate, dayStr, fmtNum, fmtNum1, workoutVolume, escapeHtml, plural, daysApart, daysAgo, recentFirst } from '../util.js';

const MOOD_LABELS = ['Slabo', 'Meh', 'V redu', 'Dobro', 'Odlično'];

const VAJ = ['vaja', 'vaji', 'vaje', 'vaj'];

function treningWord(n) {
  const m = n % 100;
  if (m === 1) return 'trening';
  if (m === 2) return 'treninga';
  if (m === 3 || m === 4) return 'treningi';
  return 'treningov';
}

function relDay(iso, today) {
  const days = daysApart(iso, isoDate(today));
  if (days <= 0) return 'Danes';
  if (days === 1) return 'Včeraj';
  const t = daysAgo(days);
  return t[0].toUpperCase() + t.slice(1);
}

function findRecentWeight(data, todayIso) {
  let d = todayIso;
  for (let i = 0; i < 14; i++) {
    const entry = data.wellness[d];
    if (entry && entry.weight != null) return { iso: d, weight: entry.weight };
    d = isoDate(addDays(fromIso(d), -1));
  }
  return null;
}

function computeViewModel() {
  const data = store.data;
  const today = new Date();
  const todayIso = isoDate(today);
  const weekStart = startOfWeek(today);
  const weekStartIso = isoDate(weekStart);
  const weekEndIso = isoDate(addDays(weekStart, 6));

  const weekWorkouts = data.workouts.filter(w => w.dateISO >= weekStartIso && w.dateISO <= weekEndIso);
  const goal = Number(data.settings.goalPerWeek) || 0;
  const done = weekWorkouts.length;
  const ratio = Math.min(1, goal ? done / goal : 0);
  const circumference = 2 * Math.PI * 34;
  const dash = (ratio * circumference).toFixed(1);
  const remaining = Math.max(0, goal - done);
  const remainingWord = remaining === 1 ? 'en' : String(remaining);
  const goalMsg = remaining <= 0 ? 'Tedenski cilj dosežen' : `Še ${remainingWord} ${treningWord(remaining)} do cilja`;

  const lastWorkout = recentFirst(data.workouts)[0] || null;

  let nextCard;
  if (data.activeWorkout) {
    nextCard = {
      label: 'Trening v teku',
      title: escapeHtml(data.activeWorkout.name),
      meta: `${plural(data.activeWorkout.exercises.length, VAJ)} · v teku`,
      cta: 'Nadaljuj',
      target: 'nov'
    };
  } else if (planConfigured(data)) {
    nextCard = null; // the "Danes" card from the weekly plan takes its place
  } else {
    const tpl = nextTemplate(data);
    nextCard = tpl ? {
      label: 'Naslednji trening',
      title: escapeHtml(tpl.summary ? `${tpl.name} · ${tpl.summary}` : tpl.name),
      meta: `${plural(tpl.exercises.length, VAJ)} · ~${templateMinutes(data, tpl)} min · predloga`,
      cta: 'Začni',
      target: 'nov',
      params: { template: tpl.id }
    } : null;
  }

  const recentWeight = findRecentWeight(data, todayIso);
  const weekAgoIso = isoDate(addDays(today, -7));
  const weekAgoEntry = data.wellness[weekAgoIso];
  const weightDelta = recentWeight && weekAgoEntry && weekAgoEntry.weight != null ? recentWeight.weight - weekAgoEntry.weight : null;

  const todayWellness = data.wellness[todayIso];
  const sleepDur = sleepMinutes(todayWellness), tw = todayWellness || {};

  const weekVolume = weekWorkouts.reduce((sum, w) => sum + workoutVolume(w), 0);

  return {
    weekdayLabel: fmtWeekday(today), dateLabel: fmtDate(today),
    initial: escapeHtml((data.settings.userName || '').trim().slice(0, 1).toUpperCase()), track: data.settings.toggles || {},
    dash, circumference: circumference.toFixed(1), done, goal, goalMsg,
    nextCard,
    weight: recentWeight ? fmtNum1(recentWeight.weight) : '—',
    weightDelta: weightDelta == null ? 'Ni dovolj podatkov' : `${weightDelta < 0 ? '−' : '+'}${fmtNum1(Math.abs(weightDelta))} kg v 7 dneh`,
    sleepH: sleepDur == null ? '—' : Math.floor(sleepDur / 60), sleepM: sleepDur == null ? '' : sleepDur % 60,
    sleepQuality: tw.quality != null ? `Kakovost ${tw.quality}/5` : sleepDur == null ? 'Ni vnosa za danes' : 'Kakovost ni vpisana',
    mood: MOOD_LABELS[tw.mood] || '—',
    energy: tw.energy != null ? `Energija ${Number(tw.energy)}/10` : tw.mood == null ? 'Ni vnosa za danes' : 'Energija ni vpisana',
    volume: fmtNum(weekVolume),
    volumeMeta: `Ta teden · ${done} ${treningWord(done)}`,
    reminders: computeReminders(data, today), canStart: planConfigured(data) && startable(todayPlan(data)),
    report: pendingReport(data, today),
    food: nutritionEnabled(data) ? { t: dayTotals(data, todayIso), g: goalsOf(data) } : null,
    formWarning: (() => {
      const rep = formReport(data, today);
      if (!rep.slacking) return null;
      const items = rep.items.filter(i => i.level === 'bad' || i.level === 'warn');
      return { title: items[0].title, text: items[0].text, more: items.length - 1 };
    })(),
    streak: logStreak(data, today),
    lastWorkout: lastWorkout ? {
      id: lastWorkout.id,
      name: escapeHtml(lastWorkout.name),
      meta: `${relDay(lastWorkout.dateISO, today)} · ${Number(lastWorkout.durationMin) || 0} min · ${plural(lastWorkout.exercises.length, VAJ)}`
    } : null
  };
}

function template(vm) {
  const nextCardHtml = vm.nextCard ? `
<section style="background: var(--card); border-radius: 22px; padding: 18px; display: flex; align-items: center; gap: 14px; box-shadow: var(--shadow)">
<div style="display: flex; flex-direction: column; gap: 4px; flex-grow: 1">
<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accentText)">${vm.nextCard.label}</div>
<div style="font-size: 19px; font-weight: 600; letter-spacing: -0.01em">${vm.nextCard.title}</div>
<div style="font-size: 13px; color: var(--text2)">${vm.nextCard.meta}</div>
</div>
<a href="#" data-action="startNext" style="height: 44px; padding: 0 18px; border-radius: 22px; background: var(--accent); color: var(--onAccent); display: flex; align-items: center; gap: 6px; text-decoration: none; font-size: 15px; font-weight: 600">
<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"></path></svg>
${vm.nextCard.cta}
</a>
</section>` : '';

  const lastWorkoutHtml = vm.lastWorkout ? `
<a href="#/uredi?id=${encodeURIComponent(vm.lastWorkout.id)}" style="background: var(--card); border-radius: 20px; padding: 14px 16px; display: flex; align-items: center; gap: 14px; text-decoration: none; color: var(--text); box-shadow: var(--shadow)">
<div style="width: 44px; height: 44px; border-radius: 14px; background: var(--accentSoft); color: var(--accentText); display: flex; align-items: center; justify-content: center">
<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"></path></svg>
</div>
<div style="display: flex; flex-direction: column; gap: 2px; flex-grow: 1">
<div style="font-size: 15px; font-weight: 600">Zadnji trening · ${vm.lastWorkout.name}</div>
<div style="font-size: 13px; color: var(--text2)">${vm.lastWorkout.meta}</div>
</div>
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color: var(--text2)"><path d="M9 6l6 6-6 6"></path></svg>
</a>` : '';

  const flame = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21c-3.9 0-7-2.8-7-6.6 0-3.1 2.1-5.2 3.6-7 .4 1.9 1.4 3 2.6 3.6C11 7.7 12.4 5 14.6 3c.3 3 4.4 5.6 4.4 11.4 0 3.8-3.1 6.6-7 6.6z"></path></svg>';
  const streakHtml = vm.streak > 1 ? `<span style="display: inline-flex; align-items: center; gap: 4px; color: var(--mood); font-size: 13px; font-weight: 600">${flame}${vm.streak} dni zapored</span>` : '';
  const remindersHtml = vm.reminders.length ? `
<section aria-labelledby="za-vpisati" style="background: var(--card); border-radius: 22px; padding: 14px 16px 6px; display: flex; flex-direction: column; box-shadow: var(--shadow)">
<div style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 4px">
<h2 id="za-vpisati" style="margin: 0; font-size: 15px; font-weight: 600">Za vpisati</h2>
${streakHtml}
</div>
${vm.reminders.map((r, i) => `
<div style="display: flex; align-items: center; gap: 12px; padding: 10px 0; ${i ? 'border-top: 1px solid var(--line);' : ''}">
<span aria-hidden="true" style="width: 10px; height: 10px; border-radius: 5px; flex-shrink: 0; background: ${r.urgent ? 'var(--danger)' : 'var(--accent)'}"></span>
<div style="display: flex; flex-direction: column; gap: 2px; flex-grow: 1; min-width: 0">
<div style="font-size: 15px; font-weight: 600">${r.title}</div>
<div style="font-size: 13px; color: var(--text2)">${r.sub}</div>
</div>
${r.key === 'training' && vm.canStart ? `<button type="button" data-action="startToday" style="height: 36px; padding: 0 14px; border: 0; border-radius: 18px; flex-shrink: 0; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; background: var(--accent); color: var(--onAccent)">Začni</button>` : `<a href="#/${r.route}${r.params ? '?' + new URLSearchParams(r.params) : ''}" style="height: 36px; padding: 0 14px; border-radius: 18px; flex-shrink: 0; display: flex; align-items: center; text-decoration: none; font-size: 14px; font-weight: 600; ${r.urgent ? 'background: var(--accent); color: var(--onAccent);' : 'background: var(--accentSoft); color: var(--accentText);'}">${r.key === 'training' ? 'Izberi' : r.cta}</a>`}
</div>`).join('')}
</section>` : `
<section style="background: var(--card); border-radius: 22px; padding: 14px 16px; display: flex; align-items: center; gap: 12px; box-shadow: var(--shadow)">
<div style="width: 36px; height: 36px; border-radius: 18px; background: var(--fill); color: var(--good); display: flex; align-items: center; justify-content: center; flex-shrink: 0">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>
</div>
<div style="font-size: 15px; font-weight: 600; flex-grow: 1">Vse je vpisano</div>
${streakHtml}
</section>`;

  return `
<main style="padding: 28px 20px 0; display: flex; flex-direction: column; gap: 14px">
<header style="display: flex; align-items: flex-end; justify-content: space-between; padding-bottom: 4px">
<div style="display: flex; flex-direction: column; gap: 4px">
<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">${vm.weekdayLabel}, ${vm.dateLabel}</div>
<h1 style="margin: 0; font-size: 34px; line-height: 1.1; font-weight: 700; letter-spacing: -0.02em">Domov</h1>
</div>
<a href="#/nastavitve" aria-label="Profil in nastavitve" style="width: 44px; height: 44px; border-radius: 22px; background: var(--accentSoft); color: var(--accentText); display: flex; align-items: center; justify-content: center; text-decoration: none; font-size: 16px; font-weight: 700">${vm.initial || '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"></circle><path d="M4.5 20a7.5 7.5 0 0 1 15 0"></path></svg>'}</a>
</header>

${yearCards(store.data, true)}
${breaksHtml(store.data)}
${todayHtml()}

${remindersHtml}

${vm.report ? `
<a href="#/porocilo?kind=${vm.report.kind}&date=${vm.report.startIso}" style="background: var(--accent); color: var(--onAccent); border-radius: 22px; padding: 14px 16px; display: flex; align-items: center; gap: 12px; text-decoration: none; box-shadow: var(--shadow)">
<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink: 0"><path d="M5 20V10M12 20V4M19 20v-7"></path></svg>
<div style="display: flex; flex-direction: column; gap: 2px; flex-grow: 1; min-width: 0">
<div style="font-size: 15px; font-weight: 700">${vm.report.kind === 'month' ? 'Mesečno' : 'Tedensko'} poročilo je pripravljeno</div>
<div style="font-size: 13px; opacity: 0.85">${vm.report.label}</div>
</div>
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink: 0"><path d="M9 6l6 6-6 6"></path></svg>
</a>` : ''}

${(() => {
    const n = nextSession(store.data);
    if (!n) return '';
    return `<a href="#/eksperiment" style="background: var(--card); border-radius: 22px; padding: 14px 16px; display: flex; align-items: center; gap: 12px; text-decoration: none; color: var(--text); box-shadow: var(--shadow)">
<div style="display: flex; flex-direction: column; gap: 3px; flex-grow: 1; min-width: 0">
<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accentText)">Bench eksperiment · teden ${n.week}/${n.weeks}</div>
<div style="font-size: 15px; font-weight: 600">${n.blocked ? 'Ta teden opravljeno' : `Naslednji: ${n.sess.name}`}</div>
<div style="font-size: 13px; color: var(--text2)">${n.prog.name} · ta teden ${n.thisWeek}/2</div>
</div>
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color: var(--text2); flex-shrink: 0"><path d="M9 6l6 6-6 6"></path></svg>
</a>`;
  })()}

${vm.formWarning ? `
<a href="#/forma" style="background: var(--card); border-radius: 22px; padding: 14px 16px; display: flex; gap: 12px; align-items: flex-start; text-decoration: none; color: var(--text); box-shadow: var(--shadow); border-left: 4px solid var(--danger)">
<div style="display: flex; flex-direction: column; gap: 3px; flex-grow: 1; min-width: 0">
<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--danger)">Opozorilo · forma</div>
<div style="font-size: 15px; font-weight: 600">${vm.formWarning.title}</div>
<div style="font-size: 13px; color: var(--text2)">${vm.formWarning.text}${vm.formWarning.more ? ` (+${vm.formWarning.more} več)` : ''}</div>
</div>
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color: var(--text2); flex-shrink: 0; margin-top: 2px"><path d="M9 6l6 6-6 6"></path></svg>
</a>` : ''}

<section style="background: var(--card); border-radius: 22px; padding: 18px; display: flex; align-items: center; gap: 18px; box-shadow: var(--shadow)">
<svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
<circle cx="42" cy="42" r="34" fill="none" style="stroke: var(--fill)" stroke-width="10"></circle>
<circle cx="42" cy="42" r="34" fill="none" style="stroke: var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${vm.dash} ${vm.circumference}" transform="rotate(-90 42 42)"></circle>
</svg>
<div style="display: flex; flex-direction: column; gap: 4px; flex-grow: 1">
<div style="font-size: 13px; font-weight: 600; color: var(--text2)">Tedenski cilj</div>
<div style="font-size: 26px; font-weight: 700; letter-spacing: -0.02em">${vm.done} <span style="font-size: 17px; font-weight: 500; color: var(--text2)">od ${vm.goal} treningov</span></div>
<div style="font-size: 13px; color: var(--text2)">${vm.goalMsg}</div>
</div>
</section>

${nextCardHtml}

<div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 2px 0">
<h2 style="margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -0.01em">Danes</h2>
<a href="#/zdravje" style="font-size: 15px; font-weight: 600; color: var(--accentText); text-decoration: none; padding: 12px 0">Vpiši</a>
</div>

<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
${vm.track.trackWeight !== false ? `<article style="background: var(--card); border-radius: 20px; padding: 16px; display: flex; flex-direction: column; gap: 10px; box-shadow: var(--shadow)">
<div style="display: flex; align-items: center; gap: 6px; color: var(--accentText); font-size: 13px; font-weight: 600">
<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"></rect><path d="M8.5 10.5a3.5 3.5 0 0 1 7 0M12 10.5l1.5-2"></path></svg>
Teža
</div>
<div style="font-size: 26px; font-weight: 700; letter-spacing: -0.02em">${vm.weight}${vm.weight === '—' ? '' : ' <span style="font-size: 15px; font-weight: 500; color: var(--text2)">kg</span>'}</div>
<div style="font-size: 12px; color: var(--text2)">${vm.weightDelta}</div>
</article>` : ''}
${vm.track.trackSleep !== false ? `<article style="background: var(--card); border-radius: 20px; padding: 16px; display: flex; flex-direction: column; gap: 10px; box-shadow: var(--shadow)">
<div style="display: flex; align-items: center; gap: 6px; color: var(--sleep); font-size: 13px; font-weight: 600">
<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"></path></svg>
Spanec
</div>
<div style="font-size: 26px; font-weight: 700; letter-spacing: -0.02em">${vm.sleepH === '—' ? '—' : `${vm.sleepH} <span style="font-size: 15px; font-weight: 500; color: var(--text2)">h</span> ${vm.sleepM} <span style="font-size: 15px; font-weight: 500; color: var(--text2)">min</span>`}</div>
<div style="font-size: 12px; color: var(--text2)">${vm.sleepQuality}</div>
</article>` : ''}
${(vm.track.trackMood !== false || vm.track.trackEnergy !== false) ? `<article style="background: var(--card); border-radius: 20px; padding: 16px; display: flex; flex-direction: column; gap: 10px; box-shadow: var(--shadow)">
<div style="display: flex; align-items: center; gap: 6px; color: var(--mood); font-size: 13px; font-weight: 600">
<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01"></path></svg>
Počutje
</div>
<div style="font-size: 26px; font-weight: 700; letter-spacing: -0.02em">${vm.mood}</div>
<div style="font-size: 12px; color: var(--text2)">${vm.energy}</div>
</article>` : ''}
<article style="background: var(--card); border-radius: 20px; padding: 16px; display: flex; flex-direction: column; gap: 10px; box-shadow: var(--shadow)">
<div style="display: flex; align-items: center; gap: 6px; color: var(--good); font-size: 13px; font-weight: 600">
<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"></path></svg>
Volumen
</div>
<div style="font-size: 26px; font-weight: 700; letter-spacing: -0.02em">${vm.volume} <span style="font-size: 15px; font-weight: 500; color: var(--text2)">kg</span></div>
<div style="font-size: 12px; color: var(--text2)">${vm.volumeMeta}</div>
</article>
</div>

${vm.food ? (() => {
  const { t, g } = vm.food;
  const pct = Math.min(100, Math.round(t.kcal / g.kcal * 100));
  const left = g.kcal - t.kcal;
  return `<a href="#/prehrana" style="background: var(--card); border-radius: 20px; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; text-decoration: none; color: var(--text); box-shadow: var(--shadow)">
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px">
<span style="display: flex; align-items: center; gap: 6px; color: var(--good); font-size: 13px; font-weight: 600"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-1.7 0-3 2.2-3 5s1.3 4 3 4v9"></path></svg>Prehrana</span>
<span style="font-size: 12px; color: ${left < 0 ? 'var(--danger)' : 'var(--text2)'}">${left >= 0 ? `še ${fmtNum(left)} kcal` : `${fmtNum(-left)} kcal nad ciljem`}</span>
</div>
<div style="font-size: 22px; font-weight: 700">${fmtNum(t.kcal)} <span style="font-size: 14px; font-weight: 500; color: var(--text2)">/ ${fmtNum(g.kcal)} kcal</span></div>
<div style="height: 6px; border-radius: 3px; background: var(--fill); overflow: hidden"><div style="width: ${pct}%; height: 6px; border-radius: 3px; background: var(--accent)"></div></div>
<div style="font-size: 12px; color: var(--text2)">Beljakovine ${fmtNum(t.protein)}/${g.protein} g · OH ${fmtNum(t.carbs)}/${g.carbs} g · M ${fmtNum(t.fat)}/${g.fat} g</div>
</a>`;
})() : ''}

${lastWorkoutHtml}
</main>`;
}

const startable = tp => !tp.rest && !!(tp.tpl || tp.parts.some(p => !p.blocked));

// "Danes": what the weekly plan holds for today, ready to start.
function todayHtml() {
  const data = store.data;
  if (!planConfigured(data)) {
    if (!activeLiftPrograms(data).length) return '';
    return `<a href="#/plan" style="background: var(--card); border-radius: 20px; padding: 14px 16px; display: flex; justify-content: space-between; align-items: center; gap: 10px; text-decoration: none; color: var(--text); box-shadow: var(--shadow)"><span style="font-size: 15px; font-weight: 600">Nastavi tedenski plan</span><span style="font-size: 13px; color: var(--text2)">kateri dan kaj treniraš ›</span></a>`;
  }
  const tp = todayPlan(data);
  const esc = t => escapeHtml(t || '');
  // Every exercise of the session with its sets, reps and weight.
  const exRows = exs => exs.map(e => `<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 13px"><span style="font-weight: 600; min-width: 0">${esc(e.name)}</span><span style="color: var(--text2); text-align: right">${esc(e.title)}</span></div>`).join('');
  const move = (slot, label = 'Prestavi') => `<button type="button" data-move="${slot}" style="min-height: 40px; margin: -6px -6px -6px 0; padding: 0 6px; border: 0; background: transparent; color: var(--accentText); font: inherit; font-size: 14px; font-weight: 600; flex-shrink: 0; cursor: pointer">${label}</button>`;
  const part = (p, head, sub, exs) => `<div style="display: flex; flex-direction: column; gap: 3px; border-top: 1px solid var(--line); padding-top: 6px"><span style="display: flex; justify-content: space-between; align-items: center; gap: 10px"><span style="font-size: 14px; font-weight: 600; min-width: 0">${head}</span>${p.blocked || data.activeWorkout ? '' : move(p.lift)}</span>${sub ? `<span style="font-size: 13px; color: var(--text2)">${sub}</span>` : ''}${p.blocked ? `<span style="font-size: 13px; color: var(--mood)">${p.blocked}</span>` : exRows(exs)}</div>`;
  const lines = tp.parts.map(p => {
    if (p.kind === 'bench') {
      const sp = p.blocked ? null : benchSessionPlan(data, p.n.active, p.n.idx);
      return part(p, `Bench · ${esc(p.n.prog.name)}`, `${esc(p.n.sess.name)} · teden ${p.n.week}/${p.n.weeks}`, sp ? [{ name: 'Bench Press', title: sp.title }] : []);
    }
    if (p.kind === 'full') {
      const pr = p.blocked ? null : sessionPrescription(data, p.n.active, p.n.idx);
      return part(p, `${esc(p.n.prog.name)}${p.n.test ? ' · test' : ''}`, `${esc(p.n.sess.name)}${p.n.sess.place ? ` · ${p.n.sess.place}` : ''} · ${p.n.where}`, pr ? pr.exercises : []);
    }
    const pr = p.blocked ? null : liftPrescription(data, p.n.entry, p.n.idx);
    return part(p, `${LIFTS[p.lift].label} · ${p.n.prog.short}${p.n.test ? ' · test' : ''}`, p.n.where, pr ? pr.exercises : []);
  }).join('');
  // Programs with nothing left for today: when their next session is.
  const next = data.activeWorkout ? '' : runningPrograms(data).filter(r => !tp.parts.some(p => p.lift === r.lift && !p.blocked)).map(r => {
    const s = comingSessions(data, r.lift)[0];
    return `<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; border-top: 1px solid var(--line); padding-top: 6px"><span style="display: flex; flex-direction: column; gap: 3px; min-width: 0"><span style="font-size: 14px; font-weight: 600">Naslednji: ${s ? dayStr(s.iso) : 'brez dneva v planu'}</span><span style="font-size: 13px; color: var(--text2)">${esc(r.name)} · ${esc(sessionWhere(r, s ? s.idx : r.idx))}</span></span>${move(r.lift, s ? 'Prestavi' : 'Izberi dan')}</div>`;
  }).join('');
  const can = startable(tp);
  const doneToday = data.workouts.some(w => w.dateISO === isoDate(new Date()));
  const btn = doneToday && !data.activeWorkout
    ? `<a href="#/koledar" style="font-size: 14px; font-weight: 600; color: var(--good); text-decoration: none">Današnji trening je opravljen ✓</a>`
    : data.activeWorkout
    ? `<a href="#/nov" style="height: 44px; border-radius: 12px; background: var(--accent); color: var(--onAccent); display: flex; align-items: center; justify-content: center; text-decoration: none; font-size: 15px; font-weight: 600">Nadaljuj trening</a>`
    : can ? `<button type="button" data-action="startToday" style="height: 44px; border: 0; border-radius: 12px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Začni današnji trening</button>` : '';
  return `<section style="background: var(--card); border-radius: 22px; padding: 14px 16px; display: flex; flex-direction: column; gap: 8px; box-shadow: var(--shadow)">
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px"><span style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accentText)">Danes · ${tp.dayName}</span><a href="#/plan" style="min-height: 40px; margin: -10px 0; padding-left: 16px; display: inline-flex; align-items: center; font-size: 13px; font-weight: 600; color: var(--accentText); text-decoration: none">Plan ›</a></div>
<div style="font-size: 18px; font-weight: 700">${tp.tpl ? esc(tp.tpl.name) : tp.parts.length === 1 && tp.parts[0].kind === 'full' ? esc(tp.parts[0].n.sess.name) : tp.parts.length ? 'Program' : 'Počitek'}</div>
${tp.tpl ? `<div style="font-size: 13px; color: var(--text2)">${esc(tp.tpl.exercises.map(e => e.name).join(', '))}</div>` : ''}
${lines}
${btn}
${next}
</section>`;
}

export function mount(root, ctx) {
  function render() {
    const vm = computeViewModel();
    root.innerHTML = template(vm);
    wireTools(root);
    wireYearCards(root);
    root.querySelectorAll('[data-action="startToday"]').forEach(b => b.addEventListener('click', async () => {
      const data = store.data;
      if (data.activeWorkout) { ctx.navigate('nov'); return; }
      const full = todayPlan(data).parts.find(p => p.kind === 'full' && !p.blocked);
      if (full && !(await mayStart(full.n.idx))) return;
      data.activeWorkout = buildTodayWorkout(data, new Date(), uid);
      store.save();
      ctx.navigate('nov');
    }));
    root.querySelectorAll('[data-move]').forEach(b => b.addEventListener('click', () => openMove(b.dataset.move)));
    root.querySelector('[data-action="startNext"]')?.addEventListener('click', (e) => {
      e.preventDefault();
      const data = store.data;
      if (data.activeWorkout) { ctx.navigate('nov'); return; }
      const tpl = nextTemplate(data);
      ctx.navigate('nov', tpl ? { template: tpl.id } : undefined);
    });
  }
  render();
  return store.subscribe(render);
}
