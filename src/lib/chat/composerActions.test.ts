import { describe, expect, it } from "vitest";
import { appendLine, contactLine, locationLine } from "./composerActions";

describe("locationLine", () => {
  it("writes coordinates and an openable map link", () => {
    expect(locationLine({ latitude: 30.0444196, longitude: 31.2357116 }))
      .toBe("My location: 30.04442, 31.23571 (https://www.google.com/maps?q=30.04442,31.23571)");
  });
});

describe("contactLine", () => {
  it("shows the display name with the username", () => {
    expect(contactLine({ displayName: "Mama", username: "@mama_7" })).toBe("Shared contact: Mama (@mama_7)");
  });
  it("falls back to the username alone", () => {
    expect(contactLine({ displayName: "", username: "ahmed" })).toBe("Shared contact: @ahmed");
  });
  it("returns nothing for an empty person", () => {
    expect(contactLine({})).toBe("");
  });
});

describe("appendLine", () => {
  it("adds a blank-line separated line to what the user typed", () => {
    expect(appendLine("قربني على صيدلية", "My location: 30.04442, 31.23571")).toBe("قربني على صيدلية\n\nMy location: 30.04442, 31.23571");
  });
  it("never repeats a line that is already there", () => {
    const line = "Shared contact: Mama (@mama_7)";
    expect(appendLine(line, line)).toBe(line);
  });
  it("ignores an empty line", () => {
    expect(appendLine("hi", "  ")).toBe("hi");
  });
});
