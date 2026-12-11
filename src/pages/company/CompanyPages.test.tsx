import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CompanyPage, { COMPANY_PAGES, type CompanySlug } from "./CompanyPages";

describe("company presence pages", () => {
  it.each(Object.keys(COMPANY_PAGES) as CompanySlug[])("renders /%s with nav and honest pricing", (slug) => {
    const { container } = render(<CompanyPage slug={slug} />);
    expect(container.querySelector(`a[href="/${slug}"][aria-current="page"]`)).toBeTruthy();
    expect(screen.getAllByText(/Free to start, no card/)[0]).toBeTruthy();
    expect(container.textContent).not.toMatch(/token|3-day|3 day/i);
  });
  it("research paper makes no foundation-model or benchmark claim", () => {
    const { container } = render(<CompanyPage slug="research" />);
    expect(container.textContent).toMatch(/does not train its own foundation model/);
    expect(container.textContent).toMatch(/@techreport\{ceyo2026system/);
  });
  it("advisors invents no names", () => {
    const { container } = render(<CompanyPage slug="advisors" />);
    expect(screen.getAllByText("OPEN SEAT")).toHaveLength(4);
    expect(container.textContent).toMatch(/Hamza Hassan Elgzairy/);
  });
});
