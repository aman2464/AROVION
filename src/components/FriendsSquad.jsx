import { useEffect, useState, useCallback } from "react";
import { supabase } from "../supabaseClient";
import FriendProfileModal from "./FriendProfileModal";
import {
  Users,
  Search,
  UserPlus,
  Check,
  X,
  Copy,
  Trophy,
  MessageCircle,
  Ban,
  ShieldCheck,
  Clock,
  Lock,
  Globe,
  Loader2,
  EyeOff,
  Eye,
  Plus,
  Edit3,
  Save,
} from "lucide-react";

function getDateDaysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split("T")[0];
}

function getTierLabel(score) {
  if (score >= 85) return "Mythic Health";
  if (score >= 70) return "Elite";
  if (score >= 50) return "Consistent";
  return "Starter";
}

function calculateHealthScore(profile, workouts = []) {
  const bmi = Number(profile?.bmi) || 22;
  const bmiScore = bmi >= 18.5 && bmi <= 25 ? 35 : 22;
  const activeDays = new Set(workouts.map((w) => w.logged_date)).size;
  const workoutScore = Math.min(40, workouts.length * 4);
  const consistencyScore = Math.min(25, activeDays * 5);
  return {
    score: Math.min(100, bmiScore + workoutScore + consistencyScore),
    weeklyWorkouts: workouts.length,
    activeDays,
  };
}

export default function FriendsSquad({
  user,
  profile,
  theme = {},
  onFriendCountChange,
  onOpenChat,
  onProfileUpdate,
}) {
  const uid = user?.id;
  const myCode =
    profile?.friend_code ||
    `ARV-${(uid || "00000").slice(0, 5).toUpperCase()}`;

  const [copiedId, setCopiedId] = useState(false);
  const [loading, setLoading] = useState(true);

  const [connections, setConnections] = useState([]);
  const [profilesMap, setProfilesMap] = useState({});
  const [workoutsMap, setWorkoutsMap] = useState({});

  // Optional Bio & Public/Private Profile State
  const [publicOverride, setPublicOverride] = useState(null);
  const [bioOverride, setBioOverride] = useState(null);
  const [bioDraft, setBioDraft] = useState("");
  const [editingBio, setEditingBio] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  const isPublicProfile =
    publicOverride !== null ? publicOverride : profile?.is_public !== false;
  const savedBio = bioOverride !== null ? bioOverride : profile?.bio || "";

  // Search & Preview State
  const [searchQuery, setSearchQuery] = useState("");
  const [relation, setRelation] = useState("Family");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [busyId, setBusyId] = useState("");

  // Selected Friend Modal State
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [selectedConnection, setSelectedConnection] = useState(null);

  const loadSquadData = useCallback(async () => {
    if (!uid) return;
    try {
      const { data: conns, error } = await supabase
        .from("friend_connections")
        .select("*")
        .or(`user_id.eq.${uid},friend_id.eq.${uid}`)
        .order("created_at", { ascending: false });

      if (error) throw error;
      const safeConns = Array.isArray(conns) ? conns : [];
      setConnections(safeConns);

      const acceptedCount = safeConns.filter(
        (c) => c.status === "accepted"
      ).length;
      if (onFriendCountChange) onFriendCountChange(acceptedCount);

      const otherIds = safeConns.map((c) =>
        c.user_id === uid ? c.friend_id : c.user_id
      );
      const allIds = Array.from(new Set([uid, ...otherIds].filter(Boolean)));

      const weekStart = getDateDaysAgo(6);
      const [profsRes, worksRes] = await Promise.all([
        supabase
          .from("profiles")
          .select(
            "id, full_name, avatar_url, friend_code, bmi, goal, target_calories, target_protein, water_liters, bio, is_public, pet_id, pet_name"
          )
          .in("id", allIds),
        supabase
          .from("workout_logs")
          .select("user_id, logged_date, calories_burned")
          .in("user_id", allIds)
          .gte("logged_date", weekStart),
      ]);

      const pMap = {};
      (profsRes.data || []).forEach((p) => {
        pMap[p.id] = p;
      });
      setProfilesMap(pMap);

      const wMap = {};
      (worksRes.data || []).forEach((w) => {
        if (!wMap[w.user_id]) wMap[w.user_id] = [];
        wMap[w.user_id].push(w);
      });
      setWorkoutsMap(wMap);
    } catch (err) {
      console.error("Error loading squad:", err);
    } finally {
      setLoading(false);
    }
  }, [uid, onFriendCountChange]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSquadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSquadData]);

  const handleSaveProfileSettings = async (
    nextPublic = isPublicProfile,
    nextBio = bioDraft
  ) => {
    if (!uid || savingPrivacy) return;
    setSavingPrivacy(true);
    const cleanBio = (nextBio || "").trim().slice(0, 160);
    try {
      const payload = {
        is_public: Boolean(nextPublic),
        bio: cleanBio,
      };
      const { error } = await supabase
        .from("profiles")
        .update(payload)
        .eq("id", uid);
      if (error) throw error;

      setPublicOverride(Boolean(nextPublic));
      setBioOverride(cleanBio);
      setEditingBio(false);
      if (onProfileUpdate) onProfileUpdate(payload);
      await loadSquadData();
    } catch (err) {
      alert("Could not save profile settings: " + err.message);
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(myCode);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q || !uid) return;

    setSearching(true);
    setSearchAttempted(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, full_name, avatar_url, friend_code, bmi, goal, target_calories, target_protein, water_liters, bio, is_public, pet_id, pet_name"
        )
        .neq("id", uid)
        .or(`full_name.ilike.%${q}%,friend_code.ilike.%${q}%`)
        .limit(8);

      if (error) throw error;
      setSearchResults(data || []);
    } catch (err) {
      alert("Search failed: " + err.message);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const findExistingConnection = (targetUserId) =>
    connections.find(
      (c) =>
        (c.user_id === uid && c.friend_id === targetUserId) ||
        (c.friend_id === uid && c.user_id === targetUserId)
    );

  // Send or Unsend friend request cleanly without duplicate-insert errors
  const handleSendOrUnsendRequest = async (targetProfile) => {
    if (!uid || !targetProfile?.id || busyId) return;
    setBusyId(targetProfile.id);
    try {
      const { data: existingRows } = await supabase
        .from("friend_connections")
        .select("*")
        .or(
          `and(user_id.eq.${uid},friend_id.eq.${targetProfile.id}),and(user_id.eq.${targetProfile.id},friend_id.eq.${uid})`
        );

      const existing =
        (existingRows || [])[0] || findExistingConnection(targetProfile.id);

      if (existing) {
        if (existing.status === "pending" && existing.requester_id === uid) {
          const { error: delErr } = await supabase
            .from("friend_connections")
            .delete()
            .eq("id", existing.id);
          if (delErr) throw delErr;
          setConnections((prev) => prev.filter((c) => c.id !== existing.id));
          if (selectedFriend?.id === targetProfile.id) {
            setSelectedConnection(null);
          }
        }
        await loadSquadData();
        return;
      }

      const { data: inserted, error: insErr } = await supabase
        .from("friend_connections")
        .insert({
          user_id: uid,
          friend_id: targetProfile.id,
          requester_id: uid,
          status: "pending",
          relation,
        })
        .select()
        .single();

      if (insErr) {
        if (insErr.code === "23505") {
          await loadSquadData();
          return;
        }
        throw insErr;
      }

      if (inserted) {
        setConnections((prev) => [inserted, ...prev]);
        if (selectedFriend?.id === targetProfile.id) {
          setSelectedConnection(inserted);
        }
      }
      await loadSquadData();
    } catch (err) {
      alert("Could not update request: " + err.message);
    } finally {
      setBusyId("");
    }
  };

  const handleAcceptRequest = async (conn) => {
    if (!conn?.id || busyId) return;
    setBusyId(conn.id);
    try {
      const { error } = await supabase
        .from("friend_connections")
        .update({ status: "accepted" })
        .eq("id", conn.id);
      if (error) throw error;
      await loadSquadData();
    } catch (err) {
      alert("Could not accept request: " + err.message);
    } finally {
      setBusyId("");
    }
  };

  const handleRemoveConnection = async (conn) => {
    if (!conn?.id || busyId) return;
    setBusyId(conn.id);
    try {
      const { error } = await supabase
        .from("friend_connections")
        .delete()
        .eq("id", conn.id);
      if (error) throw error;
      setConnections((prev) => prev.filter((c) => c.id !== conn.id));
      await loadSquadData();
    } catch (err) {
      alert("Could not update squad: " + err.message);
    } finally {
      setBusyId("");
    }
  };

  const handleBlockConnection = async (conn) => {
    if (!conn?.id || !uid || busyId) return;
    setBusyId(conn.id);
    try {
      const { error } = await supabase
        .from("friend_connections")
        .update({ status: "blocked", blocked_by: uid })
        .eq("id", conn.id);
      if (error) throw error;
      await loadSquadData();
    } catch (err) {
      alert("Could not block user: " + err.message);
    } finally {
      setBusyId("");
    }
  };

  const handleToggleMuteOverview = async (conn, shouldHide) => {
    if (!conn?.id || !uid || busyId) return;
    setBusyId(conn.id);
    try {
      const isUserSide = conn.user_id === uid;
      const updatePayload = isUserSide
        ? { hide_overview_from_friend: shouldHide }
        : { hide_overview_from_user: shouldHide };

      const { error } = await supabase
        .from("friend_connections")
        .update(updatePayload)
        .eq("id", conn.id);

      if (error) throw error;

      setSelectedConnection((prev) =>
        prev && prev.id === conn.id ? { ...prev, ...updatePayload } : prev
      );
      await loadSquadData();
    } catch (err) {
      alert("Could not update privacy setting: " + err.message);
    } finally {
      setBusyId("");
    }
  };

  const incomingRequests = connections.filter(
    (c) => c.status === "pending" && c.requester_id !== uid
  );
  const outgoingRequests = connections.filter(
    (c) => c.status === "pending" && c.requester_id === uid
  );
  const acceptedConnections = connections.filter((c) => c.status === "accepted");
  const blockedByMe = connections.filter(
    (c) => c.status === "blocked" && c.blocked_by === uid
  );
  const mutedByMe = acceptedConnections.filter((conn) => {
    const isUserSide = conn.user_id === uid;
    return isUserSide
      ? Boolean(conn.hide_overview_from_friend)
      : Boolean(conn.hide_overview_from_user);
  });

  const myProfile =
    profilesMap[uid] || profile || { id: uid, full_name: "You" };
  const myStats = calculateHealthScore(myProfile, workoutsMap[uid] || []);

  const leaderboard = [
    {
      id: uid,
      isMe: true,
      profile: myProfile,
      connection: null,
      relation: "YOU",
      overviewHidden: false,
      myOverviewMutedForThem: false,
      ...myStats,
    },
    ...acceptedConnections.map((conn) => {
      const friendId = conn.user_id === uid ? conn.friend_id : conn.user_id;
      const fProf = profilesMap[friendId] || {
        id: friendId,
        full_name: "Squad Member",
      };
      const isUserSide = conn.user_id === uid;
      const overviewHidden = isUserSide
        ? Boolean(conn.hide_overview_from_user)
        : Boolean(conn.hide_overview_from_friend);
      const myOverviewMutedForThem = isUserSide
        ? Boolean(conn.hide_overview_from_friend)
        : Boolean(conn.hide_overview_from_user);

      const fStats = calculateHealthScore(fProf, workoutsMap[friendId] || []);

      return {
        id: friendId,
        isMe: false,
        profile: fProf,
        connection: conn,
        relation: conn.relation || "Friend",
        overviewHidden,
        myOverviewMutedForThem,
        ...fStats,
      };
    }),
  ].sort((a, b) =>
    b.overviewHidden ? -1 : b.score - (a.overviewHidden ? -1 : a.score)
  );

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div
        className={`rounded-3xl border p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${theme.cardBg}`}
      >
        <div>
          <p
            className={`text-xs uppercase tracking-widest font-semibold flex items-center gap-1.5 ${theme.secondaryText}`}
          >
            <Users className="w-3.5 h-3.5" /> Multiplayer Wellness Leaderboard
          </p>
          <h1
            className={`text-2xl sm:text-3xl font-extrabold mt-1 ${theme.textPrimary}`}
          >
            Family & Friends Health Squad
          </h1>
          <p className={`text-xs sm:text-sm mt-1 ${theme.textSecondary}`}>
            Explore public & private profiles, view live Health Overviews &
            badges, manage privacy, and chat 1-on-1 or in groups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={`rounded-2xl border px-4 py-2.5 flex items-center gap-3 ${theme.subCardBg}`}
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Your Squad Invite ID
              </p>
              <p
                className={`text-sm font-mono font-extrabold ${theme.accentText}`}
              >
                {myCode}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className={`px-3 py-1.5 rounded-xl bg-gradient-to-r ${theme.accentGradient} text-xs font-extrabold flex items-center gap-1 cursor-pointer`}
            >
              {copiedId ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Share ID
                </>
              )}
            </button>
          </div>

          {onOpenChat && (
            <>
              <button
                type="button"
                onClick={() => onOpenChat(null, false)}
                className="px-4 py-3 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" /> Squad Chat
              </button>

              <button
                type="button"
                onClick={() => onOpenChat(null, true)}
                className="px-4 py-3 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> New Group
              </button>
            </>
          )}
        </div>
      </div>

      {/* YOUR PROFILE VISIBILITY & OPTIONAL BIO BAR */}
      <div className={`rounded-3xl border p-5 space-y-3 ${theme.cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                Your Squad Profile
              </span>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${
                  isPublicProfile
                    ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                    : "bg-amber-500/15 border-amber-400/30 text-amber-300"
                }`}
              >
                {isPublicProfile ? (
                  <>
                    <Globe className="w-3 h-3" /> Public Profile
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3" /> Private Profile
                  </>
                )}
              </span>
            </div>
            <p className={`text-xs ${theme.textSecondary}`}>
              {isPublicProfile
                ? "Anyone who visits your profile can see your Health Overview, pet, badges, and friends list."
                : "Only accepted friends can view your full profile & Health Overview after accepting your request."}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={savingPrivacy}
              onClick={() =>
                handleSaveProfileSettings(
                  !isPublicProfile,
                  editingBio ? bioDraft : savedBio
                )
              }
              className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                isPublicProfile
                  ? "bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-200"
                  : "bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/40 text-emerald-300"
              }`}
            >
              {isPublicProfile ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-amber-400" /> Make Private
                </>
              ) : (
                <>
                  <Globe className="w-3.5 h-3.5 text-emerald-400" /> Make Public
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!editingBio) {
                  setBioDraft(savedBio);
                  setEditingBio(true);
                } else {
                  setEditingBio(false);
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-sky-400" />
              {editingBio
                ? "Close Bio"
                : savedBio
                ? "Edit Bio"
                : "+ Add Optional Bio"}
            </button>
          </div>
        </div>

        {!editingBio && savedBio && (
          <div
            className={`rounded-2xl border px-4 py-2.5 text-xs ${theme.subCardBg}`}
          >
            <span className="font-bold text-slate-400 mr-2">Bio:</span>
            <span className={theme.textPrimary}>{savedBio}</span>
          </div>
        )}

        {editingBio && (
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <input
              type="text"
              maxLength={160}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              placeholder="Optional: Describe yourself or your fitness goals (leave blank to hide)..."
              className={`flex-1 rounded-xl border px-3.5 py-2 text-xs sm:text-sm focus:outline-none focus:border-emerald-400 ${theme.inputBg}`}
            />
            <button
              type="button"
              disabled={savingPrivacy}
              onClick={() => handleSaveProfileSettings(isPublicProfile, bioDraft)}
              className={`px-4 py-2 rounded-xl bg-gradient-to-r ${theme.accentGradient} text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer`}
            >
              <Save className="w-3.5 h-3.5" />
              {savingPrivacy ? "Saving..." : "Save Bio"}
            </button>
          </div>
        )}
      </div>

      {/* MAIN 2-COLUMN LAYOUT */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          {/* SEARCH & SEND FRIEND REQUEST */}
          <div className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${theme.cardBg}`}>
            <div>
              <h2
                className={`text-base font-extrabold flex items-center gap-2 ${theme.textPrimary}`}
              >
                <UserPlus className="w-4 h-4 text-emerald-400" /> Find & Add
                Family or Friends
              </h2>
              <p className={`text-xs mt-0.5 ${theme.textSecondary}`}>
                Search by Squad ID or name. Click any result to inspect their
                profile or send/unsend a request.
              </p>
            </div>

            <form
              onSubmit={handleSearch}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Squad ID or Name..."
                  className={`w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-emerald-400 ${theme.inputBg}`}
                />
              </div>

              <select
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold focus:outline-none cursor-pointer ${theme.inputBg}`}
              >
                <option value="Family">Family</option>
                <option value="Friend">Friend</option>
                <option value="Gym Partner">Gym Partner</option>
              </select>

              <button
                type="submit"
                disabled={searching || !searchQuery.trim()}
                className={`px-5 py-2.5 rounded-xl bg-gradient-to-r ${theme.accentGradient} text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40`}
              >
                {searching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                Search
              </button>
            </form>

            {searchAttempted && (
              <div className="space-y-2 pt-2">
                {searchResults.length === 0 ? (
                  <p className={`text-xs py-2 ${theme.textSecondary}`}>
                    No matching AROVION profiles found for &ldquo;{searchQuery}
                    &rdquo;.
                  </p>
                ) : (
                  searchResults.map((person) => {
                    const existing = findExistingConnection(person.id);
                    const status = existing?.status;
                    const isMyPending =
                      status === "pending" && existing?.requester_id === uid;
                    const displayName = person.full_name || "AROVION Member";
                    const personPublic = person.is_public !== false;

                    return (
                      <div
                        key={person.id}
                        onClick={() => {
                          setSelectedFriend(person);
                          setSelectedConnection(existing || null);
                        }}
                        className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:border-emerald-400/40 transition ${theme.subCardBg}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-full overflow-hidden border border-white/20 bg-slate-800 flex items-center justify-center shrink-0">
                            {person.avatar_url ? (
                              <img
                                src={person.avatar_url}
                                alt={displayName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-sm font-extrabold text-amber-400">
                                {displayName.charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p
                                className={`text-sm font-bold truncate ${theme.textPrimary}`}
                              >
                                {displayName}
                              </p>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                                {personPublic ? "Public" : "Private"}
                              </span>
                            </div>
                            <p className={`text-[11px] ${theme.textSecondary}`}>
                              ID:{" "}
                              {person.friend_code ||
                                `ARV-${person.id.slice(0, 5).toUpperCase()}`}{" "}
                              - Goal:{" "}
                              <span className="uppercase text-emerald-300 font-semibold">
                                {(person.goal || "wellness").replace("_", " ")}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="shrink-0"
                        >
                          {status === "accepted" ? (
                            <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                              Friends
                            </span>
                          ) : status === "blocked" ? (
                            <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-red-500/15 text-red-400 border border-red-400/30">
                              Blocked
                            </span>
                          ) : isMyPending ? (
                            <button
                              type="button"
                              disabled={busyId === person.id}
                              onClick={() => handleSendOrUnsendRequest(person)}
                              title="Click to unsend request"
                              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-rose-500/20 text-amber-300 hover:text-rose-300 border border-amber-400/30 hover:border-rose-400/40 flex items-center gap-1 cursor-pointer transition"
                            >
                              <Clock className="w-3.5 h-3.5" />
                              {busyId === person.id
                                ? "Updating..."
                                : "Pending • Unsend"}
                            </button>
                          ) : status === "pending" ? (
                            <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-400/30 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> Incoming
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === person.id}
                              onClick={() => handleSendOrUnsendRequest(person)}
                              className={`px-3.5 py-2 rounded-xl bg-gradient-to-r ${theme.accentGradient} text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50`}
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              {busyId === person.id
                                ? "Sending..."
                                : personPublic
                                ? "Add Friend"
                                : "Follow Request"}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* INCOMING & OUTGOING FRIEND REQUESTS */}
          {(incomingRequests.length > 0 || outgoingRequests.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {incomingRequests.length > 0 && (
                <div className={`rounded-3xl border p-5 space-y-3 ${theme.cardBg}`}>
                  <h3 className="text-sm font-extrabold text-amber-300 flex items-center gap-2">
                    <Clock className="w-4 h-4" /> Incoming Requests (
                    {incomingRequests.length})
                  </h3>
                  {incomingRequests.map((req) => {
                    const senderId =
                      req.user_id === uid ? req.friend_id : req.user_id;
                    const sender = profilesMap[senderId] || {
                      id: senderId,
                      full_name: "AROVION Member",
                    };
                    return (
                      <div
                        key={req.id}
                        className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${theme.subCardBg}`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold truncate ${theme.textPrimary}`}
                          >
                            {sender.full_name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Wants to join as{" "}
                            <strong className="text-emerald-300">
                              {req.relation || "Friend"}
                            </strong>
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleAcceptRequest(req)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" /> Accept
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleRemoveConnection(req)}
                            className="p-1.5 rounded-xl bg-red-500/15 text-red-400 hover:bg-red-500/25 cursor-pointer"
                            title="Decline"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {outgoingRequests.length > 0 && (
                <div className={`rounded-3xl border p-5 space-y-3 ${theme.cardBg}`}>
                  <h3 className="text-sm font-extrabold text-sky-300 flex items-center gap-2">
                    <UserPlus className="w-4 h-4" /> Sent Requests (
                    {outgoingRequests.length})
                  </h3>
                  {outgoingRequests.map((req) => {
                    const targetId =
                      req.user_id === uid ? req.friend_id : req.user_id;
                    const target = profilesMap[targetId] || {
                      id: targetId,
                      full_name: "AROVION Member",
                    };
                    return (
                      <div
                        key={req.id}
                        className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${theme.subCardBg}`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold truncate ${theme.textPrimary}`}
                          >
                            {target.full_name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Waiting for acceptance...
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleRemoveConnection(req)}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer shrink-0"
                        >
                          Unsend
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SQUAD HEALTH SCORE LEADERBOARD */}
          <div className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${theme.cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                className={`text-base sm:text-lg font-extrabold flex items-center gap-2 ${theme.textPrimary}`}
              >
                <Trophy className="w-5 h-5 text-amber-400" />
                Squad Health Score Leaderboard ({leaderboard.length})
              </h2>
              <span className={`text-[11px] ${theme.textSecondary}`}>
                Click any member to open their profile
              </span>
            </div>

            {loading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                Loading squad leaderboard...
              </div>
            ) : (
              <div className="space-y-3">
                {leaderboard.map((entry, idx) => {
                  const name = entry.profile?.full_name || "AROVION Member";
                  return (
                    <div
                      key={entry.id}
                      onClick={() => {
                        setSelectedFriend(entry.profile);
                        setSelectedConnection(entry.connection);
                      }}
                      className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer ${
                        entry.isMe
                          ? "bg-emerald-500/10 border-emerald-400/40 hover:border-emerald-400"
                          : `${theme.subCardBg} hover:border-emerald-400/40`
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                            idx === 0
                              ? "bg-amber-400 text-slate-950"
                              : "bg-white/10 text-slate-300"
                          }`}
                        >
                          #{idx + 1}
                        </div>

                        <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-emerald-400/50 bg-slate-800 flex items-center justify-center shrink-0">
                          {entry.profile?.avatar_url ? (
                            <img
                              src={entry.profile.avatar_url}
                              alt={name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-base font-extrabold text-amber-400">
                              {name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p
                              className={`text-sm font-extrabold truncate ${theme.textPrimary}`}
                            >
                              {name}
                            </p>
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                              {entry.relation}
                            </span>
                            {!entry.overviewHidden && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                                {getTierLabel(entry.score)}
                              </span>
                            )}
                            {entry.myOverviewMutedForThem && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 flex items-center gap-1">
                                <EyeOff className="w-2.5 h-2.5" /> Muted
                              </span>
                            )}
                          </div>

                          {entry.overviewHidden ? (
                            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Health Overview is
                              private
                            </p>
                          ) : (
                            <p className={`text-xs mt-0.5 ${theme.textSecondary}`}>
                              BMI <strong>{entry.profile?.bmi || "—"}</strong> •
                              Goal:{" "}
                              <strong className="uppercase">
                                {(entry.profile?.goal || "wellness").replace(
                                  "_",
                                  " "
                                )}
                              </strong>{" "}
                              - {entry.weeklyWorkouts} exercises this week (
                              {entry.activeDays} active days)
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        {entry.overviewHidden ? (
                          <span className="text-xs font-bold text-slate-500">
                            Private
                          </span>
                        ) : (
                          <div className="text-right">
                            <p className="text-lg font-extrabold text-emerald-400">
                              {entry.score}
                              <span className="text-xs text-slate-400 font-normal">
                                /100
                              </span>
                            </p>
                            <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                              <div
                                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400"
                                style={{ width: `${entry.score}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {!entry.isMe && onOpenChat && (
                          <button
                            type="button"
                            title={`Message ${name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenChat(entry.profile, false);
                            }}
                            className="p-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: MUTED OVERVIEW + BLOCKED USERS */}
        <div className="xl:col-span-4 space-y-5">
          <div className={`rounded-3xl border p-5 space-y-3 ${theme.cardBg}`}>
            <h3 className="text-sm font-extrabold text-amber-300 flex items-center gap-2">
              <EyeOff className="w-4 h-4" /> Muted Overview ({mutedByMe.length})
            </h3>
            <p className={`text-[11px] ${theme.textSecondary}`}>
              Friends listed here cannot view your live Health Overview or
              badges.
            </p>

            {mutedByMe.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center rounded-2xl border border-white/5 bg-black/15">
                No muted friends. Click any friend to mute your overview for
                them.
              </p>
            ) : (
              <div className="space-y-2">
                {mutedByMe.map((conn) => {
                  const targetId =
                    conn.user_id === uid ? conn.friend_id : conn.user_id;
                  const target = profilesMap[targetId] || {
                    id: targetId,
                    full_name: "Squad Member",
                  };
                  return (
                    <div
                      key={conn.id}
                      className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${theme.subCardBg}`}
                    >
                      <span
                        className={`text-xs font-bold truncate ${theme.textPrimary}`}
                      >
                        {target.full_name}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === conn.id}
                        onClick={() => handleToggleMuteOverview(conn, false)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" /> Unmute
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className={`rounded-3xl border p-5 space-y-3 ${theme.cardBg}`}>
            <h3 className="text-sm font-extrabold text-red-400 flex items-center gap-2">
              <Ban className="w-4 h-4" /> Blocked Users ({blockedByMe.length})
            </h3>
            <p className={`text-[11px] ${theme.textSecondary}`}>
              Blocked users cannot message you or see your profile in the squad.
            </p>

            {blockedByMe.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center rounded-2xl border border-white/5 bg-black/15">
                No blocked users.
              </p>
            ) : (
              <div className="space-y-2">
                {blockedByMe.map((conn) => {
                  const targetId =
                    conn.user_id === uid ? conn.friend_id : conn.user_id;
                  const target = profilesMap[targetId] || {
                    id: targetId,
                    full_name: "Blocked Member",
                  };
                  return (
                    <div
                      key={conn.id}
                      className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${theme.subCardBg}`}
                    >
                      <span
                        className={`text-xs font-bold truncate ${theme.textPrimary}`}
                      >
                        {target.full_name}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === conn.id}
                        onClick={() => handleRemoveConnection(conn)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" /> Unblock
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* INSTAGRAM-STYLE PROFILE MODAL */}
      <FriendProfileModal
        isOpen={Boolean(selectedFriend)}
        onClose={() => {
          setSelectedFriend(null);
          setSelectedConnection(null);
        }}
        currentUser={user}
        friendProfile={selectedFriend}
        connection={selectedConnection}
        onOpenChat={(fp) => onOpenChat && onOpenChat(fp, false)}
        onSendRequest={handleSendOrUnsendRequest}
        onUnfriend={handleRemoveConnection}
        onBlock={handleBlockConnection}
        onToggleMuteOverview={handleToggleMuteOverview}
        onSelectAnotherProfile={(nextProf) => {
          const existing = findExistingConnection(nextProf.id);
          setSelectedFriend(nextProf);
          setSelectedConnection(existing || null);
        }}
      />
    </div>
  );
}