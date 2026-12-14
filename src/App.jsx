import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { supabase } from "./supabaseClient";
import { APP_THEMES } from "./data/themes";
import { soundEngine } from "./utils/soundEngine";
import { fetchTodayWaterCount, getLocalTodayIso } from "./utils/waterSync";
import { saveDeviceAccount } from "./utils/deviceAccounts";
import AuthPage from "./components/AuthPage";
import Onboarding from "./components/Onboarding";
import Dashboard from "./components/Dashboard";
import { ThemeGalleryModal } from "./components/ThemeGallery";
import { PetSelectorModal } from "./components/HealthPetCompanion";
import SquadChatModal from "./components/SquadChatModal";
import NotificationCenterModal from "./components/NotificationCenterModal";
import { PET_CATALOG } from "./data/petCatalog";
import {
  Palette,
  PawPrint,
  Volume2,
  VolumeX,
  Loader2,
  MessageCircle,
  Bell,
  Download,
} from "lucide-react";

const ANDROID_APK_URL =
  import.meta.env.VITE_ANDROID_APK_URL ||
  "https://github.com/aman2464/AROVION/releases/download/v1.0.0/AROVION-android.apk";

function getTodayStr() {
  return getLocalTodayIso();
}

function normalizeThemeId(id) {
  if (!id || id === "midnight") return "interstellar";
  return APP_THEMES[id] ? id : "interstellar";
}

function readPetForUser(uid) {
  if (!uid) return { id: "shiba", name: "Kitsune Pup" };
  try {
    const savedId = localStorage.getItem(`arovion_pet_id_${uid}`) || "shiba";
    const petMeta = PET_CATALOG.find((p) => p.id === savedId) || PET_CATALOG[0];
    const savedName =
      localStorage.getItem(`arovion_pet_name_${uid}`) || petMeta.name;
    return { id: petMeta.id, name: savedName };
  } catch {
    return { id: "shiba", name: "Kitsune Pup" };
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [sessionUser, setSessionUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const activeUserIdRef = useRef(null);

  const [themeGalleryOpen, setThemeGalleryOpen] = useState(false);
  const [petModalOpen, setPetModalOpen] = useState(false);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatTargetFriend, setChatTargetFriend] = useState(null);
  const [chatCreateGroup, setChatCreateGroup] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  const [notifOpen, setNotifOpen] = useState(false);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [dismissedNotifs, setDismissedNotifs] = useState(() => {
    try {
      const saved = localStorage.getItem(
        `arovion_dismissed_notifs_${getTodayStr()}`
      );
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const markMessagesRead = useCallback(() => {
    const uid = sessionUser?.id;
    setUnreadChatCount(0);
    if (uid) {
      try {
        localStorage.setItem(
          `arovion_chat_last_read_${uid}`,
          new Date().toISOString()
        );
      } catch {
        // Ignore storage error
      }
    }
  }, [sessionUser?.id]);

  const handleOpenChat = useCallback(
    (friendProfile = null, openGroupMode = false) => {
      setChatTargetFriend(friendProfile);
      setChatCreateGroup(Boolean(openGroupMode));
      setChatOpen(true);
      markMessagesRead();
    },
    [markMessagesRead]
  );

  const [themeId, setThemeId] = useState(() => {
    try {
      const saved = localStorage.getItem("arovion_theme") || "interstellar";
      return normalizeThemeId(saved);
    } catch {
      return "interstellar";
    }
  });
  const theme = APP_THEMES[themeId] || APP_THEMES.interstellar;

  const [musicOn, setMusicOn] = useState(false);
  const [activeTrack, setActiveTrack] = useState(
    theme.musicTrack || "interstellar_cosmos"
  );
  const [volume, setVolume] = useState(0.55);

  const [selectedPetId, setSelectedPetId] = useState("shiba");
  const [petName, setPetName] = useState("Kitsune Pup");

  const [mealLogs, setMealLogs] = useState([]);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [waterGlasses, setWaterGlasses] = useState(0);

  const loadUserProfile = useCallback(async (uid, session = null) => {
    if (!uid) {
      setProfile(null);
      setProfileLoaded(true);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", uid)
      .maybeSingle();

    setProfile(data || null);
    setProfileLoaded(true);

    if (data?.theme) {
      const normalized = normalizeThemeId(data.theme);
      setThemeId(normalized);
      setActiveTrack(
        APP_THEMES[normalized]?.musicTrack || "interstellar_cosmos"
      );
      try {
        localStorage.setItem("arovion_theme", normalized);
      } catch {
        // Ignore storage error
      }
    }

    if (data?.pet_id || data?.pet_name) {
      const petMeta =
        PET_CATALOG.find((p) => p.id === (data.pet_id || "shiba")) ||
        PET_CATALOG[0];
      const syncedName =
        (data.pet_name || "").trim().slice(0, 18) || petMeta.name;

      setSelectedPetId(petMeta.id);
      setPetName(syncedName);

      try {
        localStorage.setItem(`arovion_pet_id_${uid}`, petMeta.id);
        localStorage.setItem(`arovion_pet_name_${uid}`, syncedName);
      } catch {
        // Ignore storage error
      }
    }

    if (session?.access_token && session?.refresh_token) {
      saveDeviceAccount({
        id: uid,
        email: session.user?.email || "",
        full_name:
          data?.full_name ||
          session.user?.user_metadata?.full_name ||
          "AROVION Member",
        avatar_url: data?.avatar_url || null,
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      });
    }
  }, []);

  const loadPendingRequests = useCallback(async (uid) => {
    if (!uid) return;
    const { data: conns } = await supabase
      .from("friend_connections")
      .select("*")
      .eq("status", "pending")
      .or(`user_id.eq.${uid},friend_id.eq.${uid}`);

    const incoming = (conns || []).filter((c) => c.requester_id !== uid);
    if (incoming.length === 0) {
      setPendingRequests([]);
      return;
    }

    const senderIds = incoming.map((c) =>
      c.user_id === uid ? c.friend_id : c.user_id
    );
    const { data: profs } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", senderIds);

    const pMap = {};
    (profs || []).forEach((p) => {
      pMap[p.id] = p.full_name || "AROVION Member";
    });

    setPendingRequests(
      incoming.map((c) => {
        const senderId = c.user_id === uid ? c.friend_id : c.user_id;
        return {
          id: `req_${c.id}`,
          type: "friend_request",
          title: "New Friend Request",
          message: `${pMap[senderId] || "Someone"} wants to join your Squad as ${
            c.relation || "Friend"
          }.`,
          connection: c,
          dismissible: false,
        };
      })
    );
  }, []);

  const loadUnreadMessages = useCallback(async (uid) => {
    if (!uid) return;
    const fallbackSince = new Date(
      Date.now() - 24 * 60 * 60 * 1000
    ).toISOString();

    const getLastReadIso = () => {
      try {
        return (
          localStorage.getItem(`arovion_chat_last_read_${uid}`) || fallbackSince
        );
      } catch {
        return fallbackSince;
      }
    };

    const sinceIso = getLastReadIso();

    const { data: memberships } = await supabase
      .from("chat_room_members")
      .select("room_id")
      .eq("user_id", uid);

    const roomIds = (memberships || []).map((m) => m.room_id);
    if (roomIds.length === 0) {
      setUnreadChatCount(0);
      return;
    }

    const { count } = await supabase
      .from("chat_messages")
      .select("id", { count: "exact", head: true })
      .in("room_id", roomIds)
      .neq("sender_id", uid)
      .gt("created_at", sinceIso);

    setUnreadChatCount(count || 0);
  }, []);

  const refreshLogs = useCallback(
    async (uid) => {
      const targetId = uid || sessionUser?.id;
      if (!targetId) return;

      const today = getTodayStr();
      const [mealsRes, workoutsRes, waterTotal] = await Promise.all([
        supabase
          .from("food_logs")
          .select("*")
          .eq("user_id", targetId)
          .eq("logged_date", today)
          .order("id", { ascending: false }),
        supabase
          .from("workout_logs")
          .select("*")
          .eq("user_id", targetId)
          .eq("logged_date", today),
        fetchTodayWaterCount(targetId),
      ]);

      if (Array.isArray(mealsRes?.data)) setMealLogs(mealsRes.data);
      if (Array.isArray(workoutsRes?.data)) setWorkoutLogs(workoutsRes.data);
      setWaterGlasses(Math.max(0, Number(waterTotal) || 0));
    },
    [sessionUser?.id]
  );

  useEffect(() => {
    let mounted = true;

    const applyUserSession = async (sess, eventName = "") => {
      if (!mounted) return;
      const u = sess?.user || null;
      const nextUid = u?.id || null;
      const prevUid = activeUserIdRef.current;

      // Silent token refresh on tab switch: update session token without resetting UI/drafts
      if (nextUid && prevUid === nextUid && eventName === "TOKEN_REFRESHED") {
        setSessionUser(u);
        if (sess?.access_token && sess?.refresh_token) {
          saveDeviceAccount({
            id: nextUid,
            email: u?.email || "",
            full_name: u?.user_metadata?.full_name || "AROVION Member",
            avatar_url: null,
            access_token: sess.access_token,
            refresh_token: sess.refresh_token,
          });
        }
        return;
      }

      activeUserIdRef.current = nextUid;
      setSessionUser(u);

      if (nextUid) {
        const isSameUser = prevUid === nextUid;
        if (!isSameUser) {
          const userPet = readPetForUser(nextUid);
          setSelectedPetId(userPet.id);
          setPetName(userPet.name);
          setProfileLoaded(false);
        }

        try {
          await Promise.all([
            loadUserProfile(nextUid, sess),
            refreshLogs(nextUid),
            loadPendingRequests(nextUid),
            loadUnreadMessages(nextUid),
          ]);
        } catch (err) {
          console.error("Session init error:", err);
        } finally {
          if (mounted) setProfileLoaded(true);
        }
      } else {
        setProfile(null);
        setProfileLoaded(true);
        setMealLogs([]);
        setWorkoutLogs([]);
        setWaterGlasses(0);
        setPendingRequests([]);
        setUnreadChatCount(0);
      }
      if (mounted) setAuthReady(true);
    };

    supabase.auth.getSession().then(({ data }) => {
      applyUserSession(data?.session || null, "INITIAL");
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, sess) => {
        applyUserSession(sess || null, event);
      }
    );

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadUserProfile, refreshLogs, loadPendingRequests, loadUnreadMessages]);

  // Handle OAuth deep-link callback (com.arovion.health://auth-callback) on native Android
  useEffect(() => {
    let cancelled = false;
    let listenerHandle = null;

    const handleDeepLink = async ({ url }) => {
      if (cancelled || !url || !url.startsWith("com.arovion.health://")) {
        return;
      }

      try {
        const parsedUrl = new URL(url);
        const code = parsedUrl.searchParams.get("code");

        if (code) {
          await supabase.auth.exchangeCodeForSession(code);
          return;
        }

        const hashParams = new URLSearchParams(
          parsedUrl.hash.replace(/^#/, "")
        );
        const accessToken = hashParams.get("access_token");
        const refreshToken = hashParams.get("refresh_token");

        if (accessToken && refreshToken) {
          await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
        }
      } catch (err) {
        console.error("OAuth deep link error:", err);
      }
    };

    CapacitorApp.addListener("appUrlOpen", handleDeepLink).then((handle) => {
      if (cancelled) {
        handle.remove();
      } else {
        listenerHandle = handle;
      }
    });

    return () => {
      cancelled = true;
      listenerHandle?.remove();
    };
  }, []);

  // Keep beats running/resuming cleanly whenever returning to the site while musicOn is active
  useEffect(() => {
    if (!musicOn) return;

    const ensureLoopRunning = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      soundEngine.setVolume(volume);
      if (
        !soundEngine.isPlaying ||
        !soundEngine.audio ||
        soundEngine.audio.paused
      ) {
        soundEngine.start(activeTrack);
      }
    };

    document.addEventListener("visibilitychange", ensureLoopRunning);
    window.addEventListener("focus", ensureLoopRunning);

    return () => {
      document.removeEventListener("visibilitychange", ensureLoopRunning);
      window.removeEventListener("focus", ensureLoopRunning);
    };
  }, [musicOn, activeTrack, volume]);

  // Dedicated real-time badge listener for the header chat icon
  useEffect(() => {
    const uid = sessionUser?.id;
    if (!uid) return;

    const badgeChannel = supabase
      .channel(`chat_icon_badge_${uid}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages" },
        (payload) => {
          const msg = payload?.new;
          if (!msg || msg.sender_id === uid) return;

          const isPageHidden =
            typeof document !== "undefined" && Boolean(document.hidden);

          if (!chatOpen || isPageHidden) {
            setUnreadChatCount((prev) => prev + 1);
          } else {
            markMessagesRead();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(badgeChannel);
    };
  }, [sessionUser?.id, chatOpen, markMessagesRead]);

  useEffect(() => {
    const uid = sessionUser?.id;
    if (!uid) return;

    const msgChannel = supabase
      .channel(`global_unread_${uid}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "friend_connections" },
        () => {
          loadPendingRequests(uid);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(msgChannel);
    };
  }, [sessionUser?.id, loadPendingRequests]);

  const allNotifications = useMemo(() => {
    const hour = new Date().getHours();
    const reminders = [];
    const loggedNames = mealLogs.map((m) => (m.food_name || "").toLowerCase());

    if (hour >= 7 && !loggedNames.some((n) => n.includes("breakfast"))) {
      reminders.push({
        id: "rem_breakfast",
        type: "meal",
        title: "Log Your Breakfast",
        message:
          "Start your metabolism strong! Don't forget to log your morning breakfast.",
        dismissible: true,
      });
    }

    if (hour >= 12 && !loggedNames.some((n) => n.includes("lunch"))) {
      reminders.push({
        id: "rem_lunch",
        type: "meal",
        title: "Lunch Time Reminder",
        message:
          "Keep your protein & macros on track by logging your afternoon lunch.",
        dismissible: true,
      });
    }

    if (hour >= 19 && !loggedNames.some((n) => n.includes("dinner"))) {
      reminders.push({
        id: "rem_dinner",
        type: "meal",
        title: "Log Your Dinner",
        message:
          "Wrap up your daily nutrition—log your evening dinner to update your Health Score.",
        dismissible: true,
      });
    }

    if (workoutLogs.length === 0) {
      reminders.push({
        id: "rem_exercise",
        type: "exercise",
        title: "Time to Move!",
        message:
          "You haven't logged a workout today yet. Even a 15-minute session boosts your streak!",
        dismissible: true,
      });
    }

    if (waterGlasses < 6) {
      reminders.push({
        id: "rem_water",
        type: "water",
        title: "Hydration Check",
        message:
          "Drink a glass of water and tap +1 on your dashboard to stay hydrated.",
        dismissible: true,
      });
    }

    const activeReminders = reminders.filter(
      (r) => !dismissedNotifs.includes(r.id)
    );

    return [...pendingRequests, ...activeReminders];
  }, [
    pendingRequests,
    mealLogs,
    workoutLogs.length,
    waterGlasses,
    dismissedNotifs,
  ]);

  const handleDismissNotif = (id) => {
    setDismissedNotifs((prev) => {
      const next = Array.from(new Set([...prev, id]));
      try {
        localStorage.setItem(
          `arovion_dismissed_notifs_${getTodayStr()}`,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const handleClearReminders = () => {
    const dismissibleIds = allNotifications
      .filter((n) => n.dismissible)
      .map((n) => n.id);
    setDismissedNotifs((prev) => {
      const next = Array.from(new Set([...prev, ...dismissibleIds]));
      try {
        localStorage.setItem(
          `arovion_dismissed_notifs_${getTodayStr()}`,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const handleAcceptRequestFromNotif = async (conn) => {
    if (!conn?.id || !sessionUser?.id) return;
    await supabase
      .from("friend_connections")
      .update({ status: "accepted" })
      .eq("id", conn.id);
    await loadPendingRequests(sessionUser.id);
  };

  const handleDeclineRequestFromNotif = async (conn) => {
    if (!conn?.id || !sessionUser?.id) return;
    await supabase.from("friend_connections").delete().eq("id", conn.id);
    await loadPendingRequests(sessionUser.id);
  };

  const handleSelectTrack = useCallback(
    (trackId) => {
      const nextTrack = trackId || "interstellar_cosmos";
      setActiveTrack(nextTrack);
      soundEngine.setVolume(volume);
      soundEngine.start(nextTrack);
      setMusicOn(true);
    },
    [volume]
  );

  const handleSelectTheme = async (newThemeId) => {
    const normalized = normalizeThemeId(newThemeId);
    const chosen = APP_THEMES[normalized] || APP_THEMES.interstellar;
    setThemeId(chosen.id);
    try {
      localStorage.setItem("arovion_theme", chosen.id);
    } catch {
      // Ignore storage error
    }

    const nextTrack = chosen.musicTrack || "interstellar_cosmos";
    setActiveTrack(nextTrack);
    if (musicOn) {
      soundEngine.setVolume(volume);
      soundEngine.start(nextTrack);
    }

    setProfile((prev) => (prev ? { ...prev, theme: chosen.id } : prev));
    if (sessionUser?.id) {
      await supabase
        .from("profiles")
        .update({ theme: chosen.id })
        .eq("id", sessionUser.id);
    }
  };

  const handleToggleMusic = () => {
    if (musicOn) {
      soundEngine.stop();
      setMusicOn(false);
    } else {
      soundEngine.setVolume(volume);
      soundEngine.start(activeTrack);
      setMusicOn(true);
    }
  };

  const handleSavePet = async (newPetId, newPetName) => {
    const chosen =
      PET_CATALOG.find((p) => p.id === newPetId) || PET_CATALOG[0];
    const cleanName = (newPetName || "").trim().slice(0, 18) || chosen.name;
    setSelectedPetId(chosen.id);
    setPetName(cleanName);

    const uid = sessionUser?.id;
    if (uid) {
      try {
        localStorage.setItem(`arovion_pet_id_${uid}`, chosen.id);
        localStorage.setItem(`arovion_pet_name_${uid}`, cleanName);
      } catch {
        // Ignore storage error
      }

      setProfile((prev) =>
        prev ? { ...prev, pet_id: chosen.id, pet_name: cleanName } : prev
      );

      const { error } = await supabase
        .from("profiles")
        .update({ pet_id: chosen.id, pet_name: cleanName })
        .eq("id", uid);

      if (error) {
        console.error("Failed to sync pet to Supabase:", error);
      }
    }
  };

  const handleLogout = async () => {
    soundEngine.stop();
    setMusicOn(false);
    activeUserIdRef.current = null;
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch (err) {
      console.error("Local signOut error:", err);
    }
    setSessionUser(null);
    setProfile(null);
    setProfileLoaded(true);
  };

  if (!authReady || (sessionUser && !profileLoaded)) {
    return (
      <div className="min-h-dvh safe-area-shell bg-[#060b16] text-white flex items-center justify-center gap-2.5 text-sm font-bold">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
        Loading AROVION...
      </div>
    );
  }

  if (!sessionUser) {
    return <AuthPage />;
  }

  if (!profile || !profile.goal) {
    return (
      <Onboarding
        user={sessionUser}
        initialProfile={profile}
        onComplete={(savedProfile) => {
          setProfile(savedProfile);
          refreshLogs(sessionUser.id);
        }}
      />
    );
  }

  const activePetMeta =
    PET_CATALOG.find((p) => p.id === selectedPetId) || PET_CATALOG[0];

  return (
    <div
      className={`min-h-dvh safe-area-shell flex flex-col overflow-x-hidden ${
        theme.pageBg || "bg-[#060b16] text-white"
      }`}
    >
      <header
        className={`sticky top-0 z-30 border-b px-2 sm:px-6 py-2 sm:py-3 flex items-center justify-between gap-1.5 sm:gap-2 ${
          theme.headerBg || "bg-slate-950/85 border-white/10 backdrop-blur-xl"
        }`}
      >
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <img
            src="/logo.png"
            alt="AROVION"
            className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
          />
          <span className="font-extrabold text-xs sm:text-base bg-gradient-to-r from-amber-400 to-emerald-400 bg-clip-text text-transparent truncate">
            AROVION
          </span>
          <span
            className={`text-xs hidden md:inline truncate ${
              theme.textSecondary || "text-slate-300"
            }`}
          >
- {theme.badge} {theme.name}
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <a
            href={ANDROID_APK_URL}
            download="AROVION-android.apk"
            target="_blank"
            rel="noopener noreferrer"
            title="Download Android App (.apk)"
            className={`px-2 sm:px-2.5 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1 transition ${
              theme.pillInactive ||
              "bg-slate-900/70 border-white/10 text-slate-300 hover:text-white"
            }`}
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">Android</span>
          </a>

          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            title="Notifications & Reminders"
            className={`relative px-2 sm:px-2.5 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
              theme.pillInactive ||
              "bg-slate-900/70 border-white/10 text-slate-300 hover:text-white"
            }`}
          >
            <Bell className="w-3.5 h-3.5 text-amber-400" />
            {allNotifications.length > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold flex items-center justify-center">
                {allNotifications.length > 9 ? "9+" : allNotifications.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleOpenChat(null, false)}
            title="Open Squad Messages"
            className={`relative px-2 sm:px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
              theme.pillInactive ||
              "bg-slate-900/70 border-white/10 text-slate-300 hover:text-white"
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden md:inline">Chat</span>
            {unreadChatCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                {unreadChatCount > 9 ? "9+" : unreadChatCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPetModalOpen(true)}
            className={`px-2 sm:px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
              theme.pillInactive ||
              "bg-slate-900/70 border-white/10 text-slate-300 hover:text-white"
            }`}
          >
            <PawPrint className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate max-w-[54px] sm:max-w-[110px]">
              {petName || activePetMeta.name}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setThemeGalleryOpen(true)}
            className={`px-2 sm:px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
              theme.pillInactive ||
              "bg-slate-900/70 border-white/10 text-slate-300 hover:text-white"
            }`}
          >
            <Palette
              className={`w-3.5 h-3.5 ${theme.accentText || "text-amber-400"}`}
            />
            <span className="hidden md:inline">Themes</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMusic}
            className={`px-2 sm:px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
              musicOn
                ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-400"
                : theme.pillInactive ||
                  "bg-slate-900/70 border-white/10 text-slate-300 hover:text-white"
            }`}
          >
            {musicOn ? (
              <>
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Beats ON</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Beats OFF</span>
              </>
            )}
          </button>
        </div>
      </header>

      <Dashboard
        key={sessionUser.id}
        user={sessionUser}
        profile={profile}
        onLogout={handleLogout}
        onSwitchAccount={handleLogout}
        onProfileUpdate={(updates) =>
          setProfile((prev) => (prev ? { ...prev, ...updates } : prev))
        }
        externalThemeId={themeId}
        onSelectExternalTheme={handleSelectTheme}
        onOpenExternalThemeGallery={() => setThemeGalleryOpen(true)}
        externalMusicOn={musicOn}
        onToggleExternalMusic={handleToggleMusic}
        externalActiveTrack={activeTrack}
        onSelectExternalTrack={handleSelectTrack}
        externalVolume={volume}
        onChangeExternalVolume={(v) => {
          setVolume(v);
          soundEngine.setVolume(v);
        }}
        externalMealLogs={mealLogs}
        externalWorkoutLogs={workoutLogs}
        externalWaterGlasses={waterGlasses}
        onRefreshExternalLogs={() => refreshLogs(sessionUser.id)}
        petId={selectedPetId}
        petName={petName}
        onOpenPetModal={() => setPetModalOpen(true)}
        onOpenChat={handleOpenChat}
      />

      <PetSelectorModal
        isOpen={petModalOpen}
        onClose={() => setPetModalOpen(false)}
        selectedPetId={selectedPetId}
        petName={petName}
        onSavePet={handleSavePet}
      />

      <SquadChatModal
        isOpen={chatOpen}
        onClose={() => {
          setChatOpen(false);
          setChatTargetFriend(null);
          setChatCreateGroup(false);
        }}
        currentUser={sessionUser}
        initialFriend={chatTargetFriend}
        initialCreateGroup={chatCreateGroup}
        onMessagesRead={markMessagesRead}
      />

      <NotificationCenterModal
        isOpen={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={allNotifications}
        onAcceptRequest={handleAcceptRequestFromNotif}
        onDeclineRequest={handleDeclineRequestFromNotif}
        onDismissNotification={handleDismissNotif}
        onClearAll={handleClearReminders}
      />

      {themeGalleryOpen && (
        <ThemeGalleryModal
          currentThemeId={theme.id}
          onSelectTheme={handleSelectTheme}
          onClose={() => setThemeGalleryOpen(false)}
        />
      )}
    </div>
  );
}