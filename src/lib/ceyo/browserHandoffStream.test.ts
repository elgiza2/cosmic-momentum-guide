import { afterEach, describe, expect, it, vi } from "vitest";
import { Route } from "../../routes/api/ceyo-chat";

const fixtures = vi.hoisted(() => ({
  run: vi.fn(),
  upsert: vi.fn(),
  conversationId: "11111111-1111-4111-8111-111111111111",
}));

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock("./auth.server", () => ({ authenticate: async () => ({ userId: "owner", db }) }));
vi.mock("./usage.server", () => ({ getUsageStatus: async () => ({ hasAccess: true }) }));
vi.mock("./agentLoop.server", () => ({ runAgentLoop: fixtures.run }));
vi.mock("./workspaceTools.server", () => ({ workspaceTools: () => [] }));
vi.mock("./prompt", () => ({ agentPrompt: () => "Partner" }));
vi.mock("./phonePush", () => ({ previewText: () => "" }));

const db = {
  from(table: string) {
    const data = table === "conversations" ? { id: fixtures.conversationId, bot_id: null, group_id: null }
      : table === "profiles" ? { primary_bot_id: null }
      : [];
    const query = {
      select: () => query, eq: () => query, order: () => query, limit: () => query,
      gt: () => query, contains: () => query, is: () => query,
      insert: () => query, update: () => query, delete: () => query,
      upsert: (row: unknown) => { fixtures.upsert(row); return query; },
      maybeSingle: async () => ({ data, error: null }),
      then: (resolve: (result: { data: unknown; error: null }) => unknown) => Promise.resolve(resolve({ data, error: null })),
    };
    return query;
  },
};

const handler = (Route as unknown as { server: { handlers: { POST: (args: { request: Request }) => Promise<Response> } } }).server.handlers.POST;

describe("browser handoff stream persistence", () => {
  afterEach(() => vi.clearAllMocks());

  it.each(["login", "show_user"])("saves a text-free %s card and ends without session.error", async (action) => {
    const result = JSON.stringify({ type: "ceyo.widget", widget: "browser_handoff", handoff: "ceyo.browser_login" });
    fixtures.run.mockImplementation(async (_system, _history, emit) => {
      emit({ id: "call", type: "agent.tool_use", part: { tool_name: "browser", args: { action } } });
      emit({ id: "result", type: "agent.tool_result", part: { tool_name: "browser", status: "ok", result } });
      return "";
    });
    const response = await handler({ request: new Request("http://localhost/api/ceyo-chat", {
      method: "POST", body: JSON.stringify({ conversationId: fixtures.conversationId }),
    }) });
    const stream = await response.text();
    const events = stream.split("\n").filter((line) => line.startsWith("data: ")).map((line) => JSON.parse(line.slice(6)) as Record<string, unknown>);
    expect(events.some((event) => event.type === "session.error")).toBe(false);
    expect(events.find((event) => event.type === "session.status_idle")?.stop_reason).toEqual({ type: "end_turn" });
    expect(fixtures.upsert).toHaveBeenCalledWith(expect.objectContaining({
      content: "", metadata: expect.objectContaining({ transcript: expect.arrayContaining([
        expect.objectContaining({ type: "agent.tool_result", part: expect.objectContaining({ result }) }),
      ]) }),
    }));
    expect(fixtures.run).toHaveBeenCalledTimes(1);
  });

  it("still sends session.error for a truly empty answer without a card", async () => {
    fixtures.run.mockResolvedValue("");
    const response = await handler({ request: new Request("http://localhost/api/ceyo-chat", {
      method: "POST", body: JSON.stringify({ conversationId: fixtures.conversationId }),
    }) });
    const stream = await response.text();
    expect(stream).toContain('"type":"session.error"');
    expect(fixtures.upsert).toHaveBeenCalledWith(expect.objectContaining({ metadata: expect.objectContaining({ incomplete: true }) }));
  });
});