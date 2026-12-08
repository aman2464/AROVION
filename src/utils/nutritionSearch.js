// Global Nutrition Search & Brand Sanitizer (OpenFoodFacts API)
// Strips retail/supermarket shop names, corporate legal suffixes, and duplicate brand labels

const RETAIL_SHOP_BLOCKLIST = new Set([
  "picard",
  "carrefour",
  "walmart",
  "great value",
  "tesco",
  "sainsbury",
  "sainsburys",
  "sainsbury's",
  "asda",
  "morrisons",
  "aldi",
  "lidl",
  "costco",
  "kirkland",
  "kirkland signature",
  "target",
  "good & gather",
  "market pantry",
  "kroger",
  "trader joe",
  "trader joes",
  "trader joe's",
  "whole foods",
  "whole foods market",
  "365",
  "safeway",
  "publix",
  "auchan",
  "leclerc",
  "e.leclerc",
  "intermarche",
  "intermarché",
  "monoprix",
  "casino",
  "franprix",
  "super u",
  "u",
  "rewe",
  "edeka",
  "penny",
  "netto",
  "migros",
  "coop",
  "mercadona",
  "dia",
  "marks & spencer",
  "m&s",
  "waitrose",
  "dmart",
  "d-mart",
  "reliance",
  "reliance fresh",
  "smart bazaar",
  "big bazaar",
  "bigbasket",
  "fresho",
  "bb royal",
  "bb popular",
  "blinkit",
  "zepto",
  "instamart",
  "more",
  "spencer",
  "spencer's",
  "nature's basket",
  "amazon",
  "fresh",
  "no brand",
  "generic",
  "unknown",
  "store brand",
]);

function cleanBrandName(rawBrands) {
  if (!rawBrands || typeof rawBrands !== "string") return "";

  // OpenFoodFacts often comma-separates multiple tags; take the primary one
  const primary = rawBrands.split(",")[0].trim();
  if (!primary) return "";

  // Strip corporate/legal suffixes (e.g., "Barilla G. e R. Fratelli SpA" -> "Barilla")
  let cleaned = primary
    .replace(/\b(g\.\s*e\s*r\.\s*fratelli|fratelli)\b/gi, "")
    .replace(
      /\b(s\.?p\.?a\.?|pvt\.?\s*ltd\.?|ltd\.?|limited|inc\.?|corp\.?|corporation|llc|gmbh|s\.?a\.?|b\.?v\.?|plc|co\.?)\b/gi,
      ""
    )
    .replace(/[,.-]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (!cleaned || cleaned.length < 2) return "";

  // Exclude retail supermarkets & grocery shop names
  const normalized = cleaned.toLowerCase().replace(/[^a-z0-9&\s'-]/g, "").trim();
  if (RETAIL_SHOP_BLOCKLIST.has(normalized)) return "";

  // Also check if any multi-word shop name matches
  for (const shop of RETAIL_SHOP_BLOCKLIST) {
    if (shop.length >= 4 && (normalized === shop || normalized.startsWith(`${shop} `))) {
      return "";
    }
  }

  return cleaned;
}

function isBrandAlreadyInTitle(title, brand) {
  const cleanTitle = title.toLowerCase().replace(/[^a-z0-9]/g, "");
  const cleanBrand = brand.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!cleanBrand || cleanBrand.length < 3) return true;
  // Match root word (e.g. "haldiram" inside "haldiram moong dal" when brand is "Haldiram's")
  const brandRoot = cleanBrand.replace(/s$/, "");
  return cleanTitle.includes(cleanBrand) || (brandRoot.length >= 4 && cleanTitle.includes(brandRoot));
}

export async function searchGlobalFoods(query) {
  const q = (query || "").trim();
  if (!q) return [];

  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    q
  )}&search_simple=1&action=process&json=1&page_size=24&fields=code,product_name,brands,nutriments,serving_size`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("Failed to fetch from Global Food Database");
  }

  const data = await res.json();
  const products = Array.isArray(data?.products) ? data.products : [];

  const seenNames = new Set();
  const results = [];

  for (const p of products) {
    const rawTitle = (p.product_name || "").trim();
    if (!rawTitle || rawTitle.length < 2) continue;

    const nutriments = p.nutriments || {};
    const kcal = Math.round(
      Number(nutriments["energy-kcal_100g"] || nutriments["energy-kcal"] || 0)
    );
    const protein =
      Math.round(Number(nutriments.proteins_100g || nutriments.proteins || 0) * 10) / 10;
    const carbs =
      Math.round(
        Number(nutriments.carbohydrates_100g || nutriments.carbohydrates || 0) * 10
      ) / 10;
    const fat =
      Math.round(Number(nutriments.fat_100g || nutriments.fat || 0) * 10) / 10;

    if (kcal <= 0) continue;

    const brand = cleanBrandName(p.brands);
    const displayName =
      brand && !isBrandAlreadyInTitle(rawTitle, brand)
        ? `${rawTitle} (${brand})`
        : rawTitle;

    const dedupeKey = displayName.toLowerCase();
    if (seenNames.has(dedupeKey)) continue;
    seenNames.add(dedupeKey);

    const serving = (p.serving_size || "100g").trim();

    results.push({
      id: p.code || `off_${results.length}_${dedupeKey}`,
      name: displayName,
      calories: kcal,
      protein,
      carbs,
      fat,
      serving,
      unit: serving,
      category: "Global DB",
    });

    if (results.length >= 16) break;
  }

  return results;
}

export const searchFoods = searchGlobalFoods;
export const searchGlobalDB = searchGlobalFoods;