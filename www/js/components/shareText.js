// Text to another app through the phone's share sheet, or to the clipboard
// where there is none. Resolves to 'shared', 'copied' or 'failed'.
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';

export async function shareText(text, title, dialogTitle) {
  try {
    if (Capacitor.isNativePlatform() || navigator.share) {
      await Share.share({ title, text, dialogTitle });
      return 'shared';
    }
  } catch (e) { /* cancelled or unsupported — fall back to the clipboard */ }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch (e) { return 'failed'; }
}
