import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const artifactMocks = vi.hoisted(() => ({ loadSavedFileByName: vi.fn(), downloadSavedFile: vi.fn() }));
vi.mock("@/lib/computer/artifactClient", () => ({
  loadSavedFileByName: artifactMocks.loadSavedFileByName,
  downloadSavedFile: artifactMocks.downloadSavedFile,
}));

import { FormattedAnswer } from "./FormattedAnswer";

/** What the user actually sees when the model answers with a drawing. */
describe("in-chat drawings", () => {
  it("renders a widget fence as a sandboxed picture, never as source", async () => {
    render(
      <FormattedAnswer
        text={'Here is your chart:\n\n```widget\n<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>\n```\n'}
      />,
    );
    const frame = await waitFor(() => {
      const el = document.querySelector("iframe.cx-visual-widget") as HTMLIFrameElement | null;
      expect(el).toBeTruthy();
      return el!;
    });
    expect(frame.getAttribute("sandbox")).toBe("allow-scripts");
    expect(frame.getAttribute("srcdoc")).toContain("<rect");
    expect(screen.queryByText(/<svg/)).toBeNull();
  });

  it("shows an openui fence as plain code because nothing renders that format yet", () => {
    render(<FormattedAnswer text={'```openui\nroot = Col([Title("Hi")], 4)\n```\n'} />);
    expect(screen.getByText(/root = Col/)).toBeInTheDocument();
    expect(document.querySelector("iframe.cx-visual-widget")).toBeNull();
  });

  it("shows a legacy ui JSON fence as plain code because nothing renders that format yet", () => {
    render(<FormattedAnswer text={'```ui\n{"type":"chart","items":[{"label":"a","value":1}]}\n```\n'} />);
    expect(screen.getByText(/"type":"chart"/)).toBeInTheDocument();
    expect(document.querySelector("iframe.cx-visual-widget")).toBeNull();
  });
});

describe("readable answers", () => {
  it("draws inline and display LaTeX, including backslash delimiters", () => {
    const { container } = render(<FormattedAnswer text={"Euler: \\(e^{i\\pi}+1=0\\)\n\n\\[\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}\\]"} />);
    expect(container.querySelectorAll(".katex")).toHaveLength(2);
    expect(container.querySelector(".katex-display")).toBeInTheDocument();
    expect(container.querySelector(".katex-html")?.textContent).not.toContain("\\frac");
  });

  it("leaves LaTeX-looking code unchanged", () => {
    const { container } = render(<FormattedAnswer text={"```tex\n\\(x^2\\)\n```"} />);
    expect(container.querySelector(".katex")).toBeNull();
    expect(screen.getByText("\\(x^2\\)")).toBeInTheDocument();
  });

  it("shows a web source as a titled capsule with the site's favicon", () => {
    render(<FormattedAnswer text={"Read [Ceyo launch notes](https://example.com/news/ceyo)."} />);
    const link = screen.getByRole("link", { name: /Ceyo launch notes/ });
    expect(link).toHaveAttribute("data-source-link");
    expect(link.querySelector("img")).toHaveAttribute("src", "https://icons.duckduckgo.com/ip3/example.com.ico");
  });
});

import { normalizeMathDelimiters } from "./mathAnswer";
import { FILE_LINK } from "./ChatLink";
describe("prices and file links", () => {
  it("keeps $ amounts as plain text, not math", () => {
    const { container } = render(<FormattedAnswer text={"Tickets cost $10-$12, or US$200."} />);
    expect(container.textContent).toContain("$10-$12, or US$200.");
    expect(container.querySelector(".katex")).toBeNull();
  });
  it("still renders \\( \\) math", () => {
    expect(normalizeMathDelimiters("\\(x^2\\)")).toBe("$$x^2$$");
  });
  it("treats bot file paths as downloads", () => {
    expect(FILE_LINK.test("/home/user/fibonacci.csv")).toBe(true);
    expect(FILE_LINK.test("report.pdf")).toBe(true);
    expect(FILE_LINK.test("/settings/referrals")).toBe(false);
  });
});

/** Images the model pastes into its reply must never sit as a broken icon. */
describe("images pasted into a reply", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => "blob:mock-image");
    URL.revokeObjectURL = vi.fn();
  });

  it("shows a web image and replaces it with a link when it fails to load", () => {
    const { container } = render(<FormattedAnswer text={"Here it is:\n\n![a cat](https://example.com/cat.png)\n"} />);
    const img = container.querySelector("img.cx-md-image") as HTMLImageElement;
    expect(img).toHaveAttribute("src", "https://example.com/cat.png");
    fireEvent.error(img);
    expect(screen.getByRole("link", { name: "Open image" })).toHaveAttribute("href", "https://example.com/cat.png");
    expect(container.querySelector("img.cx-md-image")).toBeNull();
  });

  it("resolves a bot file path through saved artifacts instead of a broken <img>", async () => {
    artifactMocks.loadSavedFileByName.mockResolvedValue({ blob: new Blob(["x"], { type: "image/png" }), mime: "image/png", name: "cat.png" });
    render(<FormattedAnswer text={"Here it is:\n\n![a cat](/home/user/cat.png)\n"} />);
    const img = await screen.findByAltText("a cat");
    expect(img).toHaveAttribute("src", "blob:mock-image");
    expect(artifactMocks.loadSavedFileByName).toHaveBeenCalledWith("/home/user/cat.png");
  });

  it("offers a download instead of a broken icon when the file is not saved", async () => {
    artifactMocks.loadSavedFileByName.mockResolvedValue(null);
    render(<FormattedAnswer text={"Here it is:\n\n![a cat](/home/user/cat.png)\n"} />);
    expect(await screen.findByRole("button", { name: "Download" })).toBeInTheDocument();
    expect(document.querySelector('img[src="/home/user/cat.png"]')).toBeNull();
  });

  it("renders a data-URL image directly", () => {
    const { container } = render(<FormattedAnswer text={"![tiny](data:image/png;base64,iVBORw0KGgo=)\n"} />);
    expect(container.querySelector("img.cx-md-image")).toHaveAttribute("src", "data:image/png;base64,iVBORw0KGgo=");
  });
});
