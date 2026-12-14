import { useState, useEffect, useMemo } from "react";
import { supabase } from "../supabaseClient";
import { MEAL_TEMPLATES } from "../data/plansData";
import { HOUSEHOLD_INGREDIENTS } from "../data/appData";
import { APP_THEMES } from "../data/themes";
import { soundEngine } from "../utils/soundEngine";
import {
  fetchTodayWaterCount,
  saveTodayWaterCount,
  getLocalTodayIso,
} from "../utils/waterSync";
import {
  getDeviceAccounts,
  saveDeviceAccount,
} from "../utils/deviceAccounts";
import Sidebar from "./Sidebar";
import { ThemeWallpaper, ThemeGalleryModal } from "./ThemeGallery";
import DietPlanStudio from "./DietPlanStudio";
import MealLoggerStudio from "./MealLoggerStudio";
import ExerciseStudio from "./ExerciseStudio";
import StreakCalendar from "./StreakCalendar";
import FriendsSquad from "./FriendsSquad";
import HealthNews from "./HealthNews";
import MentalHealth from "./MentalHealth";
import EditGoalModal from "./EditGoalModal";
import SwitchAccountModal from "./SwitchAccountModal";
import { HealthPetSanctuary } from "./HealthPetCompanion";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from "recharts";
import {
  Flame,
  Droplets,
  Trash2,
  Sparkles,
  Award,
  AlertTriangle,
  HeartPulse,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";

const VALID_TABS = new Set([
  "overview",
  "diet",
  "log",
  "exercise",
  "calendar",
  "friends",
  "news",
  "mental",
]);

function getTodayStr() {
  return getLocalTodayIso();
}

function getLast7Days() {
  const days = [];
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - offsetMs);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().split("T")[0];
    const label = new Date(d.getTime() + offsetMs).toLocaleDateString("en-US", {
      weekday: "short",
    });
    days.push({ date: iso, label });
  }
  return days;
}

function safeNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeThemeId(id) {
  if (!id || id === "midnight") return "interstellar";
  return APP_THEMES[id] ? id : "interstellar";
}

function readSavedTab(uid) {
  const key = `arovion_active_tab_${uid || "guest"}`;
  try {
    const saved = sessionStorage.getItem(key);
    return saved && VALID_TABS.has(saved) ? saved : "overview";
  } catch {
    return "overview";
  }
}

export default function Dashboard({
  user,
  profile,
  onLogout,
  onSwitchAccount,
  onProfileUpdate,
  externalThemeId,
  onSelectExternalTheme,
  onOpenExternalThemeGallery,
  externalMusicOn,
  onToggleExternalMusic,
  externalActiveTrack,
  onSelectExternalTrack,
  externalVolume,
  onChangeExternalVolume,
  externalWaterGlasses,
  onRefreshExternalLogs,
  petId = "shiba",
  petName = "Kitsune Pup",
  onOpenChat,
}) {
  const today = getTodayStr();
  const uid = user?.id || "guest";
  const waterStorageKey = `arovion_water_${uid}_${today}`;
  const tabStorageKey = `arovion_active_tab_${uid}`;

  const [activeTab, setActiveTab] = useState(() => readSavedTab(uid));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeGalleryOpen, setThemeGalleryOpen] = useState(false);
  const [confirmEditOpen, setConfirmEditOpen] = useState(false);
  const [editGoalOpen, setEditGoalOpen] = useState(false);
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [chartMode, setChartMode] = useState("calories");

  useEffect(() => {
    try {
      if (VALID_TABS.has(activeTab)) {
        sessionStorage.setItem(tabStorageKey, activeTab);
      }
    } catch {
      // Ignore storage error
    }
  }, [activeTab, tabStorageKey]);

  const [deviceAccounts, setDeviceAccounts] = useState(() =>
    getDeviceAccounts()
  );
  const [friendCount, setFriendCount] = useState(0);

  const [localThemeId, setLocalThemeId] = useState(() => {
    try {
      const saved =
        profile?.theme || localStorage.getItem("arovion_theme") || "interstellar";
      return normalizeThemeId(saved);
    } catch {
      return "interstellar";
    }
  });

  const activeThemeId = normalizeThemeId(externalThemeId || localThemeId);
  const theme = APP_THEMES[activeThemeId] || APP_THEMES.interstellar;

  const [localMusicOn, setLocalMusicOn] = useState(false);
  const [localTrack, setLocalTrack] = useState(
    theme.musicTrack || "interstellar_cosmos"
  );
  const [localVolume, setLocalVolume] = useState(0.55);

  const musicOn =
    typeof externalMusicOn === "boolean" ? externalMusicOn : localMusicOn;
  const activeTrack = externalActiveTrack || localTrack;
  const volume =
    typeof externalVolume === "number" ? externalVolume : localVolume;

  const [foodLogs, setFoodLogs] = useState([]);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [waterGlasses, setWaterGlasses] = useState(() => {
    if (typeof externalWaterGlasses === "number") {
      return Math.max(0, safeNum(externalWaterGlasses, 0));
    }
    try {
      const saved = localStorage.getItem(waterStorageKey);
      return saved ? Math.max(0, Number(saved) || 0) : 0;
    } catch {
      return 0;
    }
  });

  const targetCalories = Math.max(
    1200,
    safeNum(profile?.target_calories, 2000)
  );
  const targetProtein = Math.max(40, safeNum(profile?.target_protein, 100));
  const targetWaterLiters = Math.max(1, safeNum(profile?.water_liters, 2.5));
  const targetGlasses = Math.max(
    6,
    Math.round((targetWaterLiters * 1000) / 250)
  );

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    const syncCurrentAccount = async () => {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;
      if (!active || !session?.user) return;

      saveDeviceAccount({
        id: session.user.id,
        email: session.user.email || "",
        full_name: profile?.full_name || "AROVION Member",
        avatar_url: profile?.avatar_url || null,
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      });

      setDeviceAccounts(getDeviceAccounts());
    };

    syncCurrentAccount();
    return () => {
      active = false;
    };
  }, [user?.id, profile?.full_name, profile?.avatar_url]);

  const handleSmartSwitchAccount = () => {
    const latest = getDeviceAccounts();
    setDeviceAccounts(latest);
    const otherAccounts = latest.filter((a) => a.id !== user?.id);

    if (otherAccounts.length > 0) {
      setSwitchModalOpen(true);
    } else if (onSwitchAccount) {
      onSwitchAccount();
    }
  };

  const handleSelectTheme = async (newThemeId) => {
    const normalized = normalizeThemeId(newThemeId);
    const chosen = APP_THEMES[normalized] || APP_THEMES.interstellar;
    setLocalThemeId(chosen.id);
    if (onSelectExternalTheme) onSelectExternalTheme(chosen.id);

    try {
      localStorage.setItem("arovion_theme", chosen.id);
    } catch {
      // Ignore storage error
    }

    const nextTrack = chosen.musicTrack || "interstellar_cosmos";
    setLocalTrack(nextTrack);
    if (musicOn) {
      soundEngine.setVolume(volume);
      soundEngine.start(nextTrack);
    }

    if (onProfileUpdate) onProfileUpdate({ theme: chosen.id });
    if (user?.id) {
      await supabase
        .from("profiles")
        .update({ theme: chosen.id })
        .eq("id", user.id);
    }
  };

  const handleToggleMusic = () => {
    if (onToggleExternalMusic) {
      onToggleExternalMusic();
      return;
    }
    if (localMusicOn) {
      soundEngine.stop();
      setLocalMusicOn(false);
    } else {
      soundEngine.setVolume(localVolume);
      soundEngine.start(localTrack);
      setLocalMusicOn(true);
    }
  };

  const handlePauseSiteBeats = () => {
    soundEngine.stop();
    setLocalMusicOn(false);
    if (externalMusicOn && onToggleExternalMusic) {
      onToggleExternalMusic();
    }
  };

  const handleSelectTrack = (trackId) => {
    setLocalTrack(trackId);
    if (onSelectExternalTrack) onSelectExternalTrack(trackId);
    soundEngine.setVolume(volume);
    soundEngine.start(trackId);
    setLocalMusicOn(true);
  };

  const handleChangeVolume = (newVol) => {
    setLocalVolume(newVol);
    if (onChangeExternalVolume) onChangeExternalVolume(newVol);
    soundEngine.setVolume(newVol);
  };

  const displayedWaterGlasses =
    typeof externalWaterGlasses === "number"
      ? Math.max(0, safeNum(externalWaterGlasses, waterGlasses))
      : waterGlasses;

  const handleUpdateWater = async (deltaOrUpdater) => {
    const rawNext =
      typeof deltaOrUpdater === "function"
        ? deltaOrUpdater(displayedWaterGlasses)
        : displayedWaterGlasses + safeNum(deltaOrUpdater, 0);

    const nextCount = Math.max(0, Math.round(safeNum(rawNext, 0)));
    setWaterGlasses(nextCount);

    try {
      localStorage.setItem(waterStorageKey, String(nextCount));
    } catch {
      // Ignore storage error
    }

    if (user?.id) {
      try {
        const persisted = await saveTodayWaterCount(user.id, nextCount);
        setWaterGlasses(persisted);
        try {
          localStorage.setItem(waterStorageKey, String(persisted));
        } catch {
          // Ignore storage error
        }
        await onRefreshExternalLogs?.();
      } catch (err) {
        console.error("Failed to persist water count:", err);
      }
    }
  };

  const fetchLogs = async () => {
    if (!user?.id) return;
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
    const startStr = sixtyDaysAgo.toISOString().split("T")[0];

    const [foodRes, workoutRes, connRes, dbWater] = await Promise.all([
      supabase
        .from("food_logs")
        .select("*")
        .eq("user_id", user.id)
        .gte("logged_date", startStr)
        .order("id", { ascending: false }),
      supabase
        .from("workout_logs")
        .select("*")
        .eq("user_id", user.id)
        .gte("logged_date", startStr),
      supabase
        .from("friend_connections")
        .select("id")
        .eq("status", "accepted")
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`),
      fetchTodayWaterCount(user.id),
    ]);

    if (foodRes.data) setFoodLogs(foodRes.data);
    if (workoutRes.data) setWorkoutLogs(workoutRes.data);
    if (connRes.data) setFriendCount(connRes.data.length);

    const safeWater = Math.max(0, safeNum(dbWater, 0));
    setWaterGlasses(safeWater);
    try {
      localStorage.setItem(waterStorageKey, String(safeWater));
    } catch {
      // Ignore storage error
    }
    await onRefreshExternalLogs?.();
  };

  useEffect(() => {
    if (!user?.id) return;
    let isMounted = true;
    const initLogs = async () => {
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
      const startStr = sixtyDaysAgo.toISOString().split("T")[0];

      const [foodRes, workoutRes, connRes, dbWater] = await Promise.all([
        supabase
          .from("food_logs")
          .select("*")
          .eq("user_id", user.id)
          .gte("logged_date", startStr)
          .order("id", { ascending: false }),
        supabase
          .from("workout_logs")
          .select("*")
          .eq("user_id", user.id)
          .gte("logged_date", startStr),
        supabase
          .from("friend_connections")
          .select("id")
          .eq("status", "accepted")
          .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`),
        fetchTodayWaterCount(user.id),
      ]);

      if (!isMounted) return;
      if (foodRes.data) setFoodLogs(foodRes.data);
      if (workoutRes.data) setWorkoutLogs(workoutRes.data);
      if (connRes.data) setFriendCount(connRes.data.length);

      const safeWater = Math.max(0, safeNum(dbWater, 0));
      setWaterGlasses(safeWater);
      try {
        localStorage.setItem(waterStorageKey, String(safeWater));
      } catch {
        // Ignore storage error
      }
    };

    initLogs();
    return () => {
      isMounted = false;
    };
  }, [user?.id, waterStorageKey]);

  const generatedDietPlan = useMemo(() => {
    const userIngs = profile?.ingredients || [];
    const scaleFactor = Math.min(1.45, Math.max(0.75, targetCalories / 1950));
    const slots = ["Breakfast", "Lunch", "Snack", "Dinner"];

    return slots.map((slot) => {
      const slotMeals = MEAL_TEMPLATES.filter((m) => m.slot === slot);
      const scored = slotMeals.map((meal) => {
        const matchedIds = meal.ingredients.filter((id) =>
          userIngs.includes(id)
        );
        const matchedNames = matchedIds.map((id) => {
          const found = HOUSEHOLD_INGREDIENTS.find((h) => h.id === id);
          return found
            ? found.name.split("(")[0].trim()
            : id.replace(/_/g, " ");
        });
        return {
          ...meal,
          matchCount: matchedIds.length,
          matchedNames,
          scaledCalories: Math.round((meal.baseCalories * scaleFactor) / 5) * 5,
          scaledProtein: Math.round(meal.baseProtein * scaleFactor),
          scaledCarbs: Math.round(meal.baseCarbs * scaleFactor),
          scaledFat: Math.round(meal.baseFat * scaleFactor),
        };
      });

      scored.sort((a, b) => b.matchCount - a.matchCount);
      return scored[0];
    });
  }, [profile?.ingredients, targetCalories]);

  const todayFoods = useMemo(
    () => foodLogs.filter((f) => f.logged_date === today),
    [foodLogs, today]
  );
  const todayCalories = useMemo(
    () => todayFoods.reduce((sum, item) => sum + safeNum(item.calories, 0), 0),
    [todayFoods]
  );
  const todayProtein = useMemo(
    () =>
      Math.round(
        todayFoods.reduce((sum, item) => sum + safeNum(item.protein, 0), 0) * 10
      ) / 10,
    [todayFoods]
  );

  const { todayCarbs, todayFat } = useMemo(() => {
    let carbsSum = 0;
    let fatSum = 0;

    todayFoods.forEach((item) => {
      const loggedCarbs = safeNum(item.carbs, 0);
      const loggedFat = safeNum(item.fat, 0);

      if (loggedCarbs > 0 || loggedFat > 0) {
        carbsSum += loggedCarbs;
        fatSum += loggedFat;
      } else {
        const kcal = Math.max(0, safeNum(item.calories, 0));
        const prot = Math.max(0, safeNum(item.protein, 0));
        const remainingKcal = Math.max(0, kcal - prot * 4);
        carbsSum += (remainingKcal * 0.65) / 4;
        fatSum += (remainingKcal * 0.35) / 9;
      }
    });

    return {
      todayCarbs: Math.round(carbsSum * 10) / 10,
      todayFat: Math.round(fatSum * 10) / 10,
    };
  }, [todayFoods]);

  const remainingTargetKcal = Math.max(400, targetCalories - targetProtein * 4);
  const targetCarbs = Math.round((remainingTargetKcal * 0.65) / 4);
  const targetFat = Math.round((remainingTargetKcal * 0.35) / 9);

  const todayWorkouts = useMemo(
    () => workoutLogs.filter((w) => w.logged_date === today),
    [workoutLogs, today]
  );
  const completedExerciseNames = useMemo(
    () => todayWorkouts.map((w) => w.exercise_name),
    [todayWorkouts]
  );
  const todayBurned = useMemo(
    () =>
      todayWorkouts.reduce(
        (sum, item) => sum + safeNum(item.calories_burned, 55),
        0
      ),
    [todayWorkouts]
  );

  const healthStatus = useMemo(() => {
    const calRatio = todayCalories / Math.max(1, targetCalories);
    const calorieScore =
      todayCalories <= 0
        ? 0
        : calRatio >= 0.65 && calRatio <= 1.2
        ? 100
        : Math.max(25, Math.round(calRatio * 80));

    const proteinScore = Math.min(
      100,
      Math.round((todayProtein / Math.max(1, targetProtein)) * 100)
    );
    const waterScore = Math.min(
      100,
      Math.round((displayedWaterGlasses / Math.max(1, targetGlasses)) * 100)
    );
    const workoutScore =
      todayWorkouts.length >= 2 || todayBurned >= 150
        ? 100
        : todayWorkouts.length === 1 || todayBurned >= 45
        ? 75
        : 15;

    const overallScore = Math.round(
      calorieScore * 0.25 +
        proteinScore * 0.25 +
        waterScore * 0.25 +
        workoutScore * 0.25
    );

    return {
      overallScore,
      isHealthy: overallScore >= 55,
    };
  }, [
    todayCalories,
    targetCalories,
    todayProtein,
    targetProtein,
    displayedWaterGlasses,
    targetGlasses,
    todayWorkouts.length,
    todayBurned,
  ]);

  const chartData = useMemo(() => {
    const days = getLast7Days();
    return days.map((d, idx) => {
      const dayFood = foodLogs.filter((f) => f.logged_date === d.date);
      const dayWork = workoutLogs.filter((w) => w.logged_date === d.date);

      const consumed = dayFood.reduce(
        (sum, f) => sum + safeNum(f.calories, 0),
        0
      );
      const protein = dayFood.reduce(
        (sum, f) => sum + safeNum(f.protein, 0),
        0
      );
      const burned = dayWork.reduce(
        (sum, w) => sum + safeNum(w.calories_burned, 55),
        0
      );

      const isCurrentDay = d.date === today;
      const dayHealthScore = isCurrentDay
        ? healthStatus.overallScore
        : Math.min(
            100,
            Math.max(
              20,
              Math.round(
                (Math.min(1, consumed / Math.max(1, targetCalories)) * 40 +
                  Math.min(1, protein / Math.max(1, targetProtein)) * 30 +
                  Math.min(1, burned / 200) * 30) *
                  100
              )
            )
          );

      return {
        day: d.label,
        Consumed: consumed,
        Burned: burned,
        HealthScore: dayHealthScore,
        CumulativeIndex: Math.min(
          100,
          42 + idx * 7 + Math.round(dayHealthScore * 0.25)
        ),
      };
    });
  }, [
    foodLogs,
    workoutLogs,
    today,
    healthStatus.overallScore,
    targetCalories,
    targetProtein,
  ]);

  const handleQuickLogMeal = async ({ slot, name, calories, protein }) => {
    if (!user?.id) return;
    const { error } = await supabase.from("food_logs").insert({
      user_id: user.id,
      food_name: `[${slot || "Meal"}] ${name}`,
      calories: Math.max(0, Math.round(safeNum(calories, 0))),
      protein: Math.max(0, Math.round(safeNum(protein, 0))),
      logged_date: today,
    });
    if (!error) {
      await fetchLogs();
    }
  };

  const handleDeleteFood = async (id) => {
    await supabase.from("food_logs").delete().eq("id", id);
    await fetchLogs();
  };

  const calPercent = Math.min(
    100,
    Math.round((todayCalories / Math.max(1, targetCalories)) * 100)
  );
  const proPercent = Math.min(
    100,
    Math.round((todayProtein / Math.max(1, targetProtein)) * 100)
  );
  const waterPercent = Math.min(
    100,
    Math.round((displayedWaterGlasses / Math.max(1, targetGlasses)) * 100)
  );

  const openGallery = () => {
    if (onOpenExternalThemeGallery) onOpenExternalThemeGallery();
    else setThemeGalleryOpen(true);
  };

  return (
    <div
      className={`flex-1 min-w-0 relative flex transition-colors duration-500 ${theme.pageBg}`}
    >
      <ThemeWallpaper themeId={theme.id} />

      <div className="relative z-10 flex w-full min-w-0 min-h-screen">
        <Sidebar
          user={user}
          profile={profile}
          theme={theme}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onSelectTheme={handleSelectTheme}
          onOpenThemeGallery={openGallery}
          musicOn={musicOn}
          onToggleMusic={handleToggleMusic}
          activeTrack={activeTrack}
          onSelectTrack={handleSelectTrack}
          volume={volume}
          onChangeVolume={handleChangeVolume}
          onEditProfile={() => setConfirmEditOpen(true)}
          onSwitchAccount={handleSmartSwitchAccount}
          onLogout={onLogout}
          onAvatarUpdated={(avatarUrl) => {
            if (onProfileUpdate) onProfileUpdate({ avatar_url: avatarUrl });
          }}
          onNameUpdated={(full_name) => {
            if (onProfileUpdate) onProfileUpdate({ full_name });
          }}
          friendCount={friendCount}
          mobileOpen={mobileMenuOpen}
          setMobileOpen={setMobileMenuOpen}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <main className="w-full max-w-[1440px] min-w-0 overflow-x-clip mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-6 pb-16">
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div
                  className={`rounded-3xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${theme.cardBg}`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-xs uppercase tracking-widest font-semibold flex items-center gap-1.5 ${theme.accentText}`}
                      >
                        <HeartPulse className="w-3.5 h-3.5" /> Health Overview
                      </p>
                      <span
                        className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${
                          healthStatus.isHealthy
                            ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                            : "bg-rose-500/15 border-rose-400/40 text-rose-300"
                        }`}
                      >
                        {healthStatus.isHealthy ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Healthy (
                            {healthStatus.overallScore}%)
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3 h-3" /> Low Health (
                            {healthStatus.overallScore}%)
                          </>
                        )}
                      </span>
                    </div>

                    <h1
                      className={`text-2xl sm:text-3xl font-bold mt-1 ${theme.textPrimary}`}
                    >
                      Hello, {profile?.full_name?.split(" ")[0] || "Athlete"}!
                    </h1>
                    <p className={`text-sm mt-1 ${theme.textSecondary}`}>
                      Goal:{" "}
                      <strong className={`uppercase ${theme.secondaryText}`}>
                        {profile?.goal?.replace("_", " ")}
                      </strong>{" "}
- BMI:{" "}
                      <strong className={theme.textPrimary}>
                        {profile?.bmi}
                      </strong>{" "}
- Net Calories Today:{" "}
                      <strong className={theme.accentText}>
                        {todayCalories - todayBurned} kcal
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveTab("log")}
                      className={`px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${theme.subCardBg} ${theme.accentText}`}
                    >
                      + Log Meal / Snacks
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("exercise")}
                      className={`px-4 py-2.5 rounded-xl bg-gradient-to-r ${theme.accentGradient} text-xs font-bold cursor-pointer`}
                    >
                      Start Today's Workout
                    </button>
                  </div>
                </div>

                <HealthPetSanctuary
                  petId={petId}
                  petName={petName}
                  isHealthy={healthStatus.isHealthy}
                  healthScore={healthStatus.overallScore}
                  theme={theme}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className={`rounded-2xl border p-5 ${theme.cardBg}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-xs font-semibold flex items-center gap-1.5 ${theme.textSecondary}`}
                      >
                        <Flame className="w-4 h-4 text-emerald-400" /> Consumed
                      </span>
                      <span className="text-xs font-bold text-emerald-400">
                        {calPercent}%
                      </span>
                    </div>
                    <p className={`text-2xl font-extrabold ${theme.textPrimary}`}>
                      {todayCalories}{" "}
                      <span
                        className={`text-xs font-normal ${theme.textSecondary}`}
                      >
                        / {targetCalories} kcal
                      </span>
                    </p>
                    <div className="w-full h-2 bg-slate-800/40 rounded-full mt-3 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                        style={{ width: `${calPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className={`rounded-2xl border p-5 ${theme.cardBg}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-xs font-semibold flex items-center gap-1.5 ${theme.textSecondary}`}
                      >
                        <Award className="w-4 h-4 text-amber-400" /> Burned
                      </span>
                      <span className="text-xs font-bold text-amber-400">
                        {todayWorkouts.length} done
                      </span>
                    </div>
                    <p className={`text-2xl font-extrabold ${theme.textPrimary}`}>
                      {todayBurned}{" "}
                      <span
                        className={`text-xs font-normal ${theme.textSecondary}`}
                      >
                        kcal burned
                      </span>
                    </p>
                    <div className="w-full h-2 bg-slate-800/40 rounded-full mt-3 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((todayBurned / 350) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className={`rounded-2xl border p-5 ${theme.cardBg}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-xs font-semibold flex items-center gap-1.5 ${theme.textSecondary}`}
                      >
                        <Sparkles className="w-4 h-4 text-purple-400" /> Protein
                      </span>
                      <span className="text-xs font-bold text-purple-400">
                        {proPercent}%
                      </span>
                    </div>
                    <p className={`text-2xl font-extrabold ${theme.textPrimary}`}>
                      {todayProtein}g{" "}
                      <span
                        className={`text-xs font-normal ${theme.textSecondary}`}
                      >
                        / {targetProtein}g
                      </span>
                    </p>
                    <div className="w-full h-2 bg-slate-800/40 rounded-full mt-3 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all"
                        style={{ width: `${proPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className={`rounded-2xl border p-5 ${theme.cardBg}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-xs font-semibold flex items-center gap-1.5 ${theme.textSecondary}`}
                      >
                        <Droplets className="w-4 h-4 text-cyan-400" /> Water (
                        {targetWaterLiters}L)
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleUpdateWater(-1)}
                          aria-label="Decrease water glasses"
                          className="min-w-[28px] min-h-[28px] text-xs font-bold bg-slate-800 text-slate-200 px-2 py-0.5 rounded-md cursor-pointer"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateWater(1)}
                          aria-label="Add one glass of water"
                          className="min-w-[28px] min-h-[28px] text-xs font-bold bg-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded-md cursor-pointer hover:bg-cyan-500/30"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                    <p className={`text-2xl font-extrabold ${theme.textPrimary}`}>
                      {displayedWaterGlasses}{" "}
                      <span
                        className={`text-xs font-normal ${theme.textSecondary}`}
                      >
                        / {targetGlasses} glasses
                      </span>
                    </p>
                    <div className="w-full h-2 bg-slate-800/40 rounded-full mt-3 overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 transition-all"
                        style={{
                          width: `${waterPercent}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div
                    className={`xl:col-span-2 min-w-0 rounded-3xl border p-5 sm:p-6 ${theme.cardBg}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div>
                        <h3
                          className={`text-lg font-bold flex items-center gap-2 ${theme.textPrimary}`}
                        >
                          <TrendingUp className="w-4 h-4 text-emerald-400" />
                          {chartMode === "calories"
                            ? "7-Day Calories Consumed vs. Calories Burned"
                            : chartMode === "growth"
                            ? "7-Day Health Score & Consistency Growth"
                            : "Daily Macro & Hydration Alignment"}
                        </h3>
                        <p className={`text-xs ${theme.textSecondary}`}>
                          Synced live with meals, workouts, walk/run & water
                        </p>
                      </div>

                      <div className="flex rounded-xl border border-white/10 bg-black/25 p-0.5">
                        {[
                          { id: "calories", label: "Calories" },
                          { id: "growth", label: "Growth" },
                          { id: "balance", label: "Balance" },
                        ].map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setChartMode(m.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                              chartMode === m.id
                                ? `bg-gradient-to-r ${theme.accentGradient}`
                                : theme.textSecondary
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {chartMode === "calories" && (
                      <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke={theme.chartGrid}
                            />
                            <XAxis
                              dataKey="day"
                              stroke="#94a3b8"
                              fontSize={12}
                            />
                            <YAxis stroke="#94a3b8" fontSize={12} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: theme.isLight
                                  ? "#ffffff"
                                  : "#0f172a",
                                borderColor: theme.isLight
                                  ? "#cbd5e1"
                                  : "#334155",
                                borderRadius: "12px",
                                color: theme.isLight ? "#0f172a" : "#f8fafc",
                              }}
                            />
                            <Legend />
                            <ReferenceLine
                              y={targetCalories}
                              stroke="#fbbf24"
                              strokeDasharray="4 4"
                            />
                            <Bar
                              dataKey="Consumed"
                              fill={theme.chartBar1}
                              radius={[6, 6, 0, 0]}
                            />
                            <Bar
                              dataKey="Burned"
                              fill={theme.chartBar2}
                              radius={[6, 6, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}

                    {chartMode === "growth" && (
                      <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke={theme.chartGrid}
                            />
                            <XAxis
                              dataKey="day"
                              stroke="#94a3b8"
                              fontSize={12}
                            />
                            <YAxis
                              domain={[0, 100]}
                              stroke="#94a3b8"
                              fontSize={12}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: theme.isLight
                                  ? "#ffffff"
                                  : "#0f172a",
                                borderColor: theme.isLight
                                  ? "#cbd5e1"
                                  : "#334155",
                                borderRadius: "12px",
                                color: theme.isLight ? "#0f172a" : "#f8fafc",
                              }}
                            />
                            <Legend />
                            <Area
                              type="monotone"
                              dataKey="HealthScore"
                              name="Daily Health (%)"
                              stroke="#34d399"
                              fill="#10b981"
                              fillOpacity={0.25}
                              strokeWidth={2.5}
                            />
                            <Area
                              type="monotone"
                              dataKey="CumulativeIndex"
                              name="Growth Trend (%)"
                              stroke="#fbbf24"
                              fill="#f59e0b"
                              fillOpacity={0.15}
                              strokeWidth={2}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    )}

                    {chartMode === "balance" && (
                      <div className="h-72 w-full flex flex-col justify-center space-y-4 px-2">
                        {[
                          {
                            label: "Protein Target",
                            val: `${todayProtein}g / ${targetProtein}g`,
                            pct: proPercent,
                            color: "from-purple-500 to-pink-500",
                          },
                          {
                            label: "Carbohydrates Logged",
                            val: `${todayCarbs}g / ${targetCarbs}g`,
                            pct: Math.min(
                              100,
                              Math.round(
                                (todayCarbs / Math.max(1, targetCarbs)) * 100
                              )
                            ),
                            color: "from-emerald-500 to-teal-400",
                          },
                          {
                            label: "Healthy Fats Logged",
                            val: `${todayFat}g / ${targetFat}g`,
                            pct: Math.min(
                              100,
                              Math.round(
                                (todayFat / Math.max(1, targetFat)) * 100
                              )
                            ),
                            color: "from-amber-400 to-orange-500",
                          },
                          {
                            label: "Hydration Goal",
                            val: `${displayedWaterGlasses} / ${targetGlasses} glasses`,
                            pct: waterPercent,
                            color: "from-cyan-400 to-sky-500",
                          },
                        ].map((item) => (
                          <div key={item.label} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className={theme.textPrimary}>
                                {item.label}
                              </span>
                              <span className={theme.textSecondary}>
                                {item.val} ({item.pct}%)
                              </span>
                            </div>
                            <div className="w-full h-2.5 bg-slate-800/60 rounded-full overflow-hidden">
                              <div
                                className={`h-full bg-gradient-to-r ${item.color} transition-all duration-500`}
                                style={{ width: `${item.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    className={`min-w-0 rounded-3xl border p-5 sm:p-6 flex flex-col ${theme.cardBg}`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className={`text-base font-bold ${theme.textPrimary}`}>
                        Today's Diary ({todayFoods.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab("log")}
                        className={`text-xs font-bold cursor-pointer ${theme.secondaryText}`}
                      >
                        + Build Meal
                      </button>
                    </div>

                    {todayFoods.length === 0 ? (
                      <p
                        className={`text-sm py-8 text-center ${theme.textSecondary}`}
                      >
                        No meals submitted yet today. Open{" "}
                        <strong>Log Meal & Water</strong> from the sidebar!
                      </p>
                    ) : (
                      <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                        {todayFoods.map((item) => (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between border rounded-xl px-3.5 py-3 ${theme.subCardBg}`}
                          >
                            <div className="min-w-0 pr-2">
                              <p
                                className={`text-sm font-semibold truncate ${theme.textPrimary}`}
                              >
                                {item.food_name}
                              </p>
                              <p className={`text-xs ${theme.textSecondary}`}>
                                {item.calories} kcal •{" "}
                                <span className={theme.secondaryText}>
                                  {item.protein}g protein
                                </span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteFood(item.id)}
                              className="text-slate-400 hover:text-red-400 p-1.5 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "diet" && (
              <DietPlanStudio
                profile={profile}
                theme={theme}
                generatedDietPlan={generatedDietPlan}
                targetCalories={targetCalories}
                targetProtein={targetProtein}
                onQuickLogMeal={handleQuickLogMeal}
              />
            )}

            {activeTab === "log" && (
              <MealLoggerStudio
                user={user}
                theme={theme}
                onAddWater={(glasses) =>
                  handleUpdateWater((g) => g + safeNum(glasses, 0))
                }
                onSubmitted={async () => {
                  await fetchLogs();
                  setActiveTab("overview");
                }}
              />
            )}

            {activeTab === "exercise" && (
              <ExerciseStudio
                user={user}
                profile={profile}
                theme={theme}
                completedExerciseNames={completedExerciseNames}
                onLogsUpdated={fetchLogs}
              />
            )}

            {activeTab === "calendar" && (
              <StreakCalendar
                foodLogs={foodLogs}
                workoutLogs={workoutLogs}
                waterGlasses={displayedWaterGlasses}
                targetGlasses={targetGlasses}
                targetProtein={targetProtein}
              />
            )}

            {activeTab === "friends" && (
              <FriendsSquad
                user={user}
                profile={profile}
                theme={theme}
                onFriendCountChange={setFriendCount}
                onOpenChat={onOpenChat}
                onProfileUpdate={onProfileUpdate}
              />
            )}

            {activeTab === "news" && <HealthNews theme={theme} />}

            {activeTab === "mental" && (
              <MentalHealth
                theme={theme}
                onPauseSiteBeats={handlePauseSiteBeats}
              />
            )}
          </main>
        </div>
      </div>

      {themeGalleryOpen && (
        <ThemeGalleryModal
          currentThemeId={theme.id}
          onSelectTheme={handleSelectTheme}
          onClose={() => setThemeGalleryOpen(false)}
        />
      )}

      {confirmEditOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-[#0f172a] border border-amber-400/40 rounded-3xl p-6 text-center shadow-2xl text-white">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-400 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-extrabold text-white">
              Are you sure you want to edit health plan?
            </h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              You will be able to change your fitness goal only. Your daily
              calories, protein, and workouts will automatically update.
            </p>
            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => setConfirmEditOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmEditOpen(false);
                  setEditGoalOpen(true);
                }}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Yes, Edit Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {editGoalOpen && (
        <EditGoalModal
          user={user}
          profile={profile}
          onClose={() => setEditGoalOpen(false)}
          onGoalUpdated={(updates) => {
            if (onProfileUpdate) onProfileUpdate(updates);
          }}
        />
      )}

      {switchModalOpen && (
        <SwitchAccountModal
          currentUserId={user?.id}
          accounts={deviceAccounts}
          onClose={() => setSwitchModalOpen(false)}
          onAddNewUser={onSwitchAccount}
          onAccountsChanged={(updated) => setDeviceAccounts(updated)}
        />
      )}
    </div>
  );
}