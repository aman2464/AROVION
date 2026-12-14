import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "../supabaseClient";
import FriendProfileModal from "./FriendProfileModal";
import {
  X,
  Send,
  Users,
  MessageCircle,
  Plus,
  Check,
  Loader2,
  ArrowLeft,
  Mic,
  Square,
  Trash2,
  UserPlus,
  Search,
  Smile,
  User,
  ZoomIn,
  Shield,
  ShieldCheck,
  LogOut,
  Camera,
  Edit3,
  UserMinus,
  Settings,
  Move,
  Reply,
  Forward,
  Copy,
  CornerUpLeft,
  Undo2,
} from "lucide-react";

const QUICK_EMOJIS = [
  "😀", "😂", "🥰", "😎", "🔥", "💪", "🏃", "🥗",
  "💧", "🎉", "👏", "🙌", "❤️", "👍", "🙏", "😴",
  "🤩", "😅", "🤯", "💯", "🏆", "⚡", "🧘", "🫶",
];

const REACTION_EMOJIS = ["👍", "❤️", "😂", "🔥", "👏", "😮"];
const EDIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const UNSEND_WINDOW_MS = 60 * 60 * 1000; // 1 hour

function getLocalDayKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDateDivider(iso) {
  if (!iso) return "";
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "";

    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    const msgKey = getLocalDayKey(dt);
    const todayKey = getLocalDayKey(now);
    const yesterdayKey = getLocalDayKey(yesterday);

    if (msgKey === todayKey) return "Today";
    if (msgKey === yesterdayKey) return "Yesterday";

    const sameYear = dt.getFullYear() === now.getFullYear();
    return dt.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      ...(sameYear ? {} : { year: "numeric" }),
    });
  } catch {
    return "";
  }
}

function formatMsgDateTime(iso) {
  if (!iso) return "";
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "";

    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    const msgKey = getLocalDayKey(dt);
    const todayKey = getLocalDayKey(now);
    const yesterdayKey = getLocalDayKey(yesterday);

    const timePart = dt.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    if (msgKey === todayKey) return `Today • ${timePart}`;
    if (msgKey === yesterdayKey) return `Yesterday • ${timePart}`;

    const datePart = dt.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      ...(dt.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
    });

    return `${datePart} • ${timePart}`;
  } catch {
    return "";
  }
}

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function isMessageUnsent(msg) {
  return Boolean(msg?.unsent_at || msg?.content === "Message unsent");
}

function canEditMessage(msg, uid) {
  if (!msg || !uid || msg.sender_id !== uid || msg.audio_data) return false;
  if (isMessageUnsent(msg)) return false;
  if (!msg.created_at) return false;
  const sentTime = new Date(msg.created_at).getTime();
  if (Number.isNaN(sentTime)) return false;
  return Date.now() - sentTime <= EDIT_WINDOW_MS;
}

function canUnsendMessage(msg, uid) {
  if (!msg || !uid || msg.sender_id !== uid) return false;
  if (isMessageUnsent(msg)) return false;
  if (!msg.created_at) return false;
  const sentTime = new Date(msg.created_at).getTime();
  if (Number.isNaN(sentTime)) return false;
  return Date.now() - sentTime <= UNSEND_WINDOW_MS;
}

function parseReactionMap(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const clean = {};
  for (const [emoji, users] of Object.entries(raw)) {
    if (Array.isArray(users) && users.length > 0) {
      clean[emoji] = Array.from(new Set(users));
    }
  }
  return clean;
}

function buildMessagePreviewText(msg, senderName, isMe) {
  if (!msg) return null;
  const prefix = isMe ? "You" : senderName || "Member";
  if (isMessageUnsent(msg)) {
    return `${prefix}: Message unsent`;
  }
  if (msg.audio_data) {
    return `${prefix}: Voice message`;
  }
  const text = String(msg.content || "").trim();
  return `${prefix}: ${text || "New message"}`;
}

function readRawImageDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function renderCroppedSquareDataUrl(
  rawSrc,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
  outSize = 480
) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = outSize;
      canvas.height = outSize;
      const ctx = canvas.getContext("2d");

      const baseScale = Math.max(outSize / img.width, outSize / img.height);
      const drawW = img.width * baseScale * zoom;
      const drawH = img.height * baseScale * zoom;

      const dx = (outSize - drawW) / 2 + offsetX * (outSize / 240);
      const dy = (outSize - drawH) / 2 + offsetY * (outSize / 240);

      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, outSize, outSize);
      ctx.drawImage(img, dx, dy, drawW, drawH);

      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => resolve(rawSrc);
    img.src = rawSrc;
  });
}

function SquadChatModalContent({
  onClose,
  currentUser,
  initialFriend = null,
  initialCreateGroup = false,
  onMessagesRead,
}) {
  const [loading, setLoading] = useState(true);
  const [friends, setFriends] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);

  // Reply, Edit, Unsend, Reaction, Copy & Forward States
  const [replyToMsg, setReplyToMsg] = useState(null);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingText, setEditingText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [unsendingMsgId, setUnsendingMsgId] = useState(null);
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState(null);
  const [localReactions, setLocalReactions] = useState({});
  const [editedIds, setEditedIds] = useState({});
  const [copiedMsgId, setCopiedMsgId] = useState(null);
  const [forwardMsgTarget, setForwardMsgTarget] = useState(null);
  const [forwardingRoomId, setForwardingRoomId] = useState(null);

  // Full Profile Modal State (same as Leaderboard / Squad)
  const [profileModalTarget, setProfileModalTarget] = useState(null);
  const [profileConnection, setProfileConnection] = useState(null);

  // Lightbox Zoom State for ANY profile picture or group picture
  const [zoomImage, setZoomImage] = useState(null);

  // Group Photo Crop & Adjust Modal State
  const [cropSession, setCropSession] = useState(null);
  const [cropZoom, setCropZoom] = useState(1.1);
  const [cropPan, setCropPan] = useState({ x: 0, y: 0 });
  const [draggingCrop, setDraggingCrop] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  // Group Info & Management State
  const [groupInfoOpen, setGroupInfoOpen] = useState(false);
  const [editingGroupName, setEditingGroupName] = useState("");
  const [groupSaving, setGroupSaving] = useState(false);
  const [memberActionBusyId, setMemberActionBusyId] = useState("");
  const [addMemberIds, setAddMemberIds] = useState([]);
  const groupPhotoInputRef = useRef(null);

  // 1-on-1 DM Picker State
  const [startingDm, setStartingDm] = useState(false);
  const [dmSearch, setDmSearch] = useState("");
  const [dmBusyId, setDmBusyId] = useState("");

  // Create Group Chat State
  const [creatingGroup, setCreatingGroup] = useState(Boolean(initialCreateGroup));
  const [groupName, setGroupName] = useState("");
  const [newGroupAvatar, setNewGroupAvatar] = useState(null);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [groupBusy, setGroupBusy] = useState(false);
  const createGroupPhotoRef = useRef(null);

  // Voice Message Recording State
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const recordTimerRef = useRef(null);
  const cancelRecordingRef = useRef(false);

  const bottomRef = useRef(null);
  const roomsRef = useRef([]);
  const uid = currentUser?.id;

  useEffect(() => {
    roomsRef.current = rooms;
  }, [rooms]);

  const stopMediaTracks = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (onMessagesRead) onMessagesRead();
    return () => {
      stopMediaTracks();
    };
  }, [onMessagesRead]);

  const isRoomAdmin = (room, userId = uid) => {
    if (!room || !userId) return false;
    const admins = Array.isArray(room.admin_ids) ? room.admin_ids : [];
    return room.created_by === userId || admins.includes(userId);
  };

  const handleSelectRoom = (room) => {
    setCreatingGroup(false);
    setStartingDm(false);
    setShowEmojis(false);
    setGroupInfoOpen(false);
    setReplyToMsg(null);
    setEditingMsgId(null);
    setReactionPickerMsgId(null);
    setEditingGroupName(room?.name || room?.displayName || "");
    setAddMemberIds([]);
    setActiveRoom(room);
  };

  const updateRoomLastMessage = useCallback(
    (msg) => {
      if (!msg?.room_id) return;
      const isMe = msg.sender_id === uid;
      const currentRooms = roomsRef.current;
      const roomObj = currentRooms.find((r) => r.id === msg.room_id);
      const member = roomObj?.members?.find((m) => m.id === msg.sender_id);
      const senderName = isMe ? "You" : member?.full_name || "Member";
      const preview = buildMessagePreviewText(msg, senderName, isMe);

      setRooms((prev) => {
        const next = prev.map((r) => {
          if (r.id !== msg.room_id) return r;
          const prevTime = r.lastMessageAt
            ? new Date(r.lastMessageAt).getTime()
            : 0;
          const nextTime = msg.created_at
            ? new Date(msg.created_at).getTime()
            : Date.now();
          if (r.lastMessageId === msg.id || nextTime >= prevTime) {
            return {
              ...r,
              lastMessageId: msg.id,
              lastMessagePreview: preview,
              lastMessageAt: msg.created_at || new Date().toISOString(),
            };
          }
          return r;
        });
        return [...next].sort((a, b) => {
          const ta = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
          const tb = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
          return tb - ta;
        });
      });
    },
    [uid]
  );

  useEffect(() => {
    if (!uid) return;
    let mounted = true;

    const loadChatData = async () => {
      try {
        const { data: conns, error: connErr } = await supabase
          .from("friend_connections")
          .select("*")
          .eq("status", "accepted")
          .or(`user_id.eq.${uid},friend_id.eq.${uid}`);

        if (connErr) throw connErr;

        const friendIds = (conns || []).map((c) =>
          c.user_id === uid ? c.friend_id : c.user_id
        );

        let friendProfiles = [];
        if (friendIds.length > 0) {
          const { data: profs } = await supabase
            .from("profiles")
            .select(
              "id, full_name, avatar_url, friend_code, bmi, goal, bio, is_public, target_calories, target_protein, pet_id, pet_name"
            )
            .in("id", friendIds);
          friendProfiles = profs || [];
        }

        const { data: myMemberships } = await supabase
          .from("chat_room_members")
          .select("room_id")
          .eq("user_id", uid);

        const roomIds = (myMemberships || []).map((m) => m.room_id);
        let enrichedRooms = [];

        if (roomIds.length > 0) {
          const [roomsRes, allMembersRes, recentMsgsRes] = await Promise.all([
            supabase
              .from("chat_rooms")
              .select("*")
              .in("id", roomIds)
              .order("created_at", { ascending: false }),
            supabase
              .from("chat_room_members")
              .select("room_id, user_id")
              .in("room_id", roomIds),
            supabase
              .from("chat_messages")
              .select("*")
              .in("room_id", roomIds)
              .order("created_at", { ascending: false })
              .limit(300),
          ]);

          const memberIds = Array.from(
            new Set((allMembersRes.data || []).map((m) => m.user_id))
          );

          const { data: memberProfs } = await supabase
            .from("profiles")
            .select(
              "id, full_name, avatar_url, friend_code, bmi, goal, bio, is_public, target_calories, target_protein, pet_id, pet_name"
            )
            .in("id", memberIds.length > 0 ? memberIds : [uid]);

          const profMap = {};
          (memberProfs || []).forEach((p) => {
            profMap[p.id] = p;
          });

          const latestMsgByRoom = {};
          for (const m of recentMsgsRes.data || []) {
            if (!latestMsgByRoom[m.room_id]) {
              latestMsgByRoom[m.room_id] = m;
            }
          }

          enrichedRooms = (roomsRes.data || []).map((room) => {
            const members = (allMembersRes.data || [])
              .filter((m) => m.room_id === room.id)
              .map(
                (m) =>
                  profMap[m.user_id] || {
                    id: m.user_id,
                    full_name: m.user_id === uid ? "You" : "Member",
                  }
              );

            const otherMember = members.find((m) => m.id !== uid);
            const admins =
              Array.isArray(room.admin_ids) && room.admin_ids.length > 0
                ? room.admin_ids
                : room.created_by
                ? [room.created_by]
                : [];

            const lastMsg = latestMsgByRoom[room.id] || null;
            const lastIsMe = lastMsg?.sender_id === uid;
            const lastSenderName = lastIsMe
              ? "You"
              : members.find((m) => m.id === lastMsg?.sender_id)?.full_name ||
                "Member";

            return {
              ...room,
              admin_ids: admins,
              members,
              otherMember: room.is_group ? null : otherMember || null,
              displayName: room.is_group
                ? room.name || "Squad Group"
                : otherMember?.full_name || "Direct Message",
              avatarUrl: room.is_group
                ? room.avatar_url || null
                : otherMember?.avatar_url || null,
              lastMessageId: lastMsg?.id || null,
              lastMessagePreview: lastMsg
                ? buildMessagePreviewText(lastMsg, lastSenderName, lastIsMe)
                : null,
              lastMessageAt: lastMsg?.created_at || room.created_at || null,
            };
          });

          enrichedRooms.sort((a, b) => {
            const ta = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
            const tb = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
            return tb - ta;
          });
        }

        if (!mounted) return;
        setFriends(friendProfiles);
        setRooms(enrichedRooms);

        if (initialFriend?.id && !initialCreateGroup) {
          const existingDm = enrichedRooms.find(
            (r) =>
              !r.is_group &&
              r.members.some((m) => m.id === initialFriend.id)
          );
          if (existingDm) {
            setActiveRoom(existingDm);
          } else {
            const { data: newRoom, error: roomErr } = await supabase
              .from("chat_rooms")
              .insert({
                name: null,
                is_group: false,
                created_by: uid,
              })
              .select()
              .single();

            if (!roomErr && newRoom && mounted) {
              await supabase.from("chat_room_members").insert([
                { room_id: newRoom.id, user_id: uid },
                { room_id: newRoom.id, user_id: initialFriend.id },
              ]);
              const other = {
                id: initialFriend.id,
                full_name: initialFriend.full_name || "Friend",
                avatar_url: initialFriend.avatar_url || null,
                friend_code: initialFriend.friend_code || null,
              };
              const built = {
                ...newRoom,
                admin_ids: [uid],
                members: [{ id: uid, full_name: "You" }, other],
                otherMember: other,
                displayName: other.full_name,
                avatarUrl: other.avatar_url,
                lastMessagePreview: null,
                lastMessageAt: newRoom.created_at || new Date().toISOString(),
              };
              setRooms((prev) => [built, ...prev]);
              setActiveRoom(built);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load chats:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadChatData();
    return () => {
      mounted = false;
    };
  }, [uid, initialFriend, initialCreateGroup]);

  // Global realtime listener for room list previews & updates
  useEffect(() => {
    if (!uid) return;

    const listChannel = supabase
      .channel(`squad_modal_list_${uid}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages" },
        (payload) => {
          if (payload?.new) {
            updateRoomLastMessage(payload.new);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "chat_messages" },
        (payload) => {
          if (payload?.new) {
            updateRoomLastMessage(payload.new);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(listChannel);
    };
  }, [uid, updateRoomLastMessage]);

  const activeRoomId = activeRoom?.id;

  useEffect(() => {
    if (!activeRoomId) return;
    let mounted = true;

    const hydrateMetadata = (rows) => {
      const nextReactions = {};
      const nextEdited = {};
      for (const r of rows || []) {
        if (r.reactions && typeof r.reactions === "object") {
          nextReactions[r.id] = parseReactionMap(r.reactions);
        }
        if (!isMessageUnsent(r) && (r.edited_at || r.is_edited)) {
          nextEdited[r.id] = true;
        }
      }
      setLocalReactions((prev) => ({ ...prev, ...nextReactions }));
      setEditedIds((prev) => ({ ...prev, ...nextEdited }));
    };

    const loadMessages = async () => {
      const { data } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("room_id", activeRoomId)
        .order("created_at", { ascending: true })
        .limit(100);

      if (mounted) {
        const list = data || [];
        setMessages(list);
        hydrateMetadata(list);
        if (onMessagesRead) onMessagesRead();
      }
    };

    loadMessages();

    const channel = supabase
      .channel(`room_live_${activeRoomId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `room_id=eq.${activeRoomId}`,
        },
        (payload) => {
          if (!mounted || !payload.new) return;
          setMessages((prev) => {
            if (prev.some((m) => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
          hydrateMetadata([payload.new]);
          updateRoomLastMessage(payload.new);
          if (onMessagesRead) onMessagesRead();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "chat_messages",
          filter: `room_id=eq.${activeRoomId}`,
        },
        (payload) => {
          if (!mounted || !payload.new) return;
          const updated = payload.new;
          setMessages((prev) =>
            prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m))
          );
          if (isMessageUnsent(updated)) {
            setEditedIds((prev) => {
              const copy = { ...prev };
              delete copy[updated.id];
              return copy;
            });
          }
          hydrateMetadata([updated]);
          updateRoomLastMessage(updated);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "chat_messages",
          filter: `room_id=eq.${activeRoomId}`,
        },
        (payload) => {
          if (!mounted || !payload.old?.id) return;
          setMessages((prev) => prev.filter((m) => m.id !== payload.old.id));
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [activeRoomId, onMessagesRead, updateRoomLastMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const syncRoomState = (updatedRoom) => {
    setRooms((prev) =>
      prev.map((r) => (r.id === updatedRoom.id ? updatedRoom : r))
    );
    setActiveRoom((prev) =>
      prev?.id === updatedRoom.id ? updatedRoom : prev
    );
  };

  const openCropForFile = async (file, target) => {
    if (!file) return;
    const rawUrl = await readRawImageDataUrl(file);
    setCropZoom(1.1);
    setCropPan({ x: 0, y: 0 });
    setCropSession({ rawUrl, target });
  };

  const applyCroppedGroupPhoto = async (dataUrl, target) => {
    if (target === "create") {
      setNewGroupAvatar(dataUrl);
      return;
    }

    if (target === "existing" && activeRoom?.is_group && isRoomAdmin(activeRoom)) {
      setGroupSaving(true);
      try {
        const { error } = await supabase
          .from("chat_rooms")
          .update({ avatar_url: dataUrl })
          .eq("id", activeRoom.id);

        if (error) {
          console.warn("Group avatar_url update note:", error.message);
        }

        syncRoomState({
          ...activeRoom,
          avatar_url: dataUrl,
          avatarUrl: dataUrl,
        });
      } catch (err) {
        alert("Could not update group image: " + err.message);
      } finally {
        setGroupSaving(false);
      }
    }
  };

  const handleRemoveExistingGroupPhoto = async () => {
    if (!activeRoom?.is_group || !isRoomAdmin(activeRoom) || groupSaving) return;
    if (!window.confirm(`Remove the group photo for "${activeRoom.displayName}"?`)) {
      return;
    }

    setGroupSaving(true);
    try {
      const { error } = await supabase
        .from("chat_rooms")
        .update({ avatar_url: null })
        .eq("id", activeRoom.id);

      if (error) {
        console.warn("Group avatar_url remove note:", error.message);
      }

      syncRoomState({
        ...activeRoom,
        avatar_url: null,
        avatarUrl: null,
      });
    } catch (err) {
      alert("Could not remove group image: " + err.message);
    } finally {
      setGroupSaving(false);
    }
  };

  const handleConfirmCrop = async () => {
    if (!cropSession) return;
    const cropped = await renderCroppedSquareDataUrl(
      cropSession.rawUrl,
      cropZoom,
      cropPan.x,
      cropPan.y,
      480
    );
    const target = cropSession.target;
    setCropSession(null);
    await applyCroppedGroupPhoto(cropped, target);
  };

  const handleOpenPersonProfile = async (person) => {
    if (!person?.id) return;
    setProfileModalTarget(person);
    setProfileConnection(null);

    try {
      const [{ data: prof }, { data: conn }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", person.id).maybeSingle(),
        uid
          ? supabase
              .from("friend_connections")
              .select("*")
              .or(
                `and(user_id.eq.${uid},friend_id.eq.${person.id}),and(user_id.eq.${person.id},friend_id.eq.${uid})`
              )
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (prof) {
        setProfileModalTarget((prev) =>
          prev?.id === person.id ? { ...prev, ...prof } : prev
        );
      }
      if (conn) {
        setProfileConnection(conn);
      }
    } catch (err) {
      console.error("Failed to fetch full profile:", err);
    }
  };

  const handleOpenZoom = (url, title, initial = "A") => {
    setZoomImage({
      url: url || null,
      title: title || "Photo",
      initial: (initial || "A").charAt(0).toUpperCase(),
    });
  };

  const handleOpenOrStartDm = async (friend) => {
    if (!uid || !friend?.id || dmBusyId) return;

    const existing = rooms.find(
      (r) => !r.is_group && r.members.some((m) => m.id === friend.id)
    );
    if (existing) {
      handleSelectRoom(existing);
      return;
    }

    setDmBusyId(friend.id);
    try {
      const { data: newRoom, error: roomErr } = await supabase
        .from("chat_rooms")
        .insert({ name: null, is_group: false, created_by: uid })
        .select()
        .single();

      if (roomErr || !newRoom) {
        throw roomErr || new Error("Failed to create 1-on-1 chat room.");
      }

      const { error: memErr } = await supabase.from("chat_room_members").insert([
        { room_id: newRoom.id, user_id: uid },
        { room_id: newRoom.id, user_id: friend.id },
      ]);

      if (memErr) throw memErr;

      const other = {
        id: friend.id,
        full_name: friend.full_name || "Friend",
        avatar_url: friend.avatar_url || null,
        friend_code: friend.friend_code || null,
      };

      const built = {
        ...newRoom,
        admin_ids: [uid],
        members: [{ id: uid, full_name: "You" }, other],
        otherMember: other,
        displayName: other.full_name,
        avatarUrl: other.avatar_url,
        lastMessagePreview: null,
        lastMessageAt: newRoom.created_at || new Date().toISOString(),
      };

      setRooms((prev) => [built, ...prev]);
      handleSelectRoom(built);
    } catch (err) {
      alert("Could not start 1-on-1 chat: " + err.message);
    } finally {
      setDmBusyId("");
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    const cleanName = groupName.trim();
    if (!cleanName || selectedMemberIds.length < 1 || groupBusy || !uid) return;

    setGroupBusy(true);
    try {
      const basePayload = {
        name: cleanName,
        is_group: true,
        created_by: uid,
      };

      let { data: newRoom, error } = await supabase
        .from("chat_rooms")
        .insert({
          ...basePayload,
          avatar_url: newGroupAvatar || null,
          admin_ids: [uid],
        })
        .select()
        .single();

      if (error) {
        const fallback = await supabase
          .from("chat_rooms")
          .insert(basePayload)
          .select()
          .single();
        newRoom = fallback.data;
        error = fallback.error;
      }

      if (error || !newRoom) throw error || new Error("Failed to create group");

      const allIds = Array.from(new Set([uid, ...selectedMemberIds]));
      const { error: memErr } = await supabase
        .from("chat_room_members")
        .insert(allIds.map((id) => ({ room_id: newRoom.id, user_id: id })));

      if (memErr) throw memErr;

      const members = allIds.map((id) => {
        if (id === uid) return { id, full_name: "You" };
        const f = friends.find((fr) => fr.id === id);
        return f || { id, full_name: "Member" };
      });

      const built = {
        ...newRoom,
        avatar_url: newGroupAvatar || newRoom.avatar_url || null,
        admin_ids:
          Array.isArray(newRoom.admin_ids) && newRoom.admin_ids.length > 0
            ? newRoom.admin_ids
            : [uid],
        members,
        otherMember: null,
        displayName: cleanName,
        avatarUrl: newGroupAvatar || newRoom.avatar_url || null,
        lastMessagePreview: null,
        lastMessageAt: newRoom.created_at || new Date().toISOString(),
      };

      setRooms((prev) => [built, ...prev]);
      setActiveRoom(built);
      setCreatingGroup(false);
      setStartingDm(false);
      setShowEmojis(false);
      setGroupName("");
      setNewGroupAvatar(null);
      setSelectedMemberIds([]);
    } catch (err) {
      alert("Could not create group: " + err.message);
    } finally {
      setGroupBusy(false);
    }
  };

  const handleRenameGroup = async (e) => {
    e.preventDefault();
    if (!activeRoom?.is_group || !isRoomAdmin(activeRoom) || groupSaving) return;
    const trimmed = editingGroupName.trim();
    if (!trimmed) return;

    setGroupSaving(true);
    try {
      const { error } = await supabase
        .from("chat_rooms")
        .update({ name: trimmed })
        .eq("id", activeRoom.id);

      if (error) throw error;

      syncRoomState({
        ...activeRoom,
        name: trimmed,
        displayName: trimmed,
      });
    } catch (err) {
      alert("Could not rename group: " + err.message);
    } finally {
      setGroupSaving(false);
    }
  };

  const handleToggleAdmin = async (targetMemberId) => {
    if (!activeRoom?.is_group || !isRoomAdmin(activeRoom) || memberActionBusyId)
      return;
    if (targetMemberId === activeRoom.created_by) return;

    const currentAdmins = Array.isArray(activeRoom.admin_ids)
      ? activeRoom.admin_ids
      : activeRoom.created_by
      ? [activeRoom.created_by]
      : [];

    const alreadyAdmin = currentAdmins.includes(targetMemberId);
    const nextAdmins = alreadyAdmin
      ? currentAdmins.filter((id) => id !== targetMemberId)
      : Array.from(new Set([...currentAdmins, targetMemberId]));

    setMemberActionBusyId(targetMemberId);
    try {
      const { error } = await supabase
        .from("chat_rooms")
        .update({ admin_ids: nextAdmins })
        .eq("id", activeRoom.id);

      if (error) {
        console.warn("admin_ids column note:", error.message);
      }

      syncRoomState({
        ...activeRoom,
        admin_ids: nextAdmins,
      });
    } finally {
      setMemberActionBusyId("");
    }
  };

  const handleRemoveMember = async (targetMemberId) => {
    if (!activeRoom?.is_group || !isRoomAdmin(activeRoom) || memberActionBusyId)
      return;
    if (targetMemberId === uid || targetMemberId === activeRoom.created_by) return;

    setMemberActionBusyId(targetMemberId);
    try {
      const { error } = await supabase
        .from("chat_room_members")
        .delete()
        .eq("room_id", activeRoom.id)
        .eq("user_id", targetMemberId);

      if (error) throw error;

      const nextMembers = activeRoom.members.filter(
        (m) => m.id !== targetMemberId
      );
      const nextAdmins = (activeRoom.admin_ids || []).filter(
        (id) => id !== targetMemberId
      );

      syncRoomState({
        ...activeRoom,
        members: nextMembers,
        admin_ids: nextAdmins,
      });
    } catch (err) {
      alert("Could not remove member: " + err.message);
    } finally {
      setMemberActionBusyId("");
    }
  };

  const handleAddMembersToGroup = async () => {
    if (
      !activeRoom?.is_group ||
      !isRoomAdmin(activeRoom) ||
      addMemberIds.length === 0 ||
      groupSaving
    ) {
      return;
    }

    setGroupSaving(true);
    try {
      const rows = addMemberIds.map((id) => ({
        room_id: activeRoom.id,
        user_id: id,
      }));
      const { error } = await supabase.from("chat_room_members").insert(rows);
      if (error) throw error;

      const addedProfiles = addMemberIds.map(
        (id) =>
          friends.find((f) => f.id === id) || { id, full_name: "Member" }
      );
      const existingIds = new Set(activeRoom.members.map((m) => m.id));
      const mergedMembers = [
        ...activeRoom.members,
        ...addedProfiles.filter((p) => !existingIds.has(p.id)),
      ];

      syncRoomState({
        ...activeRoom,
        members: mergedMembers,
      });
      setAddMemberIds([]);
    } catch (err) {
      alert("Could not add members: " + err.message);
    } finally {
      setGroupSaving(false);
    }
  };

  const handleLeaveGroup = async () => {
    if (!activeRoom?.is_group || !uid || groupSaving) return;
    if (!window.confirm(`Leave "${activeRoom.displayName}"?`)) return;

    setGroupSaving(true);
    try {
      const { error } = await supabase
        .from("chat_room_members")
        .delete()
        .eq("room_id", activeRoom.id)
        .eq("user_id", uid);

      if (error) throw error;

      const leftId = activeRoom.id;
      setRooms((prev) => prev.filter((r) => r.id !== leftId));
      setActiveRoom(null);
      setGroupInfoOpen(false);
    } catch (err) {
      alert("Could not leave group: " + err.message);
    } finally {
      setGroupSaving(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!activeRoom?.is_group || !isRoomAdmin(activeRoom) || groupSaving) return;
    if (
      !window.confirm(
        `Delete group "${activeRoom.displayName}" for everyone? This cannot be undone.`
      )
    ) {
      return;
    }

    setGroupSaving(true);
    try {
      await supabase
        .from("chat_messages")
        .delete()
        .eq("room_id", activeRoom.id);
      await supabase
        .from("chat_room_members")
        .delete()
        .eq("room_id", activeRoom.id);
      const { error } = await supabase
        .from("chat_rooms")
        .delete()
        .eq("id", activeRoom.id);
      if (error) throw error;

      const deletedId = activeRoom.id;
      setRooms((prev) => prev.filter((r) => r.id !== deletedId));
      setActiveRoom(null);
      setGroupInfoOpen(false);
    } catch (err) {
      alert("Could not delete group: " + err.message);
    } finally {
      setGroupSaving(false);
    }
  };

  const getSenderMember = (senderId) => {
    if (senderId === uid) return { id: uid, full_name: "You" };
    return (
      activeRoom?.members?.find((m) => m.id === senderId) || {
        id: senderId,
        full_name: "Friend",
      }
    );
  };

  const getMessageReactions = (msg) => {
    if (localReactions[msg.id]) return localReactions[msg.id];
    return parseReactionMap(msg.reactions);
  };

  const handleToggleReaction = async (msg, emoji) => {
    if (!uid || !msg?.id || isMessageUnsent(msg)) return;
    setReactionPickerMsgId(null);

    const prevMap = getMessageReactions(msg);
    const currentMap = parseReactionMap(prevMap);
    const existingUsers = Array.isArray(currentMap[emoji])
      ? currentMap[emoji]
      : [];
    const hasReacted = existingUsers.includes(uid);
    const nextUsers = hasReacted
      ? existingUsers.filter((id) => id !== uid)
      : [...existingUsers, uid];

    const nextMap = { ...currentMap };
    if (nextUsers.length > 0) {
      nextMap[emoji] = Array.from(new Set(nextUsers));
    } else {
      delete nextMap[emoji];
    }

    setLocalReactions((prev) => ({ ...prev, [msg.id]: nextMap }));
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, reactions: nextMap } : m))
    );

    const { data: updatedRow, error } = await supabase
      .from("chat_messages")
      .update({ reactions: nextMap })
      .eq("id", msg.id)
      .select("*")
      .maybeSingle();

    if (error || !updatedRow) {
      setLocalReactions((prev) => ({ ...prev, [msg.id]: prevMap }));
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, reactions: prevMap } : m))
      );
      alert(
        "Reaction failed to save: " +
          (error?.message || "Check UPDATE policy on chat_messages")
      );
      return;
    }

    const clean = parseReactionMap(updatedRow.reactions);
    setLocalReactions((prev) => ({ ...prev, [msg.id]: clean }));
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, reactions: clean } : m))
    );
  };

  const handleCopyMessage = async (msg) => {
    if (isMessageUnsent(msg)) return;
    const textToCopy = msg?.audio_data
      ? "Voice message"
      : String(msg?.content || "");
    if (!textToCopy) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const area = document.createElement("textarea");
        area.value = textToCopy;
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
      }
      setCopiedMsgId(msg.id);
      setTimeout(() => {
        setCopiedMsgId((curr) => (curr === msg.id ? null : curr));
      }, 1500);
    } catch {
      alert("Could not copy message.");
    }
  };

  const handleStartEditMessage = (msg) => {
    if (!canEditMessage(msg, uid)) {
      alert("Messages can only be edited within 1 hour of sending.");
      return;
    }
    setEditingMsgId(msg.id);
    setEditingText(msg.content || "");
    setReactionPickerMsgId(null);
  };

  const handleSaveEditMessage = async (e, msg) => {
    e.preventDefault();
    const trimmed = editingText.trim();
    if (!trimmed || !msg?.id || savingEdit) return;
    if (!canEditMessage(msg, uid)) {
      alert("Edit window (1 hour) has expired for this message.");
      setEditingMsgId(null);
      return;
    }

    setSavingEdit(true);
    try {
      const editedIso = new Date().toISOString();
      const { data: updatedRow, error } = await supabase
        .from("chat_messages")
        .update({ content: trimmed, edited_at: editedIso })
        .eq("id", msg.id)
        .eq("sender_id", uid)
        .select("*")
        .maybeSingle();

      if (error || !updatedRow) {
        throw (
          error ||
          new Error("Edit did not persist (check UPDATE policy on chat_messages)")
        );
      }

      const finalMsg = { ...msg, ...updatedRow };
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? finalMsg : m))
      );
      setEditedIds((prev) => ({ ...prev, [msg.id]: true }));
      updateRoomLastMessage(finalMsg);
      setEditingMsgId(null);
      setEditingText("");
    } catch (err) {
      alert("Could not edit message: " + err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleUnsendMessage = async (msg) => {
    if (!msg?.id || !uid || unsendingMsgId) return;
    if (!canUnsendMessage(msg, uid)) {
      alert("Messages can only be unsent within 1 hour of sending.");
      return;
    }

    setUnsendingMsgId(msg.id);
    try {
      const unsentIso = new Date().toISOString();
      const { data: updatedRow, error } = await supabase
        .from("chat_messages")
        .update({
          content: "Message unsent",
          audio_data: null,
          unsent_at: unsentIso,
        })
        .eq("id", msg.id)
        .eq("sender_id", uid)
        .select("*")
        .maybeSingle();

      if (error || !updatedRow) {
        throw (
          error ||
          new Error(
            "Unsend did not persist (check UPDATE policy on chat_messages)"
          )
        );
      }

      const finalUnsentMsg = {
        ...msg,
        ...updatedRow,
        content: "Message unsent",
        audio_data: null,
        unsent_at: updatedRow.unsent_at || unsentIso,
      };

      if (editingMsgId === msg.id) {
        setEditingMsgId(null);
        setEditingText("");
      }
      if (replyToMsg?.id === msg.id) {
        setReplyToMsg(null);
      }
      setReactionPickerMsgId(null);
      setEditedIds((prev) => {
        const copy = { ...prev };
        delete copy[msg.id];
        return copy;
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? finalUnsentMsg : m))
      );
      updateRoomLastMessage(finalUnsentMsg);
    } catch (err) {
      alert("Could not unsend message: " + err.message);
    } finally {
      setUnsendingMsgId(null);
    }
  };

  const handleForwardMessageToRoom = async (targetRoom) => {
    if (
      !forwardMsgTarget ||
      isMessageUnsent(forwardMsgTarget) ||
      !targetRoom?.id ||
      !uid ||
      forwardingRoomId
    ) {
      return;
    }

    setForwardingRoomId(targetRoom.id);
    try {
      const payload = {
        room_id: targetRoom.id,
        sender_id: uid,
        content: forwardMsgTarget.audio_data
          ? `Forwarded Voice Note`
          : `Forwarded: ${forwardMsgTarget.content}`,
        ...(forwardMsgTarget.audio_data
          ? { audio_data: forwardMsgTarget.audio_data }
          : {}),
      };

      const { data, error } = await supabase
        .from("chat_messages")
        .insert(payload)
        .select()
        .single();

      if (error) throw error;

      setForwardMsgTarget(null);
      if (data) {
        updateRoomLastMessage(data);
      }
      if (targetRoom.id === activeRoom?.id && data) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.id) ? prev : [...prev, data]
        );
      } else {
        handleSelectRoom(targetRoom);
      }
    } catch (err) {
      alert("Could not forward message: " + err.message);
    } finally {
      setForwardingRoomId(null);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const rawText = draft.trim();
    if (!rawText || !activeRoom?.id || !uid || sending) return;

    const replySenderName = replyToMsg
      ? getSenderMember(replyToMsg.sender_id)?.full_name || "Friend"
      : null;
    const replySnippet = replyToMsg
      ? isMessageUnsent(replyToMsg)
        ? "Message unsent"
        : replyToMsg.audio_data
        ? "Voice message"
        : String(replyToMsg.content || "").slice(0, 90)
      : null;

    const finalContent = replyToMsg
      ? `Replying to ${replySenderName} ("${replySnippet}"): ${rawText}`
      : rawText;

    setSending(true);
    setDraft("");
    setReplyToMsg(null);
    setShowEmojis(false);
    try {
      const { data, error } = await supabase
        .from("chat_messages")
        .insert({
          room_id: activeRoom.id,
          sender_id: uid,
          content: finalContent,
        })
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.id) ? prev : [...prev, data]
        );
        updateRoomLastMessage(data);
      }
    } catch (err) {
      alert("Could not send message: " + err.message);
      setDraft(rawText);
    } finally {
      setSending(false);
    }
  };

  const handleStartRecording = async () => {
    if (!activeRoom?.id || !uid || recording || sending) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      alert("Voice recording is not supported in this browser.");
      return;
    }

    setShowEmojis(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];
      cancelRecordingRef.current = false;

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (evt) => {
        if (evt.data && evt.data.size > 0) {
          audioChunksRef.current.push(evt.data);
        }
      };

      recorder.onstop = async () => {
        stopMediaTracks();
        setRecording(false);
        setRecordSeconds(0);

        if (cancelRecordingRef.current || audioChunksRef.current.length === 0) {
          audioChunksRef.current = [];
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        audioChunksRef.current = [];

        setSending(true);
        try {
          const base64Audio = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(audioBlob);
          });

          const { data, error } = await supabase
            .from("chat_messages")
            .insert({
              room_id: activeRoom.id,
              sender_id: uid,
              content: "Voice message",
              audio_data: base64Audio,
            })
            .select()
            .single();

          if (error) throw error;
          if (data) {
            setMessages((prev) =>
              prev.some((m) => m.id === data.id) ? prev : [...prev, data]
            );
            updateRoomLastMessage(data);
          }
        } catch (err) {
          alert("Could not send voice message: " + err.message);
        } finally {
          setSending(false);
        }
      };

      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      alert("Microphone access denied: " + err.message);
      stopMediaTracks();
    }
  };

  const handleStopAndSendRecording = () => {
    if (mediaRecorderRef.current && recording) {
      cancelRecordingRef.current = false;
      mediaRecorderRef.current.stop();
    }
  };

  const handleCancelRecording = () => {
    if (mediaRecorderRef.current && recording) {
      cancelRecordingRef.current = true;
      mediaRecorderRef.current.stop();
    }
  };

  const toggleGroupMember = (id) => {
    setSelectedMemberIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const filteredDmFriends = friends.filter((f) =>
    (f.full_name || "").toLowerCase().includes(dmSearch.trim().toLowerCase())
  );

  const rightPaneOpen = Boolean(activeRoom || creatingGroup || startingDm);
  const currentUserIsAdmin = activeRoom?.is_group && isRoomAdmin(activeRoom);
  const activeRoomAvatar =
    activeRoom?.avatarUrl || activeRoom?.avatar_url || null;
  const nonMemberFriends = activeRoom?.is_group
    ? friends.filter((f) => !activeRoom.members.some((m) => m.id === f.id))
    : [];

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="max-w-4xl w-full h-[82vh] max-h-[680px] bg-[#0f172a] border border-white/15 rounded-3xl shadow-2xl text-white flex flex-col overflow-hidden"
        >
          {/* Top Modal Bar */}
          <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-slate-950/70">
            <div className="flex items-center gap-2.5">
              <MessageCircle className="w-5 h-5 text-emerald-400" />
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-white">
                  Squad Messages
                </h3>
                <p className="text-[11px] text-slate-400">
                  1-on-1 Direct Chats, Group Chats, Profiles & Voice Notes
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setStartingDm(true);
                  setCreatingGroup(false);
                  setShowEmojis(false);
                  setActiveRoom(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" /> 1-on-1 Chat
              </button>

              <button
                type="button"
                onClick={() => {
                  setCreatingGroup(true);
                  setStartingDm(false);
                  setShowEmojis(false);
                  setActiveRoom(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New Group
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main 2-Pane Layout */}
          <div className="flex-1 min-h-0 flex">
            {/* LEFT PANE: Rooms & Friends List */}
            <div
              className={`${
                rightPaneOpen ? "hidden sm:flex" : "flex"
              } w-full sm:w-72 border-r border-white/10 flex-col bg-slate-950/40 overflow-y-auto p-3 space-y-4`}
            >
              {loading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  Loading chats...
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2">
                      Recent Chats ({rooms.length})
                    </p>
                    {rooms.length === 0 ? (
                      <p className="text-xs text-slate-500 px-2 py-2">
                        No chats yet. Click <strong>1-on-1 Chat</strong> or pick
                        a friend below!
                      </p>
                    ) : (
                      rooms.map((room) => {
                        const isSel = activeRoom?.id === room.id;
                        const roomImg = room.avatarUrl || room.avatar_url;
                        return (
                          <div
                            key={room.id}
                            className={`w-full p-2.5 rounded-2xl flex items-center gap-2.5 transition ${
                              isSel
                                ? "bg-emerald-500/20 border border-emerald-400/40"
                                : "hover:bg-white/5 border border-transparent"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenZoom(
                                  roomImg,
                                  room.displayName,
                                  room.displayName
                                )
                              }
                              title="Zoom photo"
                              className="w-9 h-9 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
                            >
                              {roomImg ? (
                                <img
                                  src={roomImg}
                                  alt={room.displayName}
                                  className="w-full h-full object-cover"
                                />
                              ) : room.is_group ? (
                                <Users className="w-4 h-4 text-amber-400" />
                              ) : (
                                <span className="text-xs font-extrabold text-emerald-300">
                                  {room.displayName.charAt(0).toUpperCase()}
                                </span>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSelectRoom(room)}
                              className="min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <p className="text-xs font-bold text-white truncate">
                                {room.displayName}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {room.lastMessagePreview ||
                                  (room.is_group
                                    ? `${room.members.length} members`
                                    : "1-on-1 Direct Message")}
                              </p>
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2">
                      1-on-1 Quick Chat ({friends.length})
                    </p>
                    {friends.length === 0 ? (
                      <p className="text-xs text-slate-500 px-2 py-2">
                        Accept a friend request in Family & Friends Squad to chat.
                      </p>
                    ) : (
                      friends.map((f) => (
                        <div
                          key={f.id}
                          className="p-2 rounded-xl hover:bg-white/5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenZoom(
                                  f.avatar_url,
                                  f.full_name || "Squad Member",
                                  f.full_name || "F"
                                )
                              }
                              title="Zoom profile photo"
                              className="w-8 h-8 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center overflow-hidden shrink-0 cursor-pointer"
                            >
                              {f.avatar_url ? (
                                <img
                                  src={f.avatar_url}
                                  alt={f.full_name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-xs font-bold text-amber-400">
                                  {(f.full_name || "F").charAt(0).toUpperCase()}
                                </span>
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={dmBusyId === f.id}
                              onClick={() => handleOpenOrStartDm(f)}
                              className="text-xs font-semibold text-slate-200 truncate text-left flex-1 cursor-pointer"
                            >
                              {f.full_name || "Squad Member"}
                            </button>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenPersonProfile(f)}
                              title={`View ${f.full_name || "member"}'s profile`}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-300 cursor-pointer"
                            >
                              <User className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={dmBusyId === f.id}
                              onClick={() => handleOpenOrStartDm(f)}
                              title="Open chat"
                              className="p-1.5 rounded-lg hover:bg-sky-500/20 text-sky-400/80 hover:text-sky-300 cursor-pointer"
                            >
                              {dmBusyId === f.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
                              ) : (
                                <MessageCircle className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>

            {/* RIGHT PANE */}
            <div
              className={`${
                rightPaneOpen ? "flex" : "hidden sm:flex"
              } flex-1 flex-col min-w-0 bg-slate-900/40 relative`}
            >
              {startingDm ? (
                <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStartingDm(false)}
                      className="sm:hidden p-1.5 rounded-lg bg-white/10 text-slate-300 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div>
                      <h4 className="text-base font-extrabold text-white">
                        Start a 1-on-1 Private Chat
                      </h4>
                      <p className="text-xs text-slate-400">
                        Pick any accepted friend to open a direct conversation or
                        view their profile.
                      </p>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={dmSearch}
                      onChange={(e) => setDmSearch(e.target.value)}
                      placeholder="Filter friends by name..."
                      className="w-full rounded-xl bg-slate-950 border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  {filteredDmFriends.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">
                      {friends.length === 0
                        ? "You have no accepted friends yet. Accept a friend request first!"
                        : "No friends match that name."}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {filteredDmFriends.map((f) => (
                        <div
                          key={f.id}
                          className="p-3 rounded-2xl bg-slate-950/70 border border-white/10 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenZoom(
                                  f.avatar_url,
                                  f.full_name || "Squad Member",
                                  f.full_name || "F"
                                )
                              }
                              title="Zoom profile photo"
                              className="w-10 h-10 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center overflow-hidden shrink-0 cursor-pointer"
                            >
                              {f.avatar_url ? (
                                <img
                                  src={f.avatar_url}
                                  alt={f.full_name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-sm font-extrabold text-amber-400">
                                  {(f.full_name || "F").charAt(0).toUpperCase()}
                                </span>
                              )}
                            </button>
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-white truncate">
                                {f.full_name || "Squad Member"}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {f.friend_code || "Squad Friend"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenPersonProfile(f)}
                              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <User className="w-3.5 h-3.5 text-emerald-400" />
                              Profile
                            </button>
                            <button
                              type="button"
                              disabled={dmBusyId === f.id}
                              onClick={() => handleOpenOrStartDm(f)}
                              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              {dmBusyId === f.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <MessageCircle className="w-3.5 h-3.5" />
                              )}
                              Chat
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : creatingGroup ? (
                <form
                  onSubmit={handleCreateGroup}
                  className="p-5 sm:p-6 space-y-4 overflow-y-auto"
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCreatingGroup(false)}
                      className="sm:hidden p-1.5 rounded-lg bg-white/10 text-slate-300"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <h4 className="text-base font-extrabold text-white">
                      Create Squad Group Chat
                    </h4>
                  </div>

                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        newGroupAvatar
                          ? handleOpenZoom(
                              newGroupAvatar,
                              groupName || "Group Photo",
                              groupName || "G"
                            )
                          : createGroupPhotoRef.current?.click()
                      }
                      className="w-16 h-16 rounded-2xl bg-slate-800 border border-emerald-400/30 flex items-center justify-center overflow-hidden shrink-0 cursor-pointer"
                    >
                      {newGroupAvatar ? (
                        <img
                          src={newGroupAvatar}
                          alt="Group avatar"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Users className="w-6 h-6 text-amber-400" />
                      )}
                    </button>
                    <div className="space-y-1.5">
                      <input
                        ref={createGroupPhotoRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) openCropForFile(file, "create");
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => createGroupPhotoRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5 text-emerald-400" />
                        {newGroupAvatar
                          ? "Crop / Change Photo"
                          : "Add & Crop Group Photo"}
                      </button>
                      {newGroupAvatar && (
                        <button
                          type="button"
                          onClick={() => setNewGroupAvatar(null)}
                          className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                        >
                          Remove photo
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">
                      Group Name
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder="e.g. Morning Runners, Family Fitness"
                      className="w-full rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-300">
                      Select Friends ({selectedMemberIds.length} selected)
                    </label>
                    {friends.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        You need at least one accepted friend to create a group.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {friends.map((f) => {
                          const checked = selectedMemberIds.includes(f.id);
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => toggleGroupMember(f.id)}
                              className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-left cursor-pointer ${
                                checked
                                  ? "border-emerald-400 bg-emerald-500/15"
                                  : "border-white/10 bg-slate-950/60 hover:border-white/25"
                              }`}
                            >
                              <span className="text-xs font-bold text-white truncate">
                                {f.full_name || "Friend"}
                              </span>
                              {checked && (
                                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={
                      !groupName.trim() ||
                      selectedMemberIds.length === 0 ||
                      groupBusy
                    }
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-40"
                  >
                    {groupBusy ? "Creating..." : "Create Group Chat"}
                  </button>
                </form>
              ) : activeRoom ? (
                <>
                  {/* Active Room Header */}
                  <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-slate-950/50">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveRoom(null)}
                        className="sm:hidden p-1.5 rounded-lg bg-white/10 text-slate-300 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleOpenZoom(
                            activeRoomAvatar,
                            activeRoom.displayName,
                            activeRoom.displayName
                          )
                        }
                        title="Zoom photo"
                        className="w-9 h-9 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center overflow-hidden shrink-0 cursor-pointer"
                      >
                        {activeRoomAvatar ? (
                          <img
                            src={activeRoomAvatar}
                            alt={activeRoom.displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : activeRoom.is_group ? (
                          <Users className="w-4 h-4 text-amber-400" />
                        ) : (
                          <span className="text-xs font-extrabold text-emerald-300">
                            {activeRoom.displayName.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </button>

                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-white truncate">
                          {activeRoom.displayName}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {activeRoom.is_group
                            ? `${activeRoom.members.length} members • ${activeRoom.members
                                .map((m) => m.full_name || "Member")
                                .join(", ")}`
                            : "1-on-1 Private Chat"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!activeRoom.is_group && activeRoom.otherMember && (
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenPersonProfile(activeRoom.otherMember)
                          }
                          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/40 text-xs font-bold text-slate-200 hover:text-emerald-300 flex items-center gap-1.5 cursor-pointer transition"
                        >
                          <User className="w-3.5 h-3.5 text-emerald-400" />
                          <span>View Profile</span>
                        </button>
                      )}

                      {activeRoom.is_group && (
                        <button
                          type="button"
                          onClick={() => {
                            setGroupInfoOpen((v) => {
                              const next = !v;
                              if (next) {
                                setEditingGroupName(
                                  activeRoom.name || activeRoom.displayName || ""
                                );
                                setAddMemberIds([]);
                              }
                              return next;
                            });
                          }}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                            groupInfoOpen
                              ? "bg-amber-400/20 border-amber-400/50 text-amber-300"
                              : "bg-white/10 hover:bg-white/15 border-white/10 text-slate-200"
                          }`}
                        >
                          <Settings className="w-3.5 h-3.5 text-amber-400" />
                          <span>Group Info</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* GROUP INFO & ADMIN MANAGEMENT DRAWER */}
                  {activeRoom.is_group && groupInfoOpen && (
                    <div className="p-4 border-b border-white/10 bg-slate-950/90 space-y-4 max-h-[60%] overflow-y-auto">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenZoom(
                                  activeRoomAvatar,
                                  activeRoom.displayName,
                                  activeRoom.displayName
                                )
                              }
                              className="w-14 h-14 rounded-2xl bg-slate-800 border border-emerald-400/30 flex items-center justify-center overflow-hidden cursor-pointer"
                            >
                              {activeRoomAvatar ? (
                                <img
                                  src={activeRoomAvatar}
                                  alt={activeRoom.displayName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Users className="w-6 h-6 text-amber-400" />
                              )}
                            </button>
                            {currentUserIsAdmin && (
                              <button
                                type="button"
                                onClick={() =>
                                  groupPhotoInputRef.current?.click()
                                }
                                disabled={groupSaving}
                                title="Crop & change group photo"
                                className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-emerald-400 text-slate-950 shadow cursor-pointer"
                              >
                                <Camera className="w-3 h-3" />
                              </button>
                            )}
                            <input
                              ref={groupPhotoInputRef}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (file) openCropForFile(file, "existing");
                              }}
                            />
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-white truncate">
                              {activeRoom.displayName}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {activeRoom.members.length} members •{" "}
                              {currentUserIsAdmin ? "You are Admin" : "Member"}
                            </p>
                            {currentUserIsAdmin && activeRoomAvatar && (
                              <button
                                type="button"
                                disabled={groupSaving}
                                onClick={handleRemoveExistingGroupPhoto}
                                className="mt-1 text-[11px] font-bold text-rose-400 hover:text-rose-300 hover:underline cursor-pointer disabled:opacity-40"
                              >
                                Remove group photo
                              </button>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setGroupInfoOpen(false)}
                          className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {currentUserIsAdmin && (
                        <form
                          onSubmit={handleRenameGroup}
                          className="flex items-center gap-2"
                        >
                          <Edit3 className="w-4 h-4 text-amber-400 shrink-0" />
                          <input
                            type="text"
                            maxLength={32}
                            value={editingGroupName}
                            onChange={(e) => setEditingGroupName(e.target.value)}
                            placeholder="New group name..."
                            className="flex-1 rounded-xl bg-slate-900 border border-white/15 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400"
                          />
                          <button
                            type="submit"
                            disabled={groupSaving || !editingGroupName.trim()}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-xs font-bold cursor-pointer disabled:opacity-40"
                          >
                            Save Name
                          </button>
                        </form>
                      )}

                      <div className="space-y-1.5">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                          Group Members ({activeRoom.members.length})
                        </p>
                        <div className="space-y-1.5">
                          {activeRoom.members.map((m) => {
                            const memberIsAdmin = isRoomAdmin(activeRoom, m.id);
                            const isSelf = m.id === uid;
                            const isCreator = m.id === activeRoom.created_by;
                            const mName =
                              m.full_name || (isSelf ? "You" : "Member");

                            return (
                              <div
                                key={m.id}
                                className="p-2 rounded-xl bg-slate-900/80 border border-white/10 flex items-center justify-between gap-2"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenZoom(m.avatar_url, mName, mName)
                                    }
                                    title="Zoom profile picture"
                                    className="w-8 h-8 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center overflow-hidden shrink-0 cursor-pointer"
                                  >
                                    {m.avatar_url ? (
                                      <img
                                        src={m.avatar_url}
                                        alt={mName}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <span className="text-xs font-bold text-amber-400">
                                        {mName.charAt(0).toUpperCase()}
                                      </span>
                                    )}
                                  </button>

                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleOpenPersonProfile({
                                            ...m,
                                            id: m.id,
                                            full_name: isSelf
                                              ? currentUser?.user_metadata
                                                  ?.full_name || "You"
                                              : m.full_name || "Member",
                                          })
                                        }
                                        className="text-xs font-bold text-white hover:text-emerald-300 truncate cursor-pointer text-left"
                                      >
                                        {mName}
                                      </button>
                                      {memberIsAdmin && (
                                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30">
                                          Admin
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  {!isSelf && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenPersonProfile(m)}
                                      title="View Profile"
                                      className="px-2 py-1 rounded-lg bg-white/5 hover:bg-emerald-500/20 text-[11px] font-bold text-slate-300 hover:text-emerald-300 cursor-pointer"
                                    >
                                      Profile
                                    </button>
                                  )}

                                  {currentUserIsAdmin &&
                                    !isSelf &&
                                    !isCreator && (
                                      <>
                                        <button
                                          type="button"
                                          disabled={memberActionBusyId === m.id}
                                          onClick={() => handleToggleAdmin(m.id)}
                                          title={
                                            memberIsAdmin
                                              ? "Remove Admin"
                                              : "Make Admin"
                                          }
                                          className="p-1.5 rounded-lg bg-white/5 hover:bg-amber-400/20 text-amber-300 cursor-pointer disabled:opacity-40"
                                        >
                                          {memberIsAdmin ? (
                                            <Shield className="w-3.5 h-3.5" />
                                          ) : (
                                            <ShieldCheck className="w-3.5 h-3.5" />
                                          )}
                                        </button>

                                        <button
                                          type="button"
                                          disabled={memberActionBusyId === m.id}
                                          onClick={() =>
                                            handleRemoveMember(m.id)
                                          }
                                          title="Remove from group"
                                          className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-rose-400 cursor-pointer disabled:opacity-40"
                                        >
                                          <UserMinus className="w-3.5 h-3.5" />
                                        </button>
                                      </>
                                    )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {currentUserIsAdmin && nonMemberFriends.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Add Friends to Group
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {nonMemberFriends.map((nf) => {
                              const picked = addMemberIds.includes(nf.id);
                              return (
                                <button
                                  key={nf.id}
                                  type="button"
                                  onClick={() =>
                                    setAddMemberIds((prev) =>
                                      prev.includes(nf.id)
                                        ? prev.filter((id) => id !== nf.id)
                                        : [...prev, nf.id]
                                    )
                                  }
                                  className={`px-2.5 py-1 rounded-xl text-xs font-bold border cursor-pointer ${
                                    picked
                                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                                      : "bg-slate-900 border-white/10 text-slate-300"
                                  }`}
                                >
                                  + {nf.full_name || "Friend"}
                                </button>
                              );
                            })}
                          </div>
                          {addMemberIds.length > 0 && (
                            <button
                              type="button"
                              disabled={groupSaving}
                              onClick={handleAddMembersToGroup}
                              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                            >
                              Add {addMemberIds.length} Member(s)
                            </button>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          disabled={groupSaving}
                          onClick={handleLeaveGroup}
                          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5 text-amber-400" />
                          Leave Group
                        </button>

                        {currentUserIsAdmin && (
                          <button
                            type="button"
                            disabled={groupSaving}
                            onClick={handleDeleteGroup}
                            className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete Group
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Messages Feed */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                    {messages.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-10">
                        Say hello or send a voice message to start!
                      </p>
                    ) : (
                      messages.map((msg, idx) => {
                        const isMe = msg.sender_id === uid;
                        const sender = getSenderMember(msg.sender_id);
                        const unsent = isMessageUnsent(msg);
                        const reactions = unsent ? {} : getMessageReactions(msg);
                        const isEdited =
                          !unsent &&
                          Boolean(
                            editedIds[msg.id] || msg.edited_at || msg.is_edited
                          );
                        const editable = canEditMessage(msg, uid);
                        const unsenable = canUnsendMessage(msg, uid);
                        const isEditingThis = editingMsgId === msg.id;

                        const currentDateObj = msg.created_at
                          ? new Date(msg.created_at)
                          : null;
                        const prevDateObj =
                          idx > 0 && messages[idx - 1]?.created_at
                            ? new Date(messages[idx - 1].created_at)
                            : null;

                        const currentDayKey =
                          currentDateObj && !Number.isNaN(currentDateObj.getTime())
                            ? getLocalDayKey(currentDateObj)
                            : null;
                        const prevDayKey =
                          prevDateObj && !Number.isNaN(prevDateObj.getTime())
                            ? getLocalDayKey(prevDateObj)
                            : null;

                        const showDateDivider =
                          currentDayKey && currentDayKey !== prevDayKey;

                        return (
                          <div key={msg.id} className="space-y-2">
                            {showDateDivider && (
                              <div className="flex items-center gap-2.5 my-2">
                                <div className="h-px bg-white/10 flex-1" />
                                <span className="px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-white/10 text-[10px] font-bold text-slate-300">
                                  {formatDateDivider(msg.created_at)}
                                </span>
                                <div className="h-px bg-white/10 flex-1" />
                              </div>
                            )}

                            <div
                              className={`group flex flex-col ${
                                isMe ? "items-end" : "items-start"
                              }`}
                            >
                              {activeRoom.is_group && !isMe && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenPersonProfile(sender)}
                                  className="text-[10px] font-bold text-slate-400 hover:text-emerald-300 mb-0.5 px-1 cursor-pointer"
                                >
                                  {sender.full_name || "Friend"}
                                </button>
                              )}

                              {/* Message Action Toolbar (Reply, React, Copy, Edit, Unsend, Forward) */}
                              {!unsent && (
                                <div className="flex items-center gap-1 mb-1 px-1 opacity-85 group-hover:opacity-100">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReplyToMsg(msg);
                                      setEditingMsgId(null);
                                    }}
                                    title="Reply to message"
                                    className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-emerald-300 cursor-pointer"
                                  >
                                    <Reply className="w-3 h-3" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReactionPickerMsgId((curr) =>
                                        curr === msg.id ? null : msg.id
                                      )
                                    }
                                    title="React with emoji"
                                    className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-amber-300 cursor-pointer"
                                  >
                                    <Smile className="w-3 h-3" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleCopyMessage(msg)}
                                    title="Copy message"
                                    className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-sky-300 cursor-pointer"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>

                                  {editable && (
                                    <button
                                      type="button"
                                      onClick={() => handleStartEditMessage(msg)}
                                      title="Edit message (available for 1 hour)"
                                      className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-amber-300 cursor-pointer"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                  )}

                                  {unsenable && (
                                    <button
                                      type="button"
                                      disabled={unsendingMsgId === msg.id}
                                      onClick={() => handleUnsendMessage(msg)}
                                      title="Unsend message (available for 1 hour)"
                                      className="p-1 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 cursor-pointer disabled:opacity-40"
                                    >
                                      {unsendingMsgId === msg.id ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Undo2 className="w-3 h-3" />
                                      )}
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => setForwardMsgTarget(msg)}
                                    title="Forward message"
                                    className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-emerald-300 cursor-pointer"
                                  >
                                    <Forward className="w-3 h-3" />
                                  </button>

                                  {copiedMsgId === msg.id && (
                                    <span className="text-[10px] font-bold text-emerald-400 px-1">
                                      Copied
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Inline Emoji Reaction Picker */}
                              {!unsent && reactionPickerMsgId === msg.id && (
                                <div className="flex items-center gap-1 mb-1 px-2 py-1 rounded-full bg-slate-950 border border-white/15 shadow-lg">
                                  {REACTION_EMOJIS.map((em) => (
                                    <button
                                      key={em}
                                      type="button"
                                      onClick={() => handleToggleReaction(msg, em)}
                                      className="text-sm hover:scale-125 transition-transform px-1 cursor-pointer"
                                    >
                                      {em}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {/* Message Bubble, Unsent Placeholder, or Inline Edit Form */}
                              {unsent ? (
                                <div className="max-w-[82%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm italic bg-slate-900/80 text-slate-400 border border-white/10">
                                  Message unsent
                                </div>
                              ) : isEditingThis ? (
                                <form
                                  onSubmit={(e) => handleSaveEditMessage(e, msg)}
                                  className="max-w-[85%] w-full sm:w-80 bg-slate-950 border border-emerald-400/50 rounded-2xl p-2.5 space-y-2"
                                >
                                  <input
                                    type="text"
                                    value={editingText}
                                    onChange={(e) => setEditingText(e.target.value)}
                                    className="w-full rounded-xl bg-slate-900 border border-white/15 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400"
                                  />
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingMsgId(null);
                                        setEditingText("");
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold text-slate-300 cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="submit"
                                      disabled={savingEdit || !editingText.trim()}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 text-[11px] font-extrabold cursor-pointer disabled:opacity-40"
                                    >
                                      {savingEdit ? "Saving..." : "Save"}
                                    </button>
                                  </div>
                                </form>
                              ) : (
                                <div
                                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm leading-relaxed ${
                                    isMe
                                      ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-semibold"
                                      : "bg-slate-800 text-slate-100 border border-white/10"
                                  }`}
                                >
                                  {msg.audio_data ? (
                                    <div className="flex flex-col gap-1">
                                      <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-80 flex items-center gap-1">
                                        <Mic className="w-3 h-3" /> Voice Note
                                      </span>
                                      <audio
                                        controls
                                        src={msg.audio_data}
                                        className="h-8 w-52 max-w-full"
                                      />
                                    </div>
                                  ) : (
                                    msg.content
                                  )}
                                </div>
                              )}

                              {/* Existing Reaction Chips */}
                              {Object.keys(reactions).length > 0 && (
                                <div className="flex flex-wrap items-center gap-1 mt-1 px-1">
                                  {Object.entries(reactions).map(
                                    ([emoji, users]) => {
                                      const iReacted = users.includes(uid);
                                      return (
                                        <button
                                          key={emoji}
                                          type="button"
                                          onClick={() =>
                                            handleToggleReaction(msg, emoji)
                                          }
                                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border flex items-center gap-1 cursor-pointer ${
                                            iReacted
                                              ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                                              : "bg-slate-900/90 border-white/10 text-slate-300 hover:border-white/25"
                                          }`}
                                        >
                                          <span>{emoji}</span>
                                          <span>{users.length}</span>
                                        </button>
                                      );
                                    }
                                  )}
                                </div>
                              )}

                              <span className="text-[9px] text-slate-400 mt-0.5 px-1">
                                {formatMsgDateTime(msg.created_at)}
                                {isEdited ? " • (edited)" : ""}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={bottomRef} />
                  </div>

                  {/* Active Reply Banner */}
                  {replyToMsg && !recording && (
                    <div className="px-3.5 py-2 border-t border-white/10 bg-slate-950/90 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <CornerUpLeft className="w-4 h-4 text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[10px] font-extrabold text-emerald-300 truncate">
                            Replying to{" "}
                            {getSenderMember(replyToMsg.sender_id)?.full_name ||
                              "Friend"}
                          </p>
                          <p className="text-xs text-slate-300 truncate">
                            {isMessageUnsent(replyToMsg)
                              ? "Message unsent"
                              : replyToMsg.audio_data
                              ? "Voice message"
                              : replyToMsg.content}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReplyToMsg(null)}
                        className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Emoji Picker Popover */}
                  {showEmojis && (
                    <div className="px-3 py-2.5 border-t border-white/10 bg-slate-950/95 grid grid-cols-8 gap-1.5">
                      {QUICK_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setDraft((prev) => prev + em)}
                          className="text-lg hover:bg-white/10 rounded-lg py-1 transition cursor-pointer"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Message, Emoji & Voice Composer */}
                  {recording ? (
                    <div className="p-3 border-t border-white/10 flex items-center justify-between gap-2 bg-rose-950/40">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-rose-300">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                        Recording voice note... {formatDuration(recordSeconds)}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCancelRecording}
                          title="Cancel recording"
                          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleStopAndSendRecording}
                          title="Stop & Send Voice Note"
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Square className="w-3.5 h-3.5 fill-current" /> Send
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSendMessage}
                      className="p-3 border-t border-white/10 flex items-center gap-2 bg-slate-950/60"
                    >
                      <button
                        type="button"
                        onClick={() => setShowEmojis((v) => !v)}
                        title="Add Emoji"
                        className={`p-2.5 rounded-xl transition cursor-pointer ${
                          showEmojis
                            ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                            : "bg-white/10 hover:bg-white/20 text-slate-300"
                        }`}
                      >
                        <Smile className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={handleStartRecording}
                        disabled={sending}
                        title="Record Voice Message"
                        className="p-2.5 rounded-xl bg-white/10 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 transition cursor-pointer disabled:opacity-40"
                      >
                        <Mic className="w-4 h-4" />
                      </button>

                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={
                          replyToMsg
                            ? "Write your reply..."
                            : "Type a message, pick emoji, or tap mic..."
                        }
                        className="flex-1 rounded-xl bg-slate-900 border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-emerald-400"
                      />

                      <button
                        type="submit"
                        disabled={!draft.trim() || sending}
                        className="p-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 cursor-pointer disabled:opacity-40"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  )}
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-3">
                  <MessageCircle className="w-10 h-10 text-emerald-400/70" />
                  <p className="text-sm font-bold text-slate-200">
                    Start a 1-on-1 or Group Chat
                  </p>
                  <p className="text-xs text-slate-400 max-w-xs">
                    Send text, emojis, or voice messages to any accepted friend, or
                    create a squad group.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setStartingDm(true)}
                      className="px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Start 1-on-1 Chat
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreatingGroup(true)}
                      className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> New Group
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FORWARD MESSAGE PICKER MODAL */}
      {forwardMsgTarget && (
        <div
          className="fixed inset-0 z-[66] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setForwardMsgTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-sm w-full bg-[#0f172a] border border-white/15 rounded-3xl p-5 shadow-2xl text-white space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                <Forward className="w-4 h-4 text-emerald-400" /> Forward Message
              </h4>
              <button
                type="button"
                onClick={() => setForwardMsgTarget(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 bg-slate-950/80 border border-white/10 rounded-xl p-2.5 truncate">
              {forwardMsgTarget.audio_data
                ? "Voice message"
                : forwardMsgTarget.content}
            </p>

            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {rooms.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  No destination chats available.
                </p>
              ) : (
                rooms.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    disabled={Boolean(forwardingRoomId)}
                    onClick={() => handleForwardMessageToRoom(r)}
                    className="w-full p-2.5 rounded-xl bg-slate-900 hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-400/40 flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-40"
                  >
                    <span className="text-xs font-bold text-white truncate">
                      {r.displayName}
                    </span>
                    {forwardingRoomId === r.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                    ) : (
                      <Send className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* CROP & ADJUST GROUP PICTURE MODAL */}
      {cropSession && (
        <div
          className="fixed inset-0 z-[65] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setCropSession(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-sm w-full bg-[#0f172a] border border-white/15 rounded-3xl p-5 shadow-2xl text-white space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                <Move className="w-4 h-4 text-emerald-400" /> Crop & Adjust Group
                Photo
              </h4>
              <button
                type="button"
                onClick={() => setCropSession(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              onPointerDown={(e) => {
                setDraggingCrop(true);
                dragStartRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  panX: cropPan.x,
                  panY: cropPan.y,
                };
              }}
              onPointerMove={(e) => {
                if (!draggingCrop) return;
                const dx = e.clientX - dragStartRef.current.x;
                const dy = e.clientY - dragStartRef.current.y;
                setCropPan({
                  x: Math.max(-90, Math.min(90, dragStartRef.current.panX + dx)),
                  y: Math.max(-90, Math.min(90, dragStartRef.current.panY + dy)),
                });
              }}
              onPointerUp={() => setDraggingCrop(false)}
              onPointerCancel={() => setDraggingCrop(false)}
              className="w-60 h-60 mx-auto rounded-2xl overflow-hidden border-2 border-emerald-400/60 bg-slate-900 relative flex items-center justify-center touch-none cursor-grab active:cursor-grabbing select-none"
            >
              <img
                src={cropSession.rawUrl}
                alt="Crop preview"
                draggable={false}
                style={{
                  transform: `translate(${cropPan.x}px, ${cropPan.y}px) scale(${cropZoom})`,
                }}
                className="w-full h-full object-cover pointer-events-none"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Zoom</span>
                <span className="font-bold text-emerald-300">
                  {cropZoom.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="2.5"
                step="0.05"
                value={cropZoom}
                onChange={(e) => setCropZoom(Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Drag image to reposition</span>
                <button
                  type="button"
                  onClick={() => {
                    setCropZoom(1.1);
                    setCropPan({ x: 0, y: 0 });
                  }}
                  className="text-amber-300 hover:underline cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setCropSession(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCrop}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Apply Crop
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL LEADERBOARD-STYLE PROFILE MODAL */}
      <FriendProfileModal
        isOpen={Boolean(profileModalTarget)}
        onClose={() => {
          setProfileModalTarget(null);
          setProfileConnection(null);
        }}
        currentUser={currentUser}
        friendProfile={profileModalTarget}
        connection={profileConnection}
        onOpenChat={(person) => handleOpenOrStartDm(person)}
        onSelectAnotherProfile={(person) => handleOpenPersonProfile(person)}
      />

      {/* ZOOM LIGHTBOX FOR ANY PROFILE OR GROUP PICTURE */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setZoomImage(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-sm w-full flex flex-col items-center gap-4"
          >
            <button
              type="button"
              onClick={() => setZoomImage(null)}
              className="self-end p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-full overflow-hidden border-4 border-emerald-400/70 bg-slate-900 flex items-center justify-center shadow-2xl">
              {zoomImage.url ? (
                <img
                  src={zoomImage.url}
                  alt={zoomImage.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-7xl font-extrabold text-amber-400">
                  {zoomImage.initial}
                </span>
              )}
            </div>

            <p className="text-base font-extrabold text-white flex items-center gap-1.5">
              <ZoomIn className="w-4 h-4 text-emerald-400" />
              {zoomImage.title}
            </p>
          </div>
        </div>
      )}
    </>
  );
}

export default function SquadChatModal({
  isOpen,
  onClose,
  currentUser,
  initialFriend = null,
  initialCreateGroup = false,
  onMessagesRead,
}) {
  if (!isOpen) return null;

  return (
    <SquadChatModalContent
      key={`${initialFriend?.id || "none"}_${initialCreateGroup ? "grp" : "dm"}`}
      onClose={onClose}
      currentUser={currentUser}
      initialFriend={initialFriend}
      initialCreateGroup={initialCreateGroup}
      onMessagesRead={onMessagesRead}
    />
  );
}