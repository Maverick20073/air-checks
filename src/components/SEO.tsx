import { useEffect } from "react";

interface SEOProps {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

const SITE_URL = "https://air-checks.lovable.app";

const setMeta = (selector: string, attr: string, value: string, create: () => HTMLElement) => {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
};

const SEO = ({ title, description, path, type = "website", jsonLd }: SEOProps) => {
  useEffect(() => {
    const url = `${SITE_URL}${path}`;
    document.title = title;

    setMeta('meta[name="description"]', "content", description, () => {
      const m = document.createElement("meta");
      m.setAttribute("name", "description");
      return m;
    });
    setMeta('link[rel="canonical"]', "href", url, () => {
      const l = document.createElement("link");
      l.setAttribute("rel", "canonical");
      return l;
    });

    const ogTags: Array<[string, string]> = [
      ["og:title", title],
      ["og:description", description],
      ["og:url", url],
      ["og:type", type],
      ["twitter:title", title],
      ["twitter:description", description],
    ];
    ogTags.forEach(([prop, content]) => {
      const isOg = prop.startsWith("og:");
      const sel = isOg ? `meta[property="${prop}"]` : `meta[name="${prop}"]`;
      setMeta(sel, "content", content, () => {
        const m = document.createElement("meta");
        m.setAttribute(isOg ? "property" : "name", prop);
        return m;
      });
    });

    let ldScript: HTMLScriptElement | null = null;
    if (jsonLd) {
      ldScript = document.createElement("script");
      ldScript.type = "application/ld+json";
      ldScript.dataset.seo = "route";
      ldScript.text = JSON.stringify(jsonLd);
      document.head.appendChild(ldScript);
    }

    return () => {
      if (ldScript) ldScript.remove();
    };
  }, [title, description, path, type, jsonLd]);

  return null;
};

export default SEO;
