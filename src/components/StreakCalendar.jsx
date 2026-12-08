import { useState, useMemo } from "react";
import {
  FESTIVAL_CATEGORIES,
  getFestivalsForDate,
  getUpcomingFestivals,
} from "../data/festivalsData";
import {
  BADGE_CATEGORIES,
  BADGE_TIERS,
  evaluateAllBadges,
} from "../data/badgesData";
import {
  Flame,
  Trophy,
  Award,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  CheckCircle2,
  Lock,
  Utensils,
  Dumbbell,
} from "lucide-react";

function toIsoDate(year, monthIdx, day) {
  const m = String(monthIdx + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

function computeStreaks(activeDatesSet) {
  const sorted = Array.from(activeDatesSet).sort();
  if (sorted.length === 0) return { currentStreak: 0, bestStreak: 0 };

  // Compute best streak across all logged dates
  let bestStreak = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1] + "T00:00:00");
    const curr = new Date(sorted[i] + "T00:00:00");
    const diffDays = Math.round((curr - prev) / 86400000);
    if (diffDays === 1) {
      run++;
      if (run > bestStreak) bestStreak = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  // Compute current streak ending today (or yesterday if not logged yet today)
  const todayStr = getTodayStr();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = yesterdayDate.toISOString().split("T")[0];

  let cursorStr = activeDatesSet.has(todayStr)
    ? todayStr
    : activeDatesSet.has(yesterdayStr)
    ? yesterdayStr
    : null;

  let currentStreak = 0;
  if (cursorStr) {
    const cursor = new Date(cursorStr + "T00:00:00");
    while (activeDatesSet.has(cursor.toISOString().split("T")[0])) {
      currentStreak++;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  return { currentStreak, bestStreak };
}

export default function StreakCalendar({
  foodLogs = [],
  workoutLogs = [],
  waterGlasses = 0,
  targetGlasses = 8,
  targetProtein = 100,
}) {
  const todayStr = getTodayStr();
  const now = new Date();

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth()); // 0-11
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Badge Filter States
  const [badgeCategory, setBadgeCategory] = useState("All");
  const [badgeStatus, setBadgeStatus] = useState("all"); // all | unlocked | locked
  const [badgeSearch, setBadgeSearch] = useState("");

  // Aggregate logs by date and compute all stats for the 100 badges
  const analytics = useMemo(() => {
    const foodByDate = {};
    const workoutByDate = {};
    const activeDates = new Set();
    const uniqueExerciseSet = new Set();

    let totalProteinAllTime = 0;
    let breakfastCount = 0;
    let lunchCount = 0;

    foodLogs.forEach((f) => {
      const d = f.logged_date;
      if (!d) return;
      if (!foodByDate[d]) foodByDate[d] = [];
      foodByDate[d].push(f);
      activeDates.add(d);

      totalProteinAllTime += Number(f.protein) || 0;
      const lowerName = (f.food_name || "").toLowerCase();
      if (lowerName.includes("[breakfast]")) breakfastCount++;
      if (lowerName.includes("[lunch]")) lunchCount++;
    });

    let totalCaloriesBurned = 0;
    workoutLogs.forEach((w) => {
      const d = w.logged_date;
      if (!d) return;
      if (!workoutByDate[d]) workoutByDate[d] = [];
      workoutByDate[d].push(w);
      activeDates.add(d);

      totalCaloriesBurned += Number(w.calories_burned) || 55;
      if (w.exercise_name) uniqueExerciseSet.add(w.exercise_name);
    });

    const { currentStreak, bestStreak } = computeStreaks(activeDates);

    const todayFoods = foodByDate[todayStr] || [];
    const todayWorkouts = workoutByDate[todayStr] || [];
    const todayProtein = todayFoods.reduce((s, f) => s + (Number(f.protein) || 0), 0);
    const todayBurned = todayWorkouts.reduce(
      (s, w) => s + (Number(w.calories_burned) || 55),
      0
    );

    let perfectDays = 0;
    let festivalActiveDays = 0;
    activeDates.forEach((d) => {
      if (foodByDate[d]?.length > 0 && workoutByDate[d]?.length > 0) {
        perfectDays++;
      }
      if (getFestivalsForDate(d).length > 0) {
        festivalActiveDays++;
      }
    });

    const badges = evaluateAllBadges({
      bestStreak,
      totalWorkouts: workoutLogs.length,
      uniqueWorkoutDays: Object.keys(workoutByDate).length,
      totalCaloriesBurned,
      todayBurned,
      totalFoodLogs: foodLogs.length,
      breakfastCount,
      lunchCount,
      totalProteinAllTime,
      todayProtein,
      targetProtein,
      waterGlasses,
      targetGlasses,
      uniqueExercises: uniqueExerciseSet.size,
      perfectDays,
      totalActiveDays: activeDates.size,
      festivalActiveDays,
    });

    const unlockedCount = badges.filter((b) => b.unlocked).length;

    return {
      foodByDate,
      workoutByDate,
      currentStreak,
      bestStreak,
      badges,
      unlockedCount,
    };
  }, [foodLogs, workoutLogs, waterGlasses, targetGlasses, targetProtein, todayStr]);

  // Calendar Grid Computation
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const calendarCells = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    calendarCells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    calendarCells.push({
      day,
      iso: toIsoDate(viewYear, viewMonth, day),
    });
  }

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectedFoods = analytics.foodByDate[selectedDate] || [];
  const selectedWorkouts = analytics.workoutByDate[selectedDate] || [];
  const selectedFestivals = getFestivalsForDate(selectedDate);
  const upcomingFestivals = useMemo(() => getUpcomingFestivals(todayStr, 5), [todayStr]);

  // Filtered 100 Badges
  const filteredBadges = useMemo(() => {
    return analytics.badges.filter((b) => {
      const matchCat = badgeCategory === "All" || b.category === badgeCategory;
      const matchStatus =
        badgeStatus === "all" ||
        (badgeStatus === "unlocked" && b.unlocked) ||
        (badgeStatus === "locked" && !b.unlocked);
      const q = badgeSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.desc.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q);
      return matchCat && matchStatus && matchSearch;
    });
  }, [analytics.badges, badgeCategory, badgeStatus, badgeSearch]);

  const badgeCompletionPct = Math.round(
    (analytics.unlockedCount / analytics.badges.length) * 100
  );

  return (
    <div className="space-y-6">
      {/* TOP 3 STREAK & BADGE SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-3xl bg-slate-900/70 backdrop-blur-md border border-amber-500/35 p-5 flex items-center gap-4 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-400 flex items-center justify-center shrink-0">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Current Streak
            </p>
            <p className="text-2xl font-extrabold text-white">
              {analytics.currentStreak}{" "}
              <span className="text-sm font-normal text-slate-400">Days</span>
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-slate-900/70 backdrop-blur-md border border-emerald-500/35 p-5 flex items-center gap-4 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Best Streak
            </p>
            <p className="text-2xl font-extrabold text-white">
              {analytics.bestStreak}{" "}
              <span className="text-sm font-normal text-slate-400">Days</span>
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-slate-900/70 backdrop-blur-md border border-purple-500/35 p-5 flex items-center gap-4 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-400/40 text-purple-300 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
              Badges Unlocked
            </p>
            <p className="text-2xl font-extrabold text-white">
              {analytics.unlockedCount}{" "}
              <span className="text-sm font-normal text-slate-400">
                / {analytics.badges.length}
              </span>
            </p>
            <div className="w-full h-1.5 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-400 via-amber-400 to-emerald-400 transition-all"
                style={{ width: `${badgeCompletionPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* MIDDLE ROW: FESTIVAL-AWARE CALENDAR + SELECTED DATE INSPECTOR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: MONTHLY CALENDAR WITH HINDU & ALL INDIAN FESTIVALS */}
        <div className="lg:col-span-7 rounded-3xl bg-slate-900/70 backdrop-blur-md border border-white/10 p-5 sm:p-6 shadow-xl">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <CalendarIcon className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg sm:text-xl font-extrabold text-white">
                {monthLabel}
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  setSelectedDate(todayStr);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-emerald-400 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-2 text-center mb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div
                key={d}
                className={`text-[11px] font-bold uppercase ${
                  d === "Sun" ? "text-rose-400" : "text-slate-400"
                }`}
              >
                {d}
              </div>
            ))}
          </div>

          {/* Calendar Day Cells */}
          <div className="grid grid-cols-7 gap-2">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-14 sm:h-16" />;
              }

              const hasDiet = (analytics.foodByDate[cell.iso]?.length || 0) > 0;
              const hasWorkout = (analytics.workoutByDate[cell.iso]?.length || 0) > 0;
              const festivals = getFestivalsForDate(cell.iso);
              const hasFestival = festivals.length > 0;
              const isSelected = selectedDate === cell.iso;
              const isToday = todayStr === cell.iso;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  title={
                    hasFestival
                      ? festivals.map((f) => f.name).join(" • ")
                      : cell.iso
                  }
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`h-14 sm:h-16 rounded-2xl border p-1.5 flex flex-col items-center justify-between transition cursor-pointer relative ${
                    isSelected
                      ? "bg-emerald-500/20 border-emerald-400 ring-1 ring-emerald-400/50 shadow-lg"
                      : hasFestival
                      ? "bg-orange-500/12 border-orange-400/40 hover:border-orange-300"
                      : isToday
                      ? "bg-slate-800/90 border-amber-400/50"
                      : "bg-slate-950/75 border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="w-full flex items-center justify-between px-0.5">
                    <span
                      className={`text-xs font-extrabold ${
                        isSelected
                          ? "text-emerald-300"
                          : isToday
                          ? "text-amber-300"
                          : hasFestival
                          ? "text-orange-200"
                          : "text-slate-200"
                      }`}
                    >
                      {cell.day}
                    </span>

                    {hasFestival && (
                      <span className="text-[11px] leading-none">
                        {festivals[0].icon}
                      </span>
                    )}
                  </div>

                  {/* Truncated Festival Name on larger screens */}
                  {hasFestival && (
                    <span className="hidden sm:block text-[9px] font-semibold text-orange-300 truncate w-full text-center leading-tight">
                      {festivals[0].name.split("(")[0].trim()}
                    </span>
                  )}

                  {/* Activity Indicator Dots */}
                  <div className="flex items-center justify-center gap-1 h-2">
                    {hasDiet && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    )}
                    {hasWorkout && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    )}
                    {hasFestival && !hasDiet && !hasWorkout && (
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Calendar Legend */}
          <div className="flex flex-wrap items-center gap-4 mt-5 pt-4 border-t border-white/10 text-[11px] text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> Diet Logged
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" /> Workout Done
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-orange-400" /> Hindu & Indian Festival / Holiday
            </span>
          </div>
        </div>

        {/* RIGHT: SELECTED DATE ACTIVITY + FESTIVALS + UPCOMING HOLIDAYS */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-slate-900/70 backdrop-blur-md border border-white/10 p-5 sm:p-6 shadow-xl space-y-4">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-white">
                Activity on {selectedDate}
              </h3>
              <p className="text-xs text-slate-400">
                Click any date on the calendar to inspect festivals, meals & workouts.
              </p>
            </div>

            {/* Festivals / Holidays on Selected Date */}
            {selectedFestivals.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-orange-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Festival / Holiday
                </p>
                {selectedFestivals.map((fest, i) => {
                  const meta =
                    FESTIVAL_CATEGORIES[fest.type] || FESTIVAL_CATEGORIES.other;
                  return (
                    <div
                      key={i}
                      className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${meta.badgeBg}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg">{fest.icon}</span>
                        <span className="text-xs font-extrabold truncate">
                          {fest.name}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold uppercase opacity-90 shrink-0">
                        {meta.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Meals Logged */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 mb-2">
                <Utensils className="w-3.5 h-3.5" /> Meals Logged ({selectedFoods.length})
              </p>
              {selectedFoods.length === 0 ? (
                <p className="text-xs text-slate-400 bg-slate-950/60 border border-white/5 rounded-xl px-3.5 py-3">
                  No meals logged on this date.
                </p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {selectedFoods.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-xl bg-slate-950/80 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-slate-100 truncate">
                        {f.food_name}
                      </span>
                      <span className="text-xs font-bold text-amber-400 shrink-0">
                        {f.calories} kcal
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Exercises Completed */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 mb-2">
                <Dumbbell className="w-3.5 h-3.5" /> Exercises Completed (
                {selectedWorkouts.length})
              </p>
              {selectedWorkouts.length === 0 ? (
                <p className="text-xs text-slate-400 bg-slate-950/60 border border-white/5 rounded-xl px-3.5 py-3">
                  No exercises logged on this date.
                </p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {selectedWorkouts.map((w) => (
                    <div
                      key={w.id}
                      className="rounded-xl bg-slate-950/80 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5 truncate">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        {w.exercise_name}
                      </span>
                      <span className="text-xs font-bold text-amber-300 shrink-0">
                        +{w.calories_burned || 55} kcal
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Upcoming Hindu & Indian Festivals Card */}
          <div className="rounded-3xl bg-slate-900/70 backdrop-blur-md border border-white/10 p-5 shadow-xl">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-orange-300 mb-3 flex items-center gap-1.5">
              🪔 Upcoming Festivals & Holidays
            </h4>
            <div className="space-y-2">
              {upcomingFestivals.map(({ date, list }) => (
                <button
                  key={date}
                  type="button"
                  onClick={() => {
                    const [y, m] = date.split("-").map(Number);
                    setViewYear(y);
                    setViewMonth(m - 1);
                    setSelectedDate(date);
                  }}
                  className="w-full text-left rounded-xl bg-slate-950/75 hover:bg-slate-900 border border-white/10 px-3 py-2 flex items-center justify-between gap-2 transition cursor-pointer"
                >
                  <span className="text-xs font-semibold text-slate-100 truncate">
                    {list[0].icon} {list.map((f) => f.name).join(" • ")}
                  </span>
                  <span className="text-[11px] font-mono text-orange-300 shrink-0">
                    {date}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: ALL 100 ACHIEVEMENT BADGES */}
      <div className="rounded-3xl bg-slate-900/70 backdrop-blur-md border border-white/10 p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
              <Award className="w-6 h-6 text-amber-400" />
              100 Achievement Badges
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Unlocked{" "}
              <strong className="text-emerald-400">
                {analytics.unlockedCount} / {analytics.badges.length}
              </strong>{" "}
              ({badgeCompletionPct}%) — stay consistent across streaks, workouts, nutrition, water & festivals!
            </p>
          </div>

          {/* Status Toggle + Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-slate-950/80 border border-white/10 rounded-xl p-1">
              {[
                { id: "all", label: `All (${analytics.badges.length})` },
                { id: "unlocked", label: `Unlocked (${analytics.unlockedCount})` },
                {
                  id: "locked",
                  label: `Locked (${analytics.badges.length - analytics.unlockedCount})`,
                },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setBadgeStatus(s.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    badgeStatus === s.id
                      ? "bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search badges..."
                value={badgeSearch}
                onChange={(e) => setBadgeSearch(e.target.value)}
                className="bg-slate-950/80 border border-white/15 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-400 w-44"
              />
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {BADGE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setBadgeCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                badgeCategory === cat
                  ? "bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 border-transparent"
                  : "bg-slate-950/70 text-slate-300 border-white/10 hover:border-white/30"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* 100 Badges Grid */}
        {filteredBadges.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">
            No badges match your filter. Try switching to <strong>All</strong>.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filteredBadges.map((badge) => {
              const tierStyle = BADGE_TIERS[badge.tier] || BADGE_TIERS.bronze;
              return (
                <div
                  key={badge.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between transition ${
                    badge.unlocked
                      ? `${tierStyle.bg} ${tierStyle.border} shadow-lg`
                      : "bg-slate-950/65 border-white/10 opacity-75"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <span
                        className={`text-2xl leading-none ${
                          badge.unlocked ? "" : "grayscale opacity-60"
                        }`}
                      >
                        {badge.icon}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${tierStyle.pill}`}
                      >
                        {tierStyle.label}
                      </span>
                    </div>

                    <h4 className="text-sm font-extrabold text-white">
                      {badge.name}
                    </h4>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                      {badge.desc}
                    </p>
                  </div>

                  {/* Progress Bar + Status Footer */}
                  <div className="mt-3 pt-2.5 border-t border-white/10">
                    <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                      <span className="text-slate-400">
                        {badge.current} / {badge.target}
                        {badge.unit}
                      </span>
                      {badge.unlocked ? (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> UNLOCKED
                        </span>
                      ) : (
                        <span className="text-slate-400 flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" /> {badge.progress}%
                        </span>
                      )}
                    </div>
                    <div className="w-full h-1.5 bg-slate-800/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          badge.unlocked
                            ? "bg-gradient-to-r from-emerald-400 to-amber-400"
                            : "bg-slate-500"
                        }`}
                        style={{ width: `${badge.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}