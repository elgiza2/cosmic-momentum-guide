import { ClientOnly } from "@tanstack/react-router";
import { SpaMount } from "@/lib/spaMount";
import { SEO_HOST } from "@/config/domains";
import CompanyPage, { COMPANY_PAGES, type CompanySlug } from "./CompanyPages";

/** Public company page: full content in server HTML, then the app mounts over it. */
export function companyRouteComponent(slug: CompanySlug) {
  return function CompanyRoute() {
    const page = <CompanyPage slug={slug} />;
    return <ClientOnly fallback={page}><SpaMount fallback={page} /></ClientOnly>;
  };
}

export function companyHead(slug: CompanySlug) {
  const doc = COMPANY_PAGES[slug];
  const title = `${doc.title} — Ceyo`;
  return { meta: [
    { title }, { name: "description", content: doc.description },
    { property: "og:title", content: title }, { property: "og:description", content: doc.description },
    { property: "og:type", content: "website" }, { property: "og:image", content: `https://${SEO_HOST}/og-image.jpg` },
    { property: "og:image:width", content: "1200" }, { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title }, { name: "twitter:description", content: doc.description },
    { name: "twitter:image", content: `https://${SEO_HOST}/og-image.jpg` },
    { property: "og:url", content: `https://${SEO_HOST}/${slug}` },
  ], links: [{ rel: "canonical", href: `https://${SEO_HOST}/${slug}` }] };
}
