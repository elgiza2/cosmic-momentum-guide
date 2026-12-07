import { createFileRoute } from "@tanstack/react-router";
import { Suspense, lazy } from "react";
import { showsLanding } from "@/config/domains";

// Landing domains (ceyo.si, ceyo.app) show the landing page; every other host
// is the Ceyo app. Both are lazy so the landing never downloads the app boot.
const isLanding = typeof window !== "undefined" && showsLanding(window.location.host, window.location.search);
// Start the app download as soon as this route loads, exactly like a static import.
const spaModule = typeof window !== "undefined" && !isLanding ? import("@/lib/spaMount") : null;
const SpaMount = lazy(() => (spaModule ?? import("@/lib/spaMount")).then((m) => ({ default: m.SpaMount })));
// Same early start for the landing chunk so the website paints one round-trip sooner.
const landingModule = isLanding ? import("@/components/landing/CeyoLanding") : null;
const CeyoLanding = lazy(() => landingModule ?? import("@/components/landing/CeyoLanding"));

function Home() {
  const landing = isLanding;
  return <Suspense fallback={<BootSkeleton />}>{landing ? <CeyoLanding /> : <SpaMount />}</Suspense>;
}

/** B5: a branded skeleton instead of a black screen while the app or landing chunk loads. */
function BootSkeleton() {
  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: 24, background: "#000", color: "#fff" }}>
      <style>{`@keyframes ceyo-boot-pulse { 0%,100% { opacity: .35 } 50% { opacity: 1 } }`}</style>
      <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: ".02em", animation: "ceyo-boot-pulse 1.6s ease-in-out infinite" }}>Ceyo</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "min(100%, 320px)" }}>
        <div style={{ height: 14, borderRadius: 999, background: "#262626", animation: "ceyo-boot-pulse 1.6s ease-in-out infinite" }} />
        <div style={{ height: 14, width: "72%", borderRadius: 999, background: "#262626", animation: "ceyo-boot-pulse 1.6s ease-in-out .2s infinite" }} />
        <div style={{ height: 14, width: "88%", borderRadius: 999, background: "#262626", animation: "ceyo-boot-pulse 1.6s ease-in-out .4s infinite" }} />
      </div>
      <div style={{ fontSize: 13, color: "#a3a3a3" }}>One moment…</div>
    </div>
  );
}

export const Route = createFileRoute("/")({
  ssr: false,
  component: Home,
  head: () => ({
    meta: [
      { title: "Ceyo — Your Personal Bots and Group Chats" },
      {
        name: "description",
        content:
          "Ceyo personal bots work on complete projects with isolated cloud computers, specialist teams, 1,000+ app connections, calls and a built-in wallet. Plans start at $20/month.",
      },
      { property: "og:title", content: "Ceyo — Your Personal Bots and Group Chats" },
      {
        property: "og:description",
        content:
          "Build a specialist team for complete projects with Ceyo. Explore isolated bot computers, integrations, calls, wallet and paid plans.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://ceyo.si/app-icon-512.png" },
      { property: "og:image:width", content: "512" },
      { property: "og:image:height", content: "512" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://ceyo.si/app-icon-512.png" },
      { name: "twitter:title", content: "Ceyo — Your Personal Bots and Group Chats" },
      {
        name: "twitter:description",
        content:
          "Build a specialist team for complete projects with Ceyo. Explore isolated bot computers, integrations, calls, wallet and paid plans.",
      },
    ],
  }),
});
