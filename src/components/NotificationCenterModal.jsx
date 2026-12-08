import { useState } from "react";
import {
  X,
  Bell,
  UserPlus,
  Check,
  Utensils,
  Dumbbell,
  Droplets,
  Sparkles,
  CheckCheck,
  Trash2,
} from "lucide-react";

export default function NotificationCenterModal({
  isOpen,
  onClose,
  notifications = [],
  onAcceptRequest,
  onDeclineRequest,
  onDismissNotification,
  onClearAll,
}) {
  const [busyId, setBusyId] = useState("");

  if (!isOpen) return null;

  const handleAccept = async (notif) => {
    if (!onAcceptRequest || busyId) return;
    setBusyId(notif.id);
    try {
      await onAcceptRequest(notif.connection);
    } finally {
      setBusyId("");
    }
  };

  const handleDecline = async (notif) => {
    if (!onDeclineRequest || busyId) return;
    setBusyId(notif.id);
    try {
      await onDeclineRequest(notif.connection);
    } finally {
      setBusyId("");
    }
  };

  const renderIcon = (type) => {
    if (type === "friend_request") {
      return <UserPlus className="w-4 h-4 text-amber-400" />;
    }
    if (type === "meal") {
      return <Utensils className="w-4 h-4 text-emerald-400" />;
    }
    if (type === "exercise") {
      return <Dumbbell className="w-4 h-4 text-sky-400" />;
    }
    if (type === "water") {
      return <Droplets className="w-4 h-4 text-cyan-400" />;
    }
    return <Sparkles className="w-4 h-4 text-purple-400" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-start justify-end p-3 sm:p-6 pt-16 sm:pt-20"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#0f172a] border border-white/15 rounded-3xl shadow-2xl text-white overflow-hidden flex flex-col max-h-[80vh]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
              <Bell className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Notifications ({notifications.length})
              </h3>
              <p className="text-[11px] text-slate-400">
                Friend requests & daily wellness reminders
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {notifications.some((n) => n.dismissible) && onClearAll && (
              <button
                type="button"
                onClick={onClearAll}
                title="Clear all reminders"
                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-[11px] font-bold text-slate-300 flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {notifications.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Bell className="w-9 h-9 text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-300">
                You're all caught up!
              </p>
              <p className="text-xs text-slate-500">
                No pending friend requests or wellness reminders right now.
              </p>
            </div>
          ) : (
            notifications.map((notif) => (
              <div
                key={notif.id}
                className={`rounded-2xl border p-3.5 flex items-start gap-3 ${
                  notif.type === "friend_request"
                    ? "bg-amber-500/10 border-amber-400/30"
                    : "bg-slate-900/80 border-white/10"
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-slate-950/80 border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  {renderIcon(notif.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-extrabold text-white">
                      {notif.title}
                    </p>
                    {notif.dismissible && onDismissNotification && (
                      <button
                        type="button"
                        onClick={() => onDismissNotification(notif.id)}
                        title="Dismiss"
                        className="text-slate-500 hover:text-slate-300 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                    {notif.message}
                  </p>

                  {notif.type === "friend_request" && notif.connection && (
                    <div className="flex items-center gap-2 mt-2.5">
                      <button
                        type="button"
                        disabled={busyId === notif.id}
                        onClick={() => handleAccept(notif)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" /> Accept
                      </button>
                      <button
                        type="button"
                        disabled={busyId === notif.id}
                        onClick={() => handleDecline(notif)}
                        className="px-3 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}