/**
 * The "Ajouter à Wardrobe" bookmarklet. It runs on the product page, in the
 * user's own browser, where the page is already loaded, so sites that refuse
 * server-side requests still work. It sends what it finds to the wardrobe
 * page in the URL fragment, which never reaches a server.
 *
 * Kept as plain ES2020 in a string: it must not depend on the app's bundle.
 */
const SOURCE = String.raw`(async () => {
const APP = "__APP_ORIGIN__";
const popup = window.open("about:blank", "_blank");
const d = document, L = location;
const meta = (n) => d.querySelector('meta[property="' + n + '"],meta[name="' + n + '"]')?.content || undefined;
const text = (v) => typeof v === "string" ? v : Array.isArray(v) ? v.map(text).filter(Boolean).join(", ") || undefined : v && typeof v === "object" ? text(v.name) : undefined;
const photos = [], seen = new Set();
const add = (u, plain) => {
  if (typeof u !== "string" || !u) return;
  try { u = new URL(u, L.href).href; } catch { return; }
  if (!/^https?:/.test(u)) return;
  const key = u.split("?")[0];
  if (seen.has(key)) return;
  seen.add(key);
  photos.push(plain ? { url: u, plain: true } : { url: u });
};
const collect = (v) => { if (typeof v === "string") add(v); else if (Array.isArray(v)) v.forEach(collect); else if (v && typeof v === "object") collect(v.url || v.contentUrl); };
let p;
const find = (v) => {
  if (p || !v || typeof v !== "object") return;
  if (Array.isArray(v)) return v.forEach(find);
  if (v["@graph"]) find(v["@graph"]);
  const types = [].concat(v["@type"]).map((t) => String(t).toLowerCase());
  if (types.includes("product") || types.includes("productgroup")) p = v;
};
d.querySelectorAll('script[type="application/ld+json"]').forEach((s) => { try { find(JSON.parse(s.textContent)); } catch {} });
p = p || {};
const offer = [].concat(p.offers || [])[0] || {};
const out = {
  name: text(p.name) || meta("og:title") || d.querySelector("h1")?.textContent || d.title,
  brand: text(p.brand) || meta("product:brand") || meta("og:site_name") || L.hostname.replace(/^www\./, "").split(".")[0].replace(/^./, (c) => c.toUpperCase()),
  color: text(p.color) || meta("product:color"),
  material: text(p.material) || meta("product:material"),
  description: text(p.description) || meta("og:description"),
  currency: offer.priceCurrency || meta("product:price:currency"),
  sourceUrl: L.href,
};
const price = parseFloat(String(offer.price ?? offer.lowPrice ?? meta("product:price:amount") ?? "").replace(",", "."));
if (price > 0) out.priceCents = Math.round(price * 100);
try {
  const id = /p(\d+)\.html/.exec(L.pathname)?.[1];
  const itx = window.inditex || {};
  // The page states its store; the resource list is a fallback, capped at 250 entries.
  const api = itx.iStoreId && itx.iCatalogId ? [, itx.iStoreId, itx.iCatalogId, itx.iLangId ?? -1] : performance.getEntriesByType("resource").map((e) => /\/itxrest\/\d+\/catalog\/store\/(\d+)\/(\d+)\/.*languageId=(-?\d+)/.exec(e.name)).find(Boolean);
  if (id && api) {
    const j = await (await fetch("/itxrest/2/catalog/store/" + api[1] + "/" + api[2] + "/category/0/product/" + id + "/detail?languageId=" + api[3])).json();
    const colorId = new URLSearchParams(L.search).get("colorId");
    const colors = j.detail?.colors || [];
    const c = colors.find((x) => x.id === colorId) || colors[0];
    if (j.name) {
      out.name = j.name;
      out.brand = L.hostname.replace(/^www\./, "").split(".")[0].replace(/^./, (x) => x.toUpperCase());
    }
    out.description = undefined;
    if (c) {
      if (c.name) out.color = c.name;
      const parts = (c.composition || j.detail.composition || []).flatMap((z) => z.composition || []).filter((z) => z.name).map((z) => (z.percentage ? z.percentage + " % " : "") + z.name);
      if (parts.length) out.material = parts.join(", ");
      const cents = Number(c.sizes?.[0]?.price);
      if (cents > 0) { out.priceCents = cents; out.currency = out.currency || "EUR"; }
    }
    const set = (j.detail?.xmedia || []).find((s) => s.path === "/" + c?.id) || j.detail?.xmedia?.[0];
    const medias = set?.xmediaItems?.[0]?.medias || [];
    medias.filter((m) => m.clazz === 1).forEach((m) => {
      const u = m.url || m.extraInfo?.url;
      if (u) add(u + (u.includes("?") ? "&" : "?") + "w=1200", m.extraInfo?.productionType === "PLAIN");
    });
  }
} catch {}
try {
  // Zara puts the whole product in window.zara; "plain" photos show the garment alone.
  const z = window.zara?.viewPayload?.product;
  const zcs = z?.detail?.colors || [];
  if (zcs.length) {
    const v1 = new URLSearchParams(L.search).get("v1");
    const zc = zcs.find((x) => String(x.productId) === v1) || zcs[0];
    if (z.name) out.name = z.name;
    out.brand = "Zara";
    if (zc.name) out.color = zc.name;
    if (zc.price > 0) { out.priceCents = zc.price; out.currency = out.currency || "EUR"; }
    const parts = z.detail.detailedComposition?.parts || [];
    const material = parts.map((part) => {
      const list = (part.components || []).filter((x) => x.material).map((x) => (parseInt(x.percentage) ? parseInt(x.percentage) + " % " : "") + x.material).join(", ");
      return list && parts.length > 1 && part.description ? part.description.toLowerCase() + " : " + list : list;
    }).filter(Boolean).join(" ; ");
    if (material) out.material = material;
    const images = (zc.xmedia || []).filter((m) => m.type === "image" && m.url);
    images.sort((a, b) => (b.kind === "plain") - (a.kind === "plain"));
    images.forEach((m) => add(m.url.replace("{width}", "1200"), m.kind === "plain"));
  }
} catch {}
if (out.name && out.name === out.name.toUpperCase()) out.name = out.name.charAt(0) + out.name.slice(1).toLowerCase();
if (!photos.length) { collect(p.image); add(meta("og:image")); }
if (photos.length < 2) d.querySelectorAll("img").forEach((i) => { if (i.naturalWidth >= 300 && i.naturalHeight >= 300) add(i.currentSrc || i.src); });
if (!out.material) {
  const lines = (d.body.innerText || "").split("\n").map((s) => s.trim());
  for (let i = 0; i < lines.length && !out.material; i++) {
    const found = []; let sum = 0;
    for (let k = i; k < lines.length && sum < 100; k++) {
      const m = /^(\d{1,3}) ?% ([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ -]{1,30})$/.exec(lines[k]);
      if (!m) break;
      found.push(m[1] + " % " + m[2].toLowerCase());
      sum += Number(m[1]);
    }
    if (sum === 100) out.material = found.join(", ");
  }
}
out.photos = photos.slice(0, 10);
const target = APP + "/wardrobe#import=" + encodeURIComponent(JSON.stringify(out));
if (popup) popup.location.href = target; else L.href = target;
})();`;

export function bookmarkletSource(appOrigin: string) {
  return SOURCE.replace("__APP_ORIGIN__", appOrigin)
    .split("\n")
    .map((line) => line.trim())
    .join("\n");
}

export function bookmarkletHref(appOrigin: string) {
  return "javascript:" + encodeURIComponent(bookmarkletSource(appOrigin));
}
