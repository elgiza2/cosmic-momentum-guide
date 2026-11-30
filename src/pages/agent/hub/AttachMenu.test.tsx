import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AttachMenu } from "./AttachMenu";

vi.mock("@/lib/chat/recentPhotos", () => ({
  recentPhotosForSheet: vi.fn(async () => []),
  rememberPhotos: vi.fn(async () => []),
  recentPhotoToFile: vi.fn(),
}));

beforeEach(() => { vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {}); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("keeps only camera, gallery and file actions and closes after choosing a file", async () => {
  render(<AttachMenu ar={false} onFiles={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "More" }));
  expect(await screen.findByRole("button", { name: "Camera" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Gallery" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Add file/ })).toBeInTheDocument();
  expect(screen.queryByText("Share location")).not.toBeInTheDocument();
  expect(screen.queryByText("Share contact")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Add file/ }));
  await waitFor(() => expect(screen.queryByText("Actions")).not.toBeInTheDocument());
});
