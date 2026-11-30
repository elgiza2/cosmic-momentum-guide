import { describe, it, expect } from "vitest";
import { htmlVideoJob } from "./htmlVideo";
describe("htmlVideoJob", () => {
  it("keeps the HTML out of the shell and writes to outputs", () => {
    const job = htmlVideoJob({ html: "<div>'; rm -rf / #</div>", name: "promo video.mp4" });
    expect(job.out).toBe("/home/user/outputs/promo-video.mp4");
    expect(job.script).not.toContain("rm -rf");
  });
  it("rejects videos over 90 seconds", () => {
    expect(() => htmlVideoJob({ html: "x", duration: 200 })).toThrow();
  });
});
