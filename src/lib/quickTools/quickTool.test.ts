import { expect, it } from "vitest";
import { linkFromInput, quickToolInput } from "./quickTool";

it("reads only http and https links from what the user pasted", () => {
  expect(linkFromInput("look at https://example.com/a?b=1 please")).toBe("https://example.com/a?b=1");
  expect(linkFromInput("javascript:alert(1)")).toBeNull();
  expect(linkFromInput("no link here")).toBeNull();
});

it("rejects unknown tools, empty input and missing operation ids", () => {
  const operationId = "6f1c1a52-6a43-4c38-9d2f-1d2b3c4d5e6f";
  expect(quickToolInput.safeParse({ tool: "link", input: "https://a.com", operationId }).success).toBe(true);
  expect(quickToolInput.safeParse({ tool: "shell", input: "x", operationId }).success).toBe(false);
  expect(quickToolInput.safeParse({ tool: "plan", input: "   ", operationId }).success).toBe(false);
  expect(quickToolInput.safeParse({ tool: "plan", input: "tasks" }).success).toBe(false);
});
