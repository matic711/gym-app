import { renderTabBar } from './components/tabbar.js';
import { store, needsIntro } from './state.js';
import { needsMorningCheckin } from './reminders.js';
import * as domov from './screens/domov.js';
import * as trening from './screens/trening.js';
import * as predloge from './screens/predloge.js';
import * as novTrening from './screens/novTrening.js';
import * as zdravje from './screens/zdravje.js';
import * as analitika from './screens/analitika.js';
import * as nastavitve from './screens/nastavitve.js';
import * as urediTrening from './screens/urediTrening.js';
import * as vaja from './screens/vaja.js';
import * as forma from './screens/forma.js';
import * as koledar from './screens/koledar.js';
import * as porocilo from './screens/porocilo.js';
import * as prehrana from './screens/prehrana.js';
import * as eksperiment from './screens/eksperiment.js';
import * as slike from './screens/slike.js';
import * as programi from './screens/programi.js';
import * as plan from './screens/plan.js';
import * as predloga from './screens/predloga.js';
import * as leto from './screens/leto.js';
import * as uvod from './screens/uvod.js';
import { closeAllSheets, sheetOpen } from './components/dialog.js';
import { isoDate } from './util.js';

const SCREENS = {
  home: { mod: domov, tab: 'home' },
  trening: { mod: trening, tab: 'trening' },
  predloge: { mod: predloge, tab: 'trening' },
  predloga: { mod: predloga, tab: null },
  nov: { mod: novTrening, tab: null },
  zdravje: { mod: zdravje, tab: 'koledar' },
  koledar: { mod: koledar, tab: 'koledar' },
  porocilo: { mod: porocilo, tab: 'analitika' },
  prehrana: { mod: prehrana, tab: 'home' },
  analitika: { mod: analitika, tab: 'analitika' },
  nastavitve: { mod: nastavitve, tab: 'nastavitve' },
  uredi: { mod: urediTrening, tab: null },
  vaja: { mod: vaja, tab: 'analitika' },
  forma: { mod: forma, tab: 'analitika' },
  eksperiment: { mod: eksperiment, tab: 'analitika' },
  slike: { mod: slike, tab: 'analitika' },
  programi: { mod: programi, tab: 'trening' },
  leto: { mod: leto, tab: 'trening' },
  plan: { mod: plan, tab: 'trening' }
};

let currentUnmount = null;
let shown = { route: '', gate: '', hash: '' };
// Set by a screen (ctx.unsaved) that knows whether it has unsaved changes.
let unsaved = null;
const hasUnsaved = () => !!unsaved && unsaved();
// Screens with work in progress: coming back to the app must not rebuild them.
const KEEP_OPEN = ['nov', 'uredi', 'predloga'];

export function navigate(route, params) {
  const target = '#/' + route + (params ? '?' + new URLSearchParams(params).toString() : '');
  if (location.hash === target) { render(); return; }
  location.hash = target;
}

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [route, qs] = raw.split('?');
  const params = Object.fromEntries(new URLSearchParams(qs || ''));
  return { route: route || 'home', params };
}

// What covers the app: the intro of a new install, or the morning check-in,
// which only a workout already in progress may skip.
function gateFor(route) {
  if (needsIntro(store.data)) return 'uvod';
  return needsMorningCheckin(store.data) && !(route === 'nov' && store.data.activeWorkout) ? 'jutro' : '';
}

function render() {
  let { route, params } = parseHash();
  let entry = SCREENS[route] || SCREENS.home;
  const gate = gateFor(route);
  if (gate === 'uvod') entry = { mod: uvod, tab: null };
  if (gate === 'jutro') {
    params = { jutro: '1' };
    entry = { mod: zdravje, tab: null };
  }
  unsaved = null;
  shown = { route, gate, hash: location.hash, day: isoDate(new Date()) };
  history.replaceState({ seen: true }, ''); // tells pages gone back to from new ones
  closeAllSheets();

  const screenRoot = document.getElementById('screen-root');
  const tabbarRoot = document.getElementById('tabbar-root');

  if (typeof currentUnmount === 'function') {
    try { currentUnmount(); } catch (e) { /* ignore */ }
  }
  currentUnmount = null;

  tabbarRoot.innerHTML = entry.tab ? renderTabBar(entry.tab) : '';
  screenRoot.classList.toggle('has-tabbar', !!entry.tab);
  screenRoot.innerHTML = '';
  screenRoot.style.paddingBottom = '';
  screenRoot.scrollTop = 0;
  window.scrollTo(0, 0);

  const ctx = { navigate, params, refresh: render, unsaved: fn => { unsaved = fn; } };
  const result = entry.mod.mount(screenRoot, ctx);
  if (typeof result === 'function') currentUnmount = result;

  // wire tabbar links to use the SPA router (avoids full reload flicker)
  tabbarRoot.querySelectorAll('a[data-route]').forEach(a => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(a.getAttribute('data-route'));
    });
  });
}

// The app came back to the front: re-check the morning lock and the date, but
// leave a workout or an unsaved edit as it is, and keep the scroll position.
export function resume() {
  if (hasUnsaved()) return;
  const { route } = parseHash();
  if (route === shown.route && gateFor(route) === shown.gate) {
    // An open sheet stays: it may be waiting for the scanner that covered the app.
    if (KEEP_OPEN.includes(route) || shown.gate || (sheetOpen() && shown.day === isoDate(new Date()))) return;
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
    return;
  }
  render();
}

// Every way out of a screen (the phone's Back, a link, a notification) ends up
// here. With unsaved changes it asks first; "no" puts the address back while
// the screen stays as it is.
function onHashChange() {
  if (unsaved && location.hash === shown.hash) return;
  if (hasUnsaved() && !confirm('Zavržem spremembe?')) {
    if (history.state && history.state.seen) history.pushState({ seen: true }, '', shown.hash); // Back left this page
    else history.back(); // a link added one
    return;
  }
  render();
}

export function startRouter() {
  window.addEventListener('hashchange', onHashChange);
  if (!location.hash) location.hash = '#/home';
  render();
}
