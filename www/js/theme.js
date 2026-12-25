import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

// Accent colours. Each theme has its own shades: accent carries white text, text
// is read on cards and on soft (test/theme.test.js checks the contrast).
export const ACCENTS = [
  { key: '#1F63E8', name: 'Modra', light: { accent: '#1F63E8', text: '#1A56CC', soft: '#E7EFFD' }, dark: { accent: '#2870E8', text: '#7FB0FF', soft: 'rgba(61,139,255,0.16)' } },
  { key: '#4F46E5', name: 'Indigo', light: { accent: '#4F46E5', text: '#463DD6', soft: '#ECEBFC' }, dark: { accent: '#5F57EA', text: '#A9A4FF', soft: 'rgba(122,114,255,0.18)' } },
  { key: '#0E7C86', name: 'Turkizna', light: { accent: '#0E7C86', text: '#0B6B74', soft: '#E1F1F2' }, dark: { accent: '#0E7C86', text: '#4CC3CE', soft: 'rgba(42,178,190,0.16)' } },
  { key: '#C4561A', name: 'Oranžna', light: { accent: '#BC5118', text: '#A34513', soft: '#FBEDE5' }, dark: { accent: '#BF541A', text: '#FF9F5A', soft: 'rgba(255,140,66,0.16)' } }
];

export function palette(dark, accent) {
  const a = (ACCENTS.find(x => x.key.toLowerCase() === String(accent || '').toLowerCase()) || ACCENTS[0])[dark ? 'dark' : 'light'];
  const own = { accent: a.accent, accentText: a.text, accentSoft: a.soft, onAccent: '#FFFFFF' };
  // OLED: true black background, near-black cards.
  if (dark) return { bg:'#000000', card:'#111214', fill:'#1C1D20', text:'#F5F5F7', text2:'#98989F', line:'#232528', bar:'rgba(0,0,0,0.92)', ...own, sleep:'#9F94FF', mood:'#FF9F5A', good:'#3DD68C', danger:'#FF6B6B', shadow:'none' };
  return { bg:'#F2F4F7', card:'#FFFFFF', fill:'#EEF1F5', text:'#0C1321', text2:'#596375', line:'#E3E7ED', bar:'rgba(255,255,255,0.94)', ...own, sleep:'#5A4FD6', mood:'#A84A16', good:'#0F7552', danger:'#C62828', shadow:'0 1px 3px rgba(16,24,40,0.06)' };
}

const TEXT_SCALE = { S: 0.9375, M: 1, L: 1.125 };

export function isDark(settings) {
  if (settings.themePick === 'Temna') return true;
  if (settings.themePick === 'Svetla') return false;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyTheme(settings) {
  const dark = isDark(settings);
  const p = palette(dark, settings.accent);
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(p)) root.setProperty('--' + k, v);
  // Sizes in the app are fixed pixels, so the whole page is scaled, not only the text.
  const scale = TEXT_SCALE[settings.textSize] || 1;
  root.setProperty('--text-scale', String(scale));
  if (document.body) document.body.style.zoom = scale === 1 ? '' : String(scale);
  root.setProperty('color-scheme', dark ? 'dark' : 'light'); // native date and time pickers
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', p.bg);
  // Phone status bar (clock, battery) follows the app theme.
  if (Capacitor.isNativePlatform()) {
    StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color: p.bg }).catch(() => {});
  }
  return { dark, p };
}
