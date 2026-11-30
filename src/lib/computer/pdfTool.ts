import { z } from "zod";

export const pdfInput = z.object({
  title: z.string().trim().max(200).default(""),
  content: z.string().min(1).max(200000),
  name: z.string().trim().regex(/^[\w\- .()\u0600-\u06FF]{1,80}\.pdf$/i).default("document.pdf"),
});

/** Python (fpdf2 + HarfBuzz shaping) that renders light markdown to a real PDF with Arabic/RTL support. Data travels as base64 JSON, never as code. */
export function pdfScript(raw: unknown) {
  const input = pdfInput.parse(raw);
  const out = `/home/user/${input.name}`;
  const data = Buffer.from(JSON.stringify({ ...input, out }), "utf8").toString("base64");
  const script = `
import base64, json, os, re, subprocess, sys, urllib.request
subprocess.run([sys.executable, "-m", "pip", "-q", "install", "fpdf2", "uharfbuzz"], check=True)
from fpdf import FPDF
d = json.loads(base64.b64decode("${data}").decode("utf-8"))
fonts = "/home/user/fonts"; os.makedirs(fonts, exist_ok=True)
for fn, url in [("NotoNaskhArabic-Regular.ttf", "https://github.com/notofonts/notofonts.github.io/raw/main/fonts/NotoNaskhArabic/hinted/ttf/NotoNaskhArabic-Regular.ttf"), ("NotoSans-Regular.ttf", "https://github.com/notofonts/notofonts.github.io/raw/main/fonts/NotoSans/hinted/ttf/NotoSans-Regular.ttf"), ("NotoSans-Bold.ttf", "https://github.com/notofonts/notofonts.github.io/raw/main/fonts/NotoSans/hinted/ttf/NotoSans-Bold.ttf")]:
    p = os.path.join(fonts, fn)
    if not os.path.exists(p): urllib.request.urlretrieve(url, p)
pdf = FPDF(); pdf.set_margins(18, 18, 18); pdf.set_auto_page_break(True, 18); pdf.add_page()
pdf.add_font("Sans", "", os.path.join(fonts, "NotoSans-Regular.ttf")); pdf.add_font("Sans", "B", os.path.join(fonts, "NotoSans-Bold.ttf")); pdf.add_font("Arabic", "", os.path.join(fonts, "NotoNaskhArabic-Regular.ttf"))
pdf.set_fallback_fonts(["Arabic"]); pdf.set_text_shaping(True)
AR = re.compile(r"[\\u0600-\\u06FF]")
def line(text, size=11, bold=False, gap=2):
    pdf.set_font("Sans", "B" if bold else "", size)
    align = "R" if AR.search(text) else "L"
    pdf.multi_cell(0, size * 0.55, text, align=align, new_x="LMARGIN", new_y="NEXT"); pdf.ln(gap)
if d["title"]: line(d["title"], 20, True, 6)
for raw in d["content"].splitlines():
    t = raw.rstrip(); clean = re.sub(r"\\*\\*(.+?)\\*\\*", r"\\1", t)
    if not t.strip(): pdf.ln(3); continue
    m = re.match(r"^(#{1,3})\\s+(.*)", clean)
    if m: line(m.group(2), {1: 17, 2: 14, 3: 12}[len(m.group(1))], True, 3); continue
    if re.match(r"^\\s*\\|?\\s*:?-{3,}", clean): continue
    if clean.lstrip().startswith("|"): line("   ".join(c.strip() for c in clean.strip().strip("|").split("|")), 10); continue
    b = re.match(r"^\\s*[-*•]\\s+(.*)", clean)
    line(("• " + b.group(1)) if b else clean)
pdf.output(d["out"])
print(json.dumps({"path": d["out"], "pages": pdf.page_no()}))
`;
  return { script, out, name: input.name };
}
