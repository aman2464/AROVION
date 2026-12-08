import { useState, useMemo, useEffect, useRef } from "react";
import { supabase } from "../supabaseClient";
import { generatePersonalizedWorkoutPlan } from "../utils/workoutPlanGenerator";
import { ALL_EXERCISES_MAP } from "../data/workoutLibrary";
import Exercise3DViewer from "./Exercise3DViewer";
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  ShieldAlert,
  Sparkles,
  Flame,
  Clock,
  X,
  Check,
  Info,
  Dumbbell,
  RefreshCw,
  Lock,
  Footprints,
  Plus,
  AlertCircle,
} from "lucide-react";

function getTodayIndex() {
  // JS getDay(): 0 = Sun, 1 = Mon ... 6 = Sat -> convert to 0 = Mon ... 6 = Sun
  const jsDay = new Date().getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

function getTodayStr() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().split("T")[0];
}

// Realistic single-session limits so impossible values cannot be entered
const ACTIVITY_LIMITS = {
  walk: {
    steps: { min: 50, max: 60000, step: 50, label: "Steps", placeholder: "e.g. 6500" },
    m: { min: 50, max: 45000, step: 50, label: "Meters (m)", placeholder: "e.g. 2500" },
    km: { min: 0.05, max: 45, step: 0.1, label: "Kilometers (km)", placeholder: "e.g. 3.5" },
  },
  run: {
    m: { min: 100, max: 42200, step: 50, label: "Meters (m)", placeholder: "e.g. 3000" },
    km: { min: 0.1, max: 42.2, step: 0.1, label: "Kilometers (km)", placeholder: "e.g. 5.0" },
  },
};

function calculateCardioBurn(mode, unit, rawValue, weightKg = 65) {
  const num = Number(rawValue);
  if (!Number.isFinite(num) || num <= 0) {
    return { valid: false, error: "" };
  }

  const limits = ACTIVITY_LIMITS[mode]?.[unit];
  if (!limits) {
    return { valid: false, error: "Invalid unit selected." };
  }

  if (num < limits.min) {
    return {
      valid: false,
      error: `Minimum ${mode === "walk" ? "walking" : "running"} entry is ${limits.min.toLocaleString()} ${unit}.`,
    };
  }

  if (num > limits.max) {
    return {
      valid: false,
      error: `Maximum realistic single entry is ${limits.max.toLocaleString()} ${unit}.`,
    };
  }

  let km;
  let formattedInput;
  if (unit === "steps") {
    km = num * 0.000762; // ~0.762m average stride
    formattedInput = `${Math.round(num).toLocaleString()} steps (~${km.toFixed(2)} km)`;
  } else if (unit === "m") {
    km = num / 1000;
    formattedInput = `${Math.round(num).toLocaleString()} m (${km.toFixed(2)} km)`;
  } else {
    km = num;
    formattedInput = `${Number(num.toFixed(2))} km`;
  }

  // Body-weight calibrated energy expenditure (Walking ~0.72 kcal/kg/km, Running ~1.03 kcal/kg/km)
  const factor = mode === "run" ? 1.03 : 0.72;
  const kcal = Math.max(1, Math.round(weightKg * km * factor));

  return {
    valid: true,
    error: "",
    km,
    kcal,
    formattedInput,
    logName: `${mode === "run" ? "Running" : "Walking"} • ${formattedInput}`,
  };
}

export default function ExerciseStudio({
  user,
  profile,
  theme,
  completedExerciseNames = [],
  onLogsUpdated,
}) {
  const todayIdx = getTodayIndex();
  const todayStr = getTodayStr();
  const userWeightKg = Number(profile?.weight) || 65;

  const [selectedDayIdx, setSelectedDayIdx] = useState(todayIdx);
  const [selectedExIdx, setSelectedExIdx] = useState(0);
  const [submittingDay, setSubmittingDay] = useState(false);
  const [showWarmupCooldown, setShowWarmupCooldown] = useState(false);
  const [previewPrepEx, setPreviewPrepEx] = useState(null);

  // Per-slot variation overrides (when user swaps Easier / Harder)
  const [exerciseOverrides, setExerciseOverrides] = useState({});

  // Sliding 7-day container ref
  const daySliderRef = useRef(null);

  // Walk & Run Calorie Logger State (Bottom Right)
  const [cardioMode, setCardioMode] = useState("walk"); // "walk" | "run"
  const [cardioUnit, setCardioUnit] = useState("steps"); // "steps" | "m" | "km"
  const [cardioInput, setCardioInput] = useState("");
  const [cardioSubmitting, setCardioSubmitting] = useState(false);
  const [cardioSuccessMsg, setCardioSuccessMsg] = useState("");

  // Guided Workout Session Modal States
  const [guidedOpen, setGuidedOpen] = useState(false);
  const [guidedExIdx, setGuidedExIdx] = useState(0);
  const [guidedSet, setGuidedSet] = useState(1);
  const [guidedPhase, setGuidedPhase] = useState("work"); // "work" | "rest" | "done"
  const [timerSec, setTimerSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // Generate Personalized 7-Day Plan from Profile (Sex, Age, BMI, Goal)
  const plan = useMemo(() => {
    return generatePersonalizedWorkoutPlan({
      age: profile?.age || 21,
      sex: profile?.gender || profile?.sex || "male",
      height_cm: profile?.height || 170,
      weight_kg: profile?.weight || 65,
      goal: profile?.goal || "wellness",
      experience: profile?.experience || "beginner",
      activity_level: profile?.activity_level || "light",
      session_minutes: 40,
      conditions: profile?.conditions || [],
      pregnant_or_postpartum: Boolean(profile?.pregnant_or_postpartum),
    });
  }, [
    profile?.age,
    profile?.gender,
    profile?.sex,
    profile?.height,
    profile?.weight,
    profile?.goal,
    profile?.experience,
    profile?.activity_level,
    profile?.conditions,
    profile?.pregnant_or_postpartum,
  ]);

  const weekDays = useMemo(
    () => (plan.status === "ok" ? plan.week : []),
    [plan]
  );

  // Rotate 7-day cycle so Today is on the far left and the next 6 upcoming days follow chronologically
  const upcomingWeekDays = useMemo(() => {
    if (weekDays.length !== 7) return [];
    const rotated = [];
    for (let offset = 0; offset < 7; offset++) {
      const originalIdx = (todayIdx + offset) % 7;
      rotated.push({
        ...weekDays[originalIdx],
        originalIdx,
        daysAhead: offset,
      });
    }
    return rotated;
  }, [weekDays, todayIdx]);

  const isSelectedDayToday = selectedDayIdx === todayIdx;
  const activeDay = weekDays[selectedDayIdx] || weekDays[0];

  // Apply any Easier/Harder variation swaps for the active day
  const activeExercises = useMemo(() => {
    if (!activeDay || !Array.isArray(activeDay.exercises)) return [];
    return activeDay.exercises.map((item, idx) => {
      const overrideKey = `${selectedDayIdx}_${idx}`;
      const overrideId = exerciseOverrides[overrideKey];
      if (!overrideId || !ALL_EXERCISES_MAP[overrideId]) return item;

      const swapped = ALL_EXERCISES_MAP[overrideId];
      const duration_sec = swapped.isTimed ? swapped.defaultDurationSec || 30 : null;
      return {
        ...item,
        id: swapped.id,
        exercise_id: swapped.id,
        name: swapped.name,
        muscle: swapped.muscle,
        group: swapped.group,
        reps: swapped.isTimed ? null : item.reps || "8-15",
        duration_sec,
        easier: swapped.easier,
        harder: swapped.harder,
        cue: swapped.cue,
        steps: swapped.steps,
        animType: swapped.animType,
        youtubeQuery: swapped.youtubeQuery,
        repsDisplay: swapped.isTimed
          ? `${duration_sec} sec hold`
          : `${item.reps || "8-15"} reps`,
      };
    });
  }, [activeDay, selectedDayIdx, exerciseOverrides]);

  const safeExIdx = Math.min(selectedExIdx, Math.max(0, activeExercises.length - 1));
  const selectedExercise = activeExercises[safeExIdx] || null;

  const loggedTodaySet = useMemo(
    () => new Set(completedExerciseNames.map((n) => n.toLowerCase())),
    [completedExerciseNames]
  );

  const completedCountToday = isSelectedDayToday
    ? activeExercises.filter((ex) => loggedTodaySet.has(ex.name.toLowerCase())).length
    : 0;

  const isAllCompletedToday =
    isSelectedDayToday &&
    activeExercises.length > 0 &&
    completedCountToday >= activeExercises.length;

  const isPartiallyCompletedToday =
    isSelectedDayToday &&
    completedCountToday > 0 &&
    completedCountToday < activeExercises.length;

  const firstUncompletedIdx = activeExercises.findIndex(
    (ex) => !loggedTodaySet.has(ex.name.toLowerCase())
  );

  // Today's logged Walk & Run entries
  const todayCardioLogs = useMemo(
    () =>
      completedExerciseNames.filter(
        (name) =>
          name.toLowerCase().startsWith("walking •") ||
          name.toLowerCase().startsWith("running •")
      ),
    [completedExerciseNames]
  );

  // Live validation & calorie preview for Walk / Run logger
  const cardioEval = useMemo(
    () => calculateCardioBurn(cardioMode, cardioUnit, cardioInput, userWeightKg),
    [cardioMode, cardioUnit, cardioInput, userWeightKg]
  );

  // Guided Workout Countdown Effect (for timed holds & rest intervals)
  useEffect(() => {
    if (!guidedOpen || !timerRunning || timerSec <= 0) return;
    const id = setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [guidedOpen, timerRunning, timerSec]);

  const handleSelectDay = (originalIdx) => {
    setSelectedDayIdx(originalIdx);
    setSelectedExIdx(0);
  };

  const handleSlideDays = (dir) => {
    if (!daySliderRef.current) return;
    daySliderRef.current.scrollBy({
      left: dir * 240,
      behavior: "smooth",
    });
  };

  const handleSwapVariation = (targetId) => {
    if (!targetId) return;
    setExerciseOverrides((prev) => ({
      ...prev,
      [`${selectedDayIdx}_${safeExIdx}`]: targetId,
    }));
  };

  const logSingleExercise = async (exItem) => {
    if (!user?.id || !exItem || !isSelectedDayToday) return;
    if (loggedTodaySet.has(exItem.name.toLowerCase())) return;

    await supabase.from("workout_logs").insert({
      user_id: user.id,
      exercise_name: exItem.name,
      calories_burned: exItem.estCalories || 45,
      logged_date: todayStr,
    });
    if (onLogsUpdated) await onLogsUpdated();
  };

  const handleSubmitFullDay = async () => {
    if (
      !isSelectedDayToday ||
      submittingDay ||
      !activeDay ||
      activeExercises.length === 0
    ) {
      return;
    }
    setSubmittingDay(true);
    try {
      const unlogged = activeExercises.filter(
        (ex) => !loggedTodaySet.has(ex.name.toLowerCase())
      );

      if (unlogged.length > 0) {
        const rows = unlogged.map((ex) => ({
          user_id: user.id,
          exercise_name: ex.name,
          calories_burned: ex.estCalories || 45,
          logged_date: todayStr,
        }));
        const { error } = await supabase.from("workout_logs").insert(rows);
        if (error) throw error;
        if (onLogsUpdated) await onLogsUpdated();
      }
    } catch (err) {
      alert("Could not log workout: " + err.message);
    } finally {
      setSubmittingDay(false);
    }
  };

  const handleLogCardioActivity = async (e) => {
    e.preventDefault();
    if (!cardioEval.valid || cardioSubmitting || !user?.id) return;

    setCardioSubmitting(true);
    setCardioSuccessMsg("");
    try {
      const { error } = await supabase.from("workout_logs").insert({
        user_id: user.id,
        exercise_name: cardioEval.logName,
        calories_burned: cardioEval.kcal,
        logged_date: todayStr,
      });
      if (error) throw error;

      if (onLogsUpdated) await onLogsUpdated();
      setCardioSuccessMsg(
        isTeen
          ? `Logged ${cardioEval.formattedInput}!`
          : `Added +${cardioEval.kcal} kcal (${cardioEval.formattedInput}) to Dashboard!`
      );
      setCardioInput("");
      setTimeout(() => setCardioSuccessMsg(""), 4000);
    } catch (err) {
      alert("Could not log walk/run: " + err.message);
    } finally {
      setCardioSubmitting(false);
    }
  };

  // Start Guided Session from Selected Exercise (Today only)
  const handleStartGuidedFrom = (startIdx) => {
    if (!isSelectedDayToday) return;
    const item = activeExercises[startIdx];
    if (!item) return;
    setGuidedExIdx(startIdx);
    setGuidedSet(1);
    setGuidedPhase("work");
    if (item.duration_sec) {
      setTimerSec(item.duration_sec);
      setTimerRunning(true);
    } else {
      setTimerSec(0);
      setTimerRunning(false);
    }
    setGuidedOpen(true);
  };

  // Smart Start / Continue handler
  const handlePrimaryExerciseAction = () => {
    if (isAllCompletedToday) return;
    if (
      isPartiallyCompletedToday &&
      selectedExercise &&
      loggedTodaySet.has(selectedExercise.name.toLowerCase()) &&
      firstUncompletedIdx !== -1
    ) {
      setSelectedExIdx(firstUncompletedIdx);
      handleStartGuidedFrom(firstUncompletedIdx);
      return;
    }
    handleStartGuidedFrom(safeExIdx);
  };

  const handleGuidedCompleteSet = async () => {
    const currentItem = activeExercises[guidedExIdx];
    if (!currentItem) return;

    if (guidedPhase === "rest") {
      setGuidedPhase("work");
      if (currentItem.duration_sec) {
        setTimerSec(currentItem.duration_sec);
        setTimerRunning(true);
      } else {
        setTimerSec(0);
        setTimerRunning(false);
      }
      return;
    }

    if (guidedSet < currentItem.sets) {
      setGuidedSet((s) => s + 1);
      setGuidedPhase("rest");
      setTimerSec(currentItem.rest_sec || 60);
      setTimerRunning(true);
    } else {
      await logSingleExercise(currentItem);

      if (guidedExIdx + 1 < activeExercises.length) {
        const nextIdx = guidedExIdx + 1;
        const nextItem = activeExercises[nextIdx];
        setGuidedExIdx(nextIdx);
        setSelectedExIdx(nextIdx);
        setGuidedSet(1);
        setGuidedPhase("work");
        if (nextItem.duration_sec) {
          setTimerSec(nextItem.duration_sec);
          setTimerRunning(true);
        } else {
          setTimerSec(0);
          setTimerRunning(false);
        }
      } else {
        setGuidedPhase("done");
        setTimerRunning(false);
      }
    }
  };

  // Medical Review / Age Out-of-Range Safety Screen
  if (plan.status === "error") {
    return (
      <div className={`rounded-3xl border p-8 text-center space-y-3 ${theme.cardBg}`}>
        <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-400 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className={`text-xl font-extrabold ${theme.textPrimary}`}>
          Medical Clearance Recommended
        </h2>
        <p className={`text-sm max-w-md mx-auto ${theme.textSecondary}`}>
          {plan.message}
        </p>
      </div>
    );
  }

  const isTeen = plan.profile.age < 18;
  const currentLimits =
    ACTIVITY_LIMITS[cardioMode]?.[cardioUnit] || ACTIVITY_LIMITS.walk.steps;

  const youtubeSearchUrl = selectedExercise
    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(
        selectedExercise.youtubeQuery || `${selectedExercise.name} form`
      )}`
    : "#";

  const statusBannerText = [
    plan.goal.goal_changed ? plan.goal.goal_change_reason : null,
    ...plan.warnings,
    `Calibrated for ${plan.profile.sex === "female" ? "Female" : "Male"}, Age ${
      plan.profile.age
    } (${plan.profile.age_band}), BMI ${plan.profile.bmi} (${
      plan.profile.bmi_category === "percentile_needed"
        ? "Teen Growth Chart"
        : plan.profile.bmi_category
    }) • Max Impact: ${plan.rules_applied.max_impact.toUpperCase()} • Body, Mat & Wall Only.`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-5">
      {/* TOP HEADER CARD + SAFETY/BMI BANNER + SLIDING TODAY & UPCOMING 7-DAY STRIP */}
      <div className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${theme.cardBg}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1
                className={`text-xl sm:text-2xl font-extrabold ${theme.textPrimary}`}
              >
                {activeDay?.title || "7-Day Bodyweight Plan"}
              </h1>
              {plan.goal.goal_changed && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 uppercase">
                  Adapted: {plan.goal.resolved.replace("_", " ")}
                </span>
              )}
              {!isSelectedDayToday && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Upcoming • Preview
                </span>
              )}
            </div>
            <p className={`text-xs sm:text-sm mt-0.5 ${theme.textSecondary}`}>
              {activeDay?.focus}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowWarmupCooldown((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${theme.subCardBg} ${theme.accentText}`}
          >
            <Info className="w-3.5 h-3.5" />
            {showWarmupCooldown
              ? "Hide Warm-Up & Cool-Down"
              : "Warm-Up & Cool-Down (10m)"}
          </button>
        </div>

        {/* Sex / Age / BMI Rule Banner + Est. Burn Pill */}
        <div
          className={`rounded-2xl border px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 ${theme.subCardBg}`}
        >
          <p className={`text-xs flex items-start sm:items-center gap-2 ${theme.textPrimary}`}>
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <span>{statusBannerText}</span>
          </p>

          {!activeDay?.is_rest && (
            <span className="text-xs font-extrabold text-amber-400 bg-amber-500/15 border border-amber-400/30 px-3 py-1 rounded-full shrink-0 self-start lg:self-auto">
              {!isTeen && `Est. Burn: ~${activeDay?.totalBurn || 0} kcal`}
              {isSelectedDayToday &&
                `${!isTeen ? " • " : ""}${completedCountToday}/${
                  activeExercises.length
                } logged today`}
            </span>
          )}
        </div>

        {/* Collapsible Warm-Up & Cool-Down Strip (Click any move for 3D Pop-Up) */}
        {showWarmupCooldown && !activeDay?.is_rest && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className={`rounded-2xl border p-3.5 ${theme.subCardBg}`}>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 mb-1.5">
                5-Min Warm-Up (Click any move for 3D guide)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(activeDay.warmup || []).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      const fullEx = ALL_EXERCISES_MAP[w.id];
                      if (fullEx) {
                        setPreviewPrepEx({
                          ...fullEx,
                          displayDuration: `${w.duration_sec}s`,
                          phaseLabel: "5-Min Warm-Up",
                        });
                      }
                    }}
                    className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 hover:border-emerald-400/60 transition cursor-pointer ${theme.cardBg} ${theme.textPrimary}`}
                  >
                    <Play className="w-2.5 h-2.5 text-emerald-400 fill-current" />
                    {w.name} ({w.duration_sec}s)
                  </button>
                ))}
              </div>
            </div>

            <div className={`rounded-2xl border p-3.5 ${theme.subCardBg}`}>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400 mb-1.5">
                5-Min Cool-Down (Click any stretch for 3D guide)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(activeDay.cooldown || []).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      const fullEx = ALL_EXERCISES_MAP[c.id];
                      if (fullEx) {
                        setPreviewPrepEx({
                          ...fullEx,
                          displayDuration: `${c.duration_sec}s`,
                          phaseLabel: "5-Min Cool-Down",
                        });
                      }
                    }}
                    className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 hover:border-sky-400/60 transition cursor-pointer ${theme.cardBg} ${theme.textPrimary}`}
                  >
                    <Play className="w-2.5 h-2.5 text-sky-400 fill-current" />
                    {c.name} ({c.duration_sec}s)
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SLIDING 7-DAY SCHEDULE STRIP (TODAY ON LEFT -> UPCOMING 6 DAYS ON RIGHT) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className={`font-semibold ${theme.textSecondary}`}>
              {isSelectedDayToday
                ? "Today's Active Schedule • Slide right to preview upcoming days"
                : `Upcoming ${activeDay?.dayName} Schedule • Return to Today (${weekDays[todayIdx]?.dayShort}) to start & log`}
            </span>

            <div className="flex items-center gap-1">
              {!isSelectedDayToday && (
                <button
                  type="button"
                  onClick={() => {
                    handleSelectDay(todayIdx);
                    if (daySliderRef.current) {
                      daySliderRef.current.scrollTo({ left: 0, behavior: "smooth" });
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold mr-1 cursor-pointer"
                >
                  Back to Today
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSlideDays(-1)}
                title="Slide Left"
                className={`p-1 rounded-lg border cursor-pointer ${theme.subCardBg} ${theme.textPrimary}`}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleSlideDays(1)}
                title="Slide Right"
                className={`p-1 rounded-lg border cursor-pointer ${theme.subCardBg} ${theme.textPrimary}`}
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={daySliderRef}
            className="flex gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory scroll-smooth"
          >
            {upcomingWeekDays.map((dayObj) => {
              const isSelected = dayObj.originalIdx === selectedDayIdx;
              const isToday = dayObj.daysAhead === 0;

              let subLabel = "Upcoming";
              if (isToday) {
                subLabel = "Today";
              } else if (dayObj.is_rest) {
                subLabel = dayObj.daysAhead === 1 ? "Tomorrow • Rest" : "Upcoming • Rest";
              } else if (dayObj.daysAhead === 1) {
                subLabel = "Tomorrow";
              }

              return (
                <button
                  key={dayObj.day}
                  type="button"
                  onClick={() => handleSelectDay(dayObj.originalIdx)}
                  className={`min-w-[118px] sm:min-w-[132px] flex-1 snap-start py-2.5 px-3 rounded-2xl border text-center transition cursor-pointer flex flex-col items-center justify-center relative ${
                    isSelected
                      ? `bg-gradient-to-r ${theme.accentGradient} border-transparent font-extrabold shadow-lg`
                      : `${theme.subCardBg} border-white/10 hover:border-white/30 ${theme.textPrimary}`
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-extrabold">{dayObj.dayShort}</span>
                    {!isToday && (
                      <Lock className="w-2.5 h-2.5 opacity-60" />
                    )}
                  </div>

                  <span
                    className={`text-[10px] truncate max-w-[116px] ${
                      isToday ? "font-extrabold opacity-95" : "opacity-75"
                    }`}
                  >
                    {subLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT: REST DAY OR 2-COLUMN WORKOUT VIEW + WALK/RUN LOGGER */}
      {activeDay?.is_rest ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div
            className={`lg:col-span-7 rounded-3xl border p-8 text-center space-y-3 ${theme.cardBg}`}
          >
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 flex items-center justify-center mx-auto">
              <Dumbbell className="w-7 h-7" />
            </div>
            <h2 className={`text-xl font-extrabold ${theme.textPrimary}`}>
              {activeDay.dayName} — Rest & Recovery Day
            </h2>
            <p className={`text-sm max-w-lg mx-auto ${theme.textSecondary}`}>
              {activeDay.focus}. Light walking, gentle stretching, and hydration
              help your muscles rebuild stronger.
            </p>
          </div>

          {/* Walk & Run Calorie Logger still available on Rest Day */}
          <div className="lg:col-span-5">
            <WalkRunCardioCard
              theme={theme}
              isTeen={isTeen}
              cardioMode={cardioMode}
              setCardioMode={(m) => {
                setCardioMode(m);
                if (m === "run" && cardioUnit === "steps") setCardioUnit("km");
              }}
              cardioUnit={cardioUnit}
              setCardioUnit={setCardioUnit}
              cardioInput={cardioInput}
              setCardioInput={setCardioInput}
              currentLimits={currentLimits}
              cardioEval={cardioEval}
              cardioSubmitting={cardioSubmitting}
              cardioSuccessMsg={cardioSuccessMsg}
              todayCardioLogs={todayCardioLogs}
              onSubmit={handleLogCardioActivity}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: 3D POSTURE VIEWER + 3D POSTURE GUIDE */}
          <div className="lg:col-span-6 space-y-5">
            {selectedExercise && (
              <>
                <Exercise3DViewer
                  exerciseId={selectedExercise.id}
                  animType={selectedExercise.animType}
                  muscle={selectedExercise.muscle}
                />

                {/* 3D Posture Guide Card */}
                <div className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${theme.cardBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-extrabold uppercase tracking-wider ${theme.secondaryText}`}
                    >
                      3D Posture Guide • {selectedExercise.muscle}
                    </span>
                    <span className="text-xs font-extrabold text-amber-400">
                      {selectedExercise.sets} sets × {selectedExercise.repsDisplay}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className={`text-xl font-extrabold ${theme.textPrimary}`}>
                      {selectedExercise.name}
                    </h2>

                    {/* Easier / Harder Variation Switcher */}
                    {(selectedExercise.easier || selectedExercise.harder) && (
                      <div className="flex items-center gap-1.5">
                        {selectedExercise.easier &&
                          ALL_EXERCISES_MAP[selectedExercise.easier] && (
                            <button
                              type="button"
                              onClick={() =>
                                handleSwapVariation(selectedExercise.easier)
                              }
                              title="Switch to easier variation"
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${theme.subCardBg} ${theme.textSecondary} hover:text-white`}
                            >
                              <RefreshCw className="w-3 h-3" /> Easier
                            </button>
                          )}
                        {selectedExercise.harder &&
                          ALL_EXERCISES_MAP[selectedExercise.harder] && (
                            <button
                              type="button"
                              onClick={() =>
                                handleSwapVariation(selectedExercise.harder)
                              }
                              title="Switch to harder variation"
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${theme.subCardBg} ${theme.accentText}`}
                            >
                              <RefreshCw className="w-3 h-3" /> Harder
                            </button>
                          )}
                      </div>
                    )}
                  </div>

                  {/* Step-by-Step Numbered Cues */}
                  <div className="space-y-2.5">
                    {(selectedExercise.steps || []).map((stepText, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start gap-3 rounded-2xl border p-3.5 ${theme.subCardBg}`}
                      >
                        <span className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <p className={`text-xs sm:text-sm leading-relaxed ${theme.textPrimary}`}>
                          {stepText}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Action Buttons: Start / Continue / Completed (Locked on Upcoming Days) + YouTube */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {isSelectedDayToday ? (
                      <button
                        type="button"
                        disabled={isAllCompletedToday}
                        onClick={handlePrimaryExerciseAction}
                        className={`px-5 py-3 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition ${
                          isAllCompletedToday
                            ? "bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 cursor-default"
                            : `bg-gradient-to-r ${theme.accentGradient} cursor-pointer`
                        }`}
                      >
                        {isAllCompletedToday ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" /> Completed
                          </>
                        ) : isPartiallyCompletedToday ? (
                          <>
                            <Play className="w-4 h-4 fill-current" /> Continue the Exercise
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current" /> Start From This Exercise
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSelectDay(todayIdx)}
                        className="px-4 py-3 rounded-2xl bg-slate-800/90 border border-white/15 text-slate-300 hover:text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        Upcoming ({activeDay?.dayName}) • Go to Today
                      </button>
                    )}

                    <a
                      href={youtubeSearchUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`px-4 py-3 rounded-2xl border text-xs font-bold flex items-center gap-1.5 ${theme.subCardBg} ${theme.textSecondary} hover:text-white`}
                    >
                      YouTube (Optional) <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* RIGHT COLUMN: NUMBERED EXERCISE LIST + SUBMIT FULL DAY + WALK/RUN LOGGER */}
          <div className="lg:col-span-6 space-y-3">
            {activeExercises.map((ex, idx) => {
              const isSelected = idx === safeExIdx;
              const isCompleted =
                isSelectedDayToday && loggedTodaySet.has(ex.name.toLowerCase());

              return (
                <button
                  key={`${ex.id}_${idx}`}
                  type="button"
                  onClick={() => setSelectedExIdx(idx)}
                  className={`w-full rounded-2xl border-2 p-4 text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                    isSelected
                      ? "border-amber-400 bg-amber-500/10 shadow-lg"
                      : `${theme.cardBg} border-white/10 hover:border-white/30`
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl font-extrabold text-sm flex items-center justify-center shrink-0 ${
                        isCompleted
                          ? "bg-emerald-500 text-slate-950"
                          : isSelected
                          ? "bg-amber-400 text-slate-950"
                          : "bg-slate-800 text-slate-200"
                      }`}
                    >
                      {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : idx + 1}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`text-sm sm:text-base font-extrabold truncate ${theme.textPrimary}`}
                        >
                          {ex.name}
                        </p>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                          {ex.muscle}
                        </span>
                      </div>

                      <p className="text-xs font-semibold mt-1 text-emerald-400">
                        {ex.sets} Sets • {ex.repsDisplay} •{" "}
                        <span className={theme.textSecondary}>
                          {ex.restSeconds}s rest gap
                        </span>
                        {!isTeen && (
                          <span className="text-amber-400">
                            {" "}
                            • ~{ex.estCalories} kcal
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <ChevronRight
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? "text-amber-400" : theme.textSecondary
                    }`}
                  />
                </button>
              );
            })}

            {/* Submit Full Day Card (Active Today Only; Preview-Locked on Upcoming Days) */}
            <div
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${theme.cardBg}`}
            >
              <div>
                <p className={`text-xs font-semibold ${theme.textSecondary}`}>
                  {isSelectedDayToday
                    ? `Already finished all of ${activeDay?.dayName}'s exercises?`
                    : `Upcoming ${activeDay?.dayName} workout — unlocks on ${activeDay?.dayName}.`}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Stop if you feel sharp pain, dizziness or chest discomfort.
                </p>
              </div>

              {isSelectedDayToday ? (
                <button
                  type="button"
                  onClick={handleSubmitFullDay}
                  disabled={
                    submittingDay || completedCountToday >= activeExercises.length
                  }
                  className="px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold cursor-pointer shrink-0 disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {completedCountToday >= activeExercises.length ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Full Day Logged
                    </>
                  ) : (
                    <>
                      <Flame className="w-4 h-4" /> Submit Full Day
                      {!isTeen ? ` (+${activeDay?.totalBurn || 0} kcal)` : ""}
                    </>
                  )}
                </button>
              ) : (
                <span className="px-3.5 py-2 rounded-xl bg-slate-800/80 border border-white/10 text-slate-400 text-xs font-bold flex items-center gap-1.5 shrink-0">
                  <Lock className="w-3.5 h-3.5" /> Upcoming
                </span>
              )}
            </div>

            {/* BOTTOM RIGHT: WALK & RUN CALORIE BURN LOGGER */}
            <WalkRunCardioCard
              theme={theme}
              isTeen={isTeen}
              cardioMode={cardioMode}
              setCardioMode={(m) => {
                setCardioMode(m);
                if (m === "run" && cardioUnit === "steps") setCardioUnit("km");
              }}
              cardioUnit={cardioUnit}
              setCardioUnit={setCardioUnit}
              cardioInput={cardioInput}
              setCardioInput={setCardioInput}
              currentLimits={currentLimits}
              cardioEval={cardioEval}
              cardioSubmitting={cardioSubmitting}
              cardioSuccessMsg={cardioSuccessMsg}
              todayCardioLogs={todayCardioLogs}
              onSubmit={handleLogCardioActivity}
            />
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 1: WARM-UP & COOL-DOWN 3D ANIMATION POP-UP                    */}
      {/* =================================================================== */}
      {previewPrepEx && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewPrepEx(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full bg-[#0f172a] border border-white/15 rounded-3xl p-5 sm:p-6 shadow-2xl text-white space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
                  {previewPrepEx.phaseLabel} • {previewPrepEx.displayDuration}
                </span>
                <h3 className="text-xl font-extrabold text-white mt-0.5">
                  {previewPrepEx.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPrepEx(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <Exercise3DViewer
              exerciseId={previewPrepEx.id}
              animType={previewPrepEx.animType}
              muscle={previewPrepEx.muscle}
              height={250}
            />

            <div className="space-y-2">
              {(previewPrepEx.steps || []).map((stepText, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl bg-slate-950/90 border border-white/10 p-3"
                >
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {stepText}
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPreviewPrepEx(null)}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 2: GUIDED WORKOUT PLAYER (TODAY ONLY)                         */}
      {/* =================================================================== */}
      {guidedOpen && activeExercises[guidedExIdx] && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-[#0f172a] border border-white/15 rounded-3xl p-6 shadow-2xl text-white space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  Exercise {guidedExIdx + 1} of {activeExercises.length} • Set{" "}
                  {guidedSet} of {activeExercises[guidedExIdx].sets}
                </span>
                <h3 className="text-xl font-extrabold text-white mt-0.5">
                  {guidedPhase === "done"
                    ? "Workout Complete!"
                    : guidedPhase === "rest"
                    ? `Rest Before Set ${guidedSet}`
                    : activeExercises[guidedExIdx].name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setGuidedOpen(false);
                }}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {guidedPhase === "done" ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <p className="text-base font-extrabold text-white">
                  Great work! Your exercises have been logged to today's diary.
                </p>
                <button
                  type="button"
                  onClick={() => setGuidedOpen(false)}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <Exercise3DViewer
                  exerciseId={activeExercises[guidedExIdx].id}
                  animType={activeExercises[guidedExIdx].animType}
                  muscle={activeExercises[guidedExIdx].muscle}
                />

                {timerSec > 0 || guidedPhase === "rest" ? (
                  <div className="text-center space-y-2">
                    <p className="text-4xl font-extrabold font-mono text-emerald-400">
                      {String(Math.floor(timerSec / 60)).padStart(2, "0")}:
                      {String(timerSec % 60).padStart(2, "0")}
                    </p>
                    <div className="flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTimerRunning((r) => !r)}
                        className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {timerRunning ? (
                          <>
                            <Pause className="w-3.5 h-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" /> Resume
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTimerSec(
                            guidedPhase === "rest"
                              ? activeExercises[guidedExIdx].rest_sec || 60
                              : activeExercises[guidedExIdx].duration_sec || 30
                          )
                        }
                        className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Reset
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-slate-950 border border-white/10 p-4 text-center">
                    <p className="text-sm font-extrabold text-amber-300">
                      Target: {activeExercises[guidedExIdx].repsDisplay}
                    </p>
                    <p className="text-xs text-slate-300 mt-1">
                      Tempo: {activeExercises[guidedExIdx].tempo} •{" "}
                      {activeExercises[guidedExIdx].cue}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGuidedCompleteSet}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Clock className="w-4 h-4" />
                  {guidedPhase === "rest"
                    ? `Start Set ${guidedSet}`
                    : guidedSet < activeExercises[guidedExIdx].sets
                    ? `Complete Set ${guidedSet} & Rest`
                    : "Finish Exercise & Log"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// WALK & RUN CALORIE BURN LOGGER SUB-COMPONENT (BOTTOM RIGHT)
// ============================================================================
function WalkRunCardioCard({
  theme,
  isTeen,
  cardioMode,
  setCardioMode,
  cardioUnit,
  setCardioUnit,
  cardioInput,
  setCardioInput,
  currentLimits,
  cardioEval,
  cardioSubmitting,
  cardioSuccessMsg,
  todayCardioLogs,
  onSubmit,
}) {
  const availableUnits =
    cardioMode === "walk"
      ? [
          { id: "steps", label: "Steps" },
          { id: "m", label: "Meters (m)" },
          { id: "km", label: "Kilometers (km)" },
        ]
      : [
          { id: "m", label: "Meters (m)" },
          { id: "km", label: "Kilometers (km)" },
        ];

  return (
    <div className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 ${theme.cardBg}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-400 flex items-center justify-center">
            <Footprints className="w-4 h-4" />
          </div>
          <div>
            <h3 className={`text-sm font-extrabold ${theme.textPrimary}`}>
              Log Daily Walk or Run
            </h3>
            <p className={`text-[11px] ${theme.textSecondary}`}>
              Adds directly to today's burned total on Dashboard
            </p>
          </div>
        </div>

        {/* Walk / Run Toggle */}
        <div className="flex rounded-xl border border-white/10 bg-black/25 p-0.5">
          <button
            type="button"
            onClick={() => setCardioMode("walk")}
            className={`px-3 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              cardioMode === "walk"
                ? `bg-gradient-to-r ${theme.accentGradient}`
                : theme.textSecondary
            }`}
          >
            Walk
          </button>
          <button
            type="button"
            onClick={() => setCardioMode("run")}
            className={`px-3 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              cardioMode === "run"
                ? `bg-gradient-to-r ${theme.accentGradient}`
                : theme.textSecondary
            }`}
          >
            Run
          </button>
        </div>
      </div>

      {/* Unit Selector Pills */}
      <div className="flex flex-wrap gap-1.5">
        {availableUnits.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => {
              setCardioUnit(u.id);
              setCardioInput("");
            }}
            className={`px-3 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
              cardioUnit === u.id
                ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                : `${theme.subCardBg} border-white/10 ${theme.textSecondary}`
            }`}
          >
            {u.label}
          </button>
        ))}
      </div>

      {/* Numeric Input + Add Button */}
      <form onSubmit={onSubmit} className="flex items-center gap-2">
        <input
          type="number"
          inputMode="decimal"
          min={currentLimits.min}
          max={currentLimits.max}
          step={currentLimits.step}
          value={cardioInput}
          onChange={(e) => setCardioInput(e.target.value)}
          placeholder={currentLimits.placeholder}
          className={`flex-1 min-w-0 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-bold focus:outline-none focus:border-emerald-400 ${theme.inputBg}`}
        />

        <button
          type="submit"
          disabled={!cardioEval.valid || cardioSubmitting}
          className={`px-4 py-2.5 rounded-xl bg-gradient-to-r ${theme.accentGradient} font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-45 shadow`}
        >
          <Plus className="w-3.5 h-3.5 stroke-[3]" />
          {cardioSubmitting
            ? "Adding..."
            : cardioEval.valid && !isTeen
            ? `Add (+${cardioEval.kcal} kcal)`
            : "Add Activity"}
        </button>
      </form>

      {/* Validation Error or Live Calorie Calculation Preview */}
      {cardioInput !== "" && !cardioEval.valid && cardioEval.error && (
        <p className="text-[11px] text-red-400 flex items-center gap-1.5 font-semibold">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {cardioEval.error}
        </p>
      )}

      {cardioEval.valid && (
        <div
          className={`rounded-xl border px-3 py-2 flex items-center justify-between text-xs ${theme.subCardBg}`}
        >
          <span className={theme.textSecondary}>
            Distance: <strong className={theme.textPrimary}>{cardioEval.formattedInput}</strong>
          </span>
          {!isTeen && (
            <span className="font-extrabold text-amber-400 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" /> ~{cardioEval.kcal} kcal
            </span>
          )}
        </div>
      )}

      {cardioSuccessMsg && (
        <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {cardioSuccessMsg}
        </p>
      )}

      {/* Today's Logged Walk/Run Summary */}
      {todayCardioLogs.length > 0 && (
        <div className="pt-2 border-t border-white/10 space-y-1">
          <p className={`text-[10px] font-bold uppercase tracking-wider ${theme.textSecondary}`}>
            Logged Today ({todayCardioLogs.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {todayCardioLogs.map((entry, i) => (
              <span
                key={`${entry}_${i}`}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300"
              >
                {entry}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}