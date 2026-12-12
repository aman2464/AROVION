import { useState, useEffect, useMemo } from "react";
import { supabase } from "../supabaseClient";
import {
  FOOD_TABS,
  COOKING_METHODS,
  UNIVERSAL_FOODS,
} from "../data/universalFoodDB";
import { searchGlobalFoods } from "../utils/nutritionSearch";
import {
  Search,
  Globe,
  ChefHat,
  Plus,
  Minus,
  ShoppingBag,
  Droplets,
  CheckCircle2,
  Loader2,
  Sparkles,
  Trash2,
  Flame,
} from "lucide-react";

const EXTRA_SPICES_AND_VEGGIES = [
  {
    id: "veg_cabbage_raw",
    name: "Cabbage (Patta Gobhi)",
    category: "Vegetables & Fruits",
    unit: "100g",
    calories: 25,
    protein: 1.3,
    carbs: 5.8,
    fat: 0.1,
    tags: "cabbage cabage patta gobhi band gobhi vegetable veggie",
  },
  {
    id: "veg_hyacinth_beans",
    name: "Hyacinth Beans (Sem / Lablab Beans)",
    category: "Vegetables & Fruits",
    unit: "100g",
    calories: 52,
    protein: 2.8,
    carbs: 10.2,
    fat: 0.3,
    tags: "hyacinth beans sem lablab phali bean vegetable veggie",
  },
  {
    id: "spice_turmeric_haldi",
    name: "Turmeric Powder (Haldi)",
    category: "Solo Ingredients",
    unit: "1 tsp (3g)",
    calories: 10,
    protein: 0.3,
    carbs: 2.0,
    fat: 0.2,
    tags: "turmeric haldi spice masala",
  },
  {
    id: "spice_cumin_jeera",
    name: "Cumin Seeds / Powder (Jeera)",
    category: "Solo Ingredients",
    unit: "1 tsp (3g)",
    calories: 11,
    protein: 0.5,
    carbs: 1.3,
    fat: 0.7,
    tags: "cumin jeera zeera spice seeds",
  },
  {
    id: "spice_coriander_dhaniya",
    name: "Coriander Powder (Dhaniya)",
    category: "Solo Ingredients",
    unit: "1 tsp (3g)",
    calories: 9,
    protein: 0.4,
    carbs: 1.6,
    fat: 0.5,
    tags: "coriander dhaniya powder spice",
  },
  {
    id: "spice_garam_masala",
    name: "Garam Masala",
    category: "Solo Ingredients",
    unit: "1 tsp (3g)",
    calories: 11,
    protein: 0.4,
    carbs: 1.5,
    fat: 0.5,
    tags: "garam masala spice blend",
  },
  {
    id: "spice_red_chilli",
    name: "Red Chilli Powder (Lal Mirch)",
    category: "Solo Ingredients",
    unit: "1 tsp (3g)",
    calories: 9,
    protein: 0.4,
    carbs: 1.5,
    fat: 0.4,
    tags: "red chilli chili lal mirch spice",
  },
  {
    id: "spice_black_pepper",
    name: "Black Pepper (Kali Mirch)",
    category: "Solo Ingredients",
    unit: "1 tsp (2.5g)",
    calories: 6,
    protein: 0.3,
    carbs: 1.6,
    fat: 0.1,
    tags: "black pepper kali mirch spice",
  },
  {
    id: "spice_mustard_rai",
    name: "Mustard Seeds (Rai / Sarson)",
    category: "Solo Ingredients",
    unit: "1 tsp (4g)",
    calories: 20,
    protein: 1.0,
    carbs: 1.1,
    fat: 1.4,
    tags: "mustard seeds rai sarson spice",
  },
  {
    id: "spice_fenugreek_methi",
    name: "Fenugreek Seeds / Kasuri Methi",
    category: "Solo Ingredients",
    unit: "1 tsp (3g)",
    calories: 10,
    protein: 0.7,
    carbs: 1.7,
    fat: 0.2,
    tags: "fenugreek methi kasuri spice",
  },
  {
    id: "spice_cinnamon_dalchini",
    name: "Cinnamon (Dalchini)",
    category: "Solo Ingredients",
    unit: "1 tsp (2.5g)",
    calories: 6,
    protein: 0.1,
    carbs: 2.0,
    fat: 0.0,
    tags: "cinnamon dalchini spice",
  },
  {
    id: "spice_cardamom_elaichi",
    name: "Cardamom (Elaichi)",
    category: "Solo Ingredients",
    unit: "1 tsp (2g)",
    calories: 6,
    protein: 0.2,
    carbs: 1.4,
    fat: 0.1,
    tags: "cardamom elaichi spice",
  },
  {
    id: "spice_cloves_laung",
    name: "Cloves (Laung)",
    category: "Solo Ingredients",
    unit: "1 tsp (2g)",
    calories: 6,
    protein: 0.1,
    carbs: 1.3,
    fat: 0.4,
    tags: "cloves laung spice",
  },
  {
    id: "spice_hing_asafoetida",
    name: "Asafoetida (Hing)",
    category: "Solo Ingredients",
    unit: "1 pinch (0.5g)",
    calories: 2,
    protein: 0.0,
    carbs: 0.3,
    fat: 0.0,
    tags: "asafoetida hing spice",
  },
];

function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

function normalizeForMatch(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Bounded Levenshtein edit distance for mistype tolerance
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

function fuzzyScoreFood(item, rawQuery) {
  const q = normalizeForMatch(rawQuery);
  if (!q) return 1;

  const haystack = normalizeForMatch(
    `${item.name} ${item.category} ${item.tags || ""}`
  );
  if (haystack.includes(q)) return 100;

  const qTokens = q.split(" ").filter(Boolean);
  const words = haystack.split(" ").filter(Boolean);

  let totalScore = 0;
  for (const qt of qTokens) {
    if (haystack.includes(qt)) {
      totalScore += 40;
      continue;
    }
    const maxDist = qt.length <= 4 ? 1 : qt.length <= 7 ? 2 : 3;
    let bestWordDist = Infinity;
    for (const w of words) {
      if (w.startsWith(qt) || qt.startsWith(w)) {
        bestWordDist = Math.min(bestWordDist, 0);
        break;
      }
      const d = editDistance(qt, w);
      if (d < bestWordDist) bestWordDist = d;
    }
    if (bestWordDist <= maxDist) {
      totalScore += Math.max(10, 30 - bestWordDist * 8);
    } else {
      return 0;
    }
  }
  return totalScore;
}

function readDraftStorage(key, fallback) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function MealLoggerStudio({
  user,
  theme,
  onAddWater,
  onSubmitted,
}) {
  const today = getTodayStr();
  const draftKey = `arovion_meal_draft_${user?.id || "guest"}`;
  const initialDraft = readDraftStorage(draftKey, {});

  const combinedFoods = useMemo(() => {
    const seenIds = new Set((UNIVERSAL_FOODS || []).map((f) => f.id));
    const extras = EXTRA_SPICES_AND_VEGGIES.filter((e) => !seenIds.has(e.id));
    return [...(UNIVERSAL_FOODS || []), ...extras];
  }, []);

  // Studio Mode: "browse" (Specific + Global Search) | "builder" (Custom Dish / Curry Builder)
  const [studioMode, setStudioMode] = useState(
    initialDraft.studioMode || "browse"
  );

  // Search & Filter States
  const [selectedCategory, setSelectedCategory] = useState(
    initialDraft.selectedCategory || "All"
  );
  const [searchQuery, setSearchQuery] = useState(initialDraft.searchQuery || "");
  const [globalResults, setGlobalResults] = useState([]);
  const [searchingGlobal, setSearchingGlobal] = useState(false);
  const [globalSearchedTerm, setGlobalSearchedTerm] = useState("");

  // Custom Dish / Curry Builder States
  const [dishName, setDishName] = useState(initialDraft.dishName || "");
  const [dishIngSearch, setDishIngSearch] = useState(
    initialDraft.dishIngSearch || ""
  );
  const [dishIngredients, setDishIngredients] = useState(
    Array.isArray(initialDraft.dishIngredients)
      ? initialDraft.dishIngredients
      : []
  );
  const [cookingMethodId, setCookingMethodId] = useState(
    initialDraft.cookingMethodId || "curry"
  );
  const [builderGlobalResults, setBuilderGlobalResults] = useState([]);
  const [searchingBuilderGlobal, setSearchingBuilderGlobal] = useState(false);

  // Manual Quick-Add Fallback
  const [customFoodName, setCustomFoodName] = useState("");
  const [customCalories, setCustomCalories] = useState("");
  const [customProtein, setCustomProtein] = useState("");
  const [customQty, setCustomQty] = useState(1);

  // Meal Tray & Water States
  const [mealType, setMealType] = useState(initialDraft.mealType || "Lunch");
  const [mealTray, setMealTray] = useState(
    Array.isArray(initialDraft.mealTray) ? initialDraft.mealTray : []
  );
  const [trayWaterGlasses, setTrayWaterGlasses] = useState(
    typeof initialDraft.trayWaterGlasses === "number"
      ? initialDraft.trayWaterGlasses
      : 1
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          studioMode,
          selectedCategory,
          searchQuery,
          dishName,
          dishIngSearch,
          dishIngredients,
          cookingMethodId,
          mealType,
          mealTray,
          trayWaterGlasses,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    draftKey,
    studioMode,
    selectedCategory,
    searchQuery,
    dishName,
    dishIngSearch,
    dishIngredients,
    cookingMethodId,
    mealType,
    mealTray,
    trayWaterGlasses,
  ]);

  // Filter & rank local/spice/veggie database with mistype tolerance
  const filteredLocalFoods = useMemo(() => {
    const q = searchQuery.trim();
    const catMatches = combinedFoods.filter(
      (item) => selectedCategory === "All" || item.category === selectedCategory
    );
    if (!q) return catMatches;

    return catMatches
      .map((item) => ({ item, score: fuzzyScoreFood(item, q) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);
  }, [combinedFoods, selectedCategory, searchQuery]);

  // Filter & rank ingredients for Custom Dish Builder with mistype tolerance
  const builderIngredientList = useMemo(() => {
    const q = dishIngSearch.trim();
    const basePool = combinedFoods.filter(
      (item) =>
        item.category === "Solo Ingredients" ||
        item.category === "Vegetables & Fruits" ||
        item.category === "Protein & Dairy" ||
        item.category === "Rice, Roti & Dal"
    );

    if (!q) return basePool.slice(0, 32);

    return basePool
      .map((item) => ({ item, score: fuzzyScoreFood(item, q) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item)
      .slice(0, 32);
  }, [combinedFoods, dishIngSearch]);

  // Clear stale global results immediately when typing a new query
  const handleBrowseSearchInput = (e) => {
    const nextVal = e.target.value;
    setSearchQuery(nextVal);
    if (globalResults.length > 0) {
      setGlobalResults([]);
      setGlobalSearchedTerm("");
    }
  };

  // Clear stale builder global results immediately when typing a new ingredient query
  const handleBuilderSearchInput = (e) => {
    const nextVal = e.target.value;
    setDishIngSearch(nextVal);
    if (builderGlobalResults.length > 0) {
      setBuilderGlobalResults([]);
    }
  };

  // Live Global Open Food Facts Search (Browse mode) - clears old results immediately
  const handleGlobalSearch = async (e) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 2) return;

    setGlobalResults([]);
    setGlobalSearchedTerm(q);
    setSearchingGlobal(true);

    try {
      const results = await searchGlobalFoods(q, 16);
      setGlobalResults(results || []);
    } catch {
      setGlobalResults([]);
    } finally {
      setSearchingGlobal(false);
    }
  };

  // Live Global Search directly inside Custom Dish Builder - clears old results immediately
  const handleBuilderGlobalSearch = async (e) => {
    if (e) e.preventDefault();
    const q = dishIngSearch.trim();
    if (q.length < 2) return;

    setBuilderGlobalResults([]);
    setSearchingBuilderGlobal(true);

    try {
      const results = await searchGlobalFoods(q, 14);
      setBuilderGlobalResults(results || []);
    } catch {
      setBuilderGlobalResults([]);
    } finally {
      setSearchingBuilderGlobal(false);
    }
  };

  // Meal Tray Helpers (supports 0.5 step adjustments)
  const addFoodToTray = (food, qty = 1) => {
    setMealTray((prev) => {
      const exists = prev.find((item) => item.id === food.id);
      if (exists) {
        return prev.map((item) =>
          item.id === food.id
            ? { ...item, qty: Number((item.qty + qty).toFixed(2)) }
            : item
        );
      }
      return [...prev, { ...food, qty }];
    });
  };

  const updateTrayQty = (id, delta) => {
    setMealTray((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? { ...item, qty: Math.max(0, Number((item.qty + delta).toFixed(2))) }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  // Custom Dish Builder Helpers
  const addIngredientToDish = (food) => {
    setDishIngredients((prev) => {
      const exists = prev.find((i) => i.id === food.id);
      if (exists) {
        return prev.map((i) =>
          i.id === food.id ? { ...i, qty: Number((i.qty + 0.5).toFixed(2)) } : i
        );
      }
      return [...prev, { ...food, qty: 1 }];
    });
  };

  const updateDishIngQty = (id, delta) => {
    setDishIngredients((prev) =>
      prev
        .map((i) =>
          i.id === id
            ? { ...i, qty: Math.max(0, Number((i.qty + delta).toFixed(2))) }
            : i
        )
        .filter((i) => i.qty > 0)
    );
  };

  const activeCookingMethod =
    COOKING_METHODS.find((m) => m.id === cookingMethodId) || COOKING_METHODS[0];

  const dishTotals = useMemo(() => {
    const baseCal = dishIngredients.reduce(
      (s, i) => s + (i.calories || 0) * i.qty,
      0
    );
    const basePro = dishIngredients.reduce(
      (s, i) => s + (i.protein || 0) * i.qty,
      0
    );
    const baseCarbs = dishIngredients.reduce(
      (s, i) => s + (i.carbs || 0) * i.qty,
      0
    );
    const baseFat = dishIngredients.reduce(
      (s, i) => s + (i.fat || 0) * i.qty,
      0
    );
    const hasIng = dishIngredients.length > 0;
    return {
      calories: Math.round(
        baseCal + (hasIng ? activeCookingMethod.extraCal : 0)
      ),
      protein: Number(
        (basePro + (hasIng ? activeCookingMethod.extraPro : 0)).toFixed(1)
      ),
      carbs: Number(baseCarbs.toFixed(1)),
      fat: Number(baseFat.toFixed(1)),
    };
  }, [dishIngredients, activeCookingMethod]);

  const handleAddBuiltDishToTray = () => {
    if (dishIngredients.length === 0) return;
    const autoTitle = dishIngredients
      .map((i) => i.name.split("(")[0].trim())
      .slice(0, 3)
      .join(" + ");
    const finalName = dishName.trim()
      ? `${dishName.trim()} (${activeCookingMethod.label})`
      : `${autoTitle} (${activeCookingMethod.label})`;

    addFoodToTray({
      id: `dish_${Date.now()}`,
      name: finalName,
      category: "Custom Dish",
      unit: "1 serving",
      calories: dishTotals.calories,
      protein: dishTotals.protein,
      carbs: dishTotals.carbs,
      fat: dishTotals.fat,
    });

    setDishName("");
    setDishIngredients([]);
    setStudioMode("browse");
  };

  const handleAddManualItem = (e) => {
    e.preventDefault();
    if (!customFoodName.trim() || !customCalories) return;
    addFoodToTray(
      {
        id: `manual_${Date.now()}`,
        name: customFoodName.trim(),
        category: "Manual",
        unit: "serving",
        calories: Number(customCalories),
        protein: Number(customProtein) || 0,
      },
      Math.max(0.5, Number(customQty) || 1)
    );
    setCustomFoodName("");
    setCustomCalories("");
    setCustomProtein("");
    setCustomQty(1);
  };

  const trayTotalCalories = mealTray.reduce(
    (sum, item) => sum + Math.round(item.calories * item.qty),
    0
  );
  const trayTotalProtein = Number(
    mealTray
      .reduce((sum, item) => sum + (item.protein || 0) * item.qty, 0)
      .toFixed(1)
  );

  const handleSubmitMealTray = async () => {
    if (mealTray.length === 0 && trayWaterGlasses === 0) return;
    setSubmitting(true);
    try {
      if (mealTray.length > 0) {
        const rows = mealTray.map((item) => ({
          user_id: user.id,
          food_name: `[${mealType}] ${item.qty}x ${item.name}`,
          calories: Math.round(item.calories * item.qty),
          protein: Math.round((item.protein || 0) * item.qty),
          logged_date: today,
        }));

        const { error } = await supabase.from("food_logs").insert(rows);
        if (error) throw error;
      }

      if (trayWaterGlasses > 0 && onAddWater) {
        onAddWater(trayWaterGlasses);
      }

      setMealTray([]);
      setTrayWaterGlasses(0);
      try {
        sessionStorage.removeItem(draftKey);
      } catch {
        // Ignore storage error
      }
      if (onSubmitted) await onSubmitted();
    } catch (err) {
      alert("Failed to submit meal: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT 8 COLUMNS: UNIVERSAL FOOD SEARCH OR CUSTOM DISH BUILDER */}
      <div
        className={`lg:col-span-8 rounded-3xl border p-5 sm:p-6 ${theme.cardBg}`}
      >
        {/* Top Mode Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2
              className={`text-xl sm:text-2xl font-extrabold ${theme.textPrimary}`}
            >
              Universal Food & Custom Dish Studio
            </h2>
            <p className={`text-xs mt-0.5 ${theme.textSecondary}`}>
              Pick exact variants, search global foods even with typos, or build
              custom dishes with vegetables & spices.
            </p>
          </div>

          <div className="flex bg-slate-950/70 border border-white/10 rounded-xl p-1 shrink-0">
            <button
              type="button"
              onClick={() => setStudioMode("browse")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                studioMode === "browse"
                  ? `bg-gradient-to-r ${theme.accentGradient}`
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              Search Foods
            </button>
            <button
              type="button"
              onClick={() => setStudioMode("builder")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                studioMode === "builder"
                  ? `bg-gradient-to-r ${theme.accentGradient}`
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <ChefHat className="w-3.5 h-3.5" />
              Build Custom Dish
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/* MODE 1: SPECIFIC LOCAL + LIVE GLOBAL DATABASE SEARCH         */}
        {/* ============================================================ */}
        {studioMode === "browse" && (
          <div className="space-y-4">
            {/* Search Bar + Live Global Lookup Button */}
            <form
              onSubmit={handleGlobalSearch}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Search
                  className={`w-4 h-4 absolute left-3.5 top-3.5 ${theme.textSecondary}`}
                />
                <input
                  type="text"
                  placeholder="Try: thupka, brger, momos, cabbage, hyacinth beans, haldi..."
                  value={searchQuery}
                  onChange={handleBrowseSearchInput}
                  className={`w-full rounded-xl border pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-400 ${theme.inputBg}`}
                />
              </div>

              <button
                type="submit"
                disabled={searchingGlobal || searchQuery.trim().length < 2}
                className="px-4 py-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 shrink-0"
              >
                {searchingGlobal ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Searching...
                  </>
                ) : (
                  <>
                    <Globe className="w-4 h-4" /> Search Global DB
                  </>
                )}
              </button>
            </form>

            {/* Category Pills */}
            <div className="flex gap-2 overflow-x-auto pb-2">
              {FOOD_TABS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    selectedCategory === cat
                      ? `bg-gradient-to-r ${theme.accentGradient} border-transparent font-bold`
                      : theme.pillInactive
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Global Database Results */}
            {searchingGlobal && (
              <div className="rounded-2xl border border-sky-400/30 bg-sky-500/10 p-4 flex items-center gap-2 text-xs font-bold text-sky-300">
                <Loader2 className="w-4 h-4 animate-spin" />
                Searching global dishes & nutrition database for "{searchQuery.trim()}"...
              </div>
            )}

            {globalResults.length > 0 && (
              <div className="rounded-2xl border border-sky-400/35 bg-sky-500/10 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-sky-300 flex items-center gap-1.5">
                    <Globe className="w-4 h-4" />
                    Global Database Results for "{globalSearchedTerm}" (
                    {globalResults.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalResults([]);
                      setGlobalSearchedTerm("");
                    }}
                    className="text-[11px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                  {globalResults.map((food) => {
                    const inTray = mealTray.find((t) => t.id === food.id);
                    return (
                      <div
                        key={food.id}
                        className="rounded-xl p-3 border border-sky-400/25 bg-slate-950/75 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {food.name}
                          </p>
                          <p className="text-[11px] text-slate-300">
                            {food.calories} kcal / {food.unit} •{" "}
                            <span className="text-emerald-400">
                              {food.protein}g P
                            </span>
                          </p>
                        </div>
                        {inTray ? (
                          <div className="flex items-center gap-1 bg-slate-900 border border-emerald-400/40 rounded-lg px-1.5 py-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateTrayQty(food.id, -0.5)}
                              className="p-0.5 text-slate-300 hover:text-white cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-extrabold text-emerald-400 min-w-[24px] text-center">
                              {inTray.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateTrayQty(food.id, 0.5)}
                              className="p-0.5 text-slate-300 hover:text-white cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addFoodToTray(food, 1)}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-500/25 hover:bg-sky-400 text-sky-200 hover:text-slate-950 font-bold text-xs shrink-0 cursor-pointer"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Local Hyper-Specific Food Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[450px] overflow-y-auto pr-1">
              {filteredLocalFoods.length === 0 ? (
                <div className="sm:col-span-2 text-center py-8 space-y-3">
                  <p className={`text-sm ${theme.textSecondary}`}>
                    No local match for "<strong>{searchQuery}</strong>".
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleGlobalSearch}
                      className="px-4 py-2 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs font-bold cursor-pointer"
                    >
                      Search "{searchQuery}" in Global Database
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDishIngSearch(searchQuery);
                        setBuilderGlobalResults([]);
                        setStudioMode("builder");
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold cursor-pointer"
                    >
                      Build Custom Dish from Ingredients
                    </button>
                  </div>
                </div>
              ) : (
                filteredLocalFoods.map((food) => {
                  const inTray = mealTray.find((t) => t.id === food.id);
                  return (
                    <div
                      key={food.id}
                      className={`rounded-2xl p-3.5 border flex items-center justify-between gap-2 transition ${
                        inTray
                          ? "bg-emerald-500/15 border-emerald-400/60"
                          : theme.subCardBg
                      }`}
                    >
                      <div className="min-w-0">
                        <span
                          className={`text-[10px] font-semibold ${theme.accentText}`}
                        >
                          {food.category}
                        </span>
                        <p
                          className={`text-sm font-bold truncate ${theme.textPrimary}`}
                        >
                          {food.name}
                        </p>
                        <p className={`text-xs ${theme.textSecondary}`}>
                          {food.calories} kcal / {food.unit} •{" "}
                          <span className={theme.secondaryText}>
                            {food.protein}g P
                          </span>
                        </p>
                      </div>

                      {inTray ? (
                        <div className="flex items-center gap-1 bg-slate-900 border border-emerald-500/40 rounded-xl px-1.5 py-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateTrayQty(food.id, -0.5)}
                            className="p-1 text-slate-300 hover:text-white cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-extrabold text-emerald-400 min-w-[26px] text-center">
                            {inTray.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateTrayQty(food.id, 0.5)}
                            className="p-1 text-slate-300 hover:text-white cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addFoodToTray(food, 1)}
                          className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 font-bold text-xs shrink-0 transition cursor-pointer"
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Manual Override */}
            <form
              onSubmit={handleAddManualItem}
              className="pt-4 border-t border-white/10"
            >
              <p className={`text-xs font-bold mb-2 ${theme.accentText}`}>
                Or Quick-Add Any Custom Item Manually:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                <input
                  type="text"
                  placeholder="Item name"
                  value={customFoodName}
                  onChange={(e) => setCustomFoodName(e.target.value)}
                  className={`col-span-2 rounded-xl border px-3 py-2 text-xs ${theme.inputBg}`}
                />
                <input
                  type="number"
                  placeholder="Cal / pc"
                  value={customCalories}
                  onChange={(e) => setCustomCalories(e.target.value)}
                  className={`rounded-xl border px-3 py-2 text-xs ${theme.inputBg}`}
                />
                <input
                  type="number"
                  placeholder="Protein (g)"
                  value={customProtein}
                  onChange={(e) => setCustomProtein(e.target.value)}
                  className={`rounded-xl border px-3 py-2 text-xs ${theme.inputBg}`}
                />
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  placeholder="Qty"
                  value={customQty}
                  onChange={(e) => setCustomQty(e.target.value)}
                  className={`rounded-xl border px-3 py-2 text-xs ${theme.inputBg}`}
                />
                <button
                  type="submit"
                  className={`py-2 px-3 rounded-xl border font-bold text-xs cursor-pointer ${theme.subCardBg} ${theme.accentText}`}
                >
                  + Add
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ============================================================ */}
        {/* MODE 2: CUSTOM DISH / CURRY BUILDER (SOLO INGREDIENTS)       */}
        {/* ============================================================ */}
        {studioMode === "builder" && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
              <p className="text-xs text-emerald-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Tip:</strong> Search veggies, spices, or global items
                  (even with typos like <em>cabage</em>, <em>hyacinth</em>,{" "}
                  <em>haldi</em>, or <em>jeera</em>) and pick them to
                  auto-calculate calories & protein.
                </span>
              </p>
            </div>

            {/* Dish Name + Cooking Style */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  className={`text-xs font-bold block mb-1.5 ${theme.textSecondary}`}
                >
                  Dish Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g., Cabbage & Hyacinth Beans Sabzi"
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm ${theme.inputBg}`}
                />
              </div>

              <div>
                <label
                  className={`text-xs font-bold block mb-1.5 ${theme.textSecondary}`}
                >
                  Cooking Style / Oil Modifier
                </label>
                <select
                  value={cookingMethodId}
                  onChange={(e) => setCookingMethodId(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer ${theme.inputBg}`}
                >
                  {COOKING_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} (
                      {m.extraCal > 0 ? `+${m.extraCal} kcal` : "0 extra kcal"})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Selected Solo Ingredients in This Dish */}
            {dishIngredients.length > 0 && (
              <div
                className={`rounded-2xl border p-4 space-y-2.5 ${theme.subCardBg}`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-extrabold ${theme.accentText}`}
                  >
                    Ingredients in Your Dish ({dishIngredients.length})
                  </span>
                  <span className="text-xs font-extrabold text-emerald-400 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" />
                    Total: {dishTotals.calories} kcal • {dishTotals.protein}g P
                  </span>
                </div>

                <div className="space-y-1.5">
                  {dishIngredients.map((ing) => (
                    <div
                      key={ing.id}
                      className="flex items-center justify-between gap-2 bg-slate-900/70 border border-white/10 rounded-xl px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {ing.qty}x {ing.name} ({ing.unit})
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {Math.round(ing.calories * ing.qty)} kcal •{" "}
                          {Number((ing.protein * ing.qty).toFixed(1))}g P
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateDishIngQty(ing.id, -0.5)}
                          className="w-6 h-6 rounded-lg bg-slate-800 text-white text-xs font-bold cursor-pointer"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => updateDishIngQty(ing.id, 0.5)}
                          className="w-6 h-6 rounded-lg bg-slate-800 text-white text-xs font-bold cursor-pointer"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => updateDishIngQty(ing.id, -ing.qty)}
                          className="p-1 text-slate-400 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAddBuiltDishToTray}
                  className={`w-full py-3 rounded-xl bg-gradient-to-r ${theme.accentGradient} font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-lg`}
                >
                  <Plus className="w-4 h-4" />
                  Add Built Dish to Meal Tray ({dishTotals.calories} kcal •{" "}
                  {dishTotals.protein}g P)
                </button>
              </div>
            )}

            {/* Search Solo Ingredients + Global DB */}
            <div>
              <form
                onSubmit={handleBuilderGlobalSearch}
                className="flex flex-col sm:flex-row gap-2 mb-3"
              >
                <div className="relative flex-1">
                  <Search
                    className={`w-4 h-4 absolute left-3.5 top-3 ${theme.textSecondary}`}
                  />
                  <input
                    type="text"
                    placeholder="Search ingredients & spices: cabbage, hyacinth beans, haldi, jeera, dhaniya..."
                    value={dishIngSearch}
                    onChange={handleBuilderSearchInput}
                    className={`w-full rounded-xl border pl-10 pr-4 py-2.5 text-xs ${theme.inputBg}`}
                  />
                </div>
                <button
                  type="submit"
                  disabled={
                    searchingBuilderGlobal || dishIngSearch.trim().length < 2
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 shrink-0"
                >
                  {searchingBuilderGlobal ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Globe className="w-3.5 h-3.5" />
                  )}
                  Global Ingredient
                </button>
              </form>

              {searchingBuilderGlobal && (
                <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-2.5 mb-3 flex items-center gap-2 text-[11px] font-bold text-sky-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Searching global ingredients for "{dishIngSearch.trim()}"...
                </div>
              )}

              {builderGlobalResults.length > 0 && (
                <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-3 mb-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-sky-300">
                    <span>Global Ingredients ({builderGlobalResults.length})</span>
                    <button
                      type="button"
                      onClick={() => setBuilderGlobalResults([])}
                      className="text-slate-300 hover:text-white cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                    {builderGlobalResults.map((ing) => (
                      <button
                        key={ing.id}
                        type="button"
                        onClick={() => addIngredientToDish(ing)}
                        className="rounded-xl border border-sky-400/25 bg-slate-950/80 p-2.5 text-left flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {ing.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {ing.calories} kcal / {ing.unit} • {ing.protein}g P
                          </p>
                        </div>
                        <span className="px-2 py-1 rounded-lg bg-sky-500/20 text-sky-300 text-[11px] font-bold shrink-0">
                          + Pick
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {builderIngredientList.map((ing) => (
                  <button
                    key={ing.id}
                    type="button"
                    onClick={() => addIngredientToDish(ing)}
                    className={`rounded-xl border p-3 text-left flex items-center justify-between gap-2 hover:border-emerald-400/60 transition cursor-pointer ${theme.subCardBg}`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-bold truncate ${theme.textPrimary}`}
                      >
                        {ing.name}
                      </p>
                      <p className={`text-[11px] ${theme.textSecondary}`}>
                        {ing.calories} kcal / {ing.unit} • {ing.protein}g P
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 text-[11px] font-bold shrink-0">
                      + Pick
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT 4 COLUMNS: SMART MEAL TRAY & WATER */}
      <div
        className={`lg:col-span-4 rounded-3xl border border-amber-500/40 p-5 sm:p-6 flex flex-col justify-between h-fit lg:sticky lg:top-20 ${theme.cardBg}`}
      >
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className={`w-5 h-5 ${theme.accentText}`} />
              <h3 className={`text-lg font-bold ${theme.textPrimary}`}>
                Your Meal Tray
              </h3>
            </div>
            {mealTray.length > 0 && (
              <button
                type="button"
                onClick={() => setMealTray([])}
                className="text-[11px] text-slate-400 hover:text-red-400 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <label className={`text-xs block mb-1.5 ${theme.textSecondary}`}>
            Select Meal Type:
          </label>
          <div className="grid grid-cols-2 gap-2 mb-5">
            {["Breakfast", "Lunch", "Dinner", "Snack"].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setMealType(type)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  mealType === type
                    ? "bg-emerald-500/20 border-emerald-400 text-emerald-400"
                    : theme.pillInactive
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto mb-5">
            {mealTray.length === 0 ? (
              <div
                className={`text-center py-6 border border-dashed rounded-2xl ${theme.subCardBg}`}
              >
                <p
                  className={`text-xs px-3 leading-relaxed ${theme.textSecondary}`}
                >
                  Your plate is empty. Add specific items (e.g.,{" "}
                  <strong>6x Paneer Momos (Steamed)</strong> or{" "}
                  <strong>1x Steamed Rice + Custom Soya Carrot Curry</strong>).
                </p>
              </div>
            ) : (
              mealTray.map((item) => (
                <div
                  key={item.id}
                  className={`border rounded-xl p-3 flex items-center justify-between gap-2 ${theme.subCardBg}`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-bold truncate ${theme.textPrimary}`}
                    >
                      {item.qty}x {item.name}
                    </p>
                    <p className={`text-[11px] ${theme.accentText}`}>
                      {Math.round(item.calories * item.qty)} kcal •{" "}
                      {Number(((item.protein || 0) * item.qty).toFixed(1))}g P
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateTrayQty(item.id, -0.5)}
                      className="w-6 h-6 rounded-lg bg-slate-800 text-white flex items-center justify-center cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTrayQty(item.id, 0.5)}
                      className="w-6 h-6 rounded-lg bg-slate-800 text-white flex items-center justify-center cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Water with Meal */}
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-2xl p-3.5 mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-cyan-400" />
              <div>
                <p className={`text-xs font-bold ${theme.textPrimary}`}>
                  Water with Meal
                </p>
                <p className="text-[11px] text-cyan-400">
                  {trayWaterGlasses} glass ({trayWaterGlasses * 250} ml)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTrayWaterGlasses((w) => Math.max(0, w - 1))}
                className="w-7 h-7 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
              >
                -
              </button>
              <span className="text-sm font-extrabold text-cyan-400">
                {trayWaterGlasses}
              </span>
              <button
                type="button"
                onClick={() => setTrayWaterGlasses((w) => w + 1)}
                className="w-7 h-7 rounded-lg bg-cyan-500 text-slate-950 font-bold cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Totals & Submit */}
        <div className="border-t border-white/10 pt-4">
          <div className="flex justify-between items-center mb-1">
            <span className={`text-xs ${theme.textSecondary}`}>
              Total Calories:
            </span>
            <span className={`text-xl font-extrabold ${theme.accentText}`}>
              {trayTotalCalories} kcal
            </span>
          </div>
          <div className="flex justify-between items-center mb-4">
            <span className={`text-xs ${theme.textSecondary}`}>
              Total Protein:
            </span>
            <span className={`text-sm font-bold ${theme.secondaryText}`}>
              {trayTotalProtein}g
            </span>
          </div>

          <button
            type="button"
            disabled={
              submitting || (mealTray.length === 0 && trayWaterGlasses === 0)
            }
            onClick={handleSubmitMealTray}
            className={`w-full py-3.5 rounded-xl bg-gradient-to-r ${theme.accentGradient} font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40`}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Submit {mealType} & Update Graph
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}