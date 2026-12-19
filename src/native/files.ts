// In the Android app, a WebView cannot download blob files or share images. The game uses
// both: the progress backup (a JSON download) and the share card (an image). This module
// routes them to Android's share sheet, where the player can save to Files or Drive, or send.

import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const toBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

const safeName = (name: string) => name.replace(/[^\w.-]+/g, '_').slice(0, 80) || 'Glasslight';

export async function shareBlob(blob: Blob, name: string, title = 'Glasslight'): Promise<void> {
  const path = 'share/' + safeName(name);
  const { uri } = await Filesystem.writeFile({ path, data: await toBase64(blob), directory: Directory.Cache, recursive: true });
  await Share.share({ title, files: [uri], dialogTitle: title });
}

export function installNativeFiles(): void {
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    if (this.download && this.href.startsWith('blob:')) {
      const name = this.download;
      void fetch(this.href)
        .then((r) => r.blob())
        .then((b) => shareBlob(b, name))
        .catch((e) => console.warn('Glasslight share', e));
      return;
    }
    click.call(this);
  };
  // navigator.share with files, for the share card after a daily board.
  const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void>; canShare?: (d: ShareData) => boolean };
  nav.canShare = (d: ShareData) => !!(d.files?.length || d.text || d.url);
  nav.share = async (d: ShareData) => {
    const file = d.files?.[0];
    if (file) return shareBlob(file, file.name, d.title);
    await Share.share({ title: d.title, text: d.text, url: d.url });
  };
}
