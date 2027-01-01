import { store } from './state.js';
import { applyTheme } from './theme.js';
import { startRouter, resume, navigate } from './router.js';
import { syncNotifications, onNotificationOpen } from './notifications.js';
import { startNotices } from './components/notices.js';
import { runAutoBackup } from './backup.js';
import { expireUndo } from './restore.js';
import { tagOldWarmups, dropMadeUpBenchMax } from './repairs.js';
import { resumeRest } from './restTimer.js';
import { beginWaiting } from './yearWaiting.js';
import { closeTopSheet, toast } from './components/dialog.js';
import { App } from '@capacitor/app';

applyTheme(store.data.settings);
store.subscribe((data) => applyTheme(data.settings));
// "Sistem": follow the phone switching between light and dark while the app is open.
if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme(store.data.settings));
}

try { tagOldWarmups(store.data); dropMadeUpBenchMax(store.data); store.persist(store.data); } catch (e) { console.warn('Popravki starih podatkov:', e); }

// The one-year program set to begin today or earlier: on opening the app, on coming
// back to it, and after the workout that was open then.
function begin() {
  if (!beginWaiting(store.data)) return;
  store.save();
  toast('Program moči 2027 se je začel. Tedenski plan in opomniki zdaj sledijo njegovim dnevom.', { ms: 8000 });
}

// Keep phone reminders in line with what has already been logged.
syncNotifications(store.data, 0);
store.subscribe((data) => syncNotifications(data));
const backup = () => runAutoBackup(store).catch(e => console.warn('Samodejna kopija:', e));
App.addListener('resume', () => { begin(); syncNotifications(store.data, 0); backup(); resume(); }).catch(() => {});

// Android back button: an open sheet closes first, then the previous screen.
App.addListener('backButton', ({ canGoBack }) => {
  if (closeTopSheet()) return;
  // Older sheets close with a tap on their background (or their close button).
  const overlay = [...document.body.children].reverse().find(el => el.style.position === 'fixed' && Number(el.style.zIndex) >= 200 && Number(el.style.zIndex) <= 210);
  if (overlay) { (overlay.querySelector('[aria-label="Zapri"]') || overlay).click(); return; }
  if (canGoBack) history.back(); else App.exitApp();
}).catch(() => {});

startRouter();
begin();
store.subscribe(begin);
resumeRest(); // a rest that was running when the app was closed
startNotices();
onNotificationOpen((route, params) => navigate(route, params));
setTimeout(() => { backup(); expireUndo().catch(e => console.warn('Stara kopija pred obnovitvijo:', e)); }, 3000);
