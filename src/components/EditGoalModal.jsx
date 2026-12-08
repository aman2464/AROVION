import { useState, useMemo } from "react";
import { supabase } from "../supabaseClient";
import { X, Check, Target, Loader2, Sparkles } from "lucide-react";

const GOAL_OPTIONS = [
  {
    id: "tall_lean",
    title: "Tall & Lean",
    badge: "📏",
    desc: "Add lean width, fix posture & build core strength",
    calorieAdjust: 250,
    proteinPerKg: 1.7,
  },
  {
    id: "bulking",
    title: "Bulking (Gain Size)",
    badge: "💪",
    desc: "Maximize muscle mass with a +300–500 kcal surplus",
    calorieAdjust: 400,
    proteinPerKg: 1.9,
  },
  {
    id: "cutting",
    title: "Cutting (Lose Fat)",
    badge: "🔥",
    desc: "Burn body fat while preserving lean muscle",
    calorieAdjust: -400,
    proteinPerKg: 2.0,
  },
  {
    id: "muscular",
    title: "Muscular (Hypertrophy)",
    badge: "🏋️",
    desc: "Build a visibly muscular, balanced physique",
    calorieAdjust: 150,
    proteinPerKg: 1.8,
  },
  {
    id: "athletic",
    title: "Athletic",
    badge: "⚡",
    desc: "Explosive strength, speed, agility & stamina",
    calorieAdjust: 100,
    proteinPerKg: 1.6,
  },
  {
    id: "wellness",
    title: "Wellness",
    badge: "🌿",
    desc: "Gentle, sustainable daily energy & mobility",
    calorieAdjust: 0,
    proteinPerKg: 1.2,
  },
  {
    id: "yogasana",
    title: "Yogasana",
    badge: "🧘",
    desc: "Flexibility, balance, spine care & mindful breathing",
    calorieAdjust: 0,
    proteinPerKg: 1.3,
  },
];

function calculateTargets(profile, goalObj) {
  const weight = Number(profile?.weight) || 65;
  const height = Number(profile?.height) || 170;
  const age = Number(profile?.age) || 21;
  const isFemale = (profile?.gender || "").toLowerCase() === "female";

  // Mifflin-St Jeor BMR * light-moderate activity factor
  const bmr = 10 * weight + 6.25 * height - 5 * age + (isFemale ? -161 : 5);
  const maintenance = bmr * 1.45;

  const target_calories = Math.max(
    1300,
    Math.round((maintenance + goalObj.calorieAdjust) / 10) * 10
  );
  const target_protein = Math.max(50, Math.round(weight * goalObj.proteinPerKg));

  return { target_calories, target_protein };
}

export default function EditGoalModal({
  user,
  profile,
  onClose,
  onGoalUpdated,
}) {
  const [selectedGoal, setSelectedGoal] = useState(
    profile?.goal || "wellness"
  );
  const [saving, setSaving] = useState(false);

  const activeGoalObj =
    GOAL_OPTIONS.find((g) => g.id === selectedGoal) || GOAL_OPTIONS[0];

  const previewTargets = useMemo(
    () => calculateTargets(profile, activeGoalObj),
    [profile, activeGoalObj]
  );

  const isUnchanged = selectedGoal === profile?.goal;

  const handleSaveGoal = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const updates = {
        goal: selectedGoal,
        target_calories: previewTargets.target_calories,
        target_protein: previewTargets.target_protein,
      };

      const { error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", user.id);

      if (error) throw error;

      if (onGoalUpdated) onGoalUpdated(updates);
      onClose();
    } catch (err) {
      alert("Could not update goal: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-lg w-full max-h-[88vh] bg-[#0f172a] border border-white/15 rounded-3xl p-6 shadow-2xl text-white flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" /> Edit Health Goal Only
            </span>
            <h3 className="text-xl font-extrabold text-white mt-0.5">
              Choose Your Fitness Goal
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Only your goal can be changed here. Your workouts, calories & protein will recalibrate automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Goal Selection List */}
        <div className="space-y-2.5 overflow-y-auto pr-1 mb-5">
          {GOAL_OPTIONS.map((g) => {
            const isSelected = selectedGoal === g.id;
            const isCurrent = profile?.goal === g.id;

            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGoal(g.id)}
                className={`w-full p-3.5 rounded-2xl border-2 text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                  isSelected
                    ? "border-emerald-400 bg-emerald-500/15 shadow-lg"
                    : "border-white/10 bg-slate-950/70 hover:border-white/30"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl shrink-0">{g.badge}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-extrabold text-white truncate">
                        {g.title}
                      </p>
                      {isCurrent && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 shrink-0">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{g.desc}</p>
                  </div>
                </div>

                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                    isSelected
                      ? "bg-emerald-400 border-emerald-400 text-slate-950"
                      : "border-white/20"
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Recalculated Targets Preview */}
        <div className="rounded-2xl bg-slate-950/90 border border-white/10 p-3.5 mb-5 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            New Daily Targets:
          </span>
          <div className="text-xs font-extrabold flex items-center gap-3">
            <span className="text-amber-300">
              {previewTargets.target_calories} kcal
            </span>
            <span className="text-emerald-400">
              {previewTargets.target_protein}g protein
            </span>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveGoal}
            disabled={saving || isUnchanged}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Check className="w-4 h-4 stroke-[3]" /> Update Goal
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}