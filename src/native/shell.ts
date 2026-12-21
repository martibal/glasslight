// Android app shell: hardware back button, splash screen, saving when the app goes away,
// and file export through the share sheet.
// In a browser this module does nothing.

import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { installNativeFiles } from './files';

declare function write35(): boolean;

const visible = (el: Element | null): el is HTMLElement => {
  if (!(el instanceof HTMLElement) || !el.isConnected) return false;
  const r = el.getBoundingClientRect();
  return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden';
};

/** What Android's back gesture does: the same as the on-screen back button, if there is one. */
export function goBack(): boolean {
  // A sheet on top of everything closes before the screen underneath goes back.
  const sheet = document.querySelector<HTMLDialogElement>('dialog#glLumenIntro[open]');
  if (sheet) {
    sheet.querySelector<HTMLButtonElement>('.glLiOk')?.click();
    return true;
  }
  const nav = document.getElementById('gl50Nav');
  const back = nav && !nav.hidden ? nav.querySelector('button[data-k="back"]') : null;
  if (visible(back) && !(back as HTMLButtonElement).disabled) {
    (back as HTMLButtonElement).click();
    return true;
  }
  const dialogs = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].filter((d) => d.id !== 'glWelcomeV3');
  const top = dialogs.at(-1);
  if (top) {
    top.close();
    return true;
  }
  return false;
}

export async function startShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  document.documentElement.classList.add('glNative');
  installNativeFiles();
  await App.addListener('backButton', () => {
    if (!goBack()) void App.minimizeApp();
  });
  await App.addListener('pause', () => {
    try {
      write35();
    } catch {
      /* the game saves on every change anyway */
    }
  });
  await SplashScreen.hide({ fadeOutDuration: 250 });
}
