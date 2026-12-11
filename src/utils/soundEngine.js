// Lightweight MP3 Audio Engine for AROVION
// Loops one active track cleanly, stops immediately on Beats OFF, and resumes on tab return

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
    this._token = 0;
    this._needsResume = false;
    this._bindLifecycle();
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

  _destroyAudio(el) {
    if (!el) return;
    el.onended = null;
    el.onpause = null;
    el.onplaying = null;
    el.onerror = null;
    try {
      el.pause();
    } catch {
      // Ignore pause errors
    }
    try {
      el.currentTime = 0;
      el.removeAttribute("src");
      el.load();
    } catch {
      // Ignore cleanup errors
    }
  }

  _playElement(el, token) {
    if (!el || !this.isPlaying || token !== this._token || this.audio !== el) {
      this._destroyAudio(el);
      return;
    }

    el.loop = true;
    el.volume = this.volume;

    const p = el.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        if (!this.isPlaying || token !== this._token || this.audio !== el) {
          this._destroyAudio(el);
          return;
        }
        this._needsResume = false;
      }).catch(() => {
        if (this.isPlaying && token === this._token && this.audio === el) {
          this._needsResume = true;
        }
      });
    } else {
      this._needsResume = false;
    }
  }

  _buildAudioForTrack(url, token) {
    const el = new Audio(url);
    el.loop = true;
    el.preload = "auto";
    el.volume = this.volume;

    el.onplaying = () => {
      if (!this.isPlaying || token !== this._token || this.audio !== el) {
        this._destroyAudio(el);
        return;
      }
      this._needsResume = false;
    };

    el.onpause = () => {
      if (!this.isPlaying || token !== this._token || this.audio !== el) return;
      this._needsResume = true;
    };

    el.onended = () => {
      if (!this.isPlaying || token !== this._token || this.audio !== el) {
        this._destroyAudio(el);
        return;
      }
      el.currentTime = 0;
      this._playElement(el, token);
    };

    return el;
  }

  _resumeActiveTrack() {
    if (!this.isPlaying) return;
    if (typeof document !== "undefined" && document.hidden) return;

    const token = this._token;
    const url = this.resolveUrl(this.currentTrack);

    if (!this.audio) {
      const fresh = this._buildAudioForTrack(url, token);
      this.audio = fresh;
      this._playElement(fresh, token);
      return;
    }

    if (this.audio.paused || this.audio.ended || this._needsResume) {
      this._playElement(this.audio, token);
    }
  }

  _bindLifecycle() {
    if (typeof window === "undefined") return;

    const onReturn = () => {
      if (!this.isPlaying) return;
      if (typeof document !== "undefined" && document.hidden) {
        this._needsResume = true;
        return;
      }
      this._resumeActiveTrack();
    };

    const onUserInteraction = () => {
      if (!this.isPlaying) return;
      if (
        !this.audio ||
        this.audio.paused ||
        this.audio.ended ||
        this._needsResume
      ) {
        this._resumeActiveTrack();
      }
    };

    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);
    window.addEventListener("pageshow", onReturn);
    window.addEventListener("pointerdown", onUserInteraction, {
      passive: true,
      capture: true,
    });
    window.addEventListener("touchstart", onUserInteraction, {
      passive: true,
      capture: true,
    });
    window.addEventListener("keydown", onUserInteraction, {
      passive: true,
      capture: true,
    });
  }

  setVolume(val) {
    const clamped = Math.max(0, Math.min(1, Number(val)));
    this.volume = Number.isNaN(clamped) ? 0.55 : clamped;
    if (this.audio) {
      this.audio.volume = this.volume;
    }
  }

  start(trackId = "interstellar_cosmos") {
    this._token += 1;
    const token = this._token;

    const chosenTrack =
      TRACK_AUDIO_MAP[trackId] ? trackId : trackId || "interstellar_cosmos";
    const url = this.resolveUrl(chosenTrack);

    if (this.audio) {
      this._destroyAudio(this.audio);
      this.audio = null;
    }

    this.currentTrack = chosenTrack;
    this.isPlaying = true;
    this._needsResume = false;

    const fresh = this._buildAudioForTrack(url, token);
    this.audio = fresh;
    this._playElement(fresh, token);
  }

  stop() {
    this._token += 1;
    this.isPlaying = false;
    this._needsResume = false;

    if (this.audio) {
      this._destroyAudio(this.audio);
      this.audio = null;
    }
  }
}

export const soundEngine = new CinematicSoundEngine();