import { useState } from "react";
import { supabase } from "../supabaseClient";
import { THEME_LIST, MUSIC_TRACKS } from "../data/themes";
import AvatarCropperModal from "./AvatarCropperModal";
import ProfilePhotoModal from "./ProfilePhotoModal";
import {
  Camera,
  LayoutDashboard,
  Utensils,
  PlusCircle,
  Dumbbell,
  Calendar as CalendarIcon,
  Users,
  Newspaper,
  Settings,
  UserCheck,
  LogOut,
  Volume2,
  VolumeX,
  Music,
  Copy,
  Check,
  X,
  Palette,
  SkipBack,
  SkipForward,
  Brain,
  Pencil,
  Loader2,
} from "lucide-react";

const FALLBACK_THEME = {
  id: "interstellar",
  name: "Interstellar",
  shortName: "Interstellar",
  badge: "🪐",
  sidebarBg: "bg-slate-950/90 border-white/10 backdrop-blur-xl",
  cardBg: "bg-slate-900/80 border-white/10",
  subCardBg: "bg-slate-950/60 border-white/10",
  inputBg: "bg-slate-950/80 border-white/15 text-white",
  textPrimary: "text-white",
  textSecondary: "text-slate-300",
  secondaryText: "text-emerald-300",
  accentText: "text-amber-400",
  accentGradient: "from-amber-400 to-emerald-400 text-slate-950",
  pillInactive: "bg-slate-900/70 border-white/10 text-slate-300 hover:text-white",
};

export default function Sidebar({
  user,
  profile,
  theme: themeProp,
  activeTab,
  setActiveTab,
  onSelectTheme,
  onOpenThemeGallery,
  musicOn,
  onToggleMusic,
  activeTrack,
  onSelectTrack,
  volume = 0.55,
  onChangeVolume,
  onEditProfile,
  onSwitchAccount,
  onLogout,
  onAvatarUpdated,
  onNameUpdated,
  mobileOpen,
  setMobileOpen,
}) {
  const theme = { ...FALLBACK_THEME, ...(themeProp || {}) };
  const safeThemeList = Array.isArray(THEME_LIST) ? THEME_LIST : [];
  const safeTracks =
    Array.isArray(MUSIC_TRACKS) && MUSIC_TRACKS.length > 0
      ? MUSIC_TRACKS
      : [
          {
            id: "ayurvedic_flute",
            name: "🌿 Ayurvedic Bansuri",
            subtitle: "Bamboo Flute, Tanpura & Soft Tabla",
            bpm: 76,
          },
        ];

  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [pendingCropImage, setPendingCropImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [removingPhoto, setRemovingPhoto] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Inline Edit Username State
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);

  const friendCode =
    profile?.friend_code ||
    `ARV-${(user?.id || "00000").slice(0, 5).toUpperCase()}`;

  const currentTrackObj =
    safeTracks.find((t) => t.id === activeTrack) || safeTracks[0];

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(friendCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleStartEditName = () => {
    setNameDraft(profile?.full_name || "");
    setEditingName(true);
  };

  const handleSaveName = async (e) => {
    if (e) e.preventDefault();
    const trimmed = nameDraft.trim();
    if (!trimmed || savingName || !user?.id) return;

    if (trimmed === (profile?.full_name || "").trim()) {
      setEditingName(false);
      return;
    }

    setSavingName(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: trimmed })
        .eq("id", user.id);

      if (error) throw error;
      if (onNameUpdated) onNameUpdated(trimmed);
      setEditingName(false);
    } catch (err) {
      alert("Could not update username: " + err.message);
    } finally {
      setSavingName(false);
    }
  };

  const handleConfirmCrop = async (croppedDataUrl) => {
    if (!user?.id) return;
    setUploading(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: croppedDataUrl })
        .eq("id", user.id);

      if (error) throw error;
      if (onAvatarUpdated) onAvatarUpdated(croppedDataUrl);
      setPendingCropImage(null);
    } catch (err) {
      alert("Could not save cropped photo: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!user?.id) return;
    setRemovingPhoto(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: null })
        .eq("id", user.id);

      if (error) throw error;
      if (onAvatarUpdated) onAvatarUpdated(null);
      setPhotoModalOpen(false);
    } catch (err) {
      alert("Could not remove photo: " + err.message);
    } finally {
      setRemovingPhoto(false);
    }
  };

  const handleStepTrack = (delta) => {
    if (!onSelectTrack || safeTracks.length === 0) return;
    const idx = safeTracks.findIndex((t) => t.id === activeTrack);
    const baseIdx = idx >= 0 ? idx : 0;
    const nextIdx = (baseIdx + delta + safeTracks.length) % safeTracks.length;
    onSelectTrack(safeTracks[nextIdx].id);
  };

  const navItems = [
    { id: "overview", label: "Health Overview", icon: LayoutDashboard },
    { id: "diet", label: "Household Diet Plan", icon: Utensils },
    { id: "log", label: "Log Meal & Water", icon: PlusCircle },
    { id: "exercise", label: "Exercise", icon: Dumbbell },
    { id: "mental", label: "Mental Health", icon: Brain },
    { id: "calendar", label: "Streaks & Badges", icon: CalendarIcon },
    { id: "friends", label: "Family & Friends Squad", icon: Users },
    { id: "news", label: "Latest Health News", icon: Newspaper },
  ];

  const handleNavClick = (id) => {
    if (setActiveTab) setActiveTab(id);
    if (setMobileOpen) setMobileOpen(false);
  };

  const quickThemes = safeThemeList.slice(0, 4);

  const sidebarContent = (
    <div
      className={`h-full flex flex-col justify-between border-r ${theme.sidebarBg} p-4 overflow-y-auto`}
    >
      <div>
        {/* Mobile Close Button */}
        <div className="flex items-center justify-between md:hidden mb-3">
          <span
            className={`font-extrabold text-sm tracking-wider ${theme.accentText}`}
          >
            AROVION MENU
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen && setMobileOpen(false)}
            className={`p-1.5 rounded-xl border ${theme.subCardBg} ${theme.textSecondary} cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* TOP CIRCULAR PROFILE PICTURE (CLICK TO ZOOM / EDIT / REMOVE) */}
        <div
          className={`rounded-2xl border p-4 text-center mb-4 ${theme.cardBg}`}
        >
          <div className="relative w-24 h-24 mx-auto mb-3">
            <button
              type="button"
              onClick={() => setPhotoModalOpen(true)}
              title="Click to view, edit, or remove profile photo"
              className="w-24 h-24 rounded-full overflow-hidden border-2 border-amber-400/80 shadow-lg flex items-center justify-center bg-gradient-to-br from-amber-500/20 to-emerald-500/20 cursor-pointer group relative"
            >
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile?.full_name || "User"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-3xl font-extrabold text-amber-400">
                  {(profile?.full_name || "A").charAt(0).toUpperCase()}
                </span>
              )}

              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[10px] font-bold px-2">
                View / Edit
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPhotoModalOpen(true)}
              title="Edit or Remove Profile Photo"
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 flex items-center justify-center shadow-md cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* EDITABLE USERNAME */}
          {editingName ? (
            <form
              onSubmit={handleSaveName}
              className="flex items-center gap-1 mb-1"
            >
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                maxLength={40}
                autoFocus
                placeholder="Your name"
                className={`flex-1 min-w-0 rounded-lg border px-2 py-1 text-xs font-bold focus:outline-none focus:border-emerald-400 ${theme.inputBg}`}
              />
              <button
                type="submit"
                disabled={savingName || !nameDraft.trim()}
                title="Save Username"
                className="p-1.5 rounded-lg bg-emerald-500 text-slate-950 cursor-pointer disabled:opacity-40 shrink-0"
              >
                {savingName ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Check className="w-3 h-3 stroke-[3]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                disabled={savingName}
                title="Cancel"
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-center gap-1.5">
              <h2 className={`font-bold text-sm truncate ${theme.textPrimary}`}>
                {profile?.full_name || "AROVION Member"}
              </h2>
              <button
                type="button"
                onClick={handleStartEditName}
                title="Edit Username"
                className={`p-1 rounded-lg hover:bg-white/10 transition cursor-pointer shrink-0 ${theme.textSecondary}`}
              >
                <Pencil className="w-3 h-3" />
              </button>
            </div>
          )}

          <p className={`text-[11px] mt-0.5 ${theme.textSecondary}`}>
            {profile?.bmi ? `BMI ${profile.bmi} • ` : ""}
            <span className={`uppercase font-semibold ${theme.secondaryText}`}>
              {(profile?.goal || "wellness").replace("_", " ")}
            </span>
          </p>

          {/* Copyable Squad Invite Code */}
          <button
            type="button"
            onClick={handleCopyCode}
            title="Share this code with family & friends"
            className={`mt-2.5 w-full py-1.5 px-2.5 rounded-xl border text-[11px] font-mono flex items-center justify-between cursor-pointer ${theme.subCardBg}`}
          >
            <span className={theme.textSecondary}>ID: {friendCode}</span>
            <span
              className={`flex items-center gap-1 font-sans font-bold ${theme.accentText}`}
            >
              {copiedCode ? (
                <>
                  <Check className="w-3 h-3" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> Copy
                </>
              )}
            </span>
          </button>
        </div>

        {/* NAVIGATION LINKS */}
        <nav className="space-y-1 mb-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                  isActive
                    ? `bg-gradient-to-r ${theme.accentGradient} font-bold shadow`
                    : `${theme.textSecondary} hover:opacity-100`
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                      isActive
                        ? "bg-black/20 text-current"
                        : "bg-emerald-500/20 text-emerald-400"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* 23-TRACK MULTI-INSTRUMENT MUSIC STUDIO */}
        <div className={`rounded-2xl border p-3.5 mb-4 ${theme.cardBg}`}>
          <div className="flex items-center justify-between mb-2">
            <span
              className={`text-xs font-bold flex items-center gap-1.5 ${theme.textPrimary}`}
            >
              <Music className={`w-3.5 h-3.5 ${theme.accentText}`} />
              Music Mixes ({safeTracks.length})
            </span>

            <button
              type="button"
              onClick={onToggleMusic}
              aria-label="Toggle soothing background music"
              className={`w-12 h-6 rounded-full p-0.5 transition flex items-center cursor-pointer ${
                musicOn
                  ? "bg-emerald-500 justify-end"
                  : "bg-slate-700 justify-start"
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow flex items-center justify-center">
                {musicOn ? (
                  <Volume2 className="w-3 h-3 text-emerald-600" />
                ) : (
                  <VolumeX className="w-3 h-3 text-slate-500" />
                )}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 mb-2">
            <button
              type="button"
              onClick={() => handleStepTrack(-1)}
              title="Previous Track"
              className={`p-1.5 rounded-lg border cursor-pointer ${theme.subCardBg} ${theme.textPrimary}`}
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <select
              value={currentTrackObj.id}
              onChange={(e) => onSelectTrack && onSelectTrack(e.target.value)}
              className={`flex-1 min-w-0 text-[11px] rounded-lg px-2 py-1.5 border focus:outline-none cursor-pointer ${theme.inputBg}`}
            >
              {safeTracks.map((t) => (
                <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                  {t.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => handleStepTrack(1)}
              title="Next Track"
              className={`p-1.5 rounded-lg border cursor-pointer ${theme.subCardBg} ${theme.textPrimary}`}
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className={`text-[10px] mb-2 truncate ${theme.textSecondary}`}>
            {currentTrackObj.bpm ? `${currentTrackObj.bpm} BPM • ` : ""}
            {currentTrackObj.subtitle}
          </p>

          <div className="flex items-center gap-2">
            <VolumeX className={`w-3.5 h-3.5 ${theme.textSecondary}`} />
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) =>
                onChangeVolume && onChangeVolume(Number(e.target.value))
              }
              className="flex-1 accent-emerald-500 h-1.5 cursor-pointer"
            />
            <Volume2 className={`w-3.5 h-3.5 ${theme.textSecondary}`} />
          </div>
        </div>

        {/* DISPLAY THEMES + 23-THEME GALLERY LAUNCHER */}
        <div className={`rounded-2xl border p-3.5 mb-4 ${theme.cardBg}`}>
          <div className="flex items-center justify-between mb-2">
            <p
              className={`text-[11px] font-bold uppercase tracking-wider ${theme.textSecondary}`}
            >
              Theme Wallpaper
            </p>
            <span className={`text-[10px] font-bold ${theme.accentText}`}>
              {theme.badge} {theme.shortName || theme.name}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 mb-2.5">
            {quickThemes.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTheme && onSelectTheme(t.id)}
                className={`px-2 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer ${
                  theme.id === t.id
                    ? `bg-gradient-to-r ${theme.accentGradient} border-transparent font-bold`
                    : theme.pillInactive
                }`}
              >
                <span>{t.badge}</span>
                <span className="truncate">{t.shortName || t.name}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (setMobileOpen) setMobileOpen(false);
              if (onOpenThemeGallery) onOpenThemeGallery();
            }}
            className={`w-full py-2 px-3 rounded-xl bg-gradient-to-r ${theme.accentGradient} text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow`}
          >
            <Palette className="w-3.5 h-3.5" />
            Theme Gallery ({safeThemeList.length})
          </button>
        </div>
      </div>

      {/* BOTTOM ACCOUNT ACTIONS */}
      <div className="space-y-1.5 pt-3 border-t border-white/10">
        <button
          type="button"
          onClick={() => {
            if (setMobileOpen) setMobileOpen(false);
            if (onEditProfile) onEditProfile();
          }}
          className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${theme.subCardBg} ${theme.accentText}`}
        >
          <Settings className="w-4 h-4" />
          Edit Health Plan
        </button>

        <button
          type="button"
          onClick={() => {
            if (setMobileOpen) setMobileOpen(false);
            if (onSwitchAccount) onSwitchAccount();
          }}
          className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${theme.subCardBg} ${theme.textPrimary}`}
        >
          <UserCheck className="w-4 h-4 text-sky-400" />
          Switch Account
        </button>

        <button
          type="button"
          onClick={() => onLogout && onLogout()}
          className="w-full px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:block w-68 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 safe-area-shell md:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen && setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Zoomed Profile Photo + Camera/Gallery/Remove Modal */}
      {photoModalOpen && (
        <ProfilePhotoModal
          avatarUrl={profile?.avatar_url}
          fullName={profile?.full_name || "AROVION Member"}
          removing={removingPhoto}
          onClose={() => setPhotoModalOpen(false)}
          onSelectImageForCrop={(dataUrl) => {
            setPhotoModalOpen(false);
            setPendingCropImage(dataUrl);
          }}
          onRemovePhoto={handleRemovePhoto}
        />
      )}

      {/* Interactive Circular Cropper Modal */}
      {pendingCropImage && (
        <AvatarCropperModal
          imageSrc={pendingCropImage}
          saving={uploading}
          onCancel={() => setPendingCropImage(null)}
          onConfirm={handleConfirmCrop}
        />
      )}
    </>
  );
}