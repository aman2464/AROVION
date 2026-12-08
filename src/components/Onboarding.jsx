import { useState } from "react";
import { supabase } from "../supabaseClient";
import {
  HOUSEHOLD_INGREDIENTS,
  INGREDIENT_CATEGORIES,
  BODY_GOALS,
} from "../data/appData";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Search,
  CheckSquare,
  Square,
  Plus,
  AlertCircle,
  X,
  Flame,
  Droplets,
  Activity,
  Scale,
  Sparkles,
  LayoutDashboard,
} from "lucide-react";

const MIN_AGE = 10;
const MAX_AGE_EXCLUSIVE = 70;

function isAgeAllowed(ageVal) {
  const num = Number(ageVal);
  return Number.isFinite(num) && num >= MIN_AGE && num < MAX_AGE_EXCLUSIVE;
}

const FOOD_KEYWORDS = [
  "food", "edible", "culinary", "ingredient", "dish", "cuisine", "fruit",
  "vegetable", "grain", "cereal", "millet", "seed", "nut", "spice", "herb",
  "lentil", "legume", "bean", "pulse", "flour", "oil", "dairy", "milk",
  "cheese", "butter", "yogurt", "meat", "poultry", "fish", "seafood", "tea",
  "juice", "root", "tuber", "leaf", "leaves", "crop", "cultivat", "nutrient",
  "nutrition", "protein", "vitamin", "carbohydrate", "sweetener", "honey",
  "sugar", "syrup", "ayurved", "medicinal", "consumed", "eaten", "cooked",
  "baking", "berry", "berries", "melon", "gourd", "squash", "mushroom",
  "fungus", "seaweed", "algae",
];

const BLOCKED_KEYWORDS = [
  "mountain", "highest peak", "planet", "country", "capital city",
  "politician", "actor", "actress", "singer", "film", "movie",
  "television series", "video game", "software", "smartphone",
  "automobile", "vehicle", "weapon", "river", "ocean", "continent",
  "fictional character",
];

const ACTIVITY_LEVELS = [
  { id: "sedentary", label: "Sedentary", desc: "Desk job, minimal exercise", mult: 1.2 },
  { id: "light", label: "Lightly Active", desc: "Light workout 1–3 days/wk", mult: 1.375 },
  { id: "moderate", label: "Moderately Active", desc: "Workout 3–5 days/wk", mult: 1.55 },
  { id: "active", label: "Very Active", desc: "Hard training 6–7 days/wk", mult: 1.725 },
];

async function verifyFoodIngredient(rawName) {
  const cleanName = rawName.split("(")[0].split("/")[0].trim();
  const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    cleanName
  )}&gsrlimit=3&prop=extracts|pageimages&exintro=1&explaintext=1&piprop=thumbnail&pithumbsize=300&format=json&origin=*`;

  const res = await fetch(url);
  if (!res.ok) return { valid: false, image: null };

  const data = await res.json();
  const pages = data.query?.pages ? Object.values(data.query.pages) : [];

  for (const page of pages) {
    const text = `${page.title || ""} ${page.extract || ""}`.toLowerCase();
    const isBlocked = BLOCKED_KEYWORDS.some((word) => text.includes(word));
    const isFood = FOOD_KEYWORDS.some((word) => text.includes(word));
    if (isFood && !isBlocked) {
      return { valid: true, image: page.thumbnail?.source || null };
    }
  }
  return { valid: false, image: null };
}

function IngredientImage({ src, name }) {
  const [imgSrc, setImgSrc] = useState(src);
  const [triedWiki, setTriedWiki] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleError = async () => {
    if (!triedWiki) {
      setTriedWiki(true);
      const cleanName = name.split("(")[0].split("/")[0].trim();
      try {
        const res = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
            cleanName + " food"
          )}&gsrlimit=3&prop=pageimages&piprop=thumbnail&pithumbsize=300&format=json&origin=*`
        );
        if (res.ok) {
          const data = await res.json();
          const pages = data.query?.pages ? Object.values(data.query.pages) : [];
          const pageWithImg = pages.find((p) => p.thumbnail?.source);
          if (pageWithImg) {
            setImgSrc(pageWithImg.thumbnail.source);
            return;
          }
        }
      } catch {
        // Fallback below
      }
    }
    setFailed(true);
  };

  if (failed || !imgSrc) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900 rounded-xl p-2">
        <span className="text-xs font-semibold text-amber-300 text-center">{name}</span>
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt={name}
      loading="lazy"
      onError={handleError}
      className="max-h-full max-w-full object-contain rounded-lg drop-shadow-md"
    />
  );
}

function calculateFullMetrics({ gender, age, heightCm, weightKg, activityLevel, goal }) {
  if (!gender || !age || heightCm <= 50 || weightKg <= 15) return null;

  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));

  let bmiLabel = "Normal / Healthy";
  let bmiColor = "text-emerald-400";
  if (bmi < 18.5) {
    bmiLabel = "Underweight";
    bmiColor = "text-amber-400";
  } else if (bmi >= 25 && bmi < 30) {
    bmiLabel = "Overweight";
    bmiColor = "text-orange-400";
  } else if (bmi >= 30) {
    bmiLabel = "Obese";
    bmiColor = "text-red-400";
  }

  const idealMinKg = Math.round(18.5 * heightM * heightM);
  const idealMaxKg = Math.round(24.9 * heightM * heightM);

  const rawBmr =
    gender === "male"
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  const bmr = Math.max(1000, Math.round(rawBmr));

  const actObj = ACTIVITY_LEVELS.find((a) => a.id === activityLevel) || ACTIVITY_LEVELS[2];
  const tdee = Math.round(bmr * actObj.mult);

  let calorieDelta;
  let proteinPerKg;
  let fatPerKg;
  let paceText;

  switch (goal) {
    case "bulking":
      calorieDelta = 400;
      proteinPerKg = 2.0;
      fatPerKg = 0.9;
      paceText = "Target: +0.35 to +0.5 kg/week lean mass gain";
      break;
    case "cutting":
      calorieDelta = -450;
      proteinPerKg = 2.2;
      fatPerKg = 0.7;
      paceText = "Target: -0.4 to -0.5 kg/week fat loss (muscle preserved)";
      break;
    case "muscular":
      calorieDelta = 200;
      proteinPerKg = 2.1;
      fatPerKg = 0.85;
      paceText = "Target: Clean muscle hypertrophy & definition";
      break;
    case "tall_lean":
      calorieDelta = age < 22 ? 150 : 0;
      proteinPerKg = 1.7;
      fatPerKg = 0.8;
      paceText = "Target: Posture alignment, bone strength & lean frame";
      break;
    case "athletic":
      calorieDelta = 250;
      proteinPerKg = 1.8;
      fatPerKg = 0.8;
      paceText = "Target: High stamina, fast recovery & explosive energy";
      break;
    default:
      calorieDelta = 0;
      proteinPerKg = 1.4;
      fatPerKg = 0.8;
      paceText = "Target: Balanced weight, strong immunity & energy";
  }

  const minSafeCal = gender === "male" ? 1500 : 1200;
  const targetCalories = Math.max(minSafeCal, Math.round((tdee + calorieDelta) / 10) * 10);
  const targetProtein = Math.round(weightKg * proteinPerKg);
  const targetFat = Math.round(weightKg * fatPerKg);
  const remainingCal = targetCalories - targetProtein * 4 - targetFat * 9;
  const targetCarbs = Math.max(50, Math.round(remainingCal / 4));

  const waterBonus = activityLevel === "active" ? 0.6 : activityLevel === "moderate" ? 0.3 : 0;
  const waterLiters = Number((weightKg * 0.035 + waterBonus).toFixed(1));

  return {
    bmi,
    bmiLabel,
    bmiColor,
    idealMinKg,
    idealMaxKg,
    bmr,
    tdee,
    targetCalories,
    targetProtein,
    targetCarbs,
    targetFat,
    waterLiters,
    paceText,
  };
}

export default function Onboarding({ user, initialProfile, onComplete, onCancel }) {
  const [step, setStep] = useState(1);
  const [gender, setGender] = useState(initialProfile?.gender || "");
  const [age, setAge] = useState(initialProfile?.age ? String(initialProfile.age) : "22");

  // Flexible Height States
  const [heightUnit, setHeightUnit] = useState("cm");
  const [heightCmInput, setHeightCmInput] = useState(
    initialProfile?.height_cm ? String(initialProfile.height_cm) : ""
  );
  const [heightFeet, setHeightFeet] = useState("");
  const [heightInches, setHeightInches] = useState("");
  const [heightMeters, setHeightMeters] = useState("");

  // Flexible Weight States
  const [weightUnit, setWeightUnit] = useState("kg");
  const [weightInput, setWeightInput] = useState(
    initialProfile?.weight_kg ? String(initialProfile.weight_kg) : ""
  );
  const [activityLevel, setActivityLevel] = useState(
    initialProfile?.activity_level || "moderate"
  );

  // Ingredient States (restores any previously saved custom ingredients too)
  const [allIngredients, setAllIngredients] = useState(() => {
    const savedIds = initialProfile?.ingredients || [];
    const customSaved = savedIds
      .filter((id) => !HOUSEHOLD_INGREDIENTS.some((h) => h.id === id))
      .map((id) => {
        const label = id
          .split("_")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
        return {
          id,
          name: label,
          category: "Custom",
          image: `https://www.themealdb.com/images/ingredients/${encodeURIComponent(label)}.png`,
        };
      });
    return [...customSaved, ...HOUSEHOLD_INGREDIENTS];
  });

  const [selectedIngredients, setSelectedIngredients] = useState(
    initialProfile?.ingredients || []
  );
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [customName, setCustomName] = useState("");
  const [addingCustom, setAddingCustom] = useState(false);
  const [customError, setCustomError] = useState("");

  const [goal, setGoal] = useState(initialProfile?.goal || "");
  const [saving, setSaving] = useState(false);

  const getHeightInCm = () => {
    if (heightUnit === "cm") return Number(heightCmInput) || 0;
    if (heightUnit === "m") return (Number(heightMeters) || 0) * 100;
    if (heightUnit === "ft") {
      return ((Number(heightFeet) || 0) * 12 + (Number(heightInches) || 0)) * 2.54;
    }
    return 0;
  };

  const getWeightInKg = () => {
    const val = Number(weightInput) || 0;
    return weightUnit === "kg" ? val : val * 0.453592;
  };

  const finalHeightCm = getHeightInCm();
  const finalWeightKg = getWeightInKg();
  const numericAge = Number(age);
  const validAge = isAgeAllowed(numericAge);

  const metrics = calculateFullMetrics({
    gender,
    age: numericAge,
    heightCm: finalHeightCm,
    weightKg: finalWeightKg,
    activityLevel,
    goal: goal || "wellness",
  });

  const getAgeStage = (a) => {
    if (a < 18) return "Youth / Growth Phase";
    if (a <= 29) return "Peak Metabolic Phase";
    if (a <= 45) return "Prime Adult Phase";
    return "Active Longevity Phase";
  };

  const filteredIngredients = allIngredients.filter((item) => {
    const matchesCat = activeCategory === "All" || item.category === activeCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const allFilteredSelected =
    filteredIngredients.length > 0 &&
    filteredIngredients.every((item) => selectedIngredients.includes(item.id));

  const handleToggleSelectAll = () => {
    const filteredIds = filteredIngredients.map((item) => item.id);
    if (allFilteredSelected) {
      setSelectedIngredients((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIngredients((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleAddCustom = async () => {
    const trimmed = customName.trim();
    if (!trimmed || addingCustom) return;
    setCustomError("");

    const existing = allIngredients.find(
      (i) => i.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      setSelectedIngredients((prev) =>
        prev.includes(existing.id) ? prev : [...prev, existing.id]
      );
      setCustomName("");
      return;
    }

    setAddingCustom(true);
    try {
      const result = await verifyFoodIngredient(trimmed);
      if (!result.valid) {
        setCustomError(
          `"${trimmed}" is not recognized as an edible food ingredient. Please enter a real kitchen ingredient.`
        );
        return;
      }

      const id = trimmed.toLowerCase().replace(/\s+/g, "_");
      const formattedName = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);

      const newItem = {
        id,
        name: formattedName,
        category: "Custom",
        image:
          result.image ||
          `https://www.themealdb.com/images/ingredients/${encodeURIComponent(
            formattedName
          )}.png`,
      };

      setAllIngredients((prev) => [newItem, ...prev]);
      setSelectedIngredients((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setCustomName("");
    } catch {
      setCustomError("Unable to verify ingredient right now. Check your connection.");
    } finally {
      setAddingCustom(false);
    }
  };

  const handleRemoveCustom = (e, id) => {
    e.stopPropagation();
    setAllIngredients((prev) => prev.filter((item) => item.id !== id));
    setSelectedIngredients((prev) => prev.filter((item) => item !== id));
  };

  const toggleIngredient = (id) => {
    setSelectedIngredients((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleFinish = async () => {
    if (!metrics || !validAge) return;
    setSaving(true);
    try {
      const profileData = {
        id: user.id,
        full_name: user.user_metadata?.full_name || initialProfile?.full_name || "AROVION User",
        gender,
        age: Math.round(numericAge),
        height_cm: Math.round(finalHeightCm),
        weight_kg: Number(finalWeightKg.toFixed(1)),
        bmi: metrics.bmi,
        activity_level: activityLevel,
        bmr: metrics.bmr,
        tdee: metrics.tdee,
        target_calories: metrics.targetCalories,
        target_protein: metrics.targetProtein,
        target_carbs: metrics.targetCarbs,
        target_fat: metrics.targetFat,
        water_liters: metrics.waterLiters,
        ingredients: selectedIngredients,
        goal,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("profiles").upsert(profileData);
      if (error) throw error;
      onComplete(profileData);
    } catch (err) {
      alert("Error saving profile: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#04091a] p-4 sm:p-8 flex flex-col items-center">
      <div className="max-w-4xl w-full">
        {/* Top Header & Back to Dashboard Option */}
        <div className="flex items-center justify-between mb-6 gap-3">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="AROVION" className="w-10 h-10 object-contain" />
            <span className="font-bold text-lg text-amber-300 tracking-wide">AROVION</span>
          </div>

          <div className="flex items-center gap-2.5">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-3.5 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-amber-400" />
                Back to Dashboard
              </button>
            )}
            <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-full">
              Step {step} of 4
            </span>
          </div>
        </div>

        <div className="w-full bg-slate-900 h-2 rounded-full mb-8 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        {/* STEP 1: Gender Avatar + Age Factor */}
        {step === 1 && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 sm:p-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">
                Select Your Profile & Age
              </h2>
              <p className="text-slate-400 text-sm">
                Biological profile and age determine your exact resting metabolic rate (BMR) and nutrient targets.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto mb-8">
              <button
                type="button"
                onClick={() => setGender("male")}
                className={`relative p-6 rounded-3xl border-2 transition-all flex flex-col items-center text-center cursor-pointer overflow-hidden ${
                  gender === "male"
                    ? "bg-gradient-to-b from-amber-500/20 via-slate-900 to-emerald-500/15 border-amber-400 scale-[1.02] shadow-xl shadow-amber-500/10"
                    : "bg-slate-950/80 border-slate-800 hover:border-slate-600"
                }`}
              >
                {gender === "male" && (
                  <div className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                )}

                <div className="w-28 h-28 rounded-full bg-gradient-to-br from-amber-500/25 to-yellow-600/10 border border-amber-400/40 flex items-center justify-center mb-4 shadow-inner">
                  <svg viewBox="0 0 100 100" className="w-20 h-20">
                    <circle cx="50" cy="30" r="15" fill="#fbbf24" />
                    <path d="M24 86 C24 62, 34 52, 50 52 C66 52, 76 62, 76 86 Z" fill="#f59e0b" />
                    <path d="M36 54 L50 68 L64 54" fill="none" stroke="#04091a" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </div>

                <span className="text-xl font-extrabold text-white tracking-wide">MALE</span>
                <span className="text-xs text-amber-300 font-medium mt-1">
                  Higher Muscle Mass & Strength Baseline
                </span>
                <div className="mt-3 flex gap-2 text-[11px] text-slate-400">
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-800">
                    BMR +5 Factor
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-800">
                    1500+ kcal Floor
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setGender("female")}
                className={`relative p-6 rounded-3xl border-2 transition-all flex flex-col items-center text-center cursor-pointer overflow-hidden ${
                  gender === "female"
                    ? "bg-gradient-to-b from-emerald-500/20 via-slate-900 to-teal-500/15 border-emerald-400 scale-[1.02] shadow-xl shadow-emerald-500/10"
                    : "bg-slate-950/80 border-slate-800 hover:border-slate-600"
                }`}
              >
                {gender === "female" && (
                  <div className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                )}

                <div className="w-28 h-28 rounded-full bg-gradient-to-br from-emerald-500/25 to-teal-600/10 border border-emerald-400/40 flex items-center justify-center mb-4 shadow-inner">
                  <svg viewBox="0 0 100 100" className="w-20 h-20">
                    <path d="M32 34 C32 16, 68 16, 68 34 L71 54 C65 50, 62 46, 62 40 L38 40 C38 46, 35 50, 29 54 Z" fill="#10b981" />
                    <circle cx="50" cy="31" r="14" fill="#34d399" />
                    <path d="M27 86 C28 63, 37 53, 50 53 C63 53, 72 63, 73 86 Z" fill="#10b981" />
                  </svg>
                </div>

                <span className="text-xl font-extrabold text-white tracking-wide">FEMALE</span>
                <span className="text-xs text-emerald-300 font-medium mt-1">
                  Balanced Hormonal & Metabolic Baseline
                </span>
                <div className="mt-3 flex gap-2 text-[11px] text-slate-400">
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-800">
                    BMR -161 Factor
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-800">
                    1200+ kcal Floor
                  </span>
                </div>
              </button>
            </div>

            <div className="max-w-2xl mx-auto bg-slate-950/90 border border-slate-800 rounded-2xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <label className="text-base font-bold text-white block">
                    Your Age (Years)
                  </label>
                  <span className="text-xs text-slate-400">
                    Only users aged 10 or above and below 70 can use this application
                  </span>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 self-start sm:self-auto">
                  {validAge ? getAgeStage(numericAge) : "Age must be 10+ and under 70"}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min={MIN_AGE}
                  max={MAX_AGE_EXCLUSIVE - 1}
                  value={validAge ? numericAge : 22}
                  onChange={(e) => setAge(e.target.value)}
                  className="flex-1 accent-emerald-500 cursor-pointer"
                />
                <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 w-28">
                  <input
                    type="number"
                    min={MIN_AGE}
                    max={MAX_AGE_EXCLUSIVE - 1}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full bg-transparent text-xl font-extrabold text-white text-center focus:outline-none"
                  />
                  <span className="text-xs text-slate-400 ml-1">yrs</span>
                </div>
              </div>

              {!validAge && (
                <p className="mt-3 text-xs font-semibold text-rose-400">
                  Only users aged 10 or above and below 70 can use this application.
                </p>
              )}
            </div>

            <div className="mt-8 flex justify-between items-center">
              {onCancel ? (
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-6 py-3 rounded-xl bg-slate-800 text-slate-200 font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> Cancel
                </button>
              ) : (
                <div />
              )}
              <button
                disabled={!gender || !validAge}
                onClick={() => setStep(2)}
                className="px-8 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 font-bold flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Height, Weight, Activity & Live Metabolism */}
        {step === 2 && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 text-center">
              Body Measurements & Activity
            </h2>
            <p className="text-slate-400 text-sm mb-8 text-center">
              We calculate your BMI, ideal weight range, resting BMR, and daily calorie burn.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto mb-6">
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm text-slate-200 font-semibold">Height</label>
                  <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-xs">
                    {[
                      { id: "cm", label: "cm" },
                      { id: "ft", label: "ft / in" },
                      { id: "m", label: "m" },
                    ].map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setHeightUnit(u.id)}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition ${
                          heightUnit === u.id
                            ? "bg-emerald-500 text-slate-950"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {u.label}
                      </button>
                    ))}
                  </div>
                </div>

                {heightUnit === "cm" && (
                  <input
                    type="number"
                    placeholder="e.g. 172"
                    value={heightCmInput}
                    onChange={(e) => setHeightCmInput(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-lg text-white focus:outline-none focus:border-emerald-500"
                  />
                )}
                {heightUnit === "m" && (
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 1.72"
                    value={heightMeters}
                    onChange={(e) => setHeightMeters(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-lg text-white focus:outline-none focus:border-emerald-500"
                  />
                )}
                {heightUnit === "ft" && (
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      placeholder="Feet (e.g. 5)"
                      value={heightFeet}
                      onChange={(e) => setHeightFeet(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-3 text-base text-white focus:outline-none focus:border-emerald-500"
                    />
                    <input
                      type="number"
                      placeholder="Inches (e.g. 8)"
                      value={heightInches}
                      onChange={(e) => setHeightInches(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-3 text-base text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}
              </div>

              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm text-slate-200 font-semibold">Weight</label>
                  <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-xs">
                    {[
                      { id: "kg", label: "kg" },
                      { id: "lbs", label: "lbs" },
                    ].map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setWeightUnit(u.id)}
                        className={`px-3 py-1 rounded-md font-semibold cursor-pointer transition ${
                          weightUnit === u.id
                            ? "bg-emerald-500 text-slate-950"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {u.label}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="number"
                  placeholder={weightUnit === "kg" ? "e.g. 68" : "e.g. 150"}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-lg text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="max-w-2xl mx-auto mb-6">
              <label className="text-sm text-slate-200 font-semibold block mb-2.5">
                Daily Activity Level
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {ACTIVITY_LEVELS.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setActivityLevel(act.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      activityLevel === act.id
                        ? "bg-emerald-500/15 border-emerald-400 text-white"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{act.label}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{act.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {metrics && (
              <div className="max-w-2xl mx-auto bg-slate-950 border border-slate-800 rounded-2xl p-5 mb-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                    <p className="text-[11px] uppercase text-slate-400">Your BMI</p>
                    <p className="text-2xl font-extrabold text-white mt-1">{metrics.bmi}</p>
                    <p className={`text-xs font-semibold ${metrics.bmiColor}`}>
                      {metrics.bmiLabel}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                    <p className="text-[11px] uppercase text-slate-400">Healthy Weight</p>
                    <p className="text-xl font-extrabold text-emerald-400 mt-1">
                      {metrics.idealMinKg}–{metrics.idealMaxKg} kg
                    </p>
                    <p className="text-[11px] text-slate-400">Ideal range</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                    <p className="text-[11px] uppercase text-slate-400">Resting BMR</p>
                    <p className="text-2xl font-extrabold text-amber-400 mt-1">{metrics.bmr}</p>
                    <p className="text-[11px] text-slate-400">kcal / day</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                    <p className="text-[11px] uppercase text-slate-400">Daily Burn</p>
                    <p className="text-2xl font-extrabold text-sky-400 mt-1">{metrics.tdee}</p>
                    <p className="text-[11px] text-slate-400">TDEE kcal</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-8">
              <button
                onClick={() => setStep(1)}
                className="px-6 py-3 rounded-xl bg-slate-800 text-slate-200 font-semibold flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                disabled={!metrics}
                onClick={() => setStep(3)}
                className="px-8 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 font-bold flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Household Ingredients Selection */}
        {step === 3 && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-5 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-1 text-center">
              What's in Your Kitchen Daily?
            </h2>
            <p className="text-slate-400 text-sm mb-5 text-center">
              Browse global healthy ingredients by nutrient category or add your own edible items.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mb-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  placeholder="Search ingredients (e.g. Paneer, Oats, Spinach)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm font-semibold text-amber-300 flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                {allFilteredSelected ? (
                  <>
                    <CheckSquare className="w-4 h-4 text-emerald-400" />
                    Deselect {activeCategory === "All" ? "All" : activeCategory}
                  </>
                ) : (
                  <>
                    <Square className="w-4 h-4" />
                    Select All ({filteredIngredients.length})
                  </>
                )}
              </button>
            </div>

            <div className="mb-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Missing a real ingredient? Add it here (e.g. Makhana, Ragi, Chia Seeds)..."
                  value={customName}
                  onChange={(e) => {
                    setCustomName(e.target.value);
                    if (customError) setCustomError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleAddCustom()}
                  className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  disabled={addingCustom || !customName.trim()}
                  onClick={handleAddCustom}
                  className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {addingCustom ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" /> Add
                    </>
                  )}
                </button>
              </div>

              {customError && (
                <div className="mt-2 text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{customError}</span>
                </div>
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-3 mb-4">
              {INGREDIENT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    activeCategory === cat
                      ? "bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950"
                      : "bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-600"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[400px] overflow-y-auto pr-1">
              {filteredIngredients.map((item) => {
                const isSelected = selectedIngredients.includes(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleIngredient(item.id)}
                    className={`relative rounded-2xl overflow-hidden border-2 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-emerald-400 bg-emerald-500/15"
                        : "border-slate-800 bg-slate-950/90 hover:border-slate-600"
                    }`}
                  >
                    <div className="h-24 w-full bg-slate-900/90 p-2 relative flex items-center justify-center">
                      <IngredientImage src={item.image} name={item.name} />
                      {item.category === "Custom" && (
                        <button
                          type="button"
                          onClick={(e) => handleRemoveCustom(e, item.id)}
                          title="Remove custom ingredient"
                          className="absolute top-2 left-2 w-6 h-6 rounded-full bg-slate-800/90 hover:bg-red-500/80 text-slate-300 hover:text-white flex items-center justify-center"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isSelected && (
                        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow">
                          <Check className="w-4 h-4 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div className="p-2.5 border-t border-slate-800/80">
                      <p className="text-xs font-bold text-white truncate">{item.name}</p>
                      <p className="text-[11px] text-amber-400/90 truncate">{item.category}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between mt-6">
              <button
                onClick={() => setStep(2)}
                className="px-6 py-3 rounded-xl bg-slate-800 text-slate-200 font-semibold flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <span className="text-xs font-semibold text-emerald-400">
                {selectedIngredients.length} selected
              </span>
              <button
                disabled={selectedIngredients.length < 3}
                onClick={() => setStep(4)}
                className="px-8 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 font-bold flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Body Goal + Complete Computed Health Blueprint */}
        {step === 4 && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 text-center">
              What Is Your Body Goal?
            </h2>
            <p className="text-slate-400 text-sm mb-6 text-center">
              Pick your goal to instantly calculate your daily calories, protein, carbs, fats & hydration.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 mb-8">
              {BODY_GOALS.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGoal(g.id)}
                  className={`p-4 rounded-2xl border-2 text-left transition-all bg-gradient-to-br cursor-pointer ${
                    goal === g.id
                      ? `${g.color} scale-[1.01] ring-2 ring-emerald-400`
                      : "from-slate-950 to-slate-900 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="text-2xl mb-1.5">{g.emoji}</div>
                  <h3 className="text-base font-bold text-white">{g.title}</h3>
                  <p className="text-xs text-slate-300 mt-1">{g.subtitle}</p>
                </button>
              ))}
            </div>

            {goal && metrics && (
              <div className="bg-slate-950 border border-emerald-500/30 rounded-2xl p-5 sm:p-6 mb-6 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                    <h3 className="text-base sm:text-lg font-bold text-white">
                      Your Determined AROVION Health Blueprint
                    </h3>
                  </div>
                  <span className="text-xs text-emerald-400 font-semibold">
                    {metrics.paceText}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                  <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl p-3.5">
                    <div className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold">
                      <Flame className="w-4 h-4" /> Daily Calories
                    </div>
                    <p className="text-2xl font-extrabold text-white mt-1">
                      {metrics.targetCalories} <span className="text-xs font-normal text-slate-400">kcal</span>
                    </p>
                  </div>

                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
                    <div className="flex items-center gap-1.5 text-sky-400 text-xs font-semibold">
                      <Activity className="w-4 h-4" /> BMR / TDEE
                    </div>
                    <p className="text-lg font-extrabold text-white mt-1">
                      {metrics.bmr} <span className="text-xs text-slate-400">/ {metrics.tdee}</span>
                    </p>
                  </div>

                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
                    <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold">
                      <Scale className="w-4 h-4" /> BMI ({metrics.bmiLabel.split(" ")[0]})
                    </div>
                    <p className="text-2xl font-extrabold text-white mt-1">
                      {metrics.bmi}
                    </p>
                  </div>

                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
                    <div className="flex items-center gap-1.5 text-cyan-400 text-xs font-semibold">
                      <Droplets className="w-4 h-4" /> Daily Water
                    </div>
                    <p className="text-2xl font-extrabold text-white mt-1">
                      {metrics.waterLiters} <span className="text-xs font-normal text-slate-400">Liters</span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3">
                    <p className="text-xs text-emerald-300 font-semibold">Daily Protein</p>
                    <p className="text-xl font-extrabold text-white mt-0.5">{metrics.targetProtein}g</p>
                    <p className="text-[11px] text-slate-400">{metrics.targetProtein * 4} kcal</p>
                  </div>
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
                    <p className="text-xs text-amber-300 font-semibold">Daily Carbs</p>
                    <p className="text-xl font-extrabold text-white mt-0.5">{metrics.targetCarbs}g</p>
                    <p className="text-[11px] text-slate-400">{metrics.targetCarbs * 4} kcal</p>
                  </div>
                  <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-3">
                    <p className="text-xs text-purple-300 font-semibold">Healthy Fats</p>
                    <p className="text-xl font-extrabold text-white mt-0.5">{metrics.targetFat}g</p>
                    <p className="text-[11px] text-slate-400">{metrics.targetFat * 9} kcal</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-6">
              <button
                onClick={() => setStep(3)}
                className="px-6 py-3 rounded-xl bg-slate-800 text-slate-200 font-semibold flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                disabled={!goal || saving}
                onClick={handleFinish}
                className="px-8 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 font-bold flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save & Open Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}