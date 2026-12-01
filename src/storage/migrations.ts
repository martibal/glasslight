import type {Progress} from './progress';

/** Campaign data version. Version 4 is the 300-board path. */
export const CAMPAIGN_VERSION = 4;

/**
 * Older saves counted progress against an older campaign. Version 4 is a new 300-board path:
 * earlier saves restart the path (the next lantern is the first one not yet done) but keep the
 * city, wallet and daily streak. Returns true when the save was changed.
 * Behaviour is identical to the code that used to run inline in main.js.
 */
export function migrateCampaign(progress: Progress, levelIds: readonly string[]): boolean {
  if ((progress.cv || 1) >= CAMPAIGN_VERSION) return false;
  progress.unlocked = Math.max(1, levelIds.filter(id => progress.done[id]).length + 1);
  progress.cv = CAMPAIGN_VERSION;
  return true;
}
