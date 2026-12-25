// Sharing with a QR code: showing one (templates or a built-in program) and
// adding what somebody else shows. See share.js for what is in the code.
import { store } from '../state.js';
import { escapeHtml, plural } from '../util.js';
import { templatesCode, programCode, readShared, planShared, addShared, qrSvg, QR_MAX } from '../share.js';
import { scanQr } from '../scanner.js';
import { openSheet, sheetBtn, tickIcon, toast } from './dialog.js';
import { shareText } from './shareText.js';

const small = (t, color = 'var(--text2)') => `<div style="font-size: 13px; line-height: 1.4; color: ${color}">${t}</div>`;
const card = inner => `<div style="background: var(--card); border-radius: 16px; overflow: hidden; flex-shrink: 0">${inner}</div>`;
const templatesStr = n => plural(n, ['predloga', 'predlogi', 'predloge', 'predlog']);
const exercisesStr = t => t.exercises.map(e => `${escapeHtml(e.name)}${e.sets ? ` × ${e.sets}` : ''}`).join(', ');
const row = i => `padding: 12px 14px;${i ? ' border-top: 1px solid var(--line);' : ''}`;
const body = (title, sub) => `<span style="display: flex; flex-direction: column; gap: 2px; min-width: 0"><span style="font-size: 15px; font-weight: 600; overflow-wrap: anywhere">${title}</span><span style="font-size: 13px; line-height: 1.4; color: var(--text2); overflow-wrap: anywhere">${sub}</span></span>`;

// code(): the text to show, '' when nothing is chosen.
function openShare({ title, code, contents, note, wire }) {
  openSheet({
    title,
    inner: () => {
      const text = code();
      const qr = !text ? '' : text.length > QR_MAX ? small('Za eno kodo QR je tega preveč. Izberi manj predlog ali jih pošlji kot besedilo.', 'var(--mood)')
        : `<div data-qr style="background: #fff; border-radius: 16px; width: 100%; max-width: 320px; box-sizing: border-box; padding: 4px; align-self: center; flex-shrink: 0">${qrSvg(text)}</div>
${small('Na drugem telefonu: Trening → Predloge → Dodaj s kodo QR.')}`;
      return `${qr}
${contents()}
${small(note)}
${text ? sheetBtn('text', 'Pošlji kot besedilo') : ''}${sheetBtn('close', 'Zapri', 'quiet')}`;
    },
    wire: (el, sheet) => {
      if (wire) wire(el, sheet);
      el.querySelector('[data-key="close"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="text"]')?.addEventListener('click', async () => {
        const how = await shareText(`Program treninga za Gym aplikacijo. Kopiraj celo sporočilo in ga prilepi v Trening → Predloge → Dodaj s kodo QR.\n\n${code()}`, 'Program treninga', 'Pošlji program');
        if (how !== 'shared') toast(how === 'copied' ? 'Besedilo je kopirano v odložišče.' : 'Deljenje ni uspelo.');
      });
    }
  });
}

export function openShareTemplates(all) {
  const list = all.filter(t => t.exercises.length), off = new Set();
  const chosen = () => list.filter(t => !off.has(t));
  openShare({
    title: list.length > 1 ? 'Deli predloge' : 'Deli predlogo',
    code: () => (chosen().length ? templatesCode(chosen()) : ''),
    note: 'V kodi so samo imena predlog, vaje in število serij. Tež, treningov in drugih podatkov ni.',
    contents: () => card(list.map((t, i) => (list.length > 1
      ? `<button type="button" role="checkbox" aria-checked="${!off.has(t)}" data-tpl="${i}" style="border: 0; ${row(i)} width: 100%; min-height: 56px; background: transparent; display: flex; align-items: center; gap: 12px; font: inherit; color: var(--text); text-align: left; cursor: pointer">${tickIcon(!off.has(t))}${body(escapeHtml(t.name), exercisesStr(t))}</button>`
      : `<div style="${row(i)}">${body(escapeHtml(t.name), exercisesStr(t))}</div>`)).join('')),
    wire: (el, sheet) => el.querySelectorAll('[data-tpl]').forEach(b => b.addEventListener('click', () => { const t = list[Number(b.dataset.tpl)]; if (!off.delete(t)) off.add(t); sheet.draw(); }))
  });
}

export function openShareProgram(kind, prog) {
  openShare({
    title: 'Deli program', code: () => programCode(kind, prog.key),
    note: 'V kodi je samo ime programa. Teže se drugi osebi izračunajo iz njenega 1RM.',
    contents: () => card(`<div style="${row(0)}">${body(escapeHtml(prog.name), escapeHtml(prog.origin || ''))}</div>`)
  });
}

// Scan or paste, look, then add. A program goes on in its usual start sheet.
export function openReceive(navigate) {
  let typed = '', error = '', found = null;
  const sheet = openSheet({
    title: 'Dodaj s kodo QR',
    inner: () => {
      if (!found) {
        return `${small('Druga oseba odpre Trening → Predloge → Deli predloge ali izbere program in tapne Deli s kodo QR.')}
${sheetBtn('scan', 'Skeniraj kodo QR', 'primary')}
<label for="share-text" style="font-size: 13px; color: var(--text2)">Ali prilepi sporočilo s kodo</label>
<textarea id="share-text" rows="3" autocomplete="off" spellcheck="false" style="width: 100%; box-sizing: border-box; border: 0; border-radius: 12px; background: var(--card); padding: 10px 12px; font: inherit; font-size: 16px; color: var(--text); outline: none; resize: none; box-shadow: var(--shadow)">${escapeHtml(typed)}</textarea>
<div role="alert" data-error style="font-size: 13px; font-weight: 600; color: var(--danger)">${escapeHtml(error)}</div>
${sheetBtn('read', 'Preberi besedilo')}${sheetBtn('cancel', 'Prekliči', 'quiet')}`;
      }
      const plan = planShared(store.data, found), n = plan.filter(p => !p.have).length;
      return `${card(plan.map((p, i) => `<div style="${row(i)}">${body(escapeHtml(p.name), `${p.have ? 'To predlogo že imaš. ' : p.name !== p.template.name ? `»${escapeHtml(p.template.name)}« že imaš z drugimi vajami. ` : ''}${exercisesStr(p.template)}`)}</div>`).join(''))}
${small(n ? 'Dodajo se k tvojim predlogam. Nič se ne zamenja.' : 'Vse to že imaš, zato ni česa dodati.')}
${n ? sheetBtn('add', `Dodaj ${n === 1 ? 'predlogo' : templatesStr(n)}`, 'primary') : ''}${sheetBtn('cancel', n ? 'Prekliči' : 'Zapri', 'quiet')}`;
    },
    wire: el => {
      const on = (key, fn) => el.querySelector(`[data-key="${key}"]`)?.addEventListener('click', fn);
      el.querySelector('#share-text')?.addEventListener('input', e => { typed = e.target.value; el.querySelector('[data-error]').textContent = error = ''; });
      on('cancel', () => sheet.close());
      on('read', () => read(typed));
      on('scan', async () => {
        let text;
        try { text = await scanQr(); } catch (e) { fail(e.message || 'Skeniranje ni uspelo.'); return; }
        if (text) read(text);
      });
      on('add', () => {
        const { count, undo } = addShared(store.data, found);
        store.save();
        sheet.close();
        toast(`Dodano: ${templatesStr(count)}.`, { action: 'Razveljavi', ms: 8000, onAction: () => { undo(); store.save(); } });
      });
    }
  });
  function fail(text) { error = text; if (sheet.el.isConnected) sheet.draw(); }
  function read(text) {
    if (!sheet.el.isConnected) return; // closed while the scanner was open
    const r = readShared(text);
    if (r.error) { fail(r.error); return; }
    if (r.program) { sheet.close(); navigate('programi', { [r.program.kind]: r.program.prog.key }); return; }
    found = r.templates;
    sheet.draw();
  }
}
