// The first screen of a new install (and after deleting everything): what to
// follow and what may remind you. Everything that rings, locks or needs a
// permission is off here, and stays off unless it is turned on.
import { store, needsIntro } from '../state.js';
import { morningTime } from '../reminders.js';
import { switchRow } from '../components/switchRow.js';
import { BACKUP_INPUT, wireBackupInput } from '../components/restoreFile.js';
import { escapeHtml } from '../util.js';

const H2 = 'margin: 18px 16px 0; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)';
const CARD = 'background: var(--card); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow)';
const ROW = 'min-height: 60px; padding: 8px 16px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px';
const STEP = 'width: 48px; height: 44px; border: 0; border-radius: 10px; background: var(--fill); color: var(--text); font: inherit; font-size: 18px; cursor: pointer';

function template(c) {
  const wellness = c.weight || c.sleep || c.mood;
  const any = (wellness && c.morning) || c.training || c.reports;
  return `
<main style="padding: 28px 20px 110px; display: flex; flex-direction: column; gap: 8px; font-size: 16px">
<h1 style="margin: 0; font-size: 34px; line-height: 1.1; font-weight: 700; letter-spacing: -0.02em">Za začetek</h1>
<p style="margin: 0 0 8px; font-size: 15px; line-height: 1.45; color: var(--text2)">Vse izbire lahko pozneje spremeniš v Nastavitvah. Računa ne potrebuješ, podatki se shranjujejo v telefon.</p>

<section style="${CARD}; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 16px; font-weight: 600">Že imaš podatke?</span><span style="font-size: 13px; color: var(--text2)">Iz varnostne kopije te aplikacije (.json) prideš nazaj do treningov, slik in nastavitev.</span></div>
<button type="button" data-action="restoreBackup" style="height: 44px; border: 0; border-radius: 12px; background: var(--fill); color: var(--text); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Obnovi iz kopije</button>
</section>

<h2 style="${H2}">O tebi</h2>
<section style="${CARD}">
<label style="${ROW}"><span style="font-size: 16px">Ime</span>
<input type="text" data-name maxlength="40" autocomplete="off" placeholder="neobvezno" value="${escapeHtml(c.name)}" style="flex: 1 1 140px; min-width: 0; max-width: 220px; height: 44px; box-sizing: border-box; border: 0; border-radius: 12px; padding: 0 12px; background: var(--fill); color: var(--text); font: inherit; font-size: 16px"></label>
<div style="${ROW}; border-top: 1px solid var(--line)"><span style="font-size: 16px">Treningov na teden</span>
<div style="display: flex; align-items: center; gap: 4px">
<button type="button" aria-label="Manj" data-goal="-1" style="${STEP}">−</button>
<span data-goal-value style="width: 32px; text-align: center; font-size: 17px; font-weight: 600">${c.goal}</span>
<button type="button" aria-label="Več" data-goal="1" style="${STEP}">+</button>
</div></div>
</section>

<h2 style="${H2}">Kaj želiš spremljati poleg treningov</h2>
<section style="${CARD}">
${switchRow('Teža', 'Dnevni vpis', c.weight, 'weight', true)}
${switchRow('Spanec', 'Čas spanja in kakovost', c.sleep, 'sleep')}
${switchRow('Počutje, energija in stres', 'Dnevni vpis, tri lestvice', c.mood, 'mood')}
${switchRow('Prehrana', 'Kalorije in beljakovine', c.food, 'food')}
</section>

<h2 style="${H2}">Opomniki</h2>
<section style="${CARD}">
${wellness ? switchRow('Jutranji vpis', 'Obvestilo, ki se ponavlja do vpisa', c.morning, 'morning', true) : ''}
${wellness && c.morning ? `<label style="${ROW}; border-top: 1px solid var(--line)"><span style="font-size: 16px">Ura vpisa</span>
<input type="time" data-time value="${escapeHtml(c.time)}" style="height: 44px; box-sizing: border-box; border: 0; border-radius: 12px; padding: 0 12px; background: var(--fill); color: var(--text); font: inherit; font-size: 16px"></label>
${switchRow('Glasen alarm', 'Zvoni na 5–30 minut in ga ne moreš odriniti, dokler ne vpišeš', c.alarm, 'alarm')}
${switchRow('Zakleni aplikacijo do vpisa', 'Zjutraj najprej vpis, potem vse drugo', c.lock, 'lock')}` : ''}
${switchRow('Trening', 'Ob 18:00, ko zaostajaš za tedenskim ciljem', c.training, 'training', !wellness)}
${switchRow('Tedensko in mesečno poročilo', 'Obvestilo ob 19:00 in kartica na Domov', c.reports, 'reports')}
</section>
<p data-permission style="margin: 0 16px; font-size: 13px; line-height: 1.4; color: var(--text2)">${any ? 'Ko tapneš Začni, te telefon lahko vpraša, ali aplikacija sme pošiljati obvestila.' : 'Vsi opomniki so izklopljeni. Aplikacija ne bo zvonila in ne bo prosila za dovoljenje za obvestila.'}</p>
${BACKUP_INPUT}
</main>
<div style="position: fixed; left: 0; right: 0; bottom: 0; z-index: 20; background: var(--bg); border-top: 1px solid var(--line); padding: 12px 20px calc(env(safe-area-inset-bottom, 0px) + 12px)">
<button type="button" data-action="start" style="display: block; width: 100%; max-width: 520px; margin: 0 auto; height: 52px; border: 0; border-radius: 14px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 17px; font-weight: 600; cursor: pointer">Začni</button>
</div>`;
}

// Writes the answers into the settings and ends the intro.
export function applyIntro(data, c) {
  const morning = c.morning && (c.weight || c.sleep || c.mood);
  Object.assign(data.settings, { userName: String(c.name || '').trim().slice(0, 40), goalPerWeek: c.goal });
  if (/^\d\d:\d\d$/.test(c.time)) data.settings.morningTime = c.time;
  Object.assign(data.settings.toggles, {
    trackWeight: c.weight, trackSleep: c.sleep, trackMood: c.mood, trackEnergy: c.mood, trackStress: c.mood, nutrition: c.food,
    remindMorning: morning, morningAlarm: morning && c.alarm, morningGate: morning && c.lock,
    remindTraining: c.training, reportWeekly: c.reports, reportMonthly: c.reports
  });
  delete data.meta.intro;
}

export function mount(root, ctx) {
  const s = store.data.settings, t = s.toggles, at = morningTime(s);
  const c = {
    name: s.userName, goal: s.goalPerWeek, time: `${String(at.h).padStart(2, '0')}:${String(at.m).padStart(2, '0')}`,
    weight: t.trackWeight, sleep: t.trackSleep, mood: t.trackMood, food: t.nutrition,
    morning: false, alarm: false, lock: false, training: false, reports: false
  };
  function draw(focus) {
    root.innerHTML = template(c);
    root.querySelector('[data-name]').addEventListener('input', e => { c.name = e.target.value; });
    root.querySelector('[data-time]')?.addEventListener('input', e => { c.time = e.target.value; });
    root.querySelectorAll('[data-goal]').forEach(b => b.addEventListener('click', () => {
      c.goal = Math.min(7, Math.max(1, c.goal + Number(b.dataset.goal)));
      root.querySelector('[data-goal-value]').textContent = c.goal;
    }));
    root.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => { c[b.dataset.toggle] = !c[b.dataset.toggle]; draw(b.dataset.toggle); }));
    wireBackupInput(root);
    root.querySelector('[data-action="start"]').addEventListener('click', () => { applyIntro(store.data, c); store.save(); });
    if (focus) root.querySelector(`[data-toggle="${focus}"]`).focus({ preventScroll: true });
  }
  draw();
  // Answered, or replaced by a backup: on to the app.
  return store.subscribe(data => { if (!needsIntro(data)) ctx.refresh(); });
}
