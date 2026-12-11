function browserHandoff(result: string): boolean {
  try {
    const parsed: unknown = JSON.parse(result);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return false;
    const value = parsed as Record<string, unknown>;
    return value.type === "ceyo.browser_login" || value.handoff === "ceyo.browser_login" ||
      (value.type === "ceyo.widget" && value.widget === "browser_handoff");
  } catch { return false; }
}

/** Pause only after a successful interactive result, never after a failed tool. */
export function isInteractiveHandoff(toolName: string, status: string, result: string): boolean {
  if (status !== "ok") return false;
  if (toolName === "browser") return browserHandoff(result) || approvalCard(result);
  if (toolName === "ask_user" || toolName === "connect_app") return true;
  if (toolName === "http_request" || toolName === "dispatch_webhook") return approvalCard(result);
  return toolName === "request_integration_action" && !/"executed"\s*:\s*true/.test(result);
}

/** A site-action approval card (browser/http/webhook gate) pauses the turn. */
function approvalCard(result: string): boolean {
  try {
    const parsed: unknown = JSON.parse(result);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return false;
    const value = parsed as Record<string, unknown>;
    return value.type === "ceyo.widget" && value.widget === "action_approval";
  } catch { return false; }
}

function resultPart(event: Record<string, unknown>) {
  if (event.type !== "agent.tool_result" || !event.part || typeof event.part !== "object") return null;
  const part = event.part as Record<string, unknown>;
  if (typeof part.tool_name !== "string" || typeof part.status !== "string" || typeof part.result !== "string") return null;
  return { toolName: part.tool_name, status: part.status, result: part.result };
}

export function hasInteractiveHandoff(events: readonly Record<string, unknown>[]): boolean {
  return events.some((event) => {
    const part = resultPart(event);
    return part !== null && isInteractiveHandoff(part.toolName, part.status, part.result);
  });
}

/** Waiting for sign-in is not successful completion of the user's task. */
export function needsBrowserLogin(events: readonly Record<string, unknown>[]): boolean {
  return events.some((event) => {
    const part = resultPart(event);
    return part?.toolName === "browser" && isInteractiveHandoff(part.toolName, part.status, part.result);
  });
}