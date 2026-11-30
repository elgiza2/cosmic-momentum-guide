import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ native: vi.fn(() => true), recent: vi.fn(), read: vi.fn() }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: mocks.native }, registerPlugin: () => ({ recentPhotos: mocks.recent, readPhoto: mocks.read }) }));
import { MAX_RECENT_PHOTOS, nativeRecentPhotos, recentPhotoToFile } from "./recentPhotos";
beforeEach(() => { vi.clearAllMocks(); mocks.native.mockReturnValue(true); });
it("requests the latest 12 gallery photos and retains original media references", async () => {
  mocks.recent.mockResolvedValue({ photos: Array.from({ length: 15 }, (_, i) => ({ id: String(i), name: `${i}.png`, dataUrl: "data:image/jpeg;base64,eA==", uri: `content://media/external/images/media/${i}` })) });
  const rows = await nativeRecentPhotos();
  expect(mocks.recent).toHaveBeenCalledWith({ limit: 12 }); expect(MAX_RECENT_PHOTOS).toBe(12); expect(rows).toHaveLength(12);
  expect(rows[0]?.uri).toBe("content://media/external/images/media/0");
});
it("attaches the original photo rather than its display thumbnail", async () => {
  mocks.read.mockResolvedValue({ dataUrl: "data:image/png;base64,b3JpZ2luYWw=" });
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({ blob: async () => new Blob(["original"], { type: "image/png" }) } as Response);
  try {
    const file = await recentPhotoToFile({ id: "1", name: "original.png", at: 1, dataUrl: "thumbnail", uri: "content://media/external/images/media/1" });
    expect(mocks.read).toHaveBeenCalledWith({ uri: "content://media/external/images/media/1" });
    expect(fetchMock).toHaveBeenCalledWith("data:image/png;base64,b3JpZ2luYWw="); expect(file.name).toBe("original.png"); expect(file.size).toBe(8);
  } finally { fetchMock.mockRestore(); }
});
it("does not query phone media in the browser or fabricate photos after denial", async () => {
  mocks.native.mockReturnValue(false); expect(await nativeRecentPhotos()).toEqual([]); expect(mocks.recent).not.toHaveBeenCalled();
  mocks.native.mockReturnValue(true); mocks.recent.mockRejectedValue(new Error("denied")); expect(await nativeRecentPhotos()).toEqual([]);
});