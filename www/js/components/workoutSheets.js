// Sheets of the workout in progress: one set, one exercise, rest.
import { store, uid } from '../state.js';
import { openSheet, sheetBtn } from './dialog.js';
import { escapeHtml, toNum, validKg, fmtKg } from '../util.js';
import { warmups } from '../programEngine.js';
import { barbellLike, platesText } from './plates.js';
import { groupOf, linkNext, splitGroup, cleanGroups, exKey, emptySet, kgText, planRows, isWarmRow } from '../activeWorkout.js';

const RPE_ALL = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];
const REST_CHOICES = [45, 60, 90, 120, 150, 180, 240, 300];
const mmss = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
const cap = t => `<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; color: var(--text2)">${t}</div>`;
const chip = (attr, v, label, on) => `<button type="button" ${attr}="${v}" aria-pressed="${on}" style="min-width: 44px; height: 42px; padding: 0 12px; border: 0; border-radius: 12px; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; ${on ? 'background: var(--accent); color: var(--onAccent)' : 'background: var(--fill); color: var(--text)'}">${label}</button>`;
const wrap = inner => `<div style="display: flex; flex-wrap: wrap; gap: 6px">${inner}</div>`;
const row = (key, label, o = {}) => `<button type="button" data-row="${key}" ${o.off ? 'disabled' : ''} style="width: 100%; min-height: 50px; border: 0; ${o.line === false ? '' : 'border-top: 1px solid var(--line);'} background: transparent; padding: 6px 2px; display: flex; align-items: center; justify-content: space-between; gap: 10px; font: inherit; font-size: 16px; text-align: left; color: ${o.off ? 'var(--text2)' : o.danger ? 'var(--danger)' : 'var(--text)'}; ${o.off ? 'opacity: 0.55;' : 'cursor: pointer;'}"><span style="min-width: 0; overflow-wrap: anywhere">${label}</span>${o.side ? `<span style="font-size: 14px; color: var(--text2); flex-shrink: 0">${o.side}</span>` : ''}</button>`;

const platesHtml = kg => `<div style="background: var(--card); border-radius: 14px; padding: 10px 14px; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 13px; color: var(--text2)">Plošče za ${fmtKg(kg)} kg (palica ${fmtKg(store.data.settings.barKg || 20)} kg)</span><span style="font-size: 16px; font-weight: 600">${platesText(kg, store.data.settings)}</span></div>`;

// One set: warm-up or working, RPE, note, plates, delete.
export function openSetSheet({ data, ex, set, si, kg, change }) {
  const rpeOn = data.settings.toggles.rpe !== false;
  openSheet({
    title: `${ex.name} · ${ex.sets.slice(0, si + 1).filter(s => !!s.warm === !!set.warm).length}. ${set.warm ? 'ogrevalna serija' : 'serija'}`,
    inner: () => `${wrap(chip('data-kind', 'work', 'Delovna serija', !set.warm) + chip('data-kind', 'warm', 'Ogrevalna', !!set.warm))}
<div style="font-size: 13px; color: var(--text2)">Ogrevalne serije ostanejo zapisane, v volumen, rekorde in program pa ne štejejo.</div>
${rpeOn && !set.warm ? `${cap('RPE · kako težko je bilo')}${wrap(RPE_ALL.map(v => chip('data-rpe', v, fmtKg(v), set.rpe === v)).join(''))}<div style="font-size: 13px; color: var(--text2)">10 = nobene več, 9 = še ena, 8 = še dve.</div>` : ''}
${cap('Beležka')}<input type="text" data-note value="${escapeHtml(set.note || '')}" placeholder="npr. pas, pomoč, počasen spust" aria-label="Beležka za serijo" style="height: 46px; box-sizing: border-box; width: 100%; border: 0; border-radius: 12px; background: var(--fill); padding: 0 14px; font: inherit; font-size: 16px; color: var(--text); outline: none">
${kg > 0 && barbellLike(ex.name) ? platesHtml(kg) : ''}
${sheetBtn('ok', 'Končano', 'primary')}${sheetBtn('del', 'Izbriši serijo', 'quiet').replace('color: var(--text2)', 'color: var(--danger)')}`,
    wire: (el, sheet) => {
      el.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => {
        const warm = b.dataset.kind === 'warm';
        change(() => {
          if (warm === !!set.warm) return;
          if (warm) { set.warm = true; delete set.rpe; } else delete set.warm;
        });
        sheet.draw();
      }));
      el.querySelectorAll('[data-rpe]').forEach(b => b.addEventListener('click', () => { const v = Number(b.dataset.rpe); change(() => { if (set.rpe === v) delete set.rpe; else set.rpe = v; }); sheet.draw(); }));
      const note = el.querySelector('[data-note]');
      note.addEventListener('input', () => { const t = note.value.trim(); if (t) set.note = t; else delete set.note; });
      el.querySelector('[data-key="ok"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="del"]').addEventListener('click', () => { change(() => { const i = ex.sets.indexOf(set); if (i >= 0) ex.sets.splice(i, 1); }); sheet.close(); });
    },
    onClose: () => change(() => {})
  });
}

// Rest length for one exercise, or the general one.
function restChips(cur, withDefault) {
  return wrap((withDefault ? chip('data-rest', '', `Splošno (${mmss(store.data.settings.defaultRestSec || 90)})`, cur == null) : '') + REST_CHOICES.map(s => chip('data-rest', s, mmss(s), cur === s)).join(''));
}

export function openRestSheet({ start, changed }) {
  openSheet({
    title: 'Počitek',
    inner: () => `<div style="font-size: 14px; color: var(--text2)">Odštevanje se začne samo, ko odkljukaš serijo. Po ogrevalnih serijah največ minuta. Za posamezno vajo ga nastaviš pri vaji (gumb »…«).</div>
${cap('Splošni počitek')}${restChips(store.data.settings.defaultRestSec || 90, false)}
${sheetBtn('start', 'Začni počitek zdaj', 'primary')}${sheetBtn('ok', 'Zapri', 'quiet')}`,
    wire: (el, sheet) => {
      el.querySelectorAll('[data-rest]').forEach(b => b.addEventListener('click', () => { store.data.settings.defaultRestSec = Number(b.dataset.rest); changed(); sheet.draw(); }));
      el.querySelector('[data-key="start"]').addEventListener('click', () => { sheet.close(); start(store.data.settings.defaultRestSec || 90); });
      el.querySelector('[data-key="ok"]').addEventListener('click', () => sheet.close());
    }
  });
}

// The "…" menu of an exercise.
export function openExerciseSheet({ data, w, ei, info, change, swap, note, remove, pain = null }) {
  const ex = w.exercises[ei];
  const at = () => w.exercises.indexOf(ex);
  let view = 'menu', typed = null;
  const firstWork = () => {
    const s = ex.sets.find(x => !x.warm);
    const plan = info.rec ? planRows(info.rec).find(r => !isWarmRow(r)) : null;
    return (s && toNum(s.kg)) ?? (plan ? plan.kg : info.prev ? info.prev.topKg : null);
  };
  const own = () => (data.settings.restByExercise || {})[exKey(ex.name)];
  const body = {
    menu() {
      const i = at(), inGroup = groupOf(w, i).length > 1, nextEx = w.exercises[i + 1];
      const hasNext = nextEx && !(ex.ss && ex.ss === nextEx.ss);
      return `<div>
${row('swap', 'Zamenjaj vajo', { line: false, side: info.rec && info.rec.program && !info.rec.blocked ? 'del programa' : '' })}
${row('up', 'Premakni gor', { off: i === 0 })}
${row('down', 'Premakni dol', { off: i === w.exercises.length - 1 })}
${hasNext ? row('link', `Superset z naslednjo: ${escapeHtml(nextEx.name)}`) : ''}
${inGroup ? row('split', 'Razdruži superset') : ''}
${row('warm', 'Dodaj ogrevalne serije', { off: !(firstWork() > 20), side: firstWork() > 20 ? `do ${fmtKg(firstWork())} kg` : 'vpiši težo' })}
${row('rest', 'Počitek za to vajo', { side: own() != null ? mmss(own()) : info.rec && (info.rec.plan || []).some(r => r.rest) ? 'po programu' : 'splošno' })}
${barbellLike(ex.name) ? row('plates', 'Plošče na palici') : ''}
${row('note', 'Beležka za vajo')}
${pain ? row('pain', 'Bolečina pri vaji') : ''}
<a href="#/vaja?name=${encodeURIComponent(ex.name)}" style="min-height: 50px; border-top: 1px solid var(--line); padding: 6px 2px; display: flex; align-items: center; font-size: 16px; color: var(--text); text-decoration: none; box-sizing: border-box">Statistika in napredovanje</a>
${row('remove', 'Odstrani vajo', { danger: true })}
</div>`;
    },
    rest: () => `<div style="font-size: 14px; color: var(--text2)">Velja za ${escapeHtml(ex.name)}, tudi na naslednjih treningih.</div>${restChips(own(), true)}${sheetBtn('back', 'Nazaj', 'quiet')}`,
    plates: () => `<label style="display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 16px">Teža na palici<span style="display: flex; align-items: center; gap: 6px; color: var(--text2)"><input type="text" inputmode="decimal" data-pl value="${escapeHtml(typed ?? kgText(firstWork()))}" aria-label="Teža v kg" style="width: 96px; height: 46px; border: 0; border-radius: 12px; background: var(--fill); text-align: center; font: inherit; font-size: 18px; font-weight: 600; color: var(--text)">kg</span></label><div data-pl-out></div><div style="font-size: 13px; color: var(--text2)">Palico in plošče, ki jih imaš, izbereš v Nastavitvah.</div>${sheetBtn('back', 'Nazaj', 'quiet')}`
  };
  openSheet({
    title: ex.name,
    inner: () => body[view](),
    wire: (el, sheet) => {
      const on = (key, fn) => el.querySelector(`[data-row="${key}"]`)?.addEventListener('click', fn);
      const go = v => () => { view = v; sheet.draw(); };
      const move = d => () => { change(() => { const i = at(); w.exercises.splice(i, 1); w.exercises.splice(i + d, 0, ex); cleanGroups(w); }); sheet.draw(); };
      on('swap', () => { sheet.close(); swap(); });
      on('up', move(-1)); on('down', move(1));
      on('link', () => { change(() => linkNext(w, at(), uid)); sheet.close(); });
      on('split', () => { change(() => splitGroup(w, at())); sheet.close(); });
      on('rest', go('rest')); on('plates', go('plates'));
      on('note', () => { sheet.close(); note(); });
      on('remove', () => { sheet.close(); remove(); });
      on('pain', () => { sheet.close(); pain(); });
      on('warm', () => {
        const kg = firstWork();
        change(() => {
          const kept = ex.sets.filter(s => s.warm && s.done), rest = ex.sets.filter(s => !s.warm);
          const rows = warmups(kg).filter(r => !kept.some(s => toNum(s.kg) === r.kg));
          ex.sets = [...kept, ...rows.map(r => ({ ...emptySet(true), kg: kgText(r.kg), reps: String(r.reps), auto: true })), ...rest];
        });
        sheet.close();
      });
      el.querySelector('[data-key="back"]')?.addEventListener('click', go('menu'));
      el.querySelectorAll('[data-rest]').forEach(b => b.addEventListener('click', () => {
        const by = data.settings.restByExercise = data.settings.restByExercise || {};
        if (b.dataset.rest === '') delete by[exKey(ex.name)]; else by[exKey(ex.name)] = Number(b.dataset.rest);
        change(() => {});
        sheet.draw();
      }));
      const pl = el.querySelector('[data-pl]');
      if (pl) {
        const paint = () => { typed = pl.value; const kg = toNum(pl.value); el.querySelector('[data-pl-out]').innerHTML = kg > 0 && validKg(kg) ? platesHtml(kg) : '<div style="font-size: 14px; color: var(--text2)">Vpiši težo.</div>'; };
        pl.addEventListener('input', paint);
        paint();
      }
    }
  });
}
