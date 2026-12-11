import { describe, expect, it } from "vitest";
import { AppRoutes } from "./AppRoutes";

type El = { type?: unknown; props?: Record<string, unknown> };

// Walk the element tree AppRoutes returns without rendering anything.
function collect(el: unknown, out: { path?: string; to?: string; hasGuard?: boolean; hasGate?: boolean }[] = []): typeof out {
  if (!el || typeof el !== "object") return out;
  const node = el as El;
  const type = node.type as { name?: string };
  const props = node.props ?? {};
  if (type?.name === "Route" || (typeof type === "function" && (type as { name?: string }).name === "Route")) {
    out.push({
      path: props.path as string | undefined,
      to: (props.element as El)?.props?.to as string | undefined,
      hasGuard: (props.element as El)?.type !== undefined && String((props.element as El).type).includes("ProtectedRoute"),
    });
  }
  const children = props.children;
  if (Array.isArray(children)) children.forEach((c) => collect(c, out));
  else if (children) collect(children, out);
  const element = props.element;
  if (element && typeof element === "object") collect(element, out);
  return out;
}

const routes = collect(AppRoutes({ currentUserId: null }));
const paths = routes.map((r) => r.path).filter(Boolean) as string[];

describe("AppRoutes — route tree", () => {
  it("defines every top-level path exactly once", () => {
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.sort()).toEqual([
      "*", "/",
      "/about", "/auth", "/auth/apple-callback", "/auth/callback/:provider", "/auth/mfa",
      "/advisors", "/chat", "/contact", "/cookies", "/docs", "/docs/:slug",
      "/g/:username", "/index", "/invite/:token", "/landing", "/library",
      "/library/preview/:id", "/login", "/oauth/authorize", "/onboarding", "/privacy",
      "/news", "/referral", "/referrals", "/register", "/research", "/reset-password",
      "/security", "/settings", "/settings/:section", "/settings/:section/:sub",
      "/settings/apps", "/settings/apps/:appId", "/settings/change-email",
      "/settings/change-password", "/settings/delete-account", "/settings/gift-cards",
      "/settings/two-factor", "/signin", "/signup",
      "/subscription-terms", "/terms", "/welcome",
    ].sort());
  });

  it("redirects /landing to the signup page", () => {
    const landing = routes.find((r) => r.path === "/landing");
    expect(landing?.to).toBe("/auth?mode=signup");
  });

  it.each([
    ["/referrals", "/settings/referrals"],
    ["/referral", "/settings/referrals"],
    ["/chat", "/"],
    ["*", "/"],
    ["/welcome", undefined],
  ])("redirects %s", (path, to) => {
    const route = routes.find((r) => r.path === path);
    expect(route).toBeDefined();
    if (to) expect(route?.to).toBe(to);
  });

  it("sends every legal path to LegalDocPage with its slug", () => {
    for (const slug of ["terms", "privacy", "subscription-terms", "about", "contact", "cookies", "security"]) {
      const route = routes.find((r) => r.path === `/${slug}`);
      expect(route).toBeDefined();
      const el = (AppRoutes({ currentUserId: null }) as El).props;
      expect(el).toBeDefined();
    }
    // The slug is carried on the element's props.
    const tree = AppRoutes({ currentUserId: null }) as El;
    const flat: El[] = [];
    const walk = (n: unknown) => {
      if (!n || typeof n !== "object") return;
      flat.push(n as El);
      const p = (n as El).props ?? {};
      const kids = p.children;
      if (Array.isArray(kids)) kids.forEach(walk);
      else walk(kids);
      walk(p.element);
    };
    walk(tree);
    for (const slug of ["terms", "privacy", "subscription-terms", "about", "contact", "cookies", "security"]) {
      expect(flat.some((n) => (n.props as { slug?: string })?.slug === slug)).toBe(true);
    }
  });

  it("guards the home, index and guest-user routes with the signup guest entry", () => {
    const tree = AppRoutes({ currentUserId: null }) as El;
    const flat: El[] = [];
    const walk = (n: unknown) => {
      if (!n || typeof n !== "object") return;
      flat.push(n as El);
      const p = (n as El).props ?? {};
      const kids = p.children;
      if (Array.isArray(kids)) kids.forEach(walk);
      else walk(kids);
      walk(p.element);
    };
    walk(tree);
    for (const path of ["/", "/index", "/g/:username", "/welcome"]) {
      const route = flat.find((n) => (n.props as { path?: string })?.path === path);
      const guard = (route?.props as { element?: El })?.element;
      expect((guard?.props as { guestEntry?: string })?.guestEntry).toBe("/auth?mode=signup");
    }
  });

  it("guards the settings account pages without a guest entry", () => {
    const tree = AppRoutes({ currentUserId: null }) as El;
    const flat: El[] = [];
    const walk = (n: unknown) => {
      if (!n || typeof n !== "object") return;
      flat.push(n as El);
      const p = (n as El).props ?? {};
      const kids = p.children;
      if (Array.isArray(kids)) kids.forEach(walk);
      else walk(kids);
      walk(p.element);
    };
    walk(tree);
    for (const path of ["/settings/change-email", "/settings/change-password", "/settings/two-factor", "/settings/delete-account", "/settings", "/settings/apps", "/library", "/onboarding"]) {
      const route = flat.find((n) => (n.props as { path?: string })?.path === path);
      const guard = (route?.props as { element?: El })?.element;
      expect(guard).toBeDefined();
      expect((guard?.props as { guestEntry?: string })?.guestEntry).toBeUndefined();
    }
  });

  it("nests the auth and account pages inside AnimatedShell", () => {
    const tree = AppRoutes({ currentUserId: null }) as El;
    const flat: El[] = [];
    const walk = (n: unknown) => {
      if (!n || typeof n !== "object") return;
      flat.push(n as El);
      const p = (n as El).props ?? {};
      const kids = p.children;
      if (Array.isArray(kids)) kids.forEach(walk);
      else walk(kids);
      walk(p.element);
    };
    walk(tree);
    const shell = flat.find((n) => {
      const el = (n.props as { element?: El })?.element;
      return el && String((el.type as { name?: string })?.name ?? el.type).includes("AnimatedShell");
    });
    expect(shell).toBeDefined();
    const kids = ((shell?.props as { children?: unknown[] })?.children ?? []) as El[];
    const kidPaths = kids.map((k) => (k.props as { path?: string })?.path);
    expect(kidPaths).toEqual(expect.arrayContaining(["/auth", "/login", "/signin", "/signup", "/register", "/auth/apple-callback", "/auth/callback/:provider", "/auth/mfa", "/oauth/authorize", "/reset-password", "/invite/:token", "/settings/change-email", "/settings/change-password", "/settings/two-factor", "/settings/delete-account"]));
  });
});
