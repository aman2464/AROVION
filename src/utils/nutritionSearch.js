// Global Nutrition Search & Brand Sanitizer (OpenFoodFacts API + Real-Time Dish Catalog)
// Tolerates typos/mismatches, strips retail shop names, and prevents stale result overlap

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

// Common food/dish typo normalizations so OpenFoodFacts API searches succeed even on mistypes
const QUERY_SPELLING_CORRECTIONS = {
  thukpa: "thupka",
  thupka: "thupka",
  tupka: "thupka",
  brger: "burger",
  burgr: "burger",
  burgur: "burger",
  momo: "momos",
  momos: "momos",
  cabage: "cabbage",
  cabbge: "cabbage",
  panner: "paneer",
  panir: "paneer",
  chiken: "chicken",
  chickn: "chicken",
  biriyani: "biryani",
  briyani: "biryani",
  parota: "paratha",
  parotta: "paratha",
  chappati: "chapati",
  roti: "roti",
  haldi: "turmeric",
  jeera: "cumin",
  dhaniya: "coriander",
  sem: "hyacinth beans",
};

const CURATED_DISH_VARIANTS = [
  // Thupka / Thukpa variants
  {
    id: "dish_thupka_veg",
    name: "Veg Thupka / Thukpa (Himalayan Noodle Soup)",
    calories: 245,
    protein: 8.5,
    carbs: 38.0,
    fat: 6.2,
    serving: "1 bowl (320g)",
    tags: "thupka thukpa soup noodles tibetan nepali veg",
  },
  {
    id: "dish_thupka_chicken",
    name: "Chicken Thupka / Thukpa (Himalayan Noodle Soup)",
    calories: 310,
    protein: 21.0,
    carbs: 36.5,
    fat: 8.0,
    serving: "1 bowl (340g)",
    tags: "thupka thukpa soup noodles chicken tibetan",
  },
  {
    id: "dish_thupka_egg",
    name: "Egg Thupka / Thukpa (Spicy Noodle Broth)",
    calories: 280,
    protein: 14.5,
    carbs: 35.0,
    fat: 8.5,
    serving: "1 bowl (330g)",
    tags: "thupka thukpa egg noodles broth",
  },
  {
    id: "dish_thupka_paneer",
    name: "Paneer Thupka / Thukpa (Tibetan Noodle Soup)",
    calories: 335,
    protein: 15.0,
    carbs: 36.0,
    fat: 13.5,
    serving: "1 bowl (340g)",
    tags: "thupka thukpa paneer noodles soup",
  },
  {
    id: "dish_thupka_schezwan",
    name: "Spicy Schezwan Thupka / Thukpa",
    calories: 270,
    protein: 9.5,
    carbs: 39.0,
    fat: 8.0,
    serving: "1 bowl (320g)",
    tags: "thupka thukpa spicy schezwan noodles",
  },

  // Momos variants
  {
    id: "dish_momos_veg_steamed",
    name: "Veg Momos (Steamed)",
    calories: 210,
    protein: 6.5,
    carbs: 34.0,
    fat: 4.5,
    serving: "6 pcs",
    tags: "momo momos steamed dumplings veg",
  },
  {
    id: "dish_momos_paneer_steamed",
    name: "Paneer Momos (Steamed)",
    calories: 312,
    protein: 16.8,
    carbs: 31.0,
    fat: 12.0,
    serving: "6 pcs",
    tags: "momo momos paneer steamed dumplings",
  },
  {
    id: "dish_momos_chicken_steamed",
    name: "Chicken Momos (Steamed)",
    calories: 288,
    protein: 19.2,
    carbs: 29.0,
    fat: 9.5,
    serving: "6 pcs",
    tags: "momo momos chicken steamed dumplings",
  },
  {
    id: "dish_momos_soya_steamed",
    name: "Soya Momos (Steamed)",
    calories: 252,
    protein: 18.0,
    carbs: 28.0,
    fat: 6.5,
    serving: "6 pcs",
    tags: "momo momos soya steamed dumplings",
  },
  {
    id: "dish_momos_kurkure_fried",
    name: "Kurkure Crispy Momos (Fried)",
    calories: 390,
    protein: 10.5,
    carbs: 42.0,
    fat: 19.5,
    serving: "6 pcs",
    tags: "momo momos kurkure crispy fried",
  },
  {
    id: "dish_momos_tandoori",
    name: "Tandoori Momos (Grilled)",
    calories: 350,
    protein: 14.5,
    carbs: 36.0,
    fat: 15.0,
    serving: "6 pcs",
    tags: "momo momos tandoori grilled",
  },
  {
    id: "dish_momos_afghani_malai",
    name: "Afghani Malai Momos",
    calories: 420,
    protein: 14.0,
    carbs: 35.0,
    fat: 24.0,
    serving: "6 pcs",
    tags: "momo momos afghani malai creamy",
  },

  // Burger variants
  {
    id: "dish_burger_aloo_tikki",
    name: "Aloo Tikki Burger",
    calories: 340,
    protein: 7.5,
    carbs: 45.0,
    fat: 14.0,
    serving: "1 burger",
    tags: "burger aloo tikki veg",
  },
  {
    id: "dish_burger_veg_cheese",
    name: "Veg Cheese Burger",
    calories: 395,
    protein: 12.0,
    carbs: 43.0,
    fat: 19.0,
    serving: "1 burger",
    tags: "burger veg cheese",
  },
  {
    id: "dish_burger_paneer_zinger",
    name: "Crispy Paneer Burger",
    calories: 430,
    protein: 15.5,
    carbs: 44.0,
    fat: 21.0,
    serving: "1 burger",
    tags: "burger paneer crispy zinger",
  },
  {
    id: "dish_burger_grilled_chicken",
    name: "Grilled Chicken Burger",
    calories: 365,
    protein: 26.0,
    carbs: 36.0,
    fat: 12.0,
    serving: "1 burger",
    tags: "burger grilled chicken high protein",
  },
  {
    id: "dish_burger_crispy_chicken",
    name: "Crispy Fried Chicken Burger",
    calories: 465,
    protein: 22.0,
    carbs: 42.0,
    fat: 22.5,
    serving: "1 burger",
    tags: "burger crispy fried chicken",
  },
  {
    id: "dish_burger_double_patty",
    name: "Double Patty Cheese Burger",
    calories: 560,
    protein: 28.0,
    carbs: 44.0,
    fat: 30.0,
    serving: "1 burger",
    tags: "burger double patty cheese",
  },
];

const searchCache = new Map();
let activeSearchSeq = 0;
let activeAbortController = null;

function cleanBrandName(rawBrands) {
  if (!rawBrands || typeof rawBrands !== "string") return "";

  const primary = rawBrands.split(",")[0].trim();
  if (!primary) return "";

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

  const normalized = cleaned
    .toLowerCase()
    .replace(/[^a-z0-9&\s'-]/g, "")
    .trim();
  if (RETAIL_SHOP_BLOCKLIST.has(normalized)) return "";

  for (const shop of RETAIL_SHOP_BLOCKLIST) {
    if (
      shop.length >= 4 &&
      (normalized === shop || normalized.startsWith(`${shop} `))
    ) {
      return "";
    }
  }

  return cleaned;
}

function isBrandAlreadyInTitle(title, brand) {
  const cleanTitle = title.toLowerCase().replace(/[^a-z0-9]/g, "");
  const cleanBrand = brand.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!cleanBrand || cleanBrand.length < 3) return true;
  const brandRoot = cleanBrand.replace(/s$/, "");
  return (
    cleanTitle.includes(cleanBrand) ||
    (brandRoot.length >= 4 && cleanTitle.includes(brandRoot))
  );
}

function tokenizeWords(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 3) return 4;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

// Tolerates spelling mismatches, plural variations, and partial word prefixes
function fuzzyScoreMatch(targetText, queryWords) {
  if (!queryWords.length) return 1;
  const targetWords = tokenizeWords(targetText);
  if (!targetWords.length) return 0;

  let score = 0;
  for (const qWord of queryWords) {
    const corrected = QUERY_SPELLING_CORRECTIONS[qWord] || qWord;
    const candidates = corrected === qWord ? [qWord] : [qWord, corrected];

    let bestForWord = 0;
    for (const cand of candidates) {
      const maxDist = cand.length <= 4 ? 1 : cand.length <= 7 ? 2 : 3;
      for (const tWord of targetWords) {
        if (tWord === cand) {
          bestForWord = Math.max(bestForWord, 50);
          break;
        }
        if (
          cand.length >= 3 &&
          (tWord.startsWith(cand) || cand.startsWith(tWord))
        ) {
          bestForWord = Math.max(bestForWord, 40);
          continue;
        }
        const dist = editDistance(cand, tWord);
        if (dist <= maxDist) {
          bestForWord = Math.max(bestForWord, Math.max(15, 35 - dist * 8));
        }
      }
    }

    if (bestForWord === 0) return 0;
    score += bestForWord;
  }

  return score;
}

function buildApiQuery(rawQuery) {
  const words = tokenizeWords(rawQuery);
  return words.map((w) => QUERY_SPELLING_CORRECTIONS[w] || w).join(" ");
}

export async function searchGlobalFoods(query, limit = 18, options = {}) {
  const q = (query || "").trim();
  if (!q) return [];

  const normalizedQuery = q.toLowerCase().replace(/\s+/g, " ");
  const queryWords = tokenizeWords(normalizedQuery);
  const apiQuery = buildApiQuery(normalizedQuery);
  const cacheKey = `${apiQuery}__${limit}`;

  if (!options.bypassCache && searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey);
  }

  activeSearchSeq += 1;
  const seq = activeSearchSeq;

  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {
      // Ignore abort error
    }
  }
  const controller = new AbortController();
  activeAbortController = controller;

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, 6000);

  const seenNames = new Set();
  const scoredResults = [];

  // 1. Immediate fuzzy-matched curated dish variants (Thupka/Thukpa, Momos, Burgers, etc.)
  for (const variant of CURATED_DISH_VARIANTS) {
    const score = fuzzyScoreMatch(
      `${variant.name} ${variant.tags || ""}`,
      queryWords
    );
    if (score <= 0) continue;

    const dedupeKey = variant.name.toLowerCase();
    if (seenNames.has(dedupeKey)) continue;
    seenNames.add(dedupeKey);

    scoredResults.push({
      score: score + 10,
      item: {
        ...variant,
        unit: variant.serving,
        category: "Global DB",
      },
    });
  }

  // 2. Fetch live OpenFoodFacts results using spell-corrected query
  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
      apiQuery || normalizedQuery
    )}&search_simple=1&action=process&json=1&page_size=28&fields=code,product_name,brands,nutriments,serving_size`;

    const res = await fetch(url, { signal: controller.signal });
    if (seq !== activeSearchSeq) return [];
    if (!res.ok) {
      throw new Error("Failed to fetch from Global Food Database");
    }

    const data = await res.json();
    if (seq !== activeSearchSeq) return [];

    const products = Array.isArray(data?.products) ? data.products : [];

    for (const p of products) {
      const rawTitle = (p.product_name || "").trim();
      if (!rawTitle || rawTitle.length < 2) continue;

      const brand = cleanBrandName(p.brands);
      const displayName =
        brand && !isBrandAlreadyInTitle(rawTitle, brand)
          ? `${rawTitle} (${brand})`
          : rawTitle;

      const score = fuzzyScoreMatch(`${rawTitle} ${brand}`, queryWords);
      if (score <= 0) continue;

      const nutriments = p.nutriments || {};
      const kcal = Math.round(
        Number(
          nutriments["energy-kcal_100g"] || nutriments["energy-kcal"] || 0
        )
      );
      const protein =
        Math.round(
          Number(nutriments.proteins_100g || nutriments.proteins || 0) * 10
        ) / 10;
      const carbs =
        Math.round(
          Number(nutriments.carbohydrates_100g || nutriments.carbohydrates || 0) *
            10
        ) / 10;
      const fat =
        Math.round(Number(nutriments.fat_100g || nutriments.fat || 0) * 10) / 10;

      if (kcal <= 0) continue;

      const dedupeKey = displayName.toLowerCase();
      if (seenNames.has(dedupeKey)) continue;
      seenNames.add(dedupeKey);

      const serving = (p.serving_size || "100g").trim();

      scoredResults.push({
        score,
        item: {
          id: p.code || `off_${scoredResults.length}_${dedupeKey}`,
          name: displayName,
          calories: kcal,
          protein,
          carbs,
          fat,
          serving,
          unit: serving,
          category: "Global DB",
        },
      });
    }
  } catch (err) {
    if (err?.name === "AbortError") {
      if (seq !== activeSearchSeq) return [];
    } else if (scoredResults.length === 0) {
      throw err;
    }
  } finally {
    clearTimeout(timeoutId);
  }

  const finalResults = scoredResults
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.item);

  if (finalResults.length > 0) {
    searchCache.set(cacheKey, finalResults);
  }
  return finalResults;
}

export const searchFoods = searchGlobalFoods;
export const searchGlobalDB = searchGlobalFoods;