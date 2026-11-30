import { createFileRoute } from "@tanstack/react-router";

const noStore = { "Cache-Control": "no-store" };

/** Home-screen tools (link summary, day plan, scanned-text clean-up) for the signed-in phone app. */
async function handle(request: Request) {
  const { authenticate } = await import("@/lib/ceyo/auth.server");
  const auth = await authenticate(request).catch(() => null);
  if (!auth) return Response.json({ error: "Please sign in" }, { status: 401, headers: noStore });
  const { quickToolInput, linkFromInput, quickToolMessages } = await import("@/lib/quickTools/quickTool");
  const parsed = quickToolInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400, headers: noStore });
  const { tool, input, operationId } = parsed.data;
  let page: { title: string; text: string } | undefined;
  if (tool === "link") {
    const url = linkFromInput(input);
    if (!url) return Response.json({ error: "Paste a link that starts with https://" }, { status: 400, headers: noStore });
    const { readUrls } = await import("@/lib/search/readUrlCore");
    const [result] = await readUrls([url], 9000).catch(() => []);
    if (!result || result.error || !result.text.trim()) return Response.json({ error: "That page could not be read" }, { status: 422, headers: noStore });
    page = { title: result.title, text: result.text };
  }
  const { checkUsageAvailable, chargeUsage, usageFailure } = await import("@/lib/ceyo/usage.server");
  try {
    await checkUsageAvailable(auth.db);
    await chargeUsage(auth.userId, `quick-tool:${operationId}`);
  } catch (error) {
    return usageFailure(error);
  }
  const { generateCerebrasChatCompletion } = await import("@/lib/ceyo/cerebrasCompletion.server");
  try {
    const completion = await generateCerebrasChatCompletion(quickToolMessages(tool, input, page), AbortSignal.timeout(45000));
    const text = completion.choices[0]?.message.content?.trim() ?? "";
    if (!text) return Response.json({ error: "No answer came back. Please try again." }, { status: 502, headers: noStore });
    return Response.json({ text }, { headers: noStore });
  } catch {
    console.error("quick-tool completion failed");
    return Response.json({ error: "Ceyo is unavailable right now. Please try again." }, { status: 503, headers: noStore });
  }
}

export const Route = createFileRoute("/api/quick-tool")({
  server: { handlers: { POST: async ({ request }) => handle(request) } },
});
