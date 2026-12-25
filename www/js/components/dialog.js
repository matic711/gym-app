// Bottom sheets: a question with buttons (ask), and a sheet for longer content
// (openSheet). Appended to <body>, so they outlive a re-render of the screen.
import { escapeHtml } from '../util.js';

let open = [];
// The Android back button closes the top sheet first (see app.js).
export function closeTopSheet() {
  const top = open[open.length - 1];
  if (!top) return false;
  top.close();
  return true;
}
export const sheetOpen = () => open.length > 0;
export function closeAllSheets() { while (closeTopSheet()); }

// inner(): html of the sheet; wire(el, sheet) runs after every draw.
// Returns { el, close, draw }.
export function openSheet({ title = '', inner, wire, onClose }) {
  const overlay = document.createElement('div');
  overlay.setAttribute('data-sheet', '');
  overlay.style.cssText = 'position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 210; display: flex; align-items: flex-end;';
  const sheet = {
    el: overlay,
    close() {
      if (!overlay.isConnected) return;
      overlay.remove();
      open = open.filter(s => s !== sheet);
      if (onClose) onClose();
    },
    draw() {
      const scroller = overlay.querySelector('[data-sheet-body]');
      const top = scroller ? scroller.scrollTop : 0;
      overlay.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}" style="background: var(--bg); color: var(--text); width: 100%; max-width: 560px; margin: 0 auto; max-height: calc(88vh / var(--text-scale)); border-radius: 20px 20px 0 0; display: flex; flex-direction: column; overflow: hidden">
${title ? `<div style="padding: 16px 20px 6px; font-size: 19px; font-weight: 700; overflow-wrap: anywhere">${escapeHtml(title)}</div>` : ''}
<div data-sheet-body style="overflow-y: auto; padding: ${title ? 6 : 16}px 20px calc(env(safe-area-inset-bottom, 0px) + 20px); display: flex; flex-direction: column; gap: 12px">${inner()}</div></div>`;
      if (top) overlay.querySelector('[data-sheet-body]').scrollTop = top;
      if (wire) wire(overlay, sheet);
    }
  };
  // The second half of a double tap on the button that opened the sheet must not
  // press whatever now lies under the finger.
  const openedAt = performance.now();
  overlay.addEventListener('click', e => { if (performance.now() - openedAt < 250) { e.stopPropagation(); e.preventDefault(); } }, true);
  overlay.addEventListener('click', e => { if (e.target === overlay) sheet.close(); });
  document.body.appendChild(overlay);
  open.push(sheet);
  sheet.draw();
  return sheet;
}

const KINDS = {
  primary: 'background: var(--accent); color: var(--onAccent);',
  danger: 'background: var(--danger); color: var(--bg);',
  plain: 'background: var(--fill); color: var(--text);',
  quiet: 'background: transparent; color: var(--text2);'
};
export const sheetBtn = (key, label, kind = 'plain', attr = 'data-key') => `<button type="button" ${attr}="${escapeHtml(key)}" style="min-height: 48px; padding: 8px 14px; border: 0; border-radius: 14px; ${KINDS[kind]} font: inherit; font-size: 16px; font-weight: 600; cursor: pointer">${label}</button>`;

// The box of a row that is a checkbox.
export const tickIcon = on => `<span style="width: 24px; height: 24px; box-sizing: border-box; flex-shrink: 0; border-radius: 7px; display: flex; align-items: center; justify-content: center; ${on ? 'background: var(--accent); color: var(--onAccent)' : 'border: 2px solid var(--text2)'}">${on ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>' : ''}</span>`;

// ask({ title, text, buttons: [{ key, label, kind }] }) → the key, or null when dismissed.
export function ask({ title, text = '', buttons }) {
  return new Promise(resolve => {
    let answer = null;
    openSheet({
      title,
      inner: () => `${text ? `<div style="font-size: 15px; line-height: 1.45; color: var(--text2)">${text}</div>` : ''}${buttons.map(b => sheetBtn(b.key, escapeHtml(b.label), b.kind)).join('')}`,
      wire: (el, sheet) => el.querySelectorAll('[data-key]').forEach(b => b.addEventListener('click', () => { answer = b.dataset.key; sheet.close(); })),
      onClose: () => resolve(answer)
    });
  });
}

// A short message at the bottom that goes away by itself.
let toastEl = null, toastTimer = null;
export function toast(text, { action, onAction, ms = 4000 } = {}) {
  if (toastEl) toastEl.remove();
  clearTimeout(toastTimer);
  toastEl = document.createElement('div');
  toastEl.setAttribute('role', 'status');
  toastEl.style.cssText = 'position: fixed; left: 50%; transform: translateX(-50%); top: calc(env(safe-area-inset-top, 0px) + 12px); width: calc(100% - 40px); max-width: 520px; box-sizing: border-box; z-index: 220; background: var(--text); color: var(--bg); border-radius: 14px; padding: 12px 16px; font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: space-between; gap: 12px; box-shadow: 0 6px 24px rgba(0,0,0,0.28);';
  toastEl.innerHTML = `<span>${escapeHtml(text)}</span>${action ? `<button type="button" style="border: 0; background: transparent; padding: 6px 0; color: var(--bg); text-decoration: underline; font: inherit; font-weight: 700; cursor: pointer; flex-shrink: 0">${escapeHtml(action)}</button>` : ''}`;
  const el = toastEl;
  if (action) el.querySelector('button').addEventListener('click', () => { el.remove(); onAction(); });
  document.body.appendChild(el);
  toastTimer = setTimeout(() => el.remove(), ms);
}
