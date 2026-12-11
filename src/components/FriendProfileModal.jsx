import { useEffect, useState, useMemo, useRef } from "react";
import { supabase } from "../supabaseClient";
import { PET_CATALOG } from "../data/petCatalog";
import { fetchTodayWaterCount, getLocalTodayIso } from "../utils/waterSync";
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
  Legend,
} from "recharts";
import {
  X,
  MessageCircle,
  UserMinus,
  UserPlus,
  Ban,
  Eye,
  EyeOff,
  Flame,
  Award,
  Dumbbell,
  Sparkles,
  Droplets,
  Lock,
  Globe,
  ZoomIn,
  HeartPulse,
  Loader2,
  Users,
  BookOpen,
  TrendingUp,
  PawPrint,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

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

function computeBadges({
  totalWorkouts,
  activeDays,
  todayProtein,
  targetProtein,
  healthScore,
}) {
  const badges = [];
  if (totalWorkouts >= 1) {
    badges.push({
      id: "first_sweat",
      label: "Active Mover",
      color: "text-emerald-300 bg-emerald-500/15 border-emerald-400/30",
    });
  }
  if (totalWorkouts >= 10) {
    badges.push({
      id: "iron_week",
      label: "10+ Weekly Sets",
      color: "text-amber-300 bg-amber-500/15 border-amber-400/30",
    });
  }
  if (activeDays >= 4) {
    badges.push({
      id: "consistent",
      label: "Consistency Streak",
      color: "text-sky-300 bg-sky-500/15 border-sky-400/30",
    });
  }
  if (todayProtein >= Math.max(40, targetProtein * 0.75)) {
    badges.push({
      id: "protein_pro",
      label: "Protein Pro",
      color: "text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-400/30",
    });
  }
  if (healthScore >= 80) {
    badges.push({
      id: "mythic",
      label: "Mythic Health",
      color: "text-yellow-300 bg-yellow-500/15 border-yellow-400/40",
    });
  }
  if (badges.length === 0) {
    badges.push({
      id: "starter",
      label: "Wellness Starter",
      color: "text-slate-300 bg-white/10 border-white/15",
    });
  }
  return badges;
}

function resolvePetInfo(targetId, profileRow) {
  let rawId = profileRow?.pet_id || "";
  let rawName = profileRow?.pet_name || "";

  if (!rawId && targetId) {
    try {
      rawId = localStorage.getItem(`arovion_pet_id_${targetId}`) || "";
    } catch {
      // Ignore storage error
    }
  }

  if (!rawName && targetId) {
    try {
      rawName = localStorage.getItem(`arovion_pet_name_${targetId}`) || "";
    } catch {
      // Ignore storage error
    }
  }

  const meta =
    PET_CATALOG.find((p) => p.id === (rawId || "shiba")) || PET_CATALOG[0];
  const cleanName = (rawName || "").trim().slice(0, 18) || meta.name;

  return { species: meta.name, name: cleanName };
}

function FriendProfileModalBody({
  onClose,
  currentUser,
  friendProfile,
  connection,
  onOpenChat,
  onSendRequest,
  onUnfriend,
  onBlock,
  onToggleMuteOverview,
  onSelectAnotherProfile,
}) {
  const [loadingData, setLoadingData] = useState(true);
  const [overviewExpanded, setOverviewExpanded] = useState(true);
  const [chartTab, setChartTab] = useState("calories");
  const [showFriendsList, setShowFriendsList] = useState(false);
  const [friendsList, setFriendsList] = useState([]);
  const [zoomPhoto, setZoomPhoto] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [remoteProfile, setRemoteProfile] = useState(null);

  const [foodLogs, setFoodLogs] = useState([]);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [waterGlasses, setWaterGlasses] = useState(0);

  const initialProfileRef = useRef(friendProfile);
  const uid = currentUser?.id;
  const targetId = friendProfile?.id;
  const isOwnProfile = Boolean(uid && targetId && uid === targetId);
  const isAcceptedFriend = connection?.status === "accepted";
  const isPendingRequest = connection?.status === "pending";

  const activeProfile = remoteProfile || friendProfile;
  const isPublicProfile = activeProfile?.is_public !== false;

  const isUserSide = connection?.user_id === uid;
  const myOverviewHiddenFromThem = isUserSide
    ? Boolean(connection?.hide_overview_from_friend)
    : Boolean(connection?.hide_overview_from_user);

  const theirOverviewHiddenFromMe = isOwnProfile
    ? false
    : isUserSide
    ? Boolean(connection?.hide_overview_from_user)
    : Boolean(connection?.hide_overview_from_friend);

  const canViewFullProfile = isOwnProfile || isPublicProfile || isAcceptedFriend;
  const canViewHealthOverview = canViewFullProfile && !theirOverviewHiddenFromMe;

  useEffect(() => {
    if (!targetId) return;
    let active = true;

    const loadProfileDetails = async () => {
      setLoadingData(true);
      try {
        const [{ data: freshProf }, { data: fConns }] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", targetId).maybeSingle(),
          supabase
            .from("friend_connections")
            .select("user_id, friend_id")
            .eq("status", "accepted")
            .or(`user_id.eq.${targetId},friend_id.eq.${targetId}`),
        ]);

        if (active && freshProf) {
          setRemoteProfile(freshProf);
        }

        const fIds = Array.from(
          new Set(
            (fConns || [])
              .map((c) => (c.user_id === targetId ? c.friend_id : c.user_id))
              .filter(Boolean)
          )
        );

        let fProfiles = [];
        if (fIds.length > 0) {
          const { data: profs } = await supabase
            .from("profiles")
            .select(
              "id, full_name, avatar_url, friend_code, bmi, goal, bio, is_public, pet_id, pet_name"
            )
            .in("id", fIds);
          fProfiles = profs || [];
        }

        if (active) setFriendsList(fProfiles);

        const resolvedProf = freshProf || initialProfileRef.current;
        const resolvedPublic = resolvedProf?.is_public !== false;
        const resolvedCanViewFull =
          isOwnProfile || resolvedPublic || isAcceptedFriend;
        const resolvedCanViewOverview =
          resolvedCanViewFull && !theirOverviewHiddenFromMe;

        if (!resolvedCanViewOverview) {
          if (active) {
            setFoodLogs([]);
            setWorkoutLogs([]);
            setWaterGlasses(0);
          }
          return;
        }

        const days7 = getLast7Days();
        const weekStart = days7[0].date;

        const [foodRes, workRes, waterCount] = await Promise.all([
          supabase
            .from("food_logs")
            .select("*")
            .eq("user_id", targetId)
            .gte("logged_date", weekStart)
            .order("id", { ascending: false }),
          supabase
            .from("workout_logs")
            .select("*")
            .eq("user_id", targetId)
            .gte("logged_date", weekStart),
          fetchTodayWaterCount(targetId),
        ]);

        if (!active) return;
        setFoodLogs(foodRes.data || []);
        setWorkoutLogs(workRes.data || []);
        setWaterGlasses(Math.max(0, Number(waterCount) || 0));
      } finally {
        if (active) setLoadingData(false);
      }
    };

    loadProfileDetails();
    return () => {
      active = false;
    };
  }, [targetId, isOwnProfile, isAcceptedFriend, theirOverviewHiddenFromMe]);

  const today = getTodayStr();
  const targetCal = Math.max(
    1200,
    Number(activeProfile?.target_calories) || 2000
  );
  const targetPro = Math.max(40, Number(activeProfile?.target_protein) || 100);

  const rawGlasses =
    Number(activeProfile?.target_glasses) ||
    (Number(activeProfile?.water_liters)
      ? Math.round((Number(activeProfile.water_liters) * 1000) / 250)
      : 7);
  const targetGlasses = Math.max(1, rawGlasses);

  const summary = useMemo(() => {
    const todayFoods = foodLogs.filter((f) => f.logged_date === today);
    const todayWorkouts = workoutLogs.filter((w) => w.logged_date === today);

    const todayCalories = todayFoods.reduce(
      (s, f) => s + (Number(f.calories) || 0),
      0
    );
    const todayProtein =
      Math.round(
        todayFoods.reduce((s, f) => s + (Number(f.protein) || 0), 0) * 10
      ) / 10;

    let carbsSum = 0;
    let fatSum = 0;
    todayFoods.forEach((item) => {
      const lc = Number(item.carbs) || 0;
      const lf = Number(item.fat) || 0;
      if (lc > 0 || lf > 0) {
        carbsSum += lc;
        fatSum += lf;
      } else {
        const kcal = Math.max(0, Number(item.calories) || 0);
        const prot = Math.max(0, Number(item.protein) || 0);
        const rem = Math.max(0, kcal - prot * 4);
        carbsSum += (rem * 0.65) / 4;
        fatSum += (rem * 0.35) / 9;
      }
    });

    const todayCarbs = Math.round(carbsSum * 10) / 10;
    const todayFat = Math.round(fatSum * 10) / 10;
    const remKcal = Math.max(400, targetCal - targetPro * 4);
    const targetCarbs = Math.round((remKcal * 0.65) / 4);
    const targetFat = Math.round((remKcal * 0.35) / 9);

    const todayBurned = todayWorkouts.reduce(
      (s, w) => s + (Number(w.calories_burned) || 55),
      0
    );
    const activeDays = new Set(workoutLogs.map((w) => w.logged_date)).size;

    const bmi = Number(activeProfile?.bmi) || 22;
    const bmiScore = bmi >= 18.5 && bmi <= 25 ? 35 : 22;
    const workoutScore = Math.min(40, workoutLogs.length * 4);
    const consistencyScore = Math.min(25, activeDays * 5);
    const healthScore = Math.min(100, bmiScore + workoutScore + consistencyScore);

    const days = getLast7Days();
    const chartData = days.map((d, idx) => {
      const df = foodLogs.filter((f) => f.logged_date === d.date);
      const dw = workoutLogs.filter((w) => w.logged_date === d.date);
      const consumed = df.reduce((s, f) => s + (Number(f.calories) || 0), 0);
      const burned = dw.reduce(
        (s, w) => s + (Number(w.calories_burned) || 55),
        0
      );
      const dayScore =
        d.date === today
          ? healthScore
          : Math.min(
              100,
              Math.max(
                20,
                Math.round(
                  (Math.min(1, consumed / Math.max(1, targetCal)) * 40 +
                    Math.min(1, burned / 200) * 60) *
                    100
                )
              )
            );

      return {
        day: d.label,
        Consumed: consumed,
        Burned: burned,
        HealthScore: dayScore,
        GrowthIndex: Math.min(100, 42 + idx * 7 + Math.round(dayScore * 0.25)),
      };
    });

    const badges = computeBadges({
      totalWorkouts: workoutLogs.length,
      activeDays,
      todayProtein,
      targetProtein: targetPro,
      healthScore,
    });

    return {
      todayFoods,
      todayCalories,
      todayProtein,
      todayCarbs,
      todayFat,
      targetCarbs,
      targetFat,
      todayBurned,
      weeklyWorkouts: workoutLogs.length,
      activeDays,
      healthScore,
      chartData,
      badges,
    };
  }, [foodLogs, workoutLogs, today, targetCal, targetPro, activeProfile?.bmi]);

  const displayName = activeProfile.full_name || "AROVION Member";
  const initial = displayName.charAt(0).toUpperCase();
  const petInfo = resolvePetInfo(targetId, activeProfile);

  const handleFollowOrRequest = async () => {
    if (!onSendRequest || busyAction) return;
    setBusyAction("follow");
    try {
      await onSendRequest(activeProfile);
    } finally {
      setBusyAction("");
    }
  };

  const handleMuteToggle = async () => {
    if (busyAction || !onToggleMuteOverview || !connection) return;
    setBusyAction("mute");
    try {
      await onToggleMuteOverview(connection, !myOverviewHiddenFromThem);
    } finally {
      setBusyAction("");
    }
  };

  const handleUnfriendClick = async () => {
    if (busyAction || !onUnfriend || !connection) return;
    if (!window.confirm(`Remove ${displayName} from your Squad?`)) return;
    setBusyAction("unfriend");
    try {
      await onUnfriend(connection);
      onClose();
    } finally {
      setBusyAction("");
    }
  };

  const handleBlockClick = async () => {
    if (busyAction || !onBlock || !connection) return;
    if (
      !window.confirm(
        `Block ${displayName}? They will not be able to message you or see your profile.`
      )
    ) {
      return;
    }
    setBusyAction("block");
    try {
      await onBlock(connection);
      onClose();
    } finally {
      setBusyAction("");
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="max-w-2xl w-full bg-[#0f172a] border border-white/15 rounded-3xl p-5 sm:p-6 shadow-2xl text-white space-y-5 max-h-[90vh] overflow-y-auto"
        >
          {/* INSTA-STYLE PROFILE HEADER */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-4 min-w-0">
              <button
                type="button"
                onClick={() => setZoomPhoto(true)}
                title="Click to zoom profile photo"
                className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-emerald-400/70 bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer group"
              >
                {activeProfile.avatar_url ? (
                  <img
                    src={activeProfile.avatar_url}
                    alt={displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-extrabold text-amber-400">
                    {initial}
                  </span>
                )}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                  <ZoomIn className="w-4 h-4 text-white" />
                </div>
              </button>

              <div className="min-w-0 space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg sm:text-xl font-extrabold text-white truncate">
                    {displayName}
                  </h3>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                      isPublicProfile
                        ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                        : "bg-amber-500/15 border-amber-400/30 text-amber-300"
                    }`}
                  >
                    {isPublicProfile ? (
                      <>
                        <Globe className="w-2.5 h-2.5" /> Public
                      </>
                    ) : (
                      <>
                        <Lock className="w-2.5 h-2.5" /> Private
                      </>
                    )}
                  </span>
                </div>

                {/* Clickable Friends Count */}
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    disabled={!canViewFullProfile}
                    onClick={() => setShowFriendsList((v) => !v)}
                    className={`font-extrabold flex items-center gap-1 ${
                      canViewFullProfile
                        ? "text-sky-300 hover:underline cursor-pointer"
                        : "text-slate-500 cursor-not-allowed"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    {friendsList.length}{" "}
                    {friendsList.length === 1 ? "Friend" : "Friends"}
                  </button>
                  <span className="text-slate-400">
                    ID:{" "}
                    {activeProfile.friend_code ||
                      `ARV-${(targetId || "").slice(0, 5).toUpperCase()}`}
                  </span>
                </div>

                {/* Optional Bio */}
                {canViewFullProfile && activeProfile.bio && (
                  <p className="text-xs text-slate-300 leading-relaxed pt-0.5">
                    {activeProfile.bio}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* PRIMARY ACTION ROW */}
          <div className="flex flex-wrap gap-2.5">
            {!isOwnProfile && isAcceptedFriend && onOpenChat && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenChat(activeProfile);
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-lg"
              >
                <MessageCircle className="w-4 h-4" /> Message
              </button>
            )}

            {!isOwnProfile && !isAcceptedFriend && (
              <>
                {isPendingRequest ? (
                  <span className="px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-extrabold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Request Pending
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction === "follow"}
                    onClick={handleFollowOrRequest}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    {busyAction === "follow"
                      ? "Sending..."
                      : isPublicProfile
                      ? "Add Friend"
                      : "Send Follow Request"}
                  </button>
                )}
              </>
            )}

            {canViewHealthOverview && (
              <button
                type="button"
                onClick={() => setOverviewExpanded((v) => !v)}
                className="px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <HeartPulse className="w-4 h-4" /> Health Overview
                {overviewExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>

          {/* EXPANDABLE FRIENDS LIST */}
          {showFriendsList && canViewFullProfile && (
            <div className="rounded-2xl bg-slate-950/80 border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-sky-300">
                  {displayName}'s Friends ({friendsList.length})
                </p>
                <button
                  type="button"
                  onClick={() => setShowFriendsList(false)}
                  className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                >
                  Hide
                </button>
              </div>

              {friendsList.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  No friends listed yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {friendsList.map((fr) => {
                    const fName = fr.full_name || "AROVION Member";
                    const fPublic = fr.is_public !== false;
                    return (
                      <button
                        key={fr.id}
                        type="button"
                        onClick={() => {
                          setShowFriendsList(false);
                          if (onSelectAnotherProfile) onSelectAnotherProfile(fr);
                        }}
                        className="p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/10 flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center overflow-hidden shrink-0">
                            {fr.avatar_url ? (
                              <img
                                src={fr.avatar_url}
                                alt={fName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-xs font-bold text-amber-400">
                                {fName.charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-bold text-white truncate">
                            {fName}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300 shrink-0">
                          {fPublic ? "Public" : "Private"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PRIVATE PROFILE LOCK OR FULL LIVE HEALTH OVERVIEW */}
          {!canViewFullProfile ? (
            <div className="rounded-2xl bg-slate-950/85 border border-amber-400/25 p-6 text-center space-y-2">
              <Lock className="w-8 h-8 text-amber-400 mx-auto" />
              <p className="text-sm font-extrabold text-white">
                This Profile is Private
              </p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Send a follow/friend request above. Once {displayName} accepts,
                you can view their Health Overview, friends, pet, and badges.
              </p>
            </div>
          ) : theirOverviewHiddenFromMe ? (
            <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-6 text-center space-y-2">
              <Lock className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-200">
                Health Overview is Muted for You
              </p>
              <p className="text-xs text-slate-400">
                {displayName} has hidden their Health Overview visibility for you.
              </p>
            </div>
          ) : loadingData ? (
            <div className="rounded-2xl bg-slate-950/80 border border-white/10 p-8 flex items-center justify-center gap-2 text-xs text-slate-300">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              Loading live Health Overview...
            </div>
          ) : (
            overviewExpanded && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-slate-950/80 border border-white/10 p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      Live Health Overview •{" "}
                      {summary.healthScore >= 55 ? "Healthy" : "Needs Focus"}
                    </p>
                    <p className="text-xs text-slate-300 mt-1">
                      Goal:{" "}
                      <strong className="uppercase text-amber-300">
                        {(activeProfile.goal || "wellness").replace("_", " ")}
                      </strong>{" "}
                      - BMI{" "}
                      <strong className="text-white">
                        {activeProfile.bmi || "—"}
                      </strong>{" "}
                      - Net:{" "}
                      <strong className="text-emerald-300">
                        {summary.todayCalories - summary.todayBurned} kcal
                      </strong>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-2xl font-extrabold text-emerald-400">
                      {summary.healthScore}
                    </span>
                    <span className="text-xs text-slate-400">/100</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-3 text-center">
                    <Flame className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                    <p className="text-sm font-extrabold text-white">
                      {summary.todayCalories}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      / {targetCal} kcal in
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-3 text-center">
                    <Dumbbell className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                    <p className="text-sm font-extrabold text-white">
                      {summary.todayBurned}
                    </p>
                    <p className="text-[10px] text-slate-400">kcal burned</p>
                  </div>

                  <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-3 text-center">
                    <Sparkles className="w-4 h-4 text-purple-400 mx-auto mb-1" />
                    <p className="text-sm font-extrabold text-white">
                      {summary.todayProtein}g
                    </p>
                    <p className="text-[10px] text-slate-400">
                      / {targetPro}g protein
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-3 text-center">
                    <Droplets className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
                    <p className="text-sm font-extrabold text-white">
                      {waterGlasses}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      / {targetGlasses} glasses
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-3.5 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Macro Balance Today
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-xl bg-white/5 px-3 py-2">
                      <span className="text-slate-400 block text-[10px]">
                        Protein
                      </span>
                      <strong className="text-purple-300">
                        {summary.todayProtein}g / {targetPro}g
                      </strong>
                    </div>
                    <div className="rounded-xl bg-white/5 px-3 py-2">
                      <span className="text-slate-400 block text-[10px]">
                        Carbs
                      </span>
                      <strong className="text-emerald-300">
                        {summary.todayCarbs}g / {summary.targetCarbs}g
                      </strong>
                    </div>
                    <div className="rounded-xl bg-white/5 px-3 py-2">
                      <span className="text-slate-400 block text-[10px]">
                        Fats
                      </span>
                      <strong className="text-amber-300">
                        {summary.todayFat}g / {summary.targetFat}g
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-xs font-extrabold text-white flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-400" />
                      {chartTab === "calories"
                        ? "7-Day Consumed vs. Burned"
                        : "7-Day Health & Growth Chart"}
                    </p>
                    <div className="flex rounded-xl bg-slate-900 border border-white/10 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setChartTab("calories")}
                        className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                          chartTab === "calories"
                            ? "bg-emerald-500 text-slate-950"
                            : "text-slate-400"
                        }`}
                      >
                        Calories
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartTab("growth")}
                        className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                          chartTab === "growth"
                            ? "bg-amber-400 text-slate-950"
                            : "text-slate-400"
                        }`}
                      >
                        Growth
                      </button>
                    </div>
                  </div>

                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      {chartTab === "calories" ? (
                        <BarChart data={summary.chartData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="rgba(148,163,184,0.15)"
                          />
                          <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} />
                          <YAxis stroke="#94a3b8" fontSize={11} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#0f172a",
                              borderColor: "#334155",
                              borderRadius: "12px",
                              fontSize: "12px",
                            }}
                          />
                          <Legend />
                          <Bar
                            dataKey="Consumed"
                            fill="#34d399"
                            radius={[5, 5, 0, 0]}
                          />
                          <Bar
                            dataKey="Burned"
                            fill="#fbbf24"
                            radius={[5, 5, 0, 0]}
                          />
                        </BarChart>
                      ) : (
                        <AreaChart data={summary.chartData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="rgba(148,163,184,0.15)"
                          />
                          <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} />
                          <YAxis
                            domain={[0, 100]}
                            stroke="#94a3b8"
                            fontSize={11}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#0f172a",
                              borderColor: "#334155",
                              borderRadius: "12px",
                              fontSize: "12px",
                            }}
                          />
                          <Legend />
                          <Area
                            type="monotone"
                            dataKey="HealthScore"
                            name="Health Score (%)"
                            stroke="#34d399"
                            fill="#10b981"
                            fillOpacity={0.25}
                          />
                          <Area
                            type="monotone"
                            dataKey="GrowthIndex"
                            name="Growth Trend (%)"
                            stroke="#fbbf24"
                            fill="#f59e0b"
                            fillOpacity={0.15}
                          />
                        </AreaChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-3.5 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
                      <PawPrint className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Health Companion
                      </p>
                      <p className="text-xs font-extrabold text-white truncate">
                        {petInfo.name}
                      </p>
                      <p className="text-[11px] text-emerald-300 truncate">
                        {petInfo.species}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-3.5 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-amber-400" /> Earned
                      Badges
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {summary.badges.map((b) => (
                        <span
                          key={b.id}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${b.color}`}
                        >
                          {b.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-4 space-y-2">
                  <p className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-sky-400" /> Today's
                    Log Diary ({summary.todayFoods.length})
                  </p>
                  {summary.todayFoods.length === 0 ? (
                    <p className="text-xs text-slate-400 py-2">
                      No meals logged today yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {summary.todayFoods.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl bg-slate-900/90 border border-white/5 px-3 py-2 flex items-center justify-between text-xs"
                        >
                          <span className="font-semibold text-slate-200 truncate pr-2">
                            {item.food_name}
                          </span>
                          <span className="text-slate-400 shrink-0">
                            {item.calories} kcal • {item.protein}g pro
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {/* FRIEND MODERATION */}
          {!isOwnProfile && connection && (
            <div className="space-y-3 pt-1 border-t border-white/10">
              <div className="rounded-2xl bg-slate-950/80 border border-white/10 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white flex items-center gap-1.5">
                    {myOverviewHiddenFromThem ? (
                      <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    {myOverviewHiddenFromThem
                      ? "Your Overview is Muted for Them"
                      : "They Can See Your Health Overview"}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Choose whether {displayName} can view your live Health
                    Overview.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyAction === "mute"}
                  onClick={handleMuteToggle}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer shrink-0 ${
                    myOverviewHiddenFromThem
                      ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                      : "bg-amber-500/15 border-amber-400/40 text-amber-300"
                  }`}
                >
                  {busyAction === "mute"
                    ? "Saving..."
                    : myOverviewHiddenFromThem
                    ? "Unmute"
                    : "Mute"}
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={busyAction === "unfriend"}
                  onClick={handleUnfriendClick}
                  className="py-2 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <UserMinus className="w-3.5 h-3.5" /> Unfriend
                </button>

                <button
                  type="button"
                  disabled={busyAction === "block"}
                  onClick={handleBlockClick}
                  className="py-2 px-3.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" /> Block
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ZOOMED PROFILE PHOTO LIGHTBOX */}
      {zoomPhoto && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setZoomPhoto(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-sm w-full flex flex-col items-center gap-4"
          >
            <button
              type="button"
              onClick={() => setZoomPhoto(false)}
              className="self-end p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-full overflow-hidden border-4 border-emerald-400/70 bg-slate-900 flex items-center justify-center shadow-2xl">
              {activeProfile.avatar_url ? (
                <img
                  src={activeProfile.avatar_url}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-7xl font-extrabold text-amber-400">
                  {initial}
                </span>
              )}
            </div>

            <p className="text-base font-extrabold text-white">{displayName}</p>
          </div>
        </div>
      )}
    </>
  );
}

export default function FriendProfileModal({
  isOpen,
  onClose,
  currentUser,
  friendProfile,
  connection,
  onOpenChat,
  onSendRequest,
  onUnfriend,
  onBlock,
  onToggleMuteOverview,
  onSelectAnotherProfile,
}) {
  if (!isOpen || !friendProfile) return null;

  return (
    <FriendProfileModalBody
      key={friendProfile.id}
      onClose={onClose}
      currentUser={currentUser}
      friendProfile={friendProfile}
      connection={connection}
      onOpenChat={onOpenChat}
      onSendRequest={onSendRequest}
      onUnfriend={onUnfriend}
      onBlock={onBlock}
      onToggleMuteOverview={onToggleMuteOverview}
      onSelectAnotherProfile={onSelectAnotherProfile}
    />
  );
}