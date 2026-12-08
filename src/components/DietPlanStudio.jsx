import { useState, useMemo } from "react";
import {
  DIET_FILTERS,
  CUISINE_COUNTRIES,
  GLOBAL_RECIPES,
} from "../data/globalRecipesData";
import { searchGlobalRecipes } from "../utils/recipeSearch";
import {
  Utensils,
  Globe,
  Search,
  BookOpen,
  ExternalLink,
  CheckCircle2,
  Sparkles,
  Loader2,
  X,
  ChefHat,
  Check,
} from "lucide-react";

const QUICK_GLOBAL_SEARCHES = [
  "Biryani",
  "Curry",
  "Ramen",
  "Pasta",
  "Tacos",
  "Salad",
  "Chicken",
  "Soup",
];

function getDietBadgeStyle(dietType) {
  if (dietType === "vegan") {
    return {
      label: "🌱 Vegan",
      cls: "bg-emerald-500/20 border-emerald-400/40 text-emerald-300",
    };
  }
  if (dietType === "nonveg") {
    return {
      label: "🍗 Non-Veg",
      cls: "bg-rose-500/20 border-rose-400/40 text-rose-300",
    };
  }
  return {
    label: "🥗 Veg",
    cls: "bg-lime-500/20 border-lime-400/40 text-lime-300",
  };
}

export default function DietPlanStudio({
  profile,
  theme,
  generatedDietPlan = [],
  targetCalories = 2000,
  targetProtein = 100,
  onQuickLogMeal,
}) {
  // Active Sub-Tab: "household" | "suggestions" | "global"
  const [subTab, setSubTab] = useState("household");

  // Suggestion Panel Filters
  const [dietFilter, setDietFilter] = useState("both"); // both | veg | nonveg | vegan
  const [selectedCountry, setSelectedCountry] = useState("All");
  const [suggestionSearch, setSuggestionSearch] = useState("");

  // Live Global Recipe Search States
  const [globalQuery, setGlobalQuery] = useState("");
  const [globalResults, setGlobalResults] = useState([]);
  const [searchingGlobal, setSearchingGlobal] = useState(false);
  const [hasSearchedGlobal, setHasSearchedGlobal] = useState(false);
  const [globalDietFilter, setGlobalDietFilter] = useState("both");

  // Recipe Modal & Quick Log Feedback
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [loggedId, setLoggedId] = useState(null);

  const matchesDiet = (itemDiet, filter) => {
    if (filter === "both") return true;
    if (filter === "veg") return itemDiet === "veg" || itemDiet === "vegan";
    return itemDiet === filter;
  };

  // Filtered Curated Country + Diet Suggestions
  const filteredSuggestions = useMemo(() => {
    const q = suggestionSearch.trim().toLowerCase();
    return GLOBAL_RECIPES.filter((r) => {
      const okDiet = matchesDiet(r.dietType, dietFilter);
      const okCountry =
        selectedCountry === "All" || r.country === selectedCountry;
      const okSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.country.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.toLowerCase().includes(q));
      return okDiet && okCountry && okSearch;
    });
  }, [dietFilter, selectedCountry, suggestionSearch]);

  // Filtered Live Global API Results
  const filteredGlobalResults = useMemo(() => {
    return globalResults.filter((r) => matchesDiet(r.dietType, globalDietFilter));
  }, [globalResults, globalDietFilter]);

  const runGlobalSearch = async (queryText) => {
    const q = (queryText ?? globalQuery).trim();
    if (q.length < 2) return;
    setGlobalQuery(q);
    setSearchingGlobal(true);
    setHasSearchedGlobal(true);
    try {
      const results = await searchGlobalRecipes(q, 16);
      setGlobalResults(results);
    } finally {
      setSearchingGlobal(false);
    }
  };

  const handleLog = async (recipe) => {
    if (!onQuickLogMeal) return;
    const calories = recipe.scaledCalories ?? recipe.calories ?? 400;
    const protein = recipe.scaledProtein ?? recipe.protein ?? 18;
    const slot = recipe.slot || "Meal";

    await onQuickLogMeal({
      slot,
      name: recipe.name,
      calories,
      protein,
    });

    setLoggedId(recipe.id);
    setTimeout(() => setLoggedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* TOP HEADER & 3-WAY MODE SWITCHER */}
      <div className={`rounded-3xl border p-5 sm:p-6 ${theme.cardBg}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className={`text-2xl font-extrabold ${theme.textPrimary}`}>
              Diet Plan & Global Recipe Studio
            </h2>
            <p className={`text-sm mt-1 ${theme.textSecondary}`}>
              Calibrated from{" "}
              <strong className={theme.accentText}>
                {profile?.ingredients?.length || 0} kitchen ingredients
              </strong>{" "}
              for{" "}
              <strong className={theme.secondaryText}>
                {targetCalories} kcal/day
              </strong>{" "}
              &{" "}
              <strong className={theme.secondaryText}>
                {targetProtein}g protein
              </strong>
              .
            </p>
          </div>

          <div className="flex flex-wrap bg-slate-950/75 border border-white/10 rounded-2xl p-1.5 gap-1">
            <button
              type="button"
              onClick={() => setSubTab("household")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                subTab === "household"
                  ? `bg-gradient-to-r ${theme.accentGradient} shadow`
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              Household Plan
            </button>

            <button
              type="button"
              onClick={() => setSubTab("suggestions")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                subTab === "suggestions"
                  ? `bg-gradient-to-r ${theme.accentGradient} shadow`
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <ChefHat className="w-3.5 h-3.5" />
              Country Suggestions
            </button>

            <button
              type="button"
              onClick={() => setSubTab("global")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                subTab === "global"
                  ? `bg-gradient-to-r ${theme.accentGradient} shadow`
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Global Recipe Search
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SUB-TAB 1: PERSONALIZED HOUSEHOLD INGREDIENT DIET PLAN            */}
      {/* ================================================================= */}
      {subTab === "household" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {generatedDietPlan.map((meal) => {
            const isJustLogged = loggedId === meal.id;
            const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
              meal.youtubeQuery || `${meal.name} recipe`
            )}`;

            return (
              <div
                key={meal.id}
                className={`rounded-3xl border p-6 flex flex-col justify-between ${theme.cardBg}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400">
                      {meal.slot}
                    </span>
                    <span className={`text-xs ${theme.textSecondary}`}>
                      {meal.prepTime}
                    </span>
                  </div>

                  <h3 className={`text-lg font-bold mb-2 ${theme.textPrimary}`}>
                    {meal.name}
                  </h3>

                  {meal.matchedNames?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {meal.matchedNames.map((ing) => (
                        <span
                          key={ing}
                          className="text-[11px] bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-2.5 py-0.5 rounded-full"
                        >
                          ✓ {ing}
                        </span>
                      ))}
                    </div>
                  )}

                  <div
                    className={`grid grid-cols-4 gap-2 border rounded-xl p-3 text-center mb-5 ${theme.subCardBg}`}
                  >
                    <div>
                      <p className={`text-[10px] ${theme.textSecondary}`}>
                        Calories
                      </p>
                      <p className={`text-sm font-extrabold ${theme.accentText}`}>
                        {meal.scaledCalories}
                      </p>
                    </div>
                    <div>
                      <p className={`text-[10px] ${theme.textSecondary}`}>
                        Protein
                      </p>
                      <p
                        className={`text-sm font-extrabold ${theme.secondaryText}`}
                      >
                        {meal.scaledProtein}g
                      </p>
                    </div>
                    <div>
                      <p className={`text-[10px] ${theme.textSecondary}`}>
                        Carbs
                      </p>
                      <p className={`text-sm font-extrabold ${theme.textPrimary}`}>
                        {meal.scaledCarbs}g
                      </p>
                    </div>
                    <div>
                      <p className={`text-[10px] ${theme.textSecondary}`}>
                        Fats
                      </p>
                      <p className="text-sm font-extrabold text-purple-400">
                        {meal.scaledFat}g
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedRecipe({
                          ...meal,
                          calories: meal.scaledCalories,
                          protein: meal.scaledProtein,
                          youtubeUrl: ytUrl,
                        })
                      }
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${theme.subCardBg} ${theme.textPrimary}`}
                    >
                      <BookOpen className="w-4 h-4 text-amber-400" />
                      Step-by-Step Recipe
                    </button>

                    <a
                      href={ytUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-400 text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Watch Video
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLog(meal)}
                    className={`w-full py-2.5 rounded-xl bg-gradient-to-r ${theme.accentGradient} font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer`}
                  >
                    {isJustLogged ? (
                      <>
                        <Check className="w-4 h-4 stroke-[3]" /> Logged to Diary!
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> I Ate This (+
                        {meal.scaledCalories} kcal)
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: COUNTRY + VEG / NON-VEG / VEGAN / BOTH SUGGESTIONS     */}
      {/* ================================================================= */}
      {subTab === "suggestions" && (
        <div className="space-y-5">
          {/* Interactive Filter Controls */}
          <div className={`rounded-3xl border p-5 space-y-4 ${theme.cardBg}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Diet Type Pills */}
              <div className="flex flex-wrap gap-2">
                {DIET_FILTERS.map((df) => (
                  <button
                    key={df.id}
                    type="button"
                    onClick={() => setDietFilter(df.id)}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      dietFilter === df.id
                        ? `bg-gradient-to-r ${theme.accentGradient} border-transparent shadow`
                        : theme.pillInactive
                    }`}
                  >
                    <span>{df.badge}</span>
                    <span>{df.label}</span>
                  </button>
                ))}
              </div>

              {/* Quick Filter Input */}
              <div className="relative md:w-64">
                <Search
                  className={`w-4 h-4 absolute left-3 top-2.5 ${theme.textSecondary}`}
                />
                <input
                  type="text"
                  placeholder="Filter by dish or ingredient..."
                  value={suggestionSearch}
                  onChange={(e) => setSuggestionSearch(e.target.value)}
                  className={`w-full rounded-xl border pl-9 pr-3 py-2 text-xs ${theme.inputBg}`}
                />
              </div>
            </div>

            {/* Country / Cuisine Pills */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {CUISINE_COUNTRIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCountry(c.id)}
                  className={`px-3.5 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition cursor-pointer ${
                    selectedCountry === c.id
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                      : theme.pillInactive
                  }`}
                >
                  <span>{c.flag}</span>
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Recipe Cards Grid */}
          {filteredSuggestions.length === 0 ? (
            <div className={`rounded-3xl border p-8 text-center ${theme.cardBg}`}>
              <p className={`text-sm ${theme.textSecondary}`}>
                No recipes match that combination. Try switching to{" "}
                <strong>All Cuisines</strong> or use{" "}
                <strong>Global Recipe Search</strong>!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredSuggestions.map((recipe) => {
                const dietBadge = getDietBadgeStyle(recipe.dietType);
                const isJustLogged = loggedId === recipe.id;

                return (
                  <div
                    key={recipe.id}
                    className={`rounded-3xl border p-5 flex flex-col justify-between ${theme.cardBg}`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${dietBadge.cls}`}
                        >
                          {dietBadge.label}
                        </span>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-slate-200">
                          {recipe.country} • {recipe.prepTime}
                        </span>
                      </div>

                      <h3 className={`text-base font-extrabold mb-2 ${theme.textPrimary}`}>
                        {recipe.name}
                      </h3>

                      <div className="flex flex-wrap gap-1 mb-4">
                        {recipe.ingredients.slice(0, 4).map((ing, i) => (
                          <span
                            key={i}
                            className={`text-[10px] px-2 py-0.5 rounded-full border ${theme.subCardBg} ${theme.textSecondary}`}
                          >
                            {ing}
                          </span>
                        ))}
                      </div>

                      <div
                        className={`grid grid-cols-4 gap-1.5 border rounded-xl p-2.5 text-center mb-4 ${theme.subCardBg}`}
                      >
                        <div>
                          <p className={`text-[9px] ${theme.textSecondary}`}>Kcal</p>
                          <p className={`text-xs font-extrabold ${theme.accentText}`}>
                            {recipe.calories}
                          </p>
                        </div>
                        <div>
                          <p className={`text-[9px] ${theme.textSecondary}`}>Protein</p>
                          <p className={`text-xs font-extrabold ${theme.secondaryText}`}>
                            {recipe.protein}g
                          </p>
                        </div>
                        <div>
                          <p className={`text-[9px] ${theme.textSecondary}`}>Carbs</p>
                          <p className={`text-xs font-extrabold ${theme.textPrimary}`}>
                            {recipe.carbs}g
                          </p>
                        </div>
                        <div>
                          <p className={`text-[9px] ${theme.textSecondary}`}>Fat</p>
                          <p className="text-xs font-extrabold text-purple-400">
                            {recipe.fat}g
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedRecipe(recipe)}
                          className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${theme.subCardBg} ${theme.textPrimary}`}
                        >
                          <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                          Recipe
                        </button>
                        <a
                          href={recipe.youtubeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="py-2 px-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-400 text-[11px] font-bold flex items-center justify-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          YouTube
                        </a>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleLog(recipe)}
                        className={`w-full py-2.5 rounded-xl bg-gradient-to-r ${theme.accentGradient} font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer`}
                      >
                        {isJustLogged ? (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[3]" /> Logged!
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> I Ate This (+
                            {recipe.calories} kcal)
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 3: LIVE GLOBAL RECIPE SEARCH (THE MEAL DB API)            */}
      {/* ================================================================= */}
      {subTab === "global" && (
        <div className="space-y-5">
          <div className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${theme.cardBg}`}>
            <div>
              <h3 className={`text-lg font-extrabold flex items-center gap-2 ${theme.textPrimary}`}>
                <Globe className="w-5 h-5 text-sky-400" />
                Search Global Recipes Worldwide
              </h3>
              <p className={`text-xs mt-0.5 ${theme.textSecondary}`}>
                Search any dish from India, Korea, Italy, Japan, Mexico, Middle East & more —
                includes real photos, ingredients, steps, and YouTube links.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runGlobalSearch(globalQuery);
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Search
                  className={`w-4 h-4 absolute left-3.5 top-3.5 ${theme.textSecondary}`}
                />
                <input
                  type="text"
                  placeholder="Search any recipe (e.g., Biryani, Bibimbap, Ramen, Pasta, Paneer, Tacos)..."
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  className={`w-full rounded-xl border pl-10 pr-4 py-3 text-sm ${theme.inputBg}`}
                />
              </div>
              <button
                type="submit"
                disabled={searchingGlobal || globalQuery.trim().length < 2}
                className={`px-6 py-3 rounded-xl bg-gradient-to-r ${theme.accentGradient} font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40`}
              >
                {searchingGlobal ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Searching...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Search Recipes
                  </>
                )}
              </button>
            </form>

            {/* Quick Search Chips + Diet Filter */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_GLOBAL_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => runGlobalSearch(term)}
                    className={`px-3 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${theme.pillInactive}`}
                  >
                    {term}
                  </button>
                ))}
              </div>

              <div className="flex gap-1.5">
                {DIET_FILTERS.map((df) => (
                  <button
                    key={df.id}
                    type="button"
                    onClick={() => setGlobalDietFilter(df.id)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                      globalDietFilter === df.id
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                        : theme.pillInactive
                    }`}
                  >
                    {df.badge} {df.id === "both" ? "Both" : df.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Global Results Grid */}
          {searchingGlobal ? (
            <div className={`rounded-3xl border p-12 text-center ${theme.cardBg}`}>
              <Loader2 className="w-8 h-8 animate-spin text-emerald-400 mx-auto mb-2" />
              <p className={`text-sm ${theme.textSecondary}`}>
                Fetching global recipes for "{globalQuery}"...
              </p>
            </div>
          ) : hasSearchedGlobal && filteredGlobalResults.length === 0 ? (
            <div className={`rounded-3xl border p-8 text-center ${theme.cardBg}`}>
              <p className={`text-sm ${theme.textSecondary}`}>
                No recipes found for "<strong>{globalQuery}</strong>" with that diet filter. Try
                another dish name or switch to <strong>Both</strong>.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredGlobalResults.map((recipe) => {
                const dietBadge = getDietBadgeStyle(recipe.dietType);
                const isJustLogged = loggedId === recipe.id;

                return (
                  <div
                    key={recipe.id}
                    className={`rounded-3xl border overflow-hidden flex flex-col justify-between ${theme.cardBg}`}
                  >
                    <div>
                      {recipe.image && (
                        <div className="h-44 w-full overflow-hidden relative bg-slate-950">
                          <img
                            src={recipe.image}
                            alt={recipe.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                          <span
                            className={`absolute top-2.5 left-2.5 text-[10px] font-extrabold px-2.5 py-1 rounded-full border backdrop-blur-md ${dietBadge.cls}`}
                          >
                            {dietBadge.label}
                          </span>
                          <span className="absolute top-2.5 right-2.5 text-[10px] font-bold px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md text-white">
                            {recipe.country}
                          </span>
                        </div>
                      )}

                      <div className="p-5 pb-3">
                        <h4 className={`text-base font-extrabold mb-1.5 ${theme.textPrimary}`}>
                          {recipe.name}
                        </h4>
                        <p className={`text-xs mb-3 ${theme.textSecondary}`}>
                          ~{recipe.calories} kcal •{" "}
                          <span className={theme.secondaryText}>
                            {recipe.protein}g protein
                          </span>{" "}
                          • {recipe.ingredients.length} ingredients
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedRecipe(recipe)}
                          className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${theme.subCardBg} ${theme.textPrimary}`}
                        >
                          <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                          Full Recipe
                        </button>
                        <a
                          href={recipe.youtubeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="py-2 px-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-400 text-[11px] font-bold flex items-center justify-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          YouTube
                        </a>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleLog(recipe)}
                        className={`w-full py-2.5 rounded-xl bg-gradient-to-r ${theme.accentGradient} font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer`}
                      >
                        {isJustLogged ? (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[3]" /> Logged!
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> I Ate This (+
                            {recipe.calories} kcal)
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* INTERACTIVE STEP-BY-STEP RECIPE MODAL */}
      {selectedRecipe && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-xl w-full max-h-[88vh] bg-[#0f172a] border border-white/15 rounded-3xl p-6 shadow-2xl text-white flex flex-col overflow-hidden">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold text-amber-400 uppercase">
                  {selectedRecipe.country || selectedRecipe.slot} •{" "}
                  {selectedRecipe.prepTime}
                </span>
                <h3 className="text-xl font-extrabold text-white mt-1">
                  {selectedRecipe.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecipe(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto pr-1 space-y-4 mb-5">
              {selectedRecipe.ingredients?.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                    Ingredients
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRecipe.ingredients.map((ing, i) => (
                      <span
                        key={i}
                        className="text-xs bg-slate-950 border border-slate-800 text-slate-200 px-2.5 py-1 rounded-lg"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
                  Step-by-Step Instructions
                </p>
                <div className="space-y-2.5">
                  {(selectedRecipe.steps || []).map((stepText, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 bg-slate-950/90 border border-slate-800 rounded-xl p-3.5"
                    >
                      <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {stepText}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2 border-t border-white/10">
              <a
                href={selectedRecipe.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" /> Watch on YouTube
              </a>
              <button
                type="button"
                onClick={async () => {
                  await handleLog(selectedRecipe);
                  setSelectedRecipe(null);
                }}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                I Ate This (+{selectedRecipe.calories} kcal)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}