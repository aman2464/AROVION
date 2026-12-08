// Live Global Recipe Search via TheMealDB (Free, No API Key Required)

const MEALDB_BASE = "https://www.themealdb.com/api/json/v1/1";

function inferDietType(category = "", ingredients = []) {
  const cat = category.toLowerCase();
  const ingText = ingredients.join(" ").toLowerCase();

  if (cat.includes("vegan")) return "vegan";
  if (cat.includes("vegetarian")) return "veg";

  const meatKeywords = [
    "chicken",
    "beef",
    "pork",
    "lamb",
    "mutton",
    "fish",
    "salmon",
    "tuna",
    "prawn",
    "shrimp",
    "turkey",
    "duck",
    "bacon",
    "sausage",
    "meat",
    "ham",
    "seafood",
    "crab",
    "anchovy",
  ];

  if (meatKeywords.some((k) => cat.includes(k) || ingText.includes(k))) {
    return "nonveg";
  }

  const dairyEggKeywords = ["milk", "cheese", "butter", "cream", "egg", "yogurt", "paneer", "ghee", "honey"];
  if (dairyEggKeywords.some((k) => ingText.includes(k))) {
    return "veg";
  }

  return "vegan";
}

function estimateMacros(dietType, category = "") {
  const cat = category.toLowerCase();
  if (cat.includes("dessert")) {
    return { calories: 380, protein: 7, carbs: 54, fat: 15 };
  }
  if (dietType === "nonveg") {
    return { calories: 490, protein: 36, carbs: 38, fat: 18 };
  }
  if (dietType === "vegan") {
    return { calories: 390, protein: 16, carbs: 56, fat: 11 };
  }
  return { calories: 420, protein: 18, carbs: 48, fat: 15 };
}

function normalizeMeal(meal) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const ing = (meal[`strIngredient${i}`] || "").trim();
    const meas = (meal[`strMeasure${i}`] || "").trim();
    if (ing) {
      ingredients.push(meas ? `${meas} ${ing}` : ing);
    }
  }

  const rawSteps = (meal.strInstructions || "")
    .split(/\r?\n+/)
    .map((s) => s.replace(/^step\s*\d+[:.)-]?\s*/i, "").trim())
    .filter((s) => s.length > 12);

  const steps =
    rawSteps.length > 0
      ? rawSteps.slice(0, 8)
      : ["Follow the ingredients and prepare on medium heat until cooked through."];

  const dietType = inferDietType(meal.strCategory || "", ingredients);
  const macros = estimateMacros(dietType, meal.strCategory || "");

  const youtubeUrl =
    meal.strYoutube && meal.strYoutube.startsWith("http")
      ? meal.strYoutube
      : `https://www.youtube.com/results?search_query=${encodeURIComponent(
          `${meal.strMeal} recipe`
        )}`;

  return {
    id: `mealdb_${meal.idMeal}`,
    name: meal.strMeal,
    country: meal.strArea || "Global",
    category: meal.strCategory || "Main",
    dietType,
    slot: "Global Recipe",
    prepTime: "25–35 mins",
    image: meal.strMealThumb || "",
    calories: macros.calories,
    protein: macros.protein,
    carbs: macros.carbs,
    fat: macros.fat,
    ingredients,
    steps,
    youtubeUrl,
    isGlobalApi: true,
  };
}

/**
 * Search recipes globally by dish name or keyword (e.g., "biryani", "ramen", "pasta", "curry").
 */
export async function searchGlobalRecipes(query, limit = 16) {
  const clean = (query || "").trim();
  if (clean.length < 2) return [];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(
      `${MEALDB_BASE}/search.php?s=${encodeURIComponent(clean)}`,
      { signal: controller.signal }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const meals = Array.isArray(data?.meals) ? data.meals : [];
    return meals.slice(0, limit).map(normalizeMeal);
  } catch (err) {
    if (err.name !== "AbortError") {
      console.warn("Global recipe search error:", err.message);
    }
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}