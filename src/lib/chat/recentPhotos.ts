/** @doc Recent images shown in the chat + sheet. Thumbs stay on this device (IndexedDB); a native gallery plugin is used when the app ships one. */
import { Capacitor, registerPlugin } from "@capacitor/core";

export type RecentPhoto = { id: string; dataUrl: string; name: string; at: number; uri?: string };

export const MAX_RECENT_PHOTOS = 12;
const DB_NAME = "ceyo-recent-photos";
const STORE = "photos";
const THUMB_EDGE = 320;

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore(STORE); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Newest first, capped at MAX_RECENT_PHOTOS. Empty when the device has nothing cached yet. */
export async function loadRecentPhotos(): Promise<RecentPhoto[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await database();
  try {
    const rows = await new Promise<RecentPhoto[]>((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).getAll();
      request.onsuccess = () => resolve((request.result as RecentPhoto[]) || []);
      request.onerror = () => reject(request.error);
    });
    return rows.filter((p) => p && p.dataUrl).sort((a, b) => b.at - a.at).slice(0, MAX_RECENT_PHOTOS);
  } catch {
    return [];
  } finally {
    db.close();
  }
}

/** Downscale an image to a small JPEG data URL so the strip never stores full-size photos. */
async function toThumb(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (bitmap) {
    const scale = Math.min(1, THUMB_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close?.();
      return canvas.toDataURL("image/jpeg", 0.72);
    }
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Keep the newest thumbs of images the user just attached; older ones fall off the list. */
export async function rememberPhotos(files: File[]): Promise<RecentPhoto[]> {
  const images = files.filter((f) => f.type.startsWith("image/"));
  if (!images.length || typeof indexedDB === "undefined") return loadRecentPhotos();
  const db = await database();
  try {
    const at = Date.now();
    const rows: RecentPhoto[] = [];
    for (const [i, file] of images.entries()) {
      const dataUrl = await toThumb(file);
      if (!dataUrl) continue;
      const photo: RecentPhoto = { id: `${at}-${i}-${file.name}`, dataUrl, name: file.name || "photo", at: at + i };
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(STORE, "readwrite");
        transaction.objectStore(STORE).put(photo, photo.id);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
      rows.push(photo);
    }
    const all = await loadRecentPhotos();
    const keep = new Set(all.map((p) => p.id));
    await new Promise<void>((resolve) => {
      const transaction = db.transaction(STORE, "readwrite");
      const request = db.transaction(STORE).objectStore(STORE).getAllKeys();
      request.onsuccess = () => {
        for (const key of request.result as string[]) if (!keep.has(key)) transaction.objectStore(STORE).delete(key);
        transaction.oncomplete = () => resolve();
      };
      request.onerror = () => resolve();
    });
    return rows.length ? all : loadRecentPhotos();
  } catch {
    return loadRecentPhotos();
  } finally {
    db.close();
  }
}

export async function forgetRecentPhoto(id: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await database();
  try {
    await new Promise<void>((resolve) => {
      const transaction = db.transaction(STORE, "readwrite");
      transaction.objectStore(STORE).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => resolve();
    });
  } finally {
    db.close();
  }
}

/** Turn a cached thumb back into a file the composer can attach. */
export async function recentPhotoToFile(photo: RecentPhoto): Promise<File> {
  const dataUrl = photo.uri ? (await nativePhotos.readPhoto({ uri: photo.uri })).dataUrl : photo.dataUrl;
  const blob = await (await fetch(dataUrl)).blob();
  const name = photo.name.replace(/\.[a-z0-9]+$/i, "") || "photo";
  return new File([blob], photo.uri ? photo.name : `${name}.jpg`, { type: blob.type || "image/jpeg" });
}

type NativePhotosPlugin = {
  recentPhotos(options: { limit: number }): Promise<{ photos: { id: string; dataUrl: string; name?: string; uri?: string }[] }>;
  readPhoto(options: { uri: string }): Promise<{ dataUrl: string }>;
};

const nativePhotos = registerPlugin<NativePhotosPlugin>("CeyoPhotos");

/** Real gallery images when the native app exposes them; empty on web and when the plugin is absent. */
export async function nativeRecentPhotos(): Promise<RecentPhoto[]> {
  if (!Capacitor.isNativePlatform()) return [];
  try {
    const result = await nativePhotos.recentPhotos({ limit: MAX_RECENT_PHOTOS });
    const at = Date.now();
    return (result.photos || []).slice(0, MAX_RECENT_PHOTOS).map((p, i) => ({
      id: `native-${p.id || i}`,
      dataUrl: p.dataUrl,
      name: p.name || "photo",
      at: at - i,
      ...(p.uri ? { uri: p.uri } : {}),
    }));
  } catch {
    return [];
  }
}

/** Gallery images the user can tap straight away: native ones first, then this device's own history. */
export async function recentPhotosForSheet(): Promise<RecentPhoto[]> {
  const [native, cached] = await Promise.all([nativeRecentPhotos(), loadRecentPhotos()]);
  const seen = new Set<string>();
  return [...native, ...cached].filter((p) => {
    if (!p.dataUrl || seen.has(p.dataUrl)) return false;
    seen.add(p.dataUrl);
    return true;
  }).slice(0, MAX_RECENT_PHOTOS);
}
