import { Helmet } from "react-helmet-async";
import { LOCALES, type LocaleCode, getLocale } from "@/lib/landing/i18n/locales";
import { translateExactText, useUserLang, type AuthLang } from "@/lib/authI18n";

interface SEOHeadProps {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: string;
  noindex?: boolean;
  locale?: LocaleCode;
  /** When true, emits hreflang alternates for all landing locales. */
  emitLandingAlternates?: boolean;
}

// Canonicals and alternates use absolute URLs: the current origin in the
// browser (so each host canonicalises to itself), https://ceyo.si during
// server rendering. The old "/" value produced protocol-relative canonicals
// like "//auth".
const SITE_URL = typeof window !== "undefined" && window.location.origin ? window.location.origin : "https://ceyo.si";
const DEFAULT_IMAGE = "https://ceyo.si/app-icon-512.png";

const SEOHead = ({
  title,
  description,
  path,
  image,
  type = "website",
  noindex = false,
  locale,
  emitLandingAlternates = false,
}: SEOHeadProps) => {
  const meta = locale ? getLocale(locale) : undefined;

  const brandName = "Ceyo SI";

  const isHomePath = path === "/" || (meta && path === meta.path);
  const fullTitle = isHomePath ? title : `${title} | ${brandName}`;
  const canonical = `${SITE_URL}${path || "/"}`;
  const ogImage = image || DEFAULT_IMAGE;
  // If SEOHead has an explicit locale (localized landing routes), use it.
  // Otherwise defer to the visitor's chosen language (English or Egyptian
  // Arabic) so <html lang/dir> stays in sync with the in-app dictionary.
  const savedLang = useUserLang();
  const htmlLang = meta?.hreflang ?? (savedLang === "ar-eg" ? "ar-EG" : savedLang);
  const htmlDir = meta?.dir ?? (["ar-eg", "fa", "ur"].includes(savedLang) ? "rtl" : "ltr");
  const ogLocale = meta?.ogLocale ?? (savedLang === "ar-eg" ? "ar_EG" : "en_US");
  const effectiveLang = (meta?.code ?? savedLang) as AuthLang | undefined;

  const localizedTitle = effectiveLang ? translateExactText(title, effectiveLang) : title;
  const localizedDescription = effectiveLang
    ? translateExactText(description, effectiveLang)
    : description;
  const localizedFullTitle = isHomePath ? localizedTitle : `${localizedTitle} | ${brandName}`;

  return (
    <Helmet>
      <html lang={htmlLang} dir={htmlDir} />

      <title>{localizedFullTitle}</title>
      <meta name="description" content={localizedDescription} />
      <link rel="canonical" href={canonical} />
      {noindex && <meta name="robots" content="noindex,nofollow" />}

      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonical} />
      <meta property="og:title" content={localizedFullTitle} />
      <meta property="og:description" content={localizedDescription} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:site_name" content={brandName} />
      <meta property="og:locale" content={ogLocale} />
      {meta?.code !== "en" && <meta property="og:locale:alternate" content="en_US" />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={localizedFullTitle} />
      <meta name="twitter:description" content={localizedDescription} />
      <meta name="twitter:image" content={ogImage} />

      {emitLandingAlternates && (
        <>
          {LOCALES.map((l) => (
            <link
              key={l.code}
              rel="alternate"
              hrefLang={l.hreflang}
              href={`${SITE_URL}${l.path || "/"}`}
            />
          ))}
          <link rel="alternate" hrefLang="x-default" href={`${SITE_URL}/`} />
        </>
      )}
    </Helmet>
  );
};

export default SEOHead;
