import { store, isPristine } from '../state.js';
import { readBackup } from '../importData.js';
import { goalsOf, suggestGoals, ownProducts } from '../nutrition.js';
import { openOwnProducts } from '../components/foodSheets.js';
import { APP_VERSION, checkForUpdate, openDownload } from '../updates.js';
import { photoList, removeAllPhotoFiles, countMissing } from '../photos.js';
import { restoreBackup, undoRestore, undoInfo, forgetAllUndo, aboutData } from '../restore.js';
import { toCsv, exportBackup, exportFile, autoBackupDue } from '../backup.js';
import { ask, toast } from '../components/dialog.js';
import { ALL_PLATES, DEFAULT_PLATES } from '../components/plates.js';
import { STEPS, setLoadStep } from '../programAdmin.js';
import { gateUntil } from '../reminders.js';
import { ACCENTS, isDark } from '../theme.js';
import { fmtKg } from '../programs.js';
import { escapeHtml, toNum, plural } from '../util.js';

// options: labels, or [value, label] pairs
function segButtons(options, current, onKey) {
  return options.map(o => {
    const [value, label] = Array.isArray(o) ? o : [o, o];
    const on = value === current;
    return `<button type="button" role="radio" aria-checked="${on}" data-seg="${onKey}" data-v="${value}" style="height: 36px; min-width: 44px; padding: 0 10px; border: 0; border-radius: 7px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; ${on ? 'background: var(--card); color: var(--text); box-shadow: 0 1px 3px rgba(0,0,0,0.12);' : 'background: transparent; color: var(--text2);'}">${label}</button>`;
  }).join('');
}

function switchRow(label, sub, on, action, first) {
  const track = `width: 51px; height: 31px; flex-shrink: 0; border: 0; border-radius: 16px; padding: 2px; cursor: pointer; display: flex; transition: background 0.2s; background: ${on ? 'var(--accent)' : 'var(--fill)'}; justify-content: ${on ? 'flex-end' : 'flex-start'};`;
  const knob = 'width: 27px; height: 27px; border-radius: 14px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(0,0,0,0.25);';
  return `
<div style="min-height: 60px; padding: 8px 16px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 12px; ${first ? '' : 'border-top: 1px solid var(--line);'}">
<div style="display: flex; flex-direction: column; gap: 2px">
<span style="font-size: 16px">${label}</span>
${sub ? `<span style="font-size: 12px; color: var(--text2)">${sub}</span>` : ''}
</div>
<button type="button" aria-label="${label}" aria-pressed="${on}" data-toggle="${action}" style="${track}"><span style="${knob}"></span></button>
</div>`;
}

function restLabel(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return s ? `${m}:${String(s).padStart(2, '0')} min` : `${m} min`;
}

function template() {
  const s = store.data.settings;
  const pick = s.themePick === 'Temna' || s.themePick === 'Svetla' ? s.themePick : 'Sistem';
  const goalWeightDisplay = s.goalWeightKg ? `${fmtKg(s.goalWeightKg)} kg` : 'ni nastavljena';
  const lock = gateUntil(s), lockText = `${Math.floor(lock)}:${String(Math.round(lock % 1 * 60)).padStart(2, '0')}`;
  const meta = store.data.meta || {};
  const autoText = s.toggles.autoBackup === false ? 'Izklopljena'
    : meta.autoBackupError ? `<span style="color: var(--danger)">Zadnja ni uspela: ${escapeHtml(meta.autoBackupError)}</span>`
      : s.lastAutoBackupAt ? `Vsak teden, brez slik. Zadnja ${new Date(s.lastAutoBackupAt).toLocaleDateString('sl-SI')} · ${escapeHtml(meta.autoBackupPlace || '')}`
        : `Vsak teden v mapo Dokumenti/Gym aplikacija, brez slik${autoBackupDue(store.data) ? '. Prva ob naslednjem zagonu' : ''}`;

  const swatches = ACCENTS.map(a => {
    const label = a.name, key = a.key, hex = a[isDark(s) ? 'dark' : 'light'].accent;
    const on = key.toLowerCase() === s.accent.toLowerCase();
    return `<button type="button" role="radio" aria-checked="${on}" aria-label="${label}" data-accent="${key}" style="width: 30px; height: 30px; border-radius: 15px; border: 0; cursor: pointer; background: ${hex};${on ? ' box-shadow: 0 0 0 2px var(--card), 0 0 0 4px ' + hex + ';' : ''}"></button>`;
  }).join('');

  const t = s.toggles, undoable = undoInfo();

  return `
<main style="padding: 28px 20px 0; display: flex; flex-direction: column; gap: 8px; font-size: 16px">
<h1 style="margin: 0 0 12px; font-size: 34px; line-height: 1.1; font-weight: 700; letter-spacing: -0.02em">Nastavitve</h1>

<a href="#" data-action="editProfile" style="background: var(--card); border-radius: 20px; padding: 14px 16px; display: flex; align-items: center; gap: 14px; text-decoration: none; color: var(--text); box-shadow: var(--shadow)">
<div style="width: 52px; height: 52px; border-radius: 26px; background: var(--accent); color: var(--onAccent); display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700">${escapeHtml((s.userName || '').trim().slice(0, 1).toUpperCase()) || '+'}</div>
<div style="display: flex; flex-direction: column; gap: 2px; flex-grow: 1">
<div style="font-size: 17px; font-weight: 600">${escapeHtml(s.userName) || 'Dodaj svoje ime'}</div>
<div style="font-size: 13px; color: var(--text2)">Ime vidiš samo ti</div>
</div>
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color: var(--text2)"><path d="M9 6l6 6-6 6"></path></svg>
</a>

<h2 style="margin: 18px 16px 0; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">Cilji</h2>
<section style="background: var(--card); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow)">
<button type="button" data-action="editGoalWeight" style="width: 100%; min-height: 52px; border: 0; background: transparent; padding: 0 16px; display: flex; align-items: center; justify-content: space-between; font: inherit; color: var(--text); cursor: pointer">
<span style="font-size: 16px">Ciljna teža</span>
<span style="display: flex; align-items: center; gap: 6px; font-size: 15px; color: var(--text2)">${goalWeightDisplay}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></span>
</button>
<div style="min-height: 52px; border-top: 1px solid var(--line); padding: 6px 16px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px">
<span style="font-size: 16px">Treningov na teden</span>
<div style="display: flex; align-items: center; gap: 4px">
<button type="button" aria-label="Manj" data-action="goalDown" style="width: 36px; height: 32px; border: 0; border-radius: 8px; background: var(--fill); color: var(--text); font: inherit; font-size: 18px; cursor: pointer">−</button>
<span style="width: 28px; text-align: center; font-size: 16px; font-weight: 600">${Number(s.goalPerWeek)}</span>
<button type="button" aria-label="Več" data-action="goalUp" style="width: 36px; height: 32px; border: 0; border-radius: 8px; background: var(--fill); color: var(--text); font: inherit; font-size: 18px; cursor: pointer">+</button>
</div>
</div>
</section>

<h2 style="margin: 18px 16px 0; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">Videz</h2>
<section style="background: var(--card); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow)">
<div style="min-height: 52px; padding: 6px 16px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px">
<span style="font-size: 16px">Tema</span>
<div role="radiogroup" aria-label="Tema" style="display: flex; gap: 2px; padding: 2px; border-radius: 9px; background: var(--fill)">${segButtons(['Svetla', 'Temna', 'Sistem'], pick, 'themePick')}</div>
</div>
<div style="min-height: 52px; border-top: 1px solid var(--line); padding: 6px 16px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px">
<span style="font-size: 16px">Barva poudarka</span>
<div role="radiogroup" aria-label="Barva poudarka" style="display: flex; gap: 14px; padding: 0 4px">${swatches}</div>
</div>
<div style="min-height: 52px; border-top: 1px solid var(--line); padding: 6px 16px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px">
<span style="font-size: 16px">Velikost</span>
<div role="radiogroup" aria-label="Velikost besedila in gumbov" style="display: flex; gap: 2px; padding: 2px; border-radius: 9px; background: var(--fill)">${segButtons([['S', 'Manjša'], ['M', 'Običajna'], ['L', 'Večja']], s.textSize, 'textSize')}</div>
</div>
</section>

<h2 style="margin: 18px 16px 0; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">Trening</h2>
<section style="background: var(--card); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow)">
<button type="button" data-action="editRest" style="width: 100%; min-height: 52px; border: 0; background: transparent; padding: 0 16px; display: flex; align-items: center; justify-content: space-between; font: inherit; color: var(--text); cursor: pointer">
<span style="font-size: 16px">Privzeti počitek</span>
<span style="display: flex; align-items: center; gap: 6px; font-size: 15px; color: var(--text2)">${restLabel(s.defaultRestSec)}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></span>
</button>
${switchRow('Zvok ob koncu počitka', 'Tudi ko je zaslon ugasnjen', t.sound !== false, 'sound', false)}
${switchRow('Vibriranje', 'Ob koncu počitka', t.vibe !== false, 'vibe', false)}
${switchRow('Zaslon ostane prižgan', 'Med treningom', t.keepAwake !== false, 'keepAwake', false)}
${switchRow('Prejšnje vrednosti', 'Ob vsaki seriji teža in ponovitve od zadnjič', t.prevValues !== false, 'prevValues', false)}
${switchRow('Vpis RPE', 'Po vsaki seriji, neobvezno', t.rpe !== false, 'rpe', false)}
</section>

<h2 style="margin: 18px 16px 0; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">Palica in plošče</h2>
<section style="background: var(--card); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow)">
<div style="min-height: 60px; padding: 8px 16px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap">
<div style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 16px">Korak teže</span><span style="font-size: 12px; color: var(--text2)">Na koliko programi zaokrožijo</span></div>
<div role="radiogroup" aria-label="Korak teže" style="display: flex; gap: 2px; padding: 2px; border-radius: 9px; background: var(--fill)">${segButtons(STEPS.map(x => [String(x), `${fmtKg(x)} kg`]), String(s.loadStep || 2.5), 'loadStep')}</div>
</div>
<div style="min-height: 52px; border-top: 1px solid var(--line); padding: 8px 16px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap">
<span style="font-size: 16px">Teža palice</span>
<div role="radiogroup" aria-label="Teža palice" style="display: flex; gap: 2px; padding: 2px; border-radius: 9px; background: var(--fill)">${segButtons([...new Set([10, 15, 20, 25, s.barKg || 20])].sort((a, b) => a - b).map(x => [String(x), `${fmtKg(x)}`]), String(s.barKg || 20), 'barKg')}</div>
</div>
<div style="border-top: 1px solid var(--line); padding: 12px 16px; display: flex; flex-direction: column; gap: 10px">
<div style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 16px">Plošče, ki jih imaš</span><span style="font-size: 12px; color: var(--text2)">Za izračun, kaj naložiti na palico (kg)</span></div>
<div style="display: flex; flex-wrap: wrap; gap: 8px">${ALL_PLATES.map(x => { const on = (s.plates && s.plates.length ? s.plates : DEFAULT_PLATES).includes(x); return `<button type="button" data-plate="${x}" aria-pressed="${on}" style="min-width: 52px; height: 40px; border: 0; border-radius: 12px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; ${on ? 'background: var(--accent); color: var(--onAccent);' : 'background: var(--fill); color: var(--text2);'}">${fmtKg(x)}</button>`; }).join('')}</div>
</div>
</section>

<h2 style="margin: 18px 16px 0; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">Merjeni parametri</h2>
<section style="background: var(--card); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow)">
${switchRow('Teža', 'Dnevni vpis · kg', t.trackWeight, 'trackWeight', true)}
${switchRow('Spanec', 'Čas spanja in kakovost', t.trackSleep, 'trackSleep', false)}
${switchRow('Počutje', 'Lestvica 1–5', t.trackMood, 'trackMood', false)}
${switchRow('Energija', 'Lestvica 1–10', t.trackEnergy, 'trackEnergy', false)}
${switchRow('Stres', 'Lestvica 1–10', t.trackStress, 'trackStress', false)}
${switchRow('Obseg pasu', 'Tedenski vpis · cm', t.trackWaist, 'trackWaist', false)}
</section>

<h2 style="margin: 18px 16px 0; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">Prehrana</h2>
<section style="background: var(--card); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow)">
${switchRow('Beleženje prehrane', 'Kalorije, makrohranila, skeniranje izdelkov', t.nutrition, 'nutrition', true)}
${t.nutrition ? (() => {
    const g = goalsOf(store.data);
    const row = (key, label, value) => `<button type="button" data-ngoal="${key}" style="width: 100%; min-height: 52px; border: 0; border-top: 1px solid var(--line); background: transparent; padding: 0 16px; display: flex; align-items: center; justify-content: space-between; font: inherit; color: var(--text); cursor: pointer">
<span style="font-size: 16px">${label}</span>
<span style="display: flex; align-items: center; gap: 6px; font-size: 15px; color: var(--text2)">${value}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></span>
</button>`;
    return row('kcal', 'Cilj kalorij', `${g.kcal} kcal`) + row('protein', 'Beljakovine', `${g.protein} g`) + row('carbs', 'Ogljikovi hidrati', `${g.carbs} g`) + row('fat', 'Maščobe', `${g.fat} g`) +
      `<button type="button" data-action="suggestGoals" style="width: 100%; min-height: 52px; border: 0; border-top: 1px solid var(--line); background: transparent; padding: 0 16px; font: inherit; font-size: 16px; font-weight: 600; color: var(--accentText); text-align: left; cursor: pointer">Predlagaj cilje glede na težo</button>
<button type="button" data-action="ownProducts" style="width: 100%; min-height: 52px; border: 0; border-top: 1px solid var(--line); background: transparent; padding: 0 16px; display: flex; align-items: center; justify-content: space-between; font: inherit; color: var(--text); cursor: pointer"><span style="font-size: 16px">Moji izdelki</span><span style="font-size: 15px; color: var(--text2)">${ownProducts(store.data).length}</span></button>`;
  })() : ''}
</section>

<h2 style="margin: 18px 16px 0; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">Opomniki</h2>
<section style="background: var(--card); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow)">
<button type="button" data-action="editMorning" style="width: 100%; min-height: 52px; border: 0; background: transparent; padding: 0 16px; display: flex; align-items: center; justify-content: space-between; font: inherit; color: var(--text); cursor: pointer">
<span style="font-size: 16px">Ura jutranjega vpisa</span>
<span style="display: flex; align-items: center; gap: 6px; font-size: 15px; color: var(--text2)">${escapeHtml(s.morningTime || '07:30')}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></span>
</button>
${switchRow('Jutranji vpis', 'Obvestilo vsako jutro, ponavlja se do vpisa', t.remindMorning, 'remindMorning', false)}
${switchRow('Jutranji alarm', 'Zvok, ki se ponavlja na 5–30 min in ga ne moreš odriniti, dokler ne vpišeš', t.morningAlarm, 'morningAlarm', false)}
${switchRow('Zakleni aplikacijo do vpisa', `Zjutraj do ${lockText} brez vpisa ne moreš naprej, potem te čaka na Domov`, t.morningGate, 'morningGate', false)}
${switchRow('Gumb »Danes ne morem«', 'Preskok vpisa z razlogom, npr. ko nimaš tehtnice', t.morningSkip, 'morningSkip', false)}
${switchRow('Trening', 'Ob ' + '18:00' + ', ko zaostajaš za tedenskim ciljem', t.remindTraining, 'remindTraining', false)}
${switchRow('Tedensko poročilo', 'Nedelja ob ' + '19:00', t.reportWeekly, 'reportWeekly', false)}
${switchRow('Mesečno poročilo', 'Zadnji dan v mesecu ob ' + '19:00', t.reportMonthly, 'reportMonthly', false)}
<button type="button" data-action="editPlateau" style="width: 100%; min-height: 52px; border: 0; border-top: 1px solid var(--line); background: transparent; padding: 0 16px; display: flex; align-items: center; justify-content: space-between; font: inherit; color: var(--text); cursor: pointer">
<span style="font-size: 16px">Plato po</span>
<span style="display: flex; align-items: center; gap: 6px; font-size: 15px; color: var(--text2)">${s.plateauWeeks || 4} tednih brez napredka<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></span>
</button>
</section>

<h2 style="margin: 18px 16px 0; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">Podatki in varnostna kopija</h2>
<section style="background: var(--card); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow)">
<div style="padding: 14px 16px; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; align-items: center; gap: 12px">
<div style="width: 40px; height: 40px; border-radius: 12px; background: var(--accentSoft); color: var(--accentText); display: flex; align-items: center; justify-content: center; flex-shrink: 0">
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14"></path></svg>
</div>
<div style="display: flex; flex-direction: column; gap: 2px">
<span style="font-size: 16px; font-weight: 600">Izvozi podatke</span>
<span style="font-size: 12px; color: var(--text2)">Treningi, meritve in počutje</span>
</div>
</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
<button type="button" data-action="exportCsv" style="height: 40px; border: 0; border-radius: 12px; background: var(--fill); color: var(--text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">Tabela (CSV)</button>
<button type="button" data-action="exportJson" style="height: 40px; border: 0; border-radius: 12px; background: var(--fill); color: var(--text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">Vsi podatki (JSON)</button>
</div>
</div>
<div style="padding: 14px 16px; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; align-items: center; gap: 12px">
<div style="width: 40px; height: 40px; border-radius: 12px; background: var(--accentSoft); color: var(--accentText); display: flex; align-items: center; justify-content: center; flex-shrink: 0">
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.8 3.8 0 0 1 17.5 18z"></path><path d="M12 11v5M9.8 13.2 12 11l2.2 2.2"></path></svg>
</div>
<div style="display: flex; flex-direction: column; gap: 2px; flex-grow: 1">
<span style="font-size: 16px; font-weight: 600">Varnostna kopija</span>
<span style="font-size: 12px; color: var(--text2)">Vse podatke${photoList(store.data).length ? ' in slike' : ''} shraniš, kamor hočeš, npr. v Drive. ${s.lastBackupAt ? 'Zadnja: ' + new Date(s.lastBackupAt).toLocaleString('sl-SI') : 'Še nobene.'}</span>
</div>
</div>
<button type="button" data-action="backupNow" style="height: 44px; border: 0; border-radius: 12px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Ustvari kopijo zdaj</button>
</div>
${switchRow('Samodejna kopija', autoText, t.autoBackup !== false, 'autoBackup', false)}
<button type="button" data-action="restoreBackup" style="width: 100%; min-height: 52px; border: 0; border-top: 1px solid var(--line); background: transparent; padding: 0 16px; display: flex; align-items: center; justify-content: space-between; font: inherit; color: var(--text); cursor: pointer">
<span style="display: flex; flex-direction: column; gap: 2px; text-align: left"><span style="font-size: 16px">Obnovi iz kopije</span><span style="font-size: 12px; color: var(--text2)">Datoteka .json iz te aplikacije</span></span>
<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color: var(--text2)"><path d="M9 6l6 6-6 6"></path></svg>
</button>
${undoable ? `<button type="button" data-action="undoRestore" style="width: 100%; min-height: 52px; border: 0; border-top: 1px solid var(--line); background: transparent; padding: 8px 16px; display: flex; flex-direction: column; justify-content: center; gap: 2px; text-align: left; font: inherit; color: var(--text); cursor: pointer">
<span style="font-size: 16px">Razveljavi obnovitev</span><span style="font-size: 12px; color: var(--text2)">${new Date(undoable.at).toLocaleString('sl-SI')} · prej ${escapeHtml(undoable.about)}</span>
</button>` : ''}
</section>

<section style="margin-top: 16px; background: var(--card); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow)">
<button type="button" data-action="deleteAll" style="width: 100%; min-height: 52px; border: 0; background: transparent; padding: 0 16px; font: inherit; font-size: 16px; font-weight: 600; color: var(--danger); cursor: pointer">Izbriši vse podatke</button>
</section>

<section style="margin-top: 16px; background: var(--card); border-radius: 18px; overflow: hidden; box-shadow: var(--shadow)">
<div style="padding: 14px 16px; display: flex; align-items: center; gap: 12px">
<div style="display: flex; flex-direction: column; gap: 2px; flex-grow: 1; min-width: 0">
<span style="font-size: 16px; font-weight: 600">Posodobitve</span>
<span id="update-status" style="font-size: 12px; color: var(--text2)">Različica ${APP_VERSION}</span>
</div>
<button type="button" data-action="checkUpdate" style="height: 40px; padding: 0 14px; border: 0; border-radius: 12px; background: var(--accentSoft); color: var(--accentText); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; flex-shrink: 0">Preveri</button>
</div>
</section>
<input type="file" id="import-file-input" accept="application/json,.json,text/plain" style="display:none">
</main>`;
}

export function mount(root, ctx) {
  function render() {
    root.innerHTML = template();
    wire();
  }

  // A backup file replaces everything: the question says what goes, and the
  // current data can be brought back.
  async function restore(text) {
    const { data, files, lost, error } = readBackup(text);
    if (error) { alert(error); return; }
    const noPhoto = await countMissing(data, files), empty = isPristine(store.data);
    const bad = (lost ? `<br><br><span style="color: var(--danger)">Poškodovano, bo izpuščeno: ${escapeHtml(lost)}.</span>` : '')
      + (noPhoto ? `<br><br>${noPhoto === data.photos.length ? 'Slik ni v tej kopiji, ohranijo se le njihovi datumi.' : `Brez slikovne datoteke: ${plural(noPhoto, ['slika', 'sliki', 'slike', 'slik'])}.`} Slike so le v kopiji, ki jo narediš z »Ustvari kopijo zdaj«.` : '');
    if (!empty || bad) {
      const yes = await ask({
        title: empty ? 'Obnovim iz kopije?' : 'Zamenjam vse podatke s kopijo?',
        text: `V kopiji: ${escapeHtml(aboutData(data))}.${bad}${empty ? '' : `<br><br>Zdaj v aplikaciji: ${escapeHtml(aboutData(store.data))}. Ti podatki bodo zamenjani, zamenjavo pa lahko 30 dni razveljaviš v Nastavitvah.`}`,
        buttons: [{ key: 'yes', label: 'Obnovi iz kopije', kind: 'primary' }, { key: 'no', label: 'Prekliči', kind: 'quiet' }]
      });
      if (yes !== 'yes') return;
    }
    let r;
    try {
      try { r = await restoreBackup(data, files); } catch (e) {
        if (e.code !== 'undo') throw e;
        const go = await ask({
          title: 'Zamenjave ne bo mogoče razveljaviti',
          text: `Trenutnih podatkov ni bilo mogoče shraniti na stran (${escapeHtml(e.message)}). Najprej raje ustvari varnostno kopijo.`,
          buttons: [{ key: 'no', label: 'Prekliči', kind: 'primary' }, { key: 'yes', label: 'Vseeno obnovi', kind: 'plain' }]
        });
        if (go !== 'yes') return;
        r = await restoreBackup(data, files, { force: true });
      }
    } catch (e) {
      alert('Obnovitev ni uspela: ' + ((e && e.message) || e));
      return;
    }
    if (r.photoError) alert(`Podatki so obnovljeni, vseh slik pa ni bilo mogoče shraniti: ${r.photoError}`);
    toast(`Obnovljeno: ${aboutData(store.data)}.`, r.undo ? { action: 'Razveljavi', onAction: undo, ms: 10000 } : {});
  }

  async function undo() {
    const u = undoInfo();
    if (!u) return;
    const yes = await ask({
      title: 'Razveljavim obnovitev?',
      text: `Vrnejo se podatki od prej: ${escapeHtml(u.about)}.<br><br>Zdaj v aplikaciji: ${escapeHtml(aboutData(store.data))}. Ti podatki se izbrišejo, tudi vpisi po obnovitvi.`,
      buttons: [{ key: 'yes', label: 'Vrni prejšnje podatke', kind: 'primary' }, { key: 'no', label: 'Prekliči', kind: 'quiet' }]
    });
    if (yes !== 'yes') return;
    try { await undoRestore(); } catch (e) { alert('Prejšnjih podatkov ni bilo mogoče vrniti: ' + ((e && e.message) || e)); return; }
    toast(`Vrnjeno: ${aboutData(store.data)}.`);
  }

  function setSetting(patch) {
    Object.assign(store.data.settings, patch);
    store.save();
  }

  function wire() {
    root.querySelectorAll('[data-seg]').forEach(btn => btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-seg'), v = btn.getAttribute('data-v');
      if (key === 'loadStep') {
        setLoadStep(store.data, Number(v)); // running programs switch from the next session on
        store.save();
        toast(`Programi zaokrožijo na ${fmtKg(Number(v))} kg od naslednjega treninga.`);
        return;
      }
      setSetting({ [key]: key === 'barKg' ? Number(v) : v });
    }));
    root.querySelectorAll('[data-plate]').forEach(btn => btn.addEventListener('click', () => {
      const x = Number(btn.dataset.plate), cur = store.data.settings.plates && store.data.settings.plates.length ? store.data.settings.plates : DEFAULT_PLATES;
      const next = cur.includes(x) ? cur.filter(p => p !== x) : [...cur, x].sort((a, b) => b - a);
      if (next.length) setSetting({ plates: next });
    }));
    root.querySelectorAll('[data-accent]').forEach(btn => btn.addEventListener('click', () => {
      setSetting({ accent: btn.getAttribute('data-accent') });
    }));
    root.querySelectorAll('[data-toggle]').forEach(btn => btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-toggle');
      const t = { ...store.data.settings.toggles };
      t[key] = btn.getAttribute('aria-pressed') !== 'true';
      setSetting({ toggles: t });
    }));
    root.querySelector('[data-action="editProfile"]').addEventListener('click', (e) => {
      e.preventDefault();
      const name = prompt('Tvoje ime:', store.data.settings.userName || '');
      if (name != null) setSetting({ userName: name.trim().slice(0, 40) });
    });
    root.querySelector('[data-action="editGoalWeight"]').addEventListener('click', () => {
      const cur = store.data.settings.goalWeightKg;
      const val = prompt('Ciljna teža v kg (prazno = brez cilja):', cur ? fmtKg(cur) : '');
      if (val == null) return;
      const num = toNum(val);
      if (!val.trim()) setSetting({ goalWeightKg: null });
      else if (num >= 30 && num <= 300) setSetting({ goalWeightKg: Math.round(num * 10) / 10 });
      else toast('Ciljna teža je med 30 in 300 kg.');
    });
    root.querySelector('[data-action="goalDown"]').addEventListener('click', () => {
      setSetting({ goalPerWeek: Math.max(1, store.data.settings.goalPerWeek - 1) });
    });
    root.querySelector('[data-action="goalUp"]').addEventListener('click', () => {
      setSetting({ goalPerWeek: Math.min(7, store.data.settings.goalPerWeek + 1) });
    });
    root.querySelectorAll('[data-ngoal]').forEach(btn => btn.addEventListener('click', () => {
      const key = btn.dataset.ngoal;
      const labels = { kcal: 'Cilj kalorij (kcal):', protein: 'Beljakovine (g):', carbs: 'Ogljikovi hidrati (g):', fat: 'Maščobe (g):' };
      const cur = goalsOf(store.data);
      const val = prompt(labels[key], String(cur[key]));
      const n = parseInt(val, 10);
      if (val != null && n > 0 && n < 10000) setSetting({ nutritionGoals: { ...cur, [key]: n } });
    }));
    root.querySelector('[data-action="suggestGoals"]')?.addEventListener('click', async () => {
      const m = await ask({
        title: 'Kaj je tvoj cilj?', text: 'Predlog je grob začetni približek. Po 2–3 tednih ga popravi glede na spremembo teže.',
        buttons: [{ key: 'cut', label: 'Hujšanje', kind: 'plain' }, { key: 'maintain', label: 'Vzdrževanje', kind: 'plain' }, { key: 'bulk', label: 'Pridobivanje mase', kind: 'plain' }, { key: 'no', label: 'Prekliči', kind: 'quiet' }]
      });
      if (!m || m === 'no') return;
      const last = Object.entries(store.data.wellness).filter(([, e]) => e.weight).sort(([a], [b]) => b.localeCompare(a))[0];
      const w = last ? last[1].weight : null, g = suggestGoals(w, m);
      const ok = await ask({
        title: `${g.kcal} kcal na dan`,
        text: `Beljakovine ${g.protein} g, ogljikovi hidrati ${g.carbs} g, maščobe ${g.fat} g. ${w ? `Izračunano za ${fmtKg(w)} kg.` : 'Teža še ni vpisana, zato je izračun za 80 kg.'}`,
        buttons: [{ key: 'yes', label: 'Uporabi', kind: 'primary' }, { key: 'no', label: 'Prekliči', kind: 'quiet' }]
      });
      if (ok === 'yes') setSetting({ nutritionGoals: g });
    });
    root.querySelector('[data-action="ownProducts"]')?.addEventListener('click', openOwnProducts);
    root.querySelector('[data-action="editPlateau"]').addEventListener('click', () => {
      const val = prompt('Plato po koliko tednih brez napredka? (2–16)', String(store.data.settings.plateauWeeks || 4));
      const n = parseInt(val, 10);
      if (n >= 2 && n <= 16) setSetting({ plateauWeeks: n });
    });
    root.querySelector('[data-action="editMorning"]').addEventListener('click', () => {
      const val = prompt('Ura jutranjega vpisa (npr. 07:30):', store.data.settings.morningTime || '07:30');
      const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(val || '').trim());
      if (m && Number(m[1]) < 24 && Number(m[2]) < 60) setSetting({ morningTime: `${m[1].padStart(2, '0')}:${m[2]}` });
    });
    root.querySelector('[data-action="editRest"]').addEventListener('click', () => {
      const cur = store.data.settings.defaultRestSec;
      const val = prompt('Privzeti počitek (npr. 2:30 ali 150 sekund):', `${Math.floor(cur / 60)}:${String(cur % 60).padStart(2, '0')}`);
      if (val == null) return;
      const m = /^\s*(\d{1,2})[:.](\d{2})\s*$/.exec(val), num = m ? Number(m[1]) * 60 + Number(m[2]) : toNum(val);
      if (num >= 5 && num <= 1800) setSetting({ defaultRestSec: Math.round(num) });
      else toast('Počitek je od 5 sekund do 30 minut.');
    });
    root.querySelector('[data-action="exportCsv"]').addEventListener('click', () => exportFile('gym-aplikacija.csv', 'text/csv', toCsv(store.data)));
    root.querySelector('[data-action="exportJson"]').addEventListener('click', () => exportFile('gym-aplikacija.json', 'application/json', JSON.stringify(store.data, null, 2)));
    root.querySelector('[data-action="backupNow"]').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      const ok = await exportBackup(store.data, (i, n) => { btn.textContent = `Pripravljam slike ${i}/${n} …`; });
      btn.disabled = false;
      btn.textContent = 'Ustvari kopijo zdaj';
      if (ok) setSetting({ lastBackupAt: Date.now() });
    });
    const fileInput = root.querySelector('#import-file-input');
    root.querySelectorAll('[data-action="restoreBackup"]').forEach(btn => btn.addEventListener('click', () => fileInput.click()));
    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => restore(reader.result);
      reader.readAsText(file);
      fileInput.value = '';
    });
    root.querySelector('[data-action="undoRestore"]')?.addEventListener('click', undo);
    root.querySelector('[data-action="checkUpdate"]').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const status = root.querySelector('#update-status');
      if (btn.dataset.ready) { openDownload(); return; }
      btn.disabled = true;
      status.textContent = 'Preverjam …';
      try {
        const upd = await checkForUpdate();
        if (upd) {
          status.textContent = `Na voljo je ${upd.version} (imaš ${APP_VERSION})`;
          btn.textContent = 'Prenesi';
          btn.dataset.ready = '1';
          btn.style.background = 'var(--accent)';
          btn.style.color = 'var(--onAccent)';
        } else {
          status.textContent = `Različica ${APP_VERSION} · imaš najnovejšo`;
        }
      } catch (err) {
        status.textContent = 'Preverjanje ni uspelo — je telefon povezan s spletom?';
      }
      btn.disabled = false;
    });
    root.querySelector('[data-action="deleteAll"]').addEventListener('click', () => {
      if (confirm('Izbrišem vse podatke aplikacije (treningi, predloge, počutje, slike, nastavitve)? Tega ni mogoče razveljaviti. Samodejne kopije v mapi Dokumenti ostanejo.')) {
        forgetAllUndo().then(removeAllPhotoFiles);
        store.reset();
        ctx.navigate('home');
      }
    });
  }

  render();
  if (ctx.params.kopija) root.querySelector('[data-action="restoreBackup"]').scrollIntoView({ block: 'center' });
  return store.subscribe(render);
}
