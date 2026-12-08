import { useState } from "react";
import { supabase } from "../supabaseClient";
import { saveDeviceAccount } from "../utils/deviceAccounts";
import { X, UserPlus, Trash2, AlertCircle, Loader2 } from "lucide-react";

const DEVICE_ACCOUNTS_KEY = "arovion_device_accounts";

export default function SwitchAccountModal({
  currentUserId,
  accounts = [],
  onClose,
  onAddNewUser,
  onAccountsChanged,
}) {
  const [switchingId, setSwitchingId] = useState("");
  const [switchError, setSwitchError] = useState("");

  const handleSelectAccount = async (acc) => {
    if (!acc || switchingId) return;
    if (acc.id === currentUserId) {
      onClose();
      return;
    }

    setSwitchingId(acc.id);
    setSwitchError("");

    try {
      if (!acc.access_token || !acc.refresh_token) {
        throw new Error("Auth session missing!");
      }

      const { data, error } = await supabase.auth.setSession({
        access_token: acc.access_token,
        refresh_token: acc.refresh_token,
      });

      if (error || !data?.session) {
        throw error || new Error("Auth session missing!");
      }

      // Save freshly rotated tokens so switching back later works reliably
      saveDeviceAccount({
        ...acc,
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });

      onClose();
    } catch {
      setSwitchError(
        `${
          acc.full_name || "Account"
        }: Auth session missing! Tap "Add New User" to sign in again.`
      );
    } finally {
      setSwitchingId("");
    }
  };

  const handleRemoveAccount = (e, accId) => {
    e.stopPropagation();
    const updated = accounts.filter((a) => a.id !== accId);
    try {
      localStorage.setItem(DEVICE_ACCOUNTS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage error
    }
    onAccountsChanged?.(updated);
  };

  const handleAddNewUserClick = () => {
    onClose();
    onAddNewUser?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#0f172a] border border-white/15 rounded-3xl p-6 shadow-2xl text-white space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-white">
              Switch Account
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose an account on this device or add a new user
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {switchError && (
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{switchError}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-4 pt-1">
          {accounts.map((acc) => {
            const isCurrent = acc.id === currentUserId;
            const isBusy = switchingId === acc.id;
            const displayName = acc.full_name || "AROVION Member";

            return (
              <div
                key={acc.id}
                onClick={() => handleSelectAccount(acc)}
                className="relative flex flex-col items-center text-center group cursor-pointer"
              >
                {!isCurrent && (
                  <button
                    type="button"
                    title="Remove from device"
                    onClick={(e) => handleRemoveAccount(e, acc.id)}
                    className="absolute -top-1 right-1 z-10 w-6 h-6 rounded-full bg-slate-900 border border-white/15 text-slate-400 hover:text-red-400 hover:border-red-400/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}

                <div
                  className={`w-16 h-16 rounded-full overflow-hidden border-2 flex items-center justify-center bg-slate-900 transition ${
                    isCurrent
                      ? "border-amber-400 ring-2 ring-amber-400/30"
                      : "border-emerald-400/60 group-hover:border-emerald-400"
                  }`}
                >
                  {isBusy ? (
                    <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
                  ) : acc.avatar_url ? (
                    <img
                      src={acc.avatar_url}
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xl font-extrabold text-amber-400">
                      {displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>

                <p className="text-xs font-bold text-white truncate w-full mt-2">
                  {displayName}
                </p>
                <p className="text-[10px] text-slate-400 truncate w-full">
                  {acc.email || "Signed in"}
                </p>
              </div>
            );
          })}

          {/* ADD NEW USER BUTTON */}
          <button
            type="button"
            onClick={handleAddNewUserClick}
            className="flex flex-col items-center text-center group cursor-pointer"
          >
            <div className="w-16 h-16 rounded-full border-2 border-dashed border-amber-400/70 group-hover:border-amber-300 bg-amber-500/10 flex items-center justify-center text-amber-400 transition">
              <UserPlus className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-amber-300 mt-2">
              Add New User
            </p>
            <p className="text-[10px] text-slate-400">Sign in</p>
          </button>
        </div>
      </div>
    </div>
  );
}