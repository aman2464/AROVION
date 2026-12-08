import {
  EXERCISE_LIBRARY,
  ALL_EXERCISES_MAP,
  STANDARD_WARMUP_IDS,
  STANDARD_COOLDOWN_IDS,
} from "../data/workoutLibrary";

const DAY_NAMES = [
  { short: "Mon", full: "Monday" },
  { short: "Tue", full: "Tuesday" },
  { short: "Wed", full: "Wednesday" },
  { short: "Thu", full: "Thursday" },
  { short: "Fri", full: "Friday" },
  { short: "Sat", full: "Saturday" },
  { short: "Sun", full: "Sunday" },
];

const IMPACT_ORDER = { low: 1, medium: 2, high: 3 };

// ============================================================================
// 1. BMI, AGE BAND & SAFETY CALCULATIONS (SECTIONS 1 & 3)
// ============================================================================
function computeBmi(weightKg, heightCm) {
  const hMeters = heightCm / 100;
  return Math.round((weightKg / (hMeters * hMeters)) * 10) / 10;
}

function getBmiClassification(bmi, age, asianCutoffs = false) {
  if (age < 18) {
    return {
      bmi_category: "percentile_needed",
      effective_category: "normal",
    };
  }

  if (asianCutoffs) {
    if (bmi < 18.5) return { bmi_category: "underweight", effective_category: "underweight" };
    if (bmi < 23.0) return { bmi_category: "normal", effective_category: "normal" };
    if (bmi < 27.5) return { bmi_category: "overweight", effective_category: "overweight" };
    return { bmi_category: "obese", effective_category: "obese" };
  }

  if (bmi < 18.5) return { bmi_category: "underweight", effective_category: "underweight" };
  if (bmi < 25.0) return { bmi_category: "normal", effective_category: "normal" };
  if (bmi < 30.0) return { bmi_category: "overweight", effective_category: "overweight" };
  return { bmi_category: "obese", effective_category: "obese" };
}

function getAgeBand(age) {
  if (age <= 19) return "10-19";
  if (age <= 29) return "20-29";
  if (age <= 39) return "30-39";
  if (age <= 49) return "40-49";
  if (age <= 59) return "50-59";
  return "60-69";
}

// ============================================================================
// 2. DIFFICULTY CAP, IMPACT CEILING & EXCLUDED FLAGS (SECTIONS 4 & 5)
// ============================================================================
function computeDifficultyCap(age, effectiveBmiCat, experience = "beginner") {
  const expMap = { beginner: 2, intermediate: 3, advanced: 5 };
  let cap = expMap[experience] || 2;

  if (age >= 10 && age <= 13) cap = Math.min(cap, 2);
  else if (age >= 14 && age <= 19) cap = Math.min(cap, 3);
  else if (age >= 40 && age <= 49) cap = Math.min(cap, 4);
  else if (age >= 50 && age <= 59) cap = Math.min(cap, 3);
  else if (age >= 60 && age <= 69) cap = Math.min(cap, 2);

  if (effectiveBmiCat === "obese") cap = Math.min(cap, 2);

  return cap;
}

function computeMaxImpact(age, effectiveBmiCat) {
  let maxImp = "high";
  const restrict = (next) => {
    if (IMPACT_ORDER[next] < IMPACT_ORDER[maxImp]) maxImp = next;
  };

  if (age >= 10 && age <= 13) restrict("medium");
  if (age >= 20 && age <= 39 && effectiveBmiCat === "overweight") restrict("medium");
  if (age >= 40 && age <= 49) restrict("medium");
  if (age >= 50 && age <= 69) restrict("low");
  if (effectiveBmiCat === "obese") restrict("low");

  return maxImp;
}

function getExcludedFlags(age, effectiveBmiCat) {
  const excluded = new Set();
  if (age < 14 || age >= 50 || effectiveBmiCat === "obese") {
    excluded.add("inversion");
    excluded.add("deep_single_leg");
  }
  if (age < 18 || age >= 50) {
    excluded.add("max_effort");
  }
  if (age < 14 || (age >= 60 && age <= 69)) {
    excluded.add("breath_hold");
  }
  if (age >= 60 && age <= 69) {
    excluded.add("deep_twist");
  }
  return Array.from(excluded);
}

// ============================================================================
// 3. GOAL RESOLUTION (SECTION 6 — PRIORITY TOP TO BOTTOM)
// ============================================================================
function resolveGoal(requestedGoal, age, effectiveBmiCat) {
  const req = (requestedGoal || "wellness").toLowerCase();

  if (req === "cutting") {
    if (age < 18) {
      return {
        requested: req,
        resolved: "athletic",
        goal_changed: true,
        goal_change_reason: "For your age we focus on fitness and strength, not weight loss.",
      };
    }
    if (effectiveBmiCat === "underweight") {
      return {
        requested: req,
        resolved: "tall_lean",
        goal_changed: true,
        goal_change_reason: "Your BMI is low, so building strength is the better target.",
      };
    }
    if (effectiveBmiCat === "normal") {
      return {
        requested: req,
        resolved: "athletic",
        goal_changed: true,
        goal_change_reason: "Your BMI is in the healthy range, so an athletic plan keeps you lean and fit.",
      };
    }
    if (effectiveBmiCat === "obese") {
      return {
        requested: req,
        resolved: "wellness",
        goal_changed: true,
        goal_change_reason: "We start gently for 4 to 6 weeks, then you can move to Cutting.",
      };
    }
    if (age >= 60 && age <= 69) {
      return {
        requested: req,
        resolved: "wellness",
        goal_changed: true,
        goal_change_reason: "A gentle plan protects joints and balance.",
      };
    }
  }

  if (req === "bulking") {
    if (age < 18) {
      return {
        requested: req,
        resolved: "tall_lean",
        goal_changed: true,
        goal_change_reason: "For your age we build strength and posture without forcing weight gain.",
      };
    }
    if (effectiveBmiCat === "overweight" || effectiveBmiCat === "obese") {
      return {
        requested: req,
        resolved: effectiveBmiCat === "obese" ? "wellness" : "muscular",
        goal_changed: true,
        goal_change_reason: "Building muscle works best at your current weight.",
      };
    }
    if (age >= 60 && age <= 69) {
      return {
        requested: req,
        resolved: "wellness",
        goal_changed: true,
        goal_change_reason: "A gentle plan suits you best.",
      };
    }
  }

  if (req === "muscular") {
    if (age < 16) {
      return {
        requested: req,
        resolved: "athletic",
        goal_changed: true,
        goal_change_reason: "A sporty plan suits your age best.",
      };
    }
    if ((age >= 60 && age <= 69) || effectiveBmiCat === "obese") {
      return {
        requested: req,
        resolved: "wellness",
        goal_changed: true,
        goal_change_reason: "We start with a gentler plan and build up.",
      };
    }
  }

  if (req === "athletic") {
    if ((age >= 60 && age <= 69) || effectiveBmiCat === "obese") {
      return {
        requested: req,
        resolved: "wellness",
        goal_changed: true,
        goal_change_reason: "We start with a gentler plan and build up.",
      };
    }
  }

  if (req === "tall_lean") {
    if (effectiveBmiCat === "overweight") {
      return {
        requested: req,
        resolved: "athletic",
        goal_changed: true,
        goal_change_reason: "An athletic plan fits your build better.",
      };
    }
    if (effectiveBmiCat === "obese") {
      return {
        requested: req,
        resolved: "wellness",
        goal_changed: true,
        goal_change_reason: "We start with a gentler plan and build up.",
      };
    }
  }

  return {
    requested: req,
    resolved: req,
    goal_changed: false,
    goal_change_reason: null,
  };
}

// ============================================================================
// 4. NUTRITION TARGETS (SECTION 3.4 — ADULTS 18+ ONLY)
// ============================================================================
function computeNutrition(age, sex, heightCm, weightKg, activityLevel, resolvedGoal) {
  if (age < 18) return null;

  const isFemale = sex === "female";
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (isFemale ? -161 : 5);
  const actFactors = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    very_active: 1.725,
  };
  const tdee = bmr * (actFactors[activityLevel] || 1.375);

  let rawCals = tdee;
  if (resolvedGoal === "bulking") {
    rawCals = tdee + 300;
  } else if (resolvedGoal === "cutting") {
    const cutAmount = Math.min(500, tdee * 0.15);
    rawCals = tdee - cutAmount;
  }

  const floor = isFemale ? 1200 : 1500;
  const calories_kcal = Math.round(Math.max(floor, rawCals) / 50) * 50;

  let pLow = 1.4;
  let pHigh = 1.8;
  if (["bulking", "muscular", "tall_lean", "cutting"].includes(resolvedGoal)) {
    pLow = 1.6;
    pHigh = 2.0;
  } else if (resolvedGoal === "wellness" || resolvedGoal === "yogasana" || age >= 60) {
    pLow = 1.2;
    pHigh = 1.6;
  }

  return {
    calories_kcal,
    protein_g_range: [Math.round(weightKg * pLow), Math.round(weightKg * pHigh)],
    tip: "Eat protein at every meal and drink water through the day.",
  };
}

// ============================================================================
// 5. WEEKLY TEMPLATES & SLOT RECIPES (SECTION 10)
// ============================================================================
const WEEKLY_TEMPLATES = {
  tall_lean: ["push", "pull_posture", "legs_glutes", "active_recovery", "upper_mix", "lower_core", "rest"],
  bulking: ["push", "pull_posture", "legs_glutes", "rest", "upper_mix", "lower_core", "rest"],
  cutting: ["circuit", "hiit", "push", "active_recovery", "lower_core", "metabolic", "rest"],
  muscular: ["chest_triceps", "back_biceps", "legs_glutes", "shoulders_abs", "arms_core", "full_body", "rest"],
  athletic: ["lower_power", "upper_strength", "speed_agility", "active_recovery", "core_stability", "conditioning", "rest"],
  wellness: ["wellness_basics", "mobility", "light_strength", "stretch_breath", "low_impact_cardio", "balance_core", "rest"],
  yogasana: [
    "yoga_foundation",
    "yoga_hips_legs",
    "yoga_strength",
    "yoga_spine",
    "yoga_balance",
    "yoga_flex",
    "yoga_restorative",
  ],
};

const SESSION_META = {
  push: { title: "Upper Push & Core", focus: "Chest, shoulders, triceps & core stability" },
  pull_posture: { title: "Upper Back & Posture", focus: "Postural back strength, rear delts & biceps" },
  legs_glutes: { title: "Legs & Glutes Strength", focus: "Quads, hamstrings, glutes & calf power" },
  upper_mix: { title: "Balanced Upper Body", focus: "Horizontal push, vertical push, upper back & core" },
  lower_core: { title: "Lower Body & Core", focus: "Squats, lunges, bridges & deep core control" },
  chest_triceps: { title: "Chest & Triceps", focus: "Pressing strength & triceps lockout tension" },
  back_biceps: { title: "Upper Back & Biceps", focus: "Posterior chain thickness, lats & arm flexion" },
  shoulders_abs: { title: "Shoulders & Core", focus: "Deltoid pressing & anti-rotation core stability" },
  arms_core: { title: "Arms & Core Finisher", focus: "Triceps push variations, biceps & abdominal control" },
  full_body: { title: "Full-Body Circuit", focus: "Head-to-toe strength & muscular endurance" },
  circuit: { title: "Metabolic Full-Body Circuit", focus: "4 continuous rounds with crisp 45s transitions" },
  hiit: { title: "Bodyweight Conditioning (HIIT)", focus: "40s work / 20s rest intervals for stamina" },
  metabolic: { title: "Metabolic Finisher", focus: "5-round full-body conditioning flow" },
  lower_power: { title: "Lower-Body Power & Legs", focus: "Explosive & controlled lower-body strength" },
  upper_strength: { title: "Upper-Body Athletic Strength", focus: "Push, pull & core stability" },
  speed_agility: { title: "Speed, Agility & Footwork", focus: "Lateral movement, quick feet & balance" },
  core_stability: { title: "Core Stability & Balance", focus: "Anti-rotation core & single-leg control" },
  conditioning: { title: "Athletic Stamina Conditioning", focus: "5 rounds of high-output bodyweight cardio" },
  active_recovery: { title: "Active Recovery & Mobility", focus: "Light pacing & full-body joint restoration" },
  mobility: { title: "Joint Mobility & Flexibility", focus: "Spine, hips, shoulders & lower-body release" },
  stretch_breath: { title: "Gentle Stretch & Breathwork", focus: "15 min full-body stretching + 5 min slow breathing" },
  low_impact_cardio: { title: "Low-Impact Cardio Flow", focus: "Joint-friendly aerobic conditioning" },
  balance_core: { title: "Balance & Gentle Core", focus: "Single-leg stability, spine care & core control" },
  wellness_basics: { title: "Foundational Full-Body", focus: "Controlled bodyweight movement patterns" },
  light_strength: { title: "Light Strength & Posture", focus: "Upper back, push & lower-body endurance" },
  rest: { title: "Rest & Recovery Day", focus: "Full muscular & nervous system recovery (optional light walk)" },
  yoga_foundation: { title: "Yogasana: Foundation & Sun Flow", focus: "Grounding alignment, breath & Surya Namaskar" },
  yoga_hips_legs: { title: "Yogasana: Hips & Lower Body", focus: "Hip opening, lunge strength & pelvic release" },
  yoga_strength: { title: "Yogasana: Standing Strength", focus: "Warrior poses, plank & core endurance" },
  yoga_spine: { title: "Yogasana: Spine Care & Backbends", focus: "Spinal mobility, cobra, locust & bridge" },
  yoga_balance: { title: "Yogasana: Balance & Pranayama", focus: "Single-leg focus & alternate-nostril breathing" },
  yoga_flex: { title: "Yogasana: Deep Flexibility", focus: "Forward folds, hamstrings & downward dog" },
  yoga_restorative: { title: "Yogasana: Restorative & Meditation", focus: "Legs-up-the-wall, humming breath & Shavasana" },
};

const YOGA_SESSIONS = {
  yoga_foundation: ["tadasana", "urdhva_hastasana", "surya_namaskar", "balasana", "shavasana"],
  yoga_hips_legs: ["malasana", "anjaneyasana", "baddha_konasana", "supta_baddha_konasana", "shavasana"],
  yoga_strength: ["utkatasana", "virabhadrasana_1", "virabhadrasana_2", "phalakasana", "bhujangasana", "navasana", "shavasana"],
  yoga_spine: ["marjaryasana_bitilasana", "bhujangasana", "shalabhasana", "ardha_matsyendrasana", "setu_bandhasana", "apanasana", "shavasana"],
  yoga_balance: ["vrikshasana", "garudasana", "virabhadrasana_3", "natarajasana", "anulom_vilom"],
  yoga_flex: ["uttanasana", "paschimottanasana", "janu_sirsasana", "upavistha_konasana", "adho_mukha_svanasana", "shavasana"],
  yoga_restorative: ["balasana", "viparita_karani", "sukhasana", "bhramari", "kapalbhati", "meditation", "shavasana"],
};

const FIXED_SESSION_IDS = {
  active_recovery: ["march_in_place", "cat_cow", "hip_circle", "chest_stretch", "hamstring_stretch", "slow_breathing"],
  mobility: ["cat_cow", "hip_circle", "chest_stretch", "hamstring_stretch", "quad_stretch", "calf_stretch"],
  stretch_breath: ["cat_cow", "hamstring_stretch", "quad_stretch", "chest_stretch", "calf_stretch", "slow_breathing"],
  low_impact_cardio: ["march_in_place", "step_jack", "shadow_boxing", "slow_breathing"],
  balance_core: ["single_leg_stand", "dead_bug", "side_lying_leg_raise", "cat_cow"],
  wellness_basics: ["bodyweight_squat", "wall_pushup", "glute_bridge", "bird_dog"],
  light_strength: ["bodyweight_squat", "wall_pushup", "prone_ytw", "calf_raise", "knee_plank"],
};

// Slot definitions for dynamic sessions
const SESSION_SLOTS = {
  push: [
    { group: "PUSH_H", preferStart: "pushup" },
    { group: "PUSH_H" },
    { group: "PUSH_V" },
    { group: "ARMS_OR_TRICEPS" },
    { group: "CORE" },
  ],
  pull_posture: [
    { group: "PULL" },
    { group: "PULL" },
    { group: "PULL" },
    { group: "PULL" },
    { group: "ARMS" },
  ],
  legs_glutes: [
    { group: "LEGS", sub: "squat" },
    { group: "LEGS", sub: "squat" },
    { group: "LEGS", sub: "hinge" },
    { group: "LEGS", sub: "lunge" },
    { group: "LEGS", sub: "calf_or_wall" },
  ],
  upper_mix: [
    { group: "PUSH_H", preferStart: "pushup" },
    { group: "PUSH_H" },
    { group: "PUSH_V" },
    { group: "PULL" },
    { group: "CORE" },
  ],
  lower_core: [
    { group: "LEGS", sub: "squat" },
    { group: "LEGS", sub: "hinge" },
    { group: "LEGS", sub: "lunge" },
    { group: "CORE" },
    { group: "CORE" },
  ],
  chest_triceps: [
    { group: "PUSH_H", preferStart: "pushup" },
    { group: "PUSH_H" },
    { group: "PUSH_H" },
    { group: "PUSH_H" },
    { group: "TRICEPS" },
  ],
  back_biceps: [
    { group: "PULL" },
    { group: "PULL" },
    { group: "PULL" },
    { group: "ARMS" },
    { group: "ARMS" },
  ],
  shoulders_abs: [
    { group: "PUSH_V" },
    { group: "PUSH_V" },
    { group: "PUSH_V" },
    { group: "CORE" },
    { group: "CORE" },
  ],
  arms_core: [
    { group: "TRICEPS" },
    { group: "TRICEPS" },
    { group: "ARMS" },
    { group: "ARMS" },
    { group: "CORE" },
  ],
  full_body: [
    { group: "LEGS", sub: "squat" },
    { group: "PUSH_H", preferStart: "pushup" },
    { group: "PULL" },
    { group: "LEGS", sub: "lunge" },
    { group: "CORE" },
  ],
  circuit: [
    { group: "LEGS", sub: "squat" },
    { group: "PUSH_H", preferStart: "pushup" },
    { group: "PULL" },
    { group: "LEGS", sub: "lunge" },
    { group: "CORE" },
  ],
  hiit: [
    { group: "CARDIO" },
    { group: "CARDIO" },
    { group: "CARDIO" },
    { group: "CARDIO" },
    { group: "CARDIO" },
  ],
  metabolic: [
    { group: "CARDIO", preferIds: ["burpee", "no_jump_burpee"] },
    { group: "LEGS", sub: "squat" },
    { group: "PUSH_H", preferStart: "pushup" },
    { group: "CORE", preferIds: ["mountain_climber", "slow_knee_drive"] },
    { group: "CARDIO" },
  ],
  lower_power: [
    { group: "LEGS", sub: "power" },
    { group: "LEGS", sub: "squat" },
    { group: "LEGS", sub: "hinge" },
    { group: "LEGS", sub: "lunge" },
    { group: "LEGS", sub: "calf_or_wall" },
  ],
  upper_strength: [
    { group: "PUSH_H", preferStart: "pushup" },
    { group: "PUSH_H" },
    { group: "PUSH_V" },
    { group: "PULL" },
    { group: "CORE" },
  ],
  speed_agility: [
    { group: "CARDIO" },
    { group: "CARDIO", preferIds: ["lateral_shuffle", "step_jack"] },
    { group: "LEGS", preferIds: ["skater_jump", "skater_step"] },
    { group: "CARDIO", preferIds: ["fast_feet", "march_in_place"] },
    { group: "CORE" },
  ],
  core_stability: [
    { group: "CORE" },
    { group: "CORE" },
    { group: "CORE" },
    { group: "CORE" },
    { group: "MOBILITY", preferIds: ["single_leg_balance_reach", "single_leg_stand"] },
  ],
  conditioning: [
    { group: "CARDIO" },
    { group: "CARDIO" },
    { group: "CARDIO" },
    { group: "CARDIO" },
  ],
};

// ============================================================================
// 6. EXERCISE SELECTION & FILTERING HELPERS
// ============================================================================
function isExerciseAllowed(ex, diffCap, maxImpact, excludedFlags) {
  if (!ex) return false;
  if (ex.diff > diffCap) return false;
  if (IMPACT_ORDER[ex.impact] > IMPACT_ORDER[maxImpact]) return false;
  if (ex.flags.some((f) => excludedFlags.includes(f))) return false;
  return true;
}

function getPoolForSlot(slot, diffCap, maxImpact, excludedFlags) {
  let candidates;

  if (slot.preferIds) {
    candidates = slot.preferIds.map((id) => ALL_EXERCISES_MAP[id]).filter(Boolean);
  } else if (slot.group === "TRICEPS") {
    candidates = ["close_pushup", "diamond_pushup", "pseudo_planche_pushup", "pushup", "knee_pushup", "wall_pushup"]
      .map((id) => ALL_EXERCISES_MAP[id])
      .filter(Boolean);
  } else if (slot.group === "ARMS_OR_TRICEPS") {
    candidates = EXERCISE_LIBRARY.filter(
      (e) =>
        e.group === "ARMS" ||
        ["close_pushup", "diamond_pushup", "pseudo_planche_pushup"].includes(e.id)
    );
  } else if (slot.group === "LEGS" && slot.sub) {
    const subMap = {
      squat: ["bodyweight_squat", "tempo_squat", "squat_pulse", "cossack_squat", "assisted_pistol", "shrimp_squat"],
      hinge: ["glute_bridge", "single_leg_glute_bridge", "single_leg_rdl"],
      lunge: ["reverse_lunge", "split_squat", "cossack_squat", "skater_step"],
      calf_or_wall: ["wall_sit", "calf_raise", "single_leg_calf_raise"],
      power: ["jump_squat", "broad_jump", "skater_jump", "tempo_squat", "bodyweight_squat"],
    };
    const ids = subMap[slot.sub] || [];
    candidates = ids.map((id) => ALL_EXERCISES_MAP[id]).filter(Boolean);
  } else {
    candidates = EXERCISE_LIBRARY.filter((e) => e.group === slot.group);
  }

  let valid = candidates.filter((e) =>
    isExerciseAllowed(e, diffCap, maxImpact, excludedFlags)
  );

  // Fallback to easiest valid exercises in the broader group if empty
  if (valid.length === 0) {
    const fallbackGroup =
      slot.group === "TRICEPS" || slot.group === "ARMS_OR_TRICEPS"
        ? "PUSH_H"
        : slot.group;
    valid = EXERCISE_LIBRARY.filter(
      (e) =>
        e.group === fallbackGroup &&
        isExerciseAllowed(e, diffCap, maxImpact, excludedFlags)
    );
  }

  return valid;
}

function getAgeVolumeRules(ageBand, isChild) {
  switch (ageBand) {
    case "10-19":
      return {
        minSets: 2,
        maxSets: 2,
        repRange: "8-12",
        restSec: 75,
        trainingDays: isChild ? 3 : 4,
        maxExPerDay: 5,
        setsLabel: "2",
      };
    case "20-29":
      return {
        minSets: 3,
        maxSets: 4,
        repRange: "8-15",
        restSec: 60,
        trainingDays: 6,
        maxExPerDay: 7,
        setsLabel: "3 to 4",
      };
    case "30-39":
      return {
        minSets: 3,
        maxSets: 3,
        repRange: "8-15",
        restSec: 65,
        trainingDays: 5,
        maxExPerDay: 6,
        setsLabel: "3",
      };
    case "40-49":
      return {
        minSets: 2,
        maxSets: 3,
        repRange: "10-15",
        restSec: 80,
        trainingDays: 5,
        maxExPerDay: 6,
        setsLabel: "2 to 3",
      };
    case "50-59":
      return {
        minSets: 2,
        maxSets: 3,
        repRange: "10-15",
        restSec: 80,
        trainingDays: 4,
        maxExPerDay: 5,
        setsLabel: "2 to 3",
      };
    case "60-69":
    default:
      return {
        minSets: 2,
        maxSets: 2,
        repRange: "8-12",
        restSec: 90,
        trainingDays: 4,
        maxExPerDay: 5,
        setsLabel: "2",
      };
  }
}

// ============================================================================
// 7. MAIN EXPORTED PLAN GENERATOR
// ============================================================================
export function generatePersonalizedWorkoutPlan(profileInput = {}) {
  const age = Number(profileInput.age) || 21;
  const sexRaw = (profileInput.sex || profileInput.gender || "male").toLowerCase();
  const sex = sexRaw === "female" ? "female" : "male";
  const height_cm = Number(profileInput.height_cm || profileInput.height) || 170;
  const weight_kg = Number(profileInput.weight_kg || profileInput.weight) || 65;
  const requestedGoal = (profileInput.goal || "wellness").toLowerCase();
  const experience = (profileInput.experience || "beginner").toLowerCase();
  const activity_level = (profileInput.activity_level || "light").toLowerCase();
  const session_minutes = Math.min(60, Math.max(20, Number(profileInput.session_minutes) || 40));
  const conditions = Array.isArray(profileInput.conditions) ? profileInput.conditions : [];
  const pregnant_or_postpartum = Boolean(profileInput.pregnant_or_postpartum);
  const asian_cutoffs = Boolean(profileInput.asian_cutoffs);

  // Section 1 Safety Stops
  if (age < 10 || age > 69) {
    return {
      status: "error",
      reason: "age_out_of_range",
      message: "AROVION workout plans support ages 10 to 69.",
    };
  }

  const bmi = computeBmi(weight_kg, height_cm);

  if (pregnant_or_postpartum || conditions.length > 0 || bmi < 16) {
    return {
      status: "error",
      reason: "medical_review_needed",
      message:
        "Please talk to a doctor before starting an exercise plan. Once cleared, come back and we will build one for you.",
    };
  }

  const isTeen = age < 18;
  const isChild = age >= 10 && age <= 13;
  const { bmi_category, effective_category } = getBmiClassification(bmi, age, asian_cutoffs);
  const age_band = getAgeBand(age);

  const warnings = [];
  if (isTeen) {
    warnings.push(
      "For teens, BMI is read on a BMI-for-age growth chart. Ask a doctor or school nurse."
    );
  }
  if (age >= 60 || effective_category === "obese") {
    warnings.push("Check with a doctor before starting.");
  }

  const difficulty_cap = computeDifficultyCap(age, effective_category, experience);
  const max_impact = computeMaxImpact(age, effective_category);
  const excluded_flags = getExcludedFlags(age, effective_category);
  const goalObj = resolveGoal(requestedGoal, age, effective_category);
  const resolvedGoal = goalObj.resolved;

  const volumeRules = getAgeVolumeRules(age_band, isChild);
  const nutrition = computeNutrition(
    age,
    sex,
    height_cm,
    weight_kg,
    activity_level,
    resolvedGoal
  );

  // Determine target exercises per day based on session_minutes & age cap (Section 7.3)
  let targetExCount = 5;
  if (session_minutes <= 30) targetExCount = 4;
  else if (session_minutes <= 45) targetExCount = 5;
  else targetExCount = 6;
  targetExCount = Math.min(targetExCount, volumeRules.maxExPerDay);

  // Build 7-day template list
  let dayTypes = [...(WEEKLY_TEMPLATES[resolvedGoal] || WEEKLY_TEMPLATES.wellness)];

  // Section 6 special rule: wellness resolved from age 60-69 or obese -> Day 5 & Day 7 become gentle Yogasana
  if (
    resolvedGoal === "wellness" &&
    goalObj.goal_changed &&
    (age >= 60 || effective_category === "obese")
  ) {
    dayTypes[4] = "yoga_foundation";
    dayTypes[6] = "yoga_restorative";
  }

  // Enforce max training days ceiling for the user's age band (Section 7.1)
  if (resolvedGoal !== "yogasana") {
    let activeCount = 0;
    dayTypes = dayTypes.map((dt) => {
      if (dt === "rest") return "rest";
      activeCount += 1;
      if (activeCount > volumeRules.trainingDays) {
        return activeCount === volumeRules.trainingDays + 1 ? "mobility" : "rest";
      }
      return dt;
    });
  }

  // Standard Warm-Up & Cool-Down filtered by impact/age
  const warmup = STANDARD_WARMUP_IDS.map((id) => ALL_EXERCISES_MAP[id])
    .filter(Boolean)
    .map((ex) => {
      const safeEx =
        ex.id === "jumping_jack" && max_impact === "low"
          ? ALL_EXERCISES_MAP.march_in_place
          : ex;
      return {
        id: safeEx.id,
        name: safeEx.name,
        duration_sec: safeEx.id === "march_in_place" ? 60 : 45,
      };
    });

  const cooldown = STANDARD_COOLDOWN_IDS.map((id) => ALL_EXERCISES_MAP[id])
    .filter(Boolean)
    .map((ex) => ({
      id: ex.id,
      name: ex.name,
      duration_sec: 30,
    }));

  // Assemble each of the 7 days
  const week = dayTypes.map((sessionType, idx) => {
    const dayNum = idx + 1;
    const dayMeta = DAY_NAMES[idx];
    const meta = SESSION_META[sessionType] || {
      title: "Full-Body Bodyweight Session",
      focus: "Controlled strength & mobility",
    };

    if (sessionType === "rest") {
      return {
        day: dayNum,
        dayShort: dayMeta.short,
        dayName: dayMeta.full,
        session_type: "rest",
        title: meta.title,
        focus: meta.focus,
        is_rest: true,
        duration_minutes: 0,
        warmup: [],
        main: [],
        cooldown: [],
        exercises: [],
        totalBurn: 0,
      };
    }

    // Yogasana Day (Section 9 & 10.3)
    if (sessionType.startsWith("yoga_")) {
      const rawPoseIds = YOGA_SESSIONS[sessionType] || YOGA_SESSIONS.yoga_foundation;
      const filteredPoses = rawPoseIds
        .map((pid) => ALL_EXERCISES_MAP[pid])
        .filter((pose) => {
          if (!pose) return false;
          if (age < pose.minAge) return false;
          if (age >= 60 && pose.avoid60 === "skip") return false;
          if (pose.flags.some((f) => excluded_flags.includes(f))) return false;
          return true;
        });

      const yogaItems = filteredPoses.map((pose) => {
        const seniorNote =
          age >= 60 && pose.avoid60 && pose.avoid60 !== "no"
            ? `Modification: ${pose.avoid60}.`
            : null;
        const holdSec = pose.defaultDurationSec || 30;
        return {
          id: pose.id,
          pose_id: pose.id,
          exercise_id: pose.id,
          name: pose.name,
          muscle: "Yogasana",
          group: "YOGA",
          sets: 1,
          reps: null,
          hold_sec: holdSec,
          duration_sec: holdSec,
          rest_sec: 15,
          tempo: "Slow nasal breath",
          easier: null,
          harder: null,
          animType: pose.animType,
          steps: seniorNote ? [seniorNote, ...pose.steps] : pose.steps,
          cue: seniorNote || pose.cue,
          youtubeQuery: pose.youtubeQuery,
          estCalories: Math.max(8, Math.round((holdSec / 30) * 8)),
          repsDisplay: `${holdSec} sec hold`,
          restSeconds: 15,
        };
      });

      const totalBurn = yogaItems.reduce((s, item) => s + item.estCalories, 0);

      return {
        day: dayNum,
        dayShort: dayMeta.short,
        dayName: dayMeta.full,
        session_type: sessionType,
        title: meta.title,
        focus: meta.focus,
        is_rest: false,
        duration_minutes: Math.min(40, Math.max(25, session_minutes)),
        warmup: warmup.slice(0, 3),
        main: yogaItems,
        cooldown: [{ id: "shavasana", name: "Shavasana", duration_sec: 180 }],
        exercises: yogaItems,
        totalBurn,
      };
    }

    // Fixed Gentle / Mobility Days
    let chosenExercises = [];
    if (FIXED_SESSION_IDS[sessionType]) {
      chosenExercises = FIXED_SESSION_IDS[sessionType]
        .map((id) => ALL_EXERCISES_MAP[id])
        .filter((e) => isExerciseAllowed(e, difficulty_cap, max_impact, excluded_flags))
        .slice(0, targetExCount);
    } else {
      // Dynamic Slot-Based Strength / Conditioning Day
      const baseSlots = [...(SESSION_SLOTS[sessionType] || SESSION_SLOTS.full_body)];

      // Goal flavor: tall_lean adds posture work (wall_angel / reverse_snow_angel) on upper days
      if (
        resolvedGoal === "tall_lean" &&
        ["push", "upper_mix", "upper_strength"].includes(sessionType)
      ) {
        baseSlots.splice(2, 0, {
          group: "PULL",
          preferIds: ["wall_angel", "reverse_snow_angel"],
        });
      }

      // Goal flavor: athletic puts power moves first if impact allows
      if (resolvedGoal === "athletic" && max_impact === "high") {
        baseSlots.sort((a, b) => (a.sub === "power" ? -1 : b.sub === "power" ? 1 : 0));
      }

      const activeSlots = baseSlots.slice(0, targetExCount);
      const usedIds = new Set();

      activeSlots.forEach((slot, slotIdx) => {
        const pool = getPoolForSlot(slot, difficulty_cap, max_impact, excluded_flags);
        const unused = pool.filter((e) => !usedIds.has(e.id));
        const candidates = unused.length > 0 ? unused : pool;

        if (candidates.length === 0) return;

        // Sex-specific push-up start (Section 7.2)
        if (slot.preferStart && slotIdx === 0) {
          if (sex === "female" && experience === "beginner") {
            const kneePu = candidates.find((e) => e.id === "knee_pushup");
            if (kneePu) {
              usedIds.add(kneePu.id);
              chosenExercises.push(kneePu);
              return;
            }
          }
          const preferred = candidates.find((e) => e.id === slot.preferStart);
          if (preferred) {
            usedIds.add(preferred.id);
            chosenExercises.push(preferred);
            return;
          }
        }

        // Prefer hardest valid exercise early in session, easier toward the end (Section 10)
        const sorted = [...candidates].sort((a, b) =>
          slotIdx < Math.ceil(activeSlots.length / 2) ? b.diff - a.diff : a.diff - b.diff
        );
        const picked = sorted[0];
        usedIds.add(picked.id);
        chosenExercises.push(picked);
      });
    }

    // Format each exercise with Sex, Age, BMI & Goal Volume Rules
    const mainItems = chosenExercises.map((ex) => {
      // Base sets: beginners start at low end of range (Section 4)
      let sets = experience === "beginner" ? volumeRules.minSets : volumeRules.maxSets;

      // Section 7.2 Sex Adjustments (adults 20+, within age band ceiling)
      if (age >= 20) {
        if (sex === "male" && ["PUSH_H", "PUSH_V", "PULL"].includes(ex.group)) {
          sets = Math.min(volumeRules.maxSets, sets + 1);
        }
        if (sex === "female" && ex.group === "LEGS") {
          sets = Math.min(volumeRules.maxSets, sets + 1);
        }
      }

      // Teens 14-19: at most 2 sets of any high-impact move (Section 5)
      if (age >= 14 && age <= 19 && ex.impact === "high") {
        sets = Math.min(2, sets);
      }

      // Rep range shift by sex (Section 7.2) & age band
      let reps = volumeRules.repRange;
      if (!ex.isTimed) {
        if (sex === "female" && ex.group === "LEGS") {
          reps = "12-20";
        } else if (age >= 20 && age <= 39) {
          reps = "8-15";
        }
      }

      const duration_sec = ex.isTimed ? ex.defaultDurationSec || 30 : null;
      const rest_sec =
        resolvedGoal === "cutting"
          ? 45
          : sessionType === "hiit"
          ? 20
          : volumeRules.restSec;

      let tempo = "2-0-1";
      if (age >= 50 && age <= 59) tempo = "3-0-1 (3s lowering)";
      else if (resolvedGoal === "bulking") tempo = "4-1-1 (4s down, 1s pause)";
      else if (resolvedGoal === "muscular") tempo = "3-0-1 (3s lowering)";

      const estCalories = Math.round(sets * (ex.kcalPerSet || 12));

      return {
        id: ex.id,
        exercise_id: ex.id,
        name: ex.name,
        muscle: ex.muscle,
        group: ex.group,
        sets,
        reps: ex.isTimed ? null : reps,
        duration_sec,
        rest_sec,
        tempo,
        easier: ex.easier,
        harder: ex.harder,
        cue: ex.cue,
        steps: ex.steps,
        animType: ex.animType,
        youtubeQuery: ex.youtubeQuery,
        estCalories,
        repsDisplay: ex.isTimed ? `${duration_sec} sec hold` : `${reps} reps`,
        restSeconds: rest_sec,
      };
    });

    const totalBurn = mainItems.reduce((sum, item) => sum + item.estCalories, 0);

    return {
      day: dayNum,
      dayShort: dayMeta.short,
      dayName: dayMeta.full,
      session_type: sessionType,
      title: meta.title,
      focus:
        resolvedGoal === "cutting" && !isTeen
          ? `${meta.focus} • Add 20 min light daily walking`
          : meta.focus,
      is_rest: false,
      duration_minutes: session_minutes,
      warmup,
      main: mainItems,
      cooldown,
      exercises: mainItems,
      totalBurn,
    };
  });

  const safety_notes = [
    "Stop if you feel sharp pain, dizziness or chest discomfort.",
    "Equipment needed: your body, a yoga mat and a wall only.",
    "This is general fitness guidance, not medical advice.",
  ];

  return {
    status: "ok",
    profile: {
      age,
      age_band,
      sex,
      height_cm,
      weight_kg,
      bmi,
      bmi_category,
      effective_bmi_category: effective_category,
      experience,
      difficulty_cap,
    },
    goal: goalObj,
    warnings,
    rules_applied: {
      max_impact,
      excluded_flags,
      sets_range: volumeRules.setsLabel,
      rep_range:
        sex === "female"
          ? "12 to 20 (legs/glutes), 8 to 15 (upper/core)"
          : volumeRules.repRange,
      rest_seconds: resolvedGoal === "cutting" ? 45 : volumeRules.restSec,
    },
    nutrition,
    week,
    progression: [
      { week: 1, instruction: "Learn the moves. Start at the low end of reps." },
      { week: 2, instruction: "Add 1 to 2 reps per set." },
      {
        week: 3,
        instruction:
          "Add 1 set (if the age band allows) or use the next harder variation. Slow the lowering to 3 to 4 seconds.",
      },
      {
        week: 4,
        instruction:
          "Deload: cut sets by one-third and rest more. Then re-run the plan with updated weight and level.",
      },
    ],
    safety_notes,
  };
}