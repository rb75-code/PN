import { Screenshot, Folder, HiddenFolder, UserSession } from "./types";

const KEYS = {
  session: "photonest_session",
  screenshots: "photonest_screenshots",
  folders: "photonest_folders",
  hiddenFolders: "photonest_hidden_folders",
  nextId: "photonest_next_id",
  recycledIds: "photonest_recycled_ids",
};

export function getSession(): UserSession | null {
  const s = localStorage.getItem(KEYS.session);
  return s ? JSON.parse(s) : null;
}

export function setSession(user: UserSession) {
  localStorage.setItem(KEYS.session, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(KEYS.session);
}

export function getScreenshots(): Screenshot[] {
  const s = localStorage.getItem(KEYS.screenshots);
  return s ? JSON.parse(s) : [];
}

export function saveScreenshots(screenshots: Screenshot[]) {
  localStorage.setItem(KEYS.screenshots, JSON.stringify(screenshots));
}

// ID recycling: maintain a pool of freed IDs
function getRecycledIds(): number[] {
  const s = localStorage.getItem(KEYS.recycledIds);
  return s ? JSON.parse(s) : [];
}

function saveRecycledIds(ids: number[]) {
  localStorage.setItem(KEYS.recycledIds, JSON.stringify(ids));
}

export function recycleId(id: number) {
  const ids = getRecycledIds();
  if (!ids.includes(id)) {
    ids.push(id);
    ids.sort((a, b) => a - b);
    saveRecycledIds(ids);
  }
}

export function getNextId(): number {
  const recycled = getRecycledIds();
  if (recycled.length > 0) {
    const id = recycled.shift()!;
    saveRecycledIds(recycled);
    return id;
  }
  const n = localStorage.getItem(KEYS.nextId);
  const id = n ? parseInt(n) : 1;
  localStorage.setItem(KEYS.nextId, String(id + 1));
  return id;
}

export function getFolders(): Folder[] {
  const s = localStorage.getItem(KEYS.folders);
  if (s) return JSON.parse(s);
  return [];
}

export function resetFoldersToDefaults(): Folder[] {
  const defaults: Folder[] = [];
  saveFolders(defaults);
  return defaults;
}

export function saveFolders(folders: Folder[]) {
  localStorage.setItem(KEYS.folders, JSON.stringify(folders));
}

export function getHiddenFolders(): HiddenFolder[] {
  const s = localStorage.getItem(KEYS.hiddenFolders);
  return s ? JSON.parse(s) : [];
}

export function saveHiddenFolders(folders: HiddenFolder[]) {
  localStorage.setItem(KEYS.hiddenFolders, JSON.stringify(folders));
}

export function purgeExpiredRecycleBin() {
  const screenshots = getScreenshots();
  const folders = getFolders();
  const now = Date.now();
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;

  // Purge expired screenshots and recycle their IDs
  const filteredSS = screenshots.filter((s) => {
    if (!s.deletedAt) return true;
    if (now - new Date(s.deletedAt).getTime() >= thirtyDays) {
      recycleId(s.numericId);
      return false;
    }
    return true;
  });
  if (filteredSS.length !== screenshots.length) {
    saveScreenshots(filteredSS);
  }

  // Purge expired folders
  const filteredFolders = folders.filter((f) => {
    if (!f.deletedAt) return true;
    return now - new Date(f.deletedAt).getTime() < thirtyDays;
  });
  if (filteredFolders.length !== folders.length) {
    saveFolders(filteredFolders);
  }

  return filteredSS;
}
