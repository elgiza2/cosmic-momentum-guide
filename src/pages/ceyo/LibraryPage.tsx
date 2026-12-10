import { useState } from "react";
import { ChevronLeft, Search } from "lucide-react";
import { ResourceList } from "@/components/agent/ResourceList";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useUserLang } from "@/lib/authI18n";
import "@/styles/ceyo.css";

/**
 * Global Library: every file the user's bots saved, across all bots
 * (ResourceList without a botId lists all of the owner's files).
 * This is the /library route — it did not exist, so the catch-all route sent
 * /library back home. Reachable from the hub More menu and the sidebar.
 */
export default function LibraryPage() {
  const goBack = useSmartBack("/");
  const lang = useUserLang();
  const ar = lang === "ar-eg";
  const [query, setQuery] = useState("");
  return (
    <section className="cx-sub">
      <header className="cx-sub-head">
        <button type="button" className="cx-circle cx-glass cx-lg" aria-label={ar ? "رجوع" : "Back"} onClick={goBack}>
          <ChevronLeft size={22} />
        </button>
        <h1>{ar ? "المكتبة" : "Library"}</h1>
      </header>
      <div style={{ padding: "4px 16px 8px" }}>
        <div style={{ position: "relative", maxWidth: 560 }}>
          <Search size={18} style={{ position: "absolute", insetInlineStart: 16, top: 17, color: "#8e8e90", pointerEvents: "none" }} />
          <input
            className="cx-field"
            style={{ paddingInlineStart: 44 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={ar ? "ابحث في الملفات…" : "Search files…"}
            aria-label={ar ? "ابحث في الملفات" : "Search files"}
          />
        </div>
      </div>
      <ResourceList kind="files" query={query} />
    </section>
  );
}
