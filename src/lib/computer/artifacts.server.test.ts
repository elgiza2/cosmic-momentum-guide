import { describe, expect, it } from "vitest";
import { nameWithExtension } from "./artifacts.server";

describe("nameWithExtension", () => {
  it("appends the extension its MIME implies to a bare title", () => {
    expect(nameWithExtension("Morning Bean Banner", "image/png")).toBe("Morning Bean Banner.png");
    expect(nameWithExtension("Morning Bean Banner Vector", "image/svg+xml")).toBe("Morning Bean Banner Vector.svg");
    expect(nameWithExtension("Report", "application/pdf")).toBe("Report.pdf");
  });
  it("leaves a name that already has an extension alone", () => {
    expect(nameWithExtension("banner.png", "image/png")).toBe("banner.png");
    expect(nameWithExtension("page.html", "text/html")).toBe("page.html");
  });
  it("leaves unknown MIME types alone", () => {
    expect(nameWithExtension("data", "application/octet-stream")).toBe("data");
  });
});
