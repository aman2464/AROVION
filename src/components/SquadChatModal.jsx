import { useEffect, useRef, useState } from "react";
import { supabase } from "../supabaseClient";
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
} from "lucide-react";

const QUICK_EMOJIS = [
  "😀", "😂", "🥰", "😎", "🔥", "💪", "🏃", "🥗",
  "💧", "🎉", "👏", "🙌", "❤️", "👍", "🙏", "😴",
  "🤩", "😅", "🤯", "💯", "🏆", "⚡", "🧘", "🫶",
];

function formatMsgTime(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "";
  }
}

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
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

  // 1-on-1 DM Picker State
  const [startingDm, setStartingDm] = useState(false);
  const [dmSearch, setDmSearch] = useState("");
  const [dmBusyId, setDmBusyId] = useState("");

  // Create Group Chat State
  const [creatingGroup, setCreatingGroup] = useState(Boolean(initialCreateGroup));
  const [groupName, setGroupName] = useState("");
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [groupBusy, setGroupBusy] = useState(false);

  // Voice Message Recording State
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const recordTimerRef = useRef(null);
  const cancelRecordingRef = useRef(false);

  const bottomRef = useRef(null);
  const uid = currentUser?.id;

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

  // Load accepted friends & existing chat rooms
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
            .select("id, full_name, avatar_url, friend_code")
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
          const [roomsRes, allMembersRes] = await Promise.all([
            supabase
              .from("chat_rooms")
              .select("*")
              .in("id", roomIds)
              .order("created_at", { ascending: false }),
            supabase
              .from("chat_room_members")
              .select("room_id, user_id")
              .in("room_id", roomIds),
          ]);

          const memberIds = Array.from(
            new Set((allMembersRes.data || []).map((m) => m.user_id))
          );

          const { data: memberProfs } = await supabase
            .from("profiles")
            .select("id, full_name, avatar_url")
            .in("id", memberIds.length > 0 ? memberIds : [uid]);

          const profMap = {};
          (memberProfs || []).forEach((p) => {
            profMap[p.id] = p;
          });

          enrichedRooms = (roomsRes.data || []).map((room) => {
            const members = (allMembersRes.data || [])
              .filter((m) => m.room_id === room.id)
              .map(
                (m) =>
                  profMap[m.user_id] || {
                    id: m.user_id,
                    full_name: "Member",
                  }
              );

            const otherMember = members.find((m) => m.id !== uid);
            return {
              ...room,
              members,
              displayName: room.is_group
                ? room.name || "Squad Group"
                : otherMember?.full_name || "Direct Message",
              avatarUrl: room.is_group ? null : otherMember?.avatar_url || null,
            };
          });
        }

        if (!mounted) return;
        setFriends(friendProfiles);
        setRooms(enrichedRooms);

        // Auto-open DM if launched from a specific friend's profile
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
              const built = {
                ...newRoom,
                members: [
                  { id: uid, full_name: "You" },
                  {
                    id: initialFriend.id,
                    full_name: initialFriend.full_name || "Friend",
                    avatar_url: initialFriend.avatar_url || null,
                  },
                ],
                displayName: initialFriend.full_name || "Friend",
                avatarUrl: initialFriend.avatar_url || null,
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

  // Load messages for active room + subscribe to new messages
  useEffect(() => {
    if (!activeRoom?.id) return;
    let mounted = true;

    const loadMessages = async () => {
      const { data } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("room_id", activeRoom.id)
        .order("created_at", { ascending: true })
        .limit(100);

      if (mounted) {
        setMessages(data || []);
        if (onMessagesRead) onMessagesRead();
      }
    };

    loadMessages();

    const channel = supabase
      .channel(`room_${activeRoom.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `room_id=eq.${activeRoom.id}`,
        },
        (payload) => {
          if (!mounted) return;
          setMessages((prev) => {
            if (prev.some((m) => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
          if (onMessagesRead) onMessagesRead();
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [activeRoom?.id, onMessagesRead]);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleOpenOrStartDm = async (friend) => {
    if (!uid || !friend?.id || dmBusyId) return;

    const existing = rooms.find(
      (r) => !r.is_group && r.members.some((m) => m.id === friend.id)
    );
    if (existing) {
      setCreatingGroup(false);
      setStartingDm(false);
      setShowEmojis(false);
      setActiveRoom(existing);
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

      const built = {
        ...newRoom,
        members: [
          { id: uid, full_name: "You" },
          {
            id: friend.id,
            full_name: friend.full_name || "Friend",
            avatar_url: friend.avatar_url || null,
          },
        ],
        displayName: friend.full_name || "Friend",
        avatarUrl: friend.avatar_url || null,
      };

      setRooms((prev) => [built, ...prev]);
      setCreatingGroup(false);
      setStartingDm(false);
      setShowEmojis(false);
      setActiveRoom(built);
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
      const { data: newRoom, error } = await supabase
        .from("chat_rooms")
        .insert({
          name: cleanName,
          is_group: true,
          created_by: uid,
        })
        .select()
        .single();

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
        members,
        displayName: cleanName,
        avatarUrl: null,
      };

      setRooms((prev) => [built, ...prev]);
      setActiveRoom(built);
      setCreatingGroup(false);
      setStartingDm(false);
      setShowEmojis(false);
      setGroupName("");
      setSelectedMemberIds([]);
    } catch (err) {
      alert("Could not create group: " + err.message);
    } finally {
      setGroupBusy(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeRoom?.id || !uid || sending) return;

    setSending(true);
    setDraft("");
    setShowEmojis(false);
    try {
      const { data, error } = await supabase
        .from("chat_messages")
        .insert({
          room_id: activeRoom.id,
          sender_id: uid,
          content: text,
        })
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.id) ? prev : [...prev, data]
        );
      }
    } catch (err) {
      alert("Could not send message: " + err.message);
      setDraft(text);
    } finally {
      setSending(false);
    }
  };

  // Start Voice Recording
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

  const getSenderName = (senderId) => {
    if (senderId === uid) return "You";
    const found = activeRoom?.members?.find((m) => m.id === senderId);
    return found?.full_name || "Friend";
  };

  const filteredDmFriends = friends.filter((f) =>
    (f.full_name || "").toLowerCase().includes(dmSearch.trim().toLowerCase())
  );

  const rightPaneOpen = Boolean(activeRoom || creatingGroup || startingDm);

  return (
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
                1-on-1 Direct Chats, Group Chats & Voice Notes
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
                      No chats yet. Click <strong>1-on-1 Chat</strong> or pick a
                      friend below!
                    </p>
                  ) : (
                    rooms.map((room) => {
                      const isSel = activeRoom?.id === room.id;
                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => {
                            setCreatingGroup(false);
                            setStartingDm(false);
                            setShowEmojis(false);
                            setActiveRoom(room);
                          }}
                          className={`w-full p-2.5 rounded-2xl flex items-center gap-2.5 text-left transition cursor-pointer ${
                            isSel
                              ? "bg-emerald-500/20 border border-emerald-400/40"
                              : "hover:bg-white/5 border border-transparent"
                          }`}
                        >
                          <div className="w-9 h-9 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden">
                            {room.is_group ? (
                              <Users className="w-4 h-4 text-amber-400" />
                            ) : room.avatarUrl ? (
                              <img
                                src={room.avatarUrl}
                                alt={room.displayName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-xs font-extrabold text-emerald-300">
                                {room.displayName.charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {room.displayName}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {room.is_group
                                ? `${room.members.length} members`
                                : "1-on-1 Direct Message"}
                            </p>
                          </div>
                        </button>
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
                      <button
                        key={f.id}
                        type="button"
                        disabled={dmBusyId === f.id}
                        onClick={() => handleOpenOrStartDm(f)}
                        className="w-full p-2 rounded-xl hover:bg-white/5 flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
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
                          </div>
                          <span className="text-xs font-semibold text-slate-200 truncate">
                            {f.full_name || "Squad Member"}
                          </span>
                        </div>
                        {dmBusyId === f.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400 shrink-0" />
                        ) : (
                          <MessageCircle className="w-3.5 h-3.5 text-sky-400/70 shrink-0" />
                        )}
                      </button>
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
                      Pick any accepted friend to open a direct conversation.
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
                          <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center overflow-hidden shrink-0">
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
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-white truncate">
                              {f.full_name || "Squad Member"}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {f.friend_code || "Squad Friend"}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={dmBusyId === f.id}
                          onClick={() => handleOpenOrStartDm(f)}
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
                        >
                          {dmBusyId === f.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <MessageCircle className="w-3.5 h-3.5" />
                          )}
                          Chat
                        </button>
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
                <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2.5 bg-slate-950/50">
                  <button
                    type="button"
                    onClick={() => setActiveRoom(null)}
                    className="sm:hidden p-1.5 rounded-lg bg-white/10 text-slate-300 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-white truncate">
                      {activeRoom.displayName}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {activeRoom.is_group
                        ? activeRoom.members
                            .map((m) => m.full_name || "Member")
                            .join(", ")
                        : "1-on-1 Private Chat"}
                    </p>
                  </div>
                </div>

                {/* Messages Feed */}
                <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                  {messages.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-10">
                      Say hello or send a voice message to start!
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.sender_id === uid;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            isMe ? "items-end" : "items-start"
                          }`}
                        >
                          {activeRoom.is_group && !isMe && (
                            <span className="text-[10px] font-bold text-slate-400 mb-0.5 px-1">
                              {getSenderName(msg.sender_id)}
                            </span>
                          )}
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
                          <span className="text-[9px] text-slate-500 mt-0.5 px-1">
                            {formatMsgTime(msg.created_at)}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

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
                      placeholder="Type a message, pick emoji, or tap mic..."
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