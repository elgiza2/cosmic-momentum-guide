import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ mediaStatus: vi.fn() }));
vi.mock("@/lib/agentsky/client", () => ({
  mediaStatus: mocks.mediaStatus,
  agentApi: {},
  AgentApiError: class AgentApiError extends Error {},
}));

import { MediaCard } from "./Cards";
import type { MediaPayload } from "@/lib/agentsky/transcript";

const base: MediaPayload = {
  type: "megsy.media",
  kind: "image",
  runId: "run-1",
  token: "tok-1",
  status: "COMPLETED",
  urls: ["https://example.com/bad.png"],
  model: "img-fast",
  prompt: "a cat",
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.mediaStatus.mockResolvedValue({ status: "COMPLETED", urls: ["https://example.com/good.png"] });
});

/** A generated image whose signed link fails must never sit as a broken icon. */
describe("MediaCard image failures", () => {
  it("re-polls for fresh URLs after a failed load and shows the new image", async () => {
    render(<MediaCard media={base} lang="en" />);
    const img = screen.getByAltText("a cat");
    expect(img).toHaveAttribute("src", "https://example.com/bad.png");
    fireEvent.error(img);
    await waitFor(() => expect(screen.getByAltText("a cat")).toHaveAttribute("src", "https://example.com/good.png"));
    expect(mocks.mediaStatus).toHaveBeenCalledTimes(1);
  });

  it("shows retry + download instead of a broken icon when the fresh URLs fail too", async () => {
    mocks.mediaStatus.mockResolvedValue({ status: "COMPLETED", urls: ["https://example.com/bad.png"] });
    render(<MediaCard media={base} lang="en" />);
    fireEvent.error(screen.getByAltText("a cat"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument());
    expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute("href", "https://example.com/bad.png");
    expect(screen.queryByAltText("a cat")).toBeNull();
    // The automatic re-poll already ran once; the fallback must not loop it.
    expect(mocks.mediaStatus).toHaveBeenCalledTimes(1);
  });

  it("manual retry re-polls and shows the image when it recovers", async () => {
    mocks.mediaStatus
      .mockResolvedValueOnce({ status: "COMPLETED", urls: ["https://example.com/bad.png"] })
      .mockResolvedValueOnce({ status: "COMPLETED", urls: ["https://example.com/good.png"] });
    render(<MediaCard media={base} lang="en" />);
    fireEvent.error(screen.getByAltText("a cat"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.getByAltText("a cat")).toHaveAttribute("src", "https://example.com/good.png"));
  });
});
