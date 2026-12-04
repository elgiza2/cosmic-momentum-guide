import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReportContentProvider, ReplyMoreMenu, ReportTargetScope } from "./ReportContentSheet";

describe("ReplyMoreMenu", () => {
  it("shows a more button, not a standalone Report row", () => {
    render(
      <ReportContentProvider>
        <ReportTargetScope target={{ messageId: "m1", botId: "b1", sessionId: "s1", excerpt: "hello" }}>
          <ReplyMoreMenu text="hello" />
        </ReportTargetScope>
      </ReportContentProvider>,
    );
    expect(screen.getByRole("button", { name: /more|المزيد/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /report|إبلاغ/i })).toBeNull();
  });
});
