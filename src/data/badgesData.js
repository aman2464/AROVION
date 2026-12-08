// 100 Unlockable Achievement Badges for AROVION

export const BADGE_CATEGORIES = [
  "All",
  "Streaks",
  "Workouts",
  "Calories Burned",
  "Nutrition",
  "Protein",
  "Hydration",
  "Mastery",
  "Festivals",
];

export const BADGE_TIERS = {
  bronze: {
    label: "Bronze",
    border: "border-amber-700/60",
    bg: "bg-amber-950/35",
    pill: "bg-amber-700/30 text-amber-300",
  },
  silver: {
    label: "Silver",
    border: "border-slate-400/50",
    bg: "bg-slate-800/45",
    pill: "bg-slate-400/20 text-slate-200",
  },
  gold: {
    label: "Gold",
    border: "border-amber-400/60",
    bg: "bg-amber-500/15",
    pill: "bg-amber-400/25 text-amber-300",
  },
  platinum: {
    label: "Platinum",
    border: "border-cyan-400/60",
    bg: "bg-cyan-500/15",
    pill: "bg-cyan-400/25 text-cyan-300",
  },
  mythic: {
    label: "Mythic",
    border: "border-fuchsia-400/70",
    bg: "bg-fuchsia-500/15",
    pill: "bg-fuchsia-500/25 text-fuchsia-300",
  },
};

function makeBadge(id, name, desc, category, tier, icon, current, target, unit = "") {
  const safeCurrent = Math.max(0, Math.round(current || 0));
  const safeTarget = Math.max(1, Math.round(target || 1));
  const unlocked = safeCurrent >= safeTarget;
  const progress = Math.min(100, Math.round((safeCurrent / safeTarget) * 100));

  return {
    id,
    name,
    desc,
    category,
    tier,
    icon,
    current: Math.min(safeCurrent, safeTarget),
    target: safeTarget,
    unit,
    progress,
    unlocked,
  };
}

export function evaluateAllBadges(stats) {
  const {
    bestStreak = 0,
    totalWorkouts = 0,
    uniqueWorkoutDays = 0,
    totalCaloriesBurned = 0,
    todayBurned = 0,
    totalFoodLogs = 0,
    breakfastCount = 0,
    lunchCount = 0,
    totalProteinAllTime = 0,
    todayProtein = 0,
    targetProtein = 100,
    waterGlasses = 0,
    targetGlasses = 8,
    uniqueExercises = 0,
    perfectDays = 0,
    totalActiveDays = 0,
    festivalActiveDays = 0,
  } = stats;

  const badges = [
    // ================= 1. STREAKS (15) =================
    makeBadge("st_1", "First Spark", "Reach a 1-day active streak", "Streaks", "bronze", "🌱", bestStreak, 1, "d"),
    makeBadge("st_2", "Back-to-Back", "Maintain a 2-day active streak", "Streaks", "bronze", "🔥", bestStreak, 2, "d"),
    makeBadge("st_3", "3-Day Ignition", "Maintain a 3-day active streak", "Streaks", "bronze", "⚡", bestStreak, 3, "d"),
    makeBadge("st_5", "High Five", "Maintain a 5-day active streak", "Streaks", "bronze", "🖐️", bestStreak, 5, "d"),
    makeBadge("st_7", "7-Day Unstoppable", "Maintain a 7-day active streak", "Streaks", "silver", "🛡️", bestStreak, 7, "d"),
    makeBadge("st_10", "Double Digits", "Maintain a 10-day active streak", "Streaks", "silver", "🔟", bestStreak, 10, "d"),
    makeBadge("st_14", "Fortnight Force", "Maintain a 14-day active streak", "Streaks", "silver", "🌟", bestStreak, 14, "d"),
    makeBadge("st_21", "Habit Forged", "Maintain a 21-day active streak", "Streaks", "gold", "🧠", bestStreak, 21, "d"),
    makeBadge("st_30", "30-Day Spartan", "Maintain a 30-day active streak", "Streaks", "gold", "⚔️", bestStreak, 30, "d"),
    makeBadge("st_45", "Iron Discipline", "Maintain a 45-day active streak", "Streaks", "gold", "⛓️", bestStreak, 45, "d"),
    makeBadge("st_60", "60-Day Titan", "Maintain a 60-day active streak", "Streaks", "platinum", "🏛️", bestStreak, 60, "d"),
    makeBadge("st_75", "75 Hard Spirit", "Maintain a 75-day active streak", "Streaks", "platinum", "💎", bestStreak, 75, "d"),
    makeBadge("st_90", "Quarter Champion", "Maintain a 90-day active streak", "Streaks", "platinum", "👑", bestStreak, 90, "d"),
    makeBadge("st_120", "Unbreakable Will", "Maintain a 120-day active streak", "Streaks", "mythic", "🐉", bestStreak, 120, "d"),
    makeBadge("st_180", "Half-Year Legend", "Maintain a 180-day active streak", "Streaks", "mythic", "🌌", bestStreak, 180, "d"),

    // ================= 2. WORKOUTS (18) =================
    makeBadge("wk_1", "First Rep", "Complete your 1st exercise", "Workouts", "bronze", "💪", totalWorkouts, 1),
    makeBadge("wk_3", "Warm-Up Complete", "Complete 3 exercises", "Workouts", "bronze", "🏃", totalWorkouts, 3),
    makeBadge("wk_5", "Workout Warrior", "Complete 5 exercises", "Workouts", "bronze", "🥊", totalWorkouts, 5),
    makeBadge("wk_10", "Momentum Builder", "Complete 10 exercises", "Workouts", "bronze", "🏋️", totalWorkouts, 10),
    makeBadge("wk_15", "Sweat Equity", "Complete 15 exercises", "Workouts", "silver", "💦", totalWorkouts, 15),
    makeBadge("wk_25", "Quarter Century", "Complete 25 exercises", "Workouts", "silver", "🎯", totalWorkouts, 25),
    makeBadge("wk_40", "Gym Rat Home Edition", "Complete 40 exercises", "Workouts", "silver", "🦾", totalWorkouts, 40),
    makeBadge("wk_50", "Half-Century Athlete", "Complete 50 exercises", "Workouts", "gold", "🏅", totalWorkouts, 50),
    makeBadge("wk_75", "Relentless Grinder", "Complete 75 exercises", "Workouts", "gold", "⚙️", totalWorkouts, 75),
    makeBadge("wk_100", "Centurion Lifter", "Complete 100 exercises", "Workouts", "gold", "💯", totalWorkouts, 100),
    makeBadge("wk_150", "Beast Mode", "Complete 150 exercises", "Workouts", "platinum", "🦁", totalWorkouts, 150),
    makeBadge("wk_200", "200 Club", "Complete 200 exercises", "Workouts", "platinum", "🏆", totalWorkouts, 200),
    makeBadge("wk_300", "300 Spartan", "Complete 300 exercises", "Workouts", "mythic", "🔱", totalWorkouts, 300),
    makeBadge("wk_500", "Olympian God", "Complete 500 exercises", "Workouts", "mythic", "⚡", totalWorkouts, 500),
    makeBadge("wkd_3", "3 Training Days", "Work out on 3 different days", "Workouts", "bronze", "📅", uniqueWorkoutDays, 3, "d"),
    makeBadge("wkd_7", "Full Week Athlete", "Work out on 7 different days", "Workouts", "silver", "🗓️", uniqueWorkoutDays, 7, "d"),
    makeBadge("wkd_15", "Bi-Weekly Beast", "Work out on 15 different days", "Workouts", "gold", "🔥", uniqueWorkoutDays, 15, "d"),
    makeBadge("wkd_30", "30-Day Iron Body", "Work out on 30 different days", "Workouts", "platinum", "👑", uniqueWorkoutDays, 30, "d"),

    // ================= 3. CALORIES BURNED (14) =================
    makeBadge("cb_100", "First 100 Burned", "Burn 100 total kcal", "Calories Burned", "bronze", "🕯️", totalCaloriesBurned, 100, " kcal"),
    makeBadge("cb_250", "Spark Plug", "Burn 250 total kcal", "Calories Burned", "bronze", "🔥", totalCaloriesBurned, 250, " kcal"),
    makeBadge("cb_500", "Calorie Crusher", "Burn 500 total kcal", "Calories Burned", "bronze", "💥", totalCaloriesBurned, 500, " kcal"),
    makeBadge("cb_1000", "1K Inferno", "Burn 1,000 total kcal", "Calories Burned", "silver", "🌋", totalCaloriesBurned, 1000, " kcal"),
    makeBadge("cb_2000", "Furnace Engine", "Burn 2,000 total kcal", "Calories Burned", "silver", "🚂", totalCaloriesBurned, 2000, " kcal"),
    makeBadge("cb_3500", "1 lb Fat Melter", "Burn 3,500 total kcal", "Calories Burned", "gold", "⚡", totalCaloriesBurned, 3500, " kcal"),
    makeBadge("cb_5000", "5K Blaze", "Burn 5,000 total kcal", "Calories Burned", "gold", "☄️", totalCaloriesBurned, 5000, " kcal"),
    makeBadge("cb_7500", "Solar Flare", "Burn 7,500 total kcal", "Calories Burned", "gold", "☀️", totalCaloriesBurned, 7500, " kcal"),
    makeBadge("cb_10000", "10K Torchbearer", "Burn 10,000 total kcal", "Calories Burned", "platinum", "🔦", totalCaloriesBurned, 10000, " kcal"),
    makeBadge("cb_15000", "Supernova", "Burn 15,000 total kcal", "Calories Burned", "platinum", "🌠", totalCaloriesBurned, 15000, " kcal"),
    makeBadge("cb_25000", "Thermonuclear", "Burn 25,000 total kcal", "Calories Burned", "mythic", "☢️", totalCaloriesBurned, 25000, " kcal"),
    makeBadge("cb_50000", "Phoenix Immortal", "Burn 50,000 total kcal", "Calories Burned", "mythic", "🦅", totalCaloriesBurned, 50000, " kcal"),
    makeBadge("cbt_200", "Daily Scorcher", "Burn 200+ kcal in a single day", "Calories Burned", "silver", "🔥", todayBurned, 200, " kcal"),
    makeBadge("cbt_400", "Daily Overdrive", "Burn 400+ kcal in a single day", "Calories Burned", "gold", "🚀", todayBurned, 400, " kcal"),

    // ================= 4. NUTRITION (16) =================
    makeBadge("nu_1", "First Bite Logged", "Log your 1st meal", "Nutrition", "bronze", "🍽️", totalFoodLogs, 1),
    makeBadge("nu_3", "Mindful Eater", "Log 3 meals", "Nutrition", "bronze", "🥗", totalFoodLogs, 3),
    makeBadge("nu_5", "Food Tracker", "Log 5 meals", "Nutrition", "bronze", "📝", totalFoodLogs, 5),
    makeBadge("nu_10", "Kitchen Conscious", "Log 10 meals", "Nutrition", "bronze", "🥘", totalFoodLogs, 10),
    makeBadge("nu_20", "Macro Explorer", "Log 20 meals", "Nutrition", "silver", "🍲", totalFoodLogs, 20),
    makeBadge("nu_35", "Clean Plate Club", "Log 35 meals", "Nutrition", "silver", "🍛", totalFoodLogs, 35),
    makeBadge("nu_50", "50-Meal Master", "Log 50 meals", "Nutrition", "gold", "👨‍🍳", totalFoodLogs, 50),
    makeBadge("nu_75", "Diet Strategist", "Log 75 meals", "Nutrition", "gold", "📊", totalFoodLogs, 75),
    makeBadge("nu_100", "100-Meal Centurion", "Log 100 meals", "Nutrition", "gold", "💯", totalFoodLogs, 100),
    makeBadge("nu_150", "Nutrition Scholar", "Log 150 meals", "Nutrition", "platinum", "🎓", totalFoodLogs, 150),
    makeBadge("nu_250", "Culinary Sage", "Log 250 meals", "Nutrition", "platinum", "🌿", totalFoodLogs, 250),
    makeBadge("nu_500", "Ayurveda Grandmaster", "Log 500 meals", "Nutrition", "mythic", "👑", totalFoodLogs, 500),
    makeBadge("nub_1", "Early Bird", "Log your 1st Breakfast", "Nutrition", "bronze", "🌅", breakfastCount, 1),
    makeBadge("nub_10", "Sunrise Fueler", "Log 10 Breakfasts", "Nutrition", "silver", "🍳", breakfastCount, 10),
    makeBadge("nul_1", "Midday Refuel", "Log your 1st Lunch", "Nutrition", "bronze", "☀️", lunchCount, 1),
    makeBadge("nul_10", "Thali Champion", "Log 10 Lunches", "Nutrition", "silver", "🍱", lunchCount, 10),

    // ================= 5. PROTEIN (12) =================
    makeBadge("pr_50", "Protein Starter", "Log 50g total protein", "Protein", "bronze", "🥚", totalProteinAllTime, 50, "g"),
    makeBadge("pr_150", "Amino Builder", "Log 150g total protein", "Protein", "bronze", "🥛", totalProteinAllTime, 150, "g"),
    makeBadge("pr_300", "Muscle Fuel", "Log 300g total protein", "Protein", "bronze", "🫘", totalProteinAllTime, 300, "g"),
    makeBadge("pr_500", "Half-Kilo Protein", "Log 500g total protein", "Protein", "silver", "🍗", totalProteinAllTime, 500, "g"),
    makeBadge("pr_1000", "1 KG Protein Club", "Log 1,000g total protein", "Protein", "silver", "💪", totalProteinAllTime, 1000, "g"),
    makeBadge("pr_2000", "Anabolic Engine", "Log 2,000g total protein", "Protein", "gold", "⚡", totalProteinAllTime, 2000, "g"),
    makeBadge("pr_3500", "Hypertrophy Hero", "Log 3,500g total protein", "Protein", "gold", "🏋️", totalProteinAllTime, 3500, "g"),
    makeBadge("pr_5000", "5 KG Protein Titan", "Log 5,000g total protein", "Protein", "platinum", "🛡️", totalProteinAllTime, 5000, "g"),
    makeBadge("pr_10000", "10 KG Legend", "Log 10,000g total protein", "Protein", "mythic", "👑", totalProteinAllTime, 10000, "g"),
    makeBadge("prt_50", "50g Today", "Hit 50g protein in one day", "Protein", "bronze", "🥩", todayProtein, 50, "g"),
    makeBadge("prt_goal", "Protein Target Hit", "Hit 100% of your daily protein target", "Protein", "gold", "🎯", todayProtein, targetProtein, "g"),
    makeBadge("prt_over", "Protein Overachiever", "Hit 120% of your daily protein target", "Protein", "platinum", "🚀", todayProtein, Math.round(targetProtein * 1.2), "g"),

    // ================= 6. HYDRATION (9) =================
    makeBadge("hy_1", "First Sip", "Drink 1 glass of water today", "Hydration", "bronze", "💧", waterGlasses, 1, " gl"),
    makeBadge("hy_2", "Fresh Start", "Drink 2 glasses of water today", "Hydration", "bronze", "🥤", waterGlasses, 2, " gl"),
    makeBadge("hy_4", "Halfway Hydrated", "Drink 4 glasses of water today", "Hydration", "bronze", "🌊", waterGlasses, 4, " gl"),
    makeBadge("hy_6", "Steady Flow", "Drink 6 glasses of water today", "Hydration", "silver", "🧊", waterGlasses, 6, " gl"),
    makeBadge("hy_8", "8-Glass Classic", "Drink 8 glasses of water today", "Hydration", "gold", "💙", waterGlasses, 8, " gl"),
    makeBadge("hy_10", "Aqua Athlete", "Drink 10 glasses of water today", "Hydration", "gold", "🏊", waterGlasses, 10, " gl"),
    makeBadge("hy_12", "Hydro Master", "Drink 12 glasses of water today", "Hydration", "platinum", "🐳", waterGlasses, 12, " gl"),
    makeBadge("hy_half", "50% Daily Water", "Reach half of your daily water goal", "Hydration", "bronze", "🚰", waterGlasses, Math.max(1, Math.ceil(targetGlasses / 2)), " gl"),
    makeBadge("hy_full", "Hydration Hero", "Reach 100% of your daily water goal", "Hydration", "gold", "🏆", waterGlasses, targetGlasses, " gl"),

    // ================= 7. MASTERY (8) =================
    makeBadge("ma_ex3", "Form Explorer", "Complete 3 unique exercises", "Mastery", "bronze", "🧭", uniqueExercises, 3),
    makeBadge("ma_ex5", "Versatile Mover", "Complete 5 unique exercises", "Mastery", "silver", "🤸", uniqueExercises, 5),
    makeBadge("ma_ex10", "All-Rounder", "Complete 10 unique exercises", "Mastery", "gold", "⭐", uniqueExercises, 10),
    makeBadge("ma_ex15", "Movement Polymath", "Complete 15 unique exercises", "Mastery", "platinum", "🎖️", uniqueExercises, 15),
    makeBadge("ma_ex25", "Master of Motion", "Complete 25 unique exercises", "Mastery", "mythic", "🌌", uniqueExercises, 25),
    makeBadge("ma_pf1", "Perfect Balance", "Log both diet & workout on 1 day", "Mastery", "silver", "⚖️", perfectDays, 1, "d"),
    makeBadge("ma_pf5", "5 Perfect Days", "Log both diet & workout on 5 days", "Mastery", "gold", "✨", perfectDays, 5, "d"),
    makeBadge("ma_pf15", "15 Perfect Days", "Log both diet & workout on 15 days", "Mastery", "mythic", "👑", perfectDays, 15, "d"),

    // ================= 8. ACTIVE DAYS & FESTIVALS (8) =================
    makeBadge("ac_1", "Day One", "Be active on 1 calendar day", "Festivals", "bronze", "📆", totalActiveDays, 1, "d"),
    makeBadge("ac_5", "5 Active Days", "Be active on 5 calendar days", "Festivals", "bronze", "🗓️", totalActiveDays, 5, "d"),
    makeBadge("ac_10", "10 Active Days", "Be active on 10 calendar days", "Festivals", "silver", "🌟", totalActiveDays, 10, "d"),
    makeBadge("ac_20", "20 Active Days", "Be active on 20 calendar days", "Festivals", "gold", "🏅", totalActiveDays, 20, "d"),
    makeBadge("ac_30", "Monthly Warrior", "Be active on 30 calendar days", "Festivals", "platinum", "🏆", totalActiveDays, 30, "d"),
    makeBadge("ac_60", "60-Day Devotee", "Be active on 60 calendar days", "Festivals", "mythic", "💎", totalActiveDays, 60, "d"),
    makeBadge("fe_1", "Festival Warrior", "Stay active on an Indian Festival / Holiday", "Festivals", "gold", "🪔", festivalActiveDays, 1, "d"),
    makeBadge("fe_3", "Festive Legend", "Stay active on 3 different Festivals / Holidays", "Festivals", "mythic", "🎊", festivalActiveDays, 3, "d"),
  ];

  return badges;
}