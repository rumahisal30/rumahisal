export interface SeoMetadata {
  title: string;
  description: string;
  image?: string;
  url?: string;
  jsonLd?: Record<string, unknown>;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applySeoMetadata(meta: SeoMetadata) {
  document.title = meta.title;

  const canonicalUrl =
    meta.url || `${window.location.origin}${window.location.pathname}`;
  const ogImage = meta.image
    ? meta.image.startsWith('http')
      ? meta.image
      : `${window.location.origin}${meta.image}`
    : `${window.location.origin}/src/assets/images/hero_jakarta_residence_1795589226743.jpg`;

  upsertMeta('name', 'description', meta.description);
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);
  upsertMeta('name', 'twitter:image', ogImage);

  let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);

  const existingScript = document.getElementById('rumahisal-jsonld');
  if (meta.jsonLd) {
    let script = existingScript as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'rumahisal-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(meta.jsonLd);
  } else if (existingScript) {
    existingScript.remove();
  }
}
