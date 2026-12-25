// Rest between sets: counts down on every screen, beeps and vibrates at the end,
// and leaves a notification for when the phone is locked or another app is open.
// The end time lives in the active workout, so it survives a restart.
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { store } from './state.js';

const NOTE_ID = 3000;
const native = () => Capacitor.isNativePlatform();
const toggles = () => store.data.settings.toggles || {};
let endTimer = null, quietTimer = null, audio = null;

export const restOf = () => (store.data.activeWorkout && store.data.activeWorkout.rest) || null;
// Never more than the whole rest: the phone's clock may have been set back.
export const restLeftMs = () => { const r = restOf(); return r ? Math.min(r.until - Date.now(), r.total * 1000) : 0; };

// Browsers allow sound only after a tap; called from the taps in the workout.
export function unlockAudio() {
  if (toggles().sound === false) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch (e) { audio = null; }
}

function beep() {
  unlockAudio();
  if (!audio) return;
  const t0 = audio.currentTime + 0.05;
  [[0, 880], [0.25, 880], [0.5, 1320]].forEach(([dt, hz]) => {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t0 + dt);
    g.gain.exponentialRampToValueAtTime(0.6, t0 + dt + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.2);
    o.connect(g).connect(audio.destination);
    o.start(t0 + dt); o.stop(t0 + dt + 0.22);
  });
}

// A channel's sound and vibration can't change once created: one per combination.
async function schedule(rest) {
  if (!native()) return;
  const sound = toggles().sound !== false, vibe = toggles().vibe !== false;
  const id = `pocitek-${sound ? 'zvok' : 'tiho'}-${vibe ? 'vib' : 'brez'}`;
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;
    await LocalNotifications.createChannel({ id, name: `Konec počitka (${sound ? 'zvok' : 'brez zvoka'}${vibe ? ', vibriranje' : ''})`, importance: sound || vibe ? 4 : 2, visibility: 1, vibration: vibe, ...(sound ? {} : { sound: 'gym_silence.wav' }) });
    // The rest may have been skipped or changed while waiting for the phone.
    if (!restOf() || restOf().until !== rest.until) return;
    await LocalNotifications.schedule({ notifications: [{ id: NOTE_ID, title: 'Počitek je končan', body: rest.next || 'Naslednja serija.', schedule: { at: new Date(rest.until), allowWhileIdle: true }, channelId: id, extra: { route: 'nov' } }] });
  } catch (e) { console.warn('Počitek:', e); }
}
function unschedule() {
  if (native()) LocalNotifications.cancel({ notifications: [{ id: NOTE_ID }] }).catch(() => {});
}

function arm() {
  clearTimeout(endTimer); clearTimeout(quietTimer);
  const rest = restOf();
  if (!rest) return;
  if (rest.until - Date.now() > rest.total * 1000) rest.until = Date.now() + rest.total * 1000; // the clock was set back
  const left = rest.until - Date.now();
  if (left <= 0) { finish(false); return; }
  // With the app open it beeps itself; the notification is for a locked phone.
  quietTimer = setTimeout(() => { if (!document.hidden) unschedule(); }, Math.max(0, left - 1200));
  endTimer = setTimeout(() => finish(!document.hidden), left);
}

function finish(alertNow) {
  const w = store.data.activeWorkout;
  if (w) { delete w.rest; store.persist(store.data); }
  if (alertNow) {
    if (toggles().sound !== false) beep();
    if (toggles().vibe !== false && navigator.vibrate) navigator.vibrate([250, 120, 250]);
  }
  window.dispatchEvent(new CustomEvent('rest-changed', { detail: { done: alertNow } }));
}

export function startRest(sec, next = '') {
  const w = store.data.activeWorkout;
  if (!w || !(sec > 0)) return;
  const had = !!w.rest;
  w.rest = { until: Date.now() + sec * 1000, total: sec, next };
  store.persist(store.data);
  if (had) unschedule();
  arm();
  schedule(w.rest);
  window.dispatchEvent(new CustomEvent('rest-changed', { detail: {} }));
}
export function adjustRest(deltaSec) {
  const r = restOf();
  if (!r) return;
  const left = Math.round(restLeftMs() / 1000) + deltaSec;
  if (left <= 0) stopRest(); else startRest(left, r.next);
}
export function stopRest() {
  const w = store.data.activeWorkout;
  clearTimeout(endTimer); clearTimeout(quietTimer);
  if (!w || !w.rest) return;
  delete w.rest;
  store.persist(store.data);
  unschedule();
  window.dispatchEvent(new CustomEvent('rest-changed', { detail: {} }));
}
// App start or return to the app: a rest still running goes on, a past one is gone.
export function resumeRest() { arm(); }

let awake = false;
export function keepAwake(on) {
  const want = !!on && toggles().keepAwake !== false;
  if (want === awake) return;
  awake = want;
  if (!native()) return;
  (want ? KeepAwake.keepAwake() : KeepAwake.allowSleep()).catch(e => console.warn('Zaslon:', e));
}
