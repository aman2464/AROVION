// Lightweight MP3 Audio Engine for AROVION
// Loops the active theme's /music/<file>.mp3 continuously

const TRACK_AUDIO_MAP = {
  cybercity_neon: "/music/cybercity.mp3",
  ayurvedic_flute: "/music/ayurvedic.mp3",
  zeon_overdrive: "/music/zeon.mp3",
  classic_piano: "/music/classic.mp3",
  interstellar_cosmos: "/music/interstellar.mp3",
  mirage_waves: "/music/mirage.mp3",
  cat_corner_bossa: "/music/cat-corner.mp3",
  carnival_waltz: "/music/carnival.mp3",
  wick_hearth: "/music/wick.mp3",
  liminal_echo: "/music/liminal.mp3",
  metamorphic_glass: "/music/metamorphic.mp3",
  meow_lofi: "/music/meow-and-purr.mp3",
  matchday_hype: "/music/matchday.mp3",
  web_rewind_95: "/music/web-rewind.mp3",
  cybervroom_turbo: "/music/cybervroom.mp3",
  mizumi_sakura: "/music/mizumi.mp3",
  cordelia_strings: "/music/cordelia.mp3",
  calma_breeze: "/music/calma.mp3",
  sossego_sunset: "/music/sossego.mp3",
  ethereal_mist: "/music/ethereal.mp3",
  cube_minimal: "/music/cube.mp3",
  legend_tavern: "/music/legend.mp3",
  frutiger_aqua: "/music/frutiger-aero.mp3",
  lofi_midnight: "/music/interstellar.mp3",
  default: "/music/cybercity.mp3",
};

class CinematicSoundEngine {
  constructor() {
    this.audio = null;
    this.isPlaying = false;
    this.currentTrack = "interstellar_cosmos";
    this.volume = 0.55;
  }

  resolveUrl(trackId) {
    if (trackId && TRACK_AUDIO_MAP[trackId]) {
      return TRACK_AUDIO_MAP[trackId];
    }
    if (typeof trackId === "string" && trackId.startsWith("/music/")) {
      return trackId;
    }
    return TRACK_AUDIO_MAP.default;
  }

  ensureAudio() {
    if (!this.audio) {
      const el = new Audio();
      el.loop = true;
      el.preload = "auto";
      el.addEventListener("ended", () => {
        if (!this.isPlaying) return;
        el.currentTime = 0;
        const p = el.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {});
        }
      });
      this.audio = el;
    }
    this.audio.loop = true;
    this.audio.volume = this.volume;
    return this.audio;
  }

  setVolume(val) {
    const clamped = Math.max(0, Math.min(1, Number(val)));
    this.volume = Number.isNaN(clamped) ? 0.55 : clamped;
    if (this.audio) {
      this.audio.volume = this.volume;
    }
  }

  start(trackId = "interstellar_cosmos") {
    const chosenTrack =
      TRACK_AUDIO_MAP[trackId] ? trackId : trackId || "interstellar_cosmos";
    const nextUrl = this.resolveUrl(chosenTrack);
    const audio = this.ensureAudio();

    this.currentTrack = chosenTrack;
    this.isPlaying = true;
    audio.loop = true;
    audio.volume = this.volume;

    const currentSrcPath = audio.src
      ? new URL(audio.src, window.location.origin).pathname
      : "";

    if (currentSrcPath !== nextUrl) {
      audio.src = nextUrl;
      audio.load();
    } else if (audio.ended) {
      audio.currentTime = 0;
    }

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Will play cleanly on user gesture if blocked by autoplay policy
      });
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.currentTime = 0;
      } catch {
        // Ignore pause/reset errors
      }
    }
  }
}

export const soundEngine = new CinematicSoundEngine();