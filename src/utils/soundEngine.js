// Cinematic Multi-Instrument Web Audio Engine for AROVION (23 Themes)
// Uses a drift-resistant lookahead scheduler + lightweight per-note voice graph

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const TRACK_RECIPES = {
  cybercity_neon: {
    bpm: 92,
    reverbMix: 0.42,
    chords: [
      [45, 52, 57, 60],
      [41, 48, 53, 57],
      [43, 50, 55, 59],
      [40, 47, 52, 55],
    ],
    violin: [76, null, null, null, 79, null, 76, null, 72, null, null, null, 74, null, 71, null],
    guitar: [60, 64, 69, 64, 60, 64, 67, 64, 57, 60, 65, 60, 59, 62, 67, 62],
    leadInst: "violin",
    arpInst: "electric_guitar",
    padInst: "cyber_pad",
    drum: "cyber",
    bass: "sub_pulse",
  },
  ayurvedic_flute: {
    bpm: 72,
    reverbMix: 0.5,
    chords: [
      [50, 57, 62],
      [50, 57, 64],
      [50, 57, 66],
      [50, 57, 62],
    ],
    violin: [74, null, 76, null, 78, null, 81, null, 78, null, 76, null, 74, null, null, null],
    guitar: [62, null, 66, null, 69, null, 66, null, 62, null, 64, null, 69, null, 62, null],
    leadInst: "flute",
    arpInst: "acoustic_guitar",
    padInst: "warm_strings",
    drum: "tabla",
    bass: "warm_sub",
  },
  zeon_overdrive: {
    bpm: 112,
    reverbMix: 0.36,
    chords: [
      [40, 47, 52, 55],
      [43, 50, 55, 59],
      [45, 52, 57, 60],
      [38, 45, 50, 54],
    ],
    violin: [71, null, 74, null, 76, null, 74, null, 79, null, 76, null, 74, null, 71, null],
    guitar: [52, 59, 64, 59, 55, 62, 67, 62, 57, 64, 69, 64, 50, 57, 62, 57],
    leadInst: "electric_guitar",
    arpInst: "piano",
    padInst: "cyber_pad",
    drum: "cyber",
    bass: "sub_pulse",
  },
  classic_piano: {
    bpm: 84,
    reverbMix: 0.42,
    chords: [
      [48, 55, 60, 64],
      [45, 52, 57, 60],
      [41, 48, 53, 57],
      [43, 50, 55, 59],
    ],
    violin: [72, null, null, 76, 79, null, 76, null, 74, null, 72, null, 71, null, null, null],
    guitar: [60, 64, 67, 72, 57, 60, 64, 69, 53, 57, 60, 65, 55, 59, 62, 67],
    leadInst: "piano",
    arpInst: "acoustic_guitar",
    padInst: "warm_strings",
    drum: "soft",
    bass: "warm_sub",
  },
  interstellar_cosmos: {
    bpm: 64,
    reverbMix: 0.56,
    chords: [
      [45, 52, 57, 60],
      [41, 48, 53, 57],
      [48, 55, 60, 64],
      [43, 50, 55, 59],
    ],
    violin: [81, null, null, null, 79, null, null, null, 76, null, null, null, 74, null, null, null],
    guitar: [69, 64, 69, 72, 65, 60, 65, 69, 67, 64, 67, 72, 67, 62, 67, 71],
    leadInst: "violin",
    arpInst: "piano",
    padInst: "warm_strings",
    drum: "none",
    bass: "warm_sub",
  },
  mirage_waves: {
    bpm: 74,
    reverbMix: 0.5,
    chords: [
      [43, 50, 53, 58],
      [41, 48, 51, 56],
      [39, 46, 50, 55],
      [38, 45, 48, 53],
    ],
    violin: [70, null, null, 67, 65, null, null, null, 63, null, 65, null, 62, null, null, null],
    guitar: [58, 62, 65, 62, 56, 60, 63, 60, 55, 58, 62, 58, 53, 57, 60, 57],
    leadInst: "violin",
    arpInst: "acoustic_guitar",
    padInst: "warm_strings",
    drum: "soft",
    bass: "warm_sub",
  },
  cat_corner_bossa: {
    bpm: 86,
    reverbMix: 0.34,
    chords: [
      [53, 57, 60, 64],
      [52, 55, 59, 62],
      [50, 53, 57, 60],
      [48, 52, 55, 59],
    ],
    violin: [72, null, 76, null, 74, null, 69, null, 71, null, 74, null, 72, null, null, null],
    guitar: [60, null, 64, 67, 59, null, 62, 65, 57, null, 60, 64, 55, null, 59, 62],
    leadInst: "acoustic_guitar",
    arpInst: "piano",
    padInst: "warm_strings",
    drum: "bossa",
    bass: "warm_sub",
  },
  carnival_waltz: {
    bpm: 90,
    reverbMix: 0.45,
    chords: [
      [48, 51, 55, 60],
      [43, 47, 50, 55],
      [44, 48, 51, 56],
      [43, 47, 50, 55],
    ],
    violin: [72, null, 75, 79, 77, null, 74, null, 75, null, 72, 70, 71, null, 74, null],
    guitar: [60, 63, 67, 63, 55, 59, 62, 59, 56, 60, 63, 60, 55, 59, 62, 59],
    leadInst: "violin",
    arpInst: "piano",
    padInst: "warm_strings",
    drum: "soft",
    bass: "warm_sub",
  },
  wick_hearth: {
    bpm: 68,
    reverbMix: 0.48,
    chords: [
      [45, 52, 57, 60],
      [41, 48, 53, 57],
      [43, 50, 55, 59],
      [40, 47, 52, 56],
    ],
    violin: [69, null, null, 72, 71, null, 69, null, 67, null, null, 69, 64, null, null, null],
    guitar: [57, 60, 64, 60, 53, 57, 60, 57, 55, 59, 62, 59, 52, 56, 59, 56],
    leadInst: "violin",
    arpInst: "acoustic_guitar",
    padInst: "warm_strings",
    drum: "none",
    bass: "warm_sub",
  },
  liminal_echo: {
    bpm: 62,
    reverbMix: 0.58,
    chords: [
      [48, 55, 59, 62],
      [46, 53, 57, 60],
      [44, 51, 55, 58],
      [43, 50, 53, 57],
    ],
    violin: [74, null, null, null, 71, null, null, null, 72, null, null, null, 67, null, null, null],
    guitar: [62, null, 67, null, 60, null, 65, null, 58, null, 63, null, 57, null, 62, null],
    leadInst: "flute",
    arpInst: "piano",
    padInst: "cyber_pad",
    drum: "none",
    bass: "warm_sub",
  },
  metamorphic_glass: {
    bpm: 78,
    reverbMix: 0.52,
    chords: [
      [50, 54, 57, 61],
      [47, 50, 54, 57],
      [45, 49, 52, 57],
      [43, 47, 50, 54],
    ],
    violin: [78, null, null, 81, 76, null, 74, null, 73, null, null, 76, 74, null, null, null],
    guitar: [62, 66, 69, 73, 59, 62, 66, 69, 57, 61, 64, 69, 55, 59, 62, 66],
    leadInst: "piano",
    arpInst: "electric_guitar",
    padInst: "warm_strings",
    drum: "soft",
    bass: "warm_sub",
  },
  meow_lofi: {
    bpm: 80,
    reverbMix: 0.4,
    chords: [
      [53, 57, 60, 64],
      [50, 53, 57, 60],
      [48, 52, 55, 59],
      [45, 48, 52, 55],
    ],
    violin: [76, null, 72, null, 74, null, 69, null, 72, null, 74, null, 72, null, null, null],
    guitar: [60, null, 64, 67, 57, null, 60, 64, 55, null, 59, 62, 52, null, 55, 59],
    leadInst: "piano",
    arpInst: "acoustic_guitar",
    padInst: "warm_strings",
    drum: "lofi",
    bass: "warm_sub",
  },
  matchday_hype: {
    bpm: 118,
    reverbMix: 0.35,
    chords: [
      [45, 52, 57],
      [48, 55, 60],
      [43, 50, 55],
      [41, 48, 53],
    ],
    violin: [69, null, 72, 76, null, 72, 74, null, 76, null, 79, 76, null, 72, null, null],
    guitar: [57, 64, 57, 64, 60, 67, 60, 67, 55, 62, 55, 62, 53, 60, 53, 60],
    leadInst: "electric_guitar",
    arpInst: "electric_guitar",
    padInst: "cyber_pad",
    drum: "cyber",
    bass: "sub_pulse",
  },
  web_rewind_95: {
    bpm: 90,
    reverbMix: 0.46,
    chords: [
      [51, 55, 58, 62],
      [48, 51, 55, 58],
      [44, 48, 51, 55],
      [46, 50, 53, 58],
    ],
    violin: [75, null, 79, null, 77, null, 74, null, 72, null, 75, null, 70, null, null, null],
    guitar: [63, 67, 70, 67, 60, 63, 67, 63, 56, 60, 63, 60, 58, 62, 65, 62],
    leadInst: "piano",
    arpInst: "electric_guitar",
    padInst: "cyber_pad",
    drum: "lofi",
    bass: "sub_pulse",
  },
  cybervroom_turbo: {
    bpm: 116,
    reverbMix: 0.4,
    chords: [
      [38, 45, 50, 53],
      [41, 48, 53, 57],
      [43, 50, 55, 58],
      [45, 52, 57, 60],
    ],
    violin: [74, null, 72, null, 69, null, 72, null, 74, null, 77, null, 76, null, 72, null],
    guitar: [50, 57, 62, 57, 53, 60, 65, 60, 55, 62, 67, 62, 57, 64, 69, 64],
    leadInst: "violin",
    arpInst: "electric_guitar",
    padInst: "cyber_pad",
    drum: "cyber",
    bass: "sub_pulse",
  },
  mizumi_sakura: {
    bpm: 76,
    reverbMix: 0.5,
    chords: [
      [48, 55, 60],
      [45, 52, 57],
      [41, 48, 53],
      [43, 50, 55],
    ],
    violin: [72, null, 74, null, 79, null, 81, null, 79, null, 74, null, 72, null, null, null],
    guitar: [60, 67, 72, 67, 57, 64, 69, 64, 53, 60, 65, 60, 55, 62, 67, 62],
    leadInst: "flute",
    arpInst: "acoustic_guitar",
    padInst: "warm_strings",
    drum: "tabla",
    bass: "warm_sub",
  },
  cordelia_strings: {
    bpm: 70,
    reverbMix: 0.54,
    chords: [
      [45, 48, 52, 57],
      [43, 47, 50, 55],
      [41, 45, 48, 53],
      [40, 44, 47, 52],
    ],
    violin: [76, null, null, 74, 72, null, 71, null, 69, null, null, 71, 68, null, null, null],
    guitar: [57, 60, 64, 69, 55, 59, 62, 67, 53, 57, 60, 65, 52, 56, 59, 64],
    leadInst: "violin",
    arpInst: "piano",
    padInst: "warm_strings",
    drum: "none",
    bass: "warm_sub",
  },
  calma_breeze: {
    bpm: 74,
    reverbMix: 0.48,
    chords: [
      [48, 52, 55, 59],
      [45, 48, 52, 55],
      [41, 45, 48, 52],
      [43, 47, 50, 55],
    ],
    violin: [76, null, 79, null, 74, null, 72, null, 71, null, 72, null, 74, null, null, null],
    guitar: [60, 64, 67, 64, 57, 60, 64, 60, 53, 57, 60, 57, 55, 59, 62, 59],
    leadInst: "flute",
    arpInst: "acoustic_guitar",
    padInst: "warm_strings",
    drum: "soft",
    bass: "warm_sub",
  },
  sossego_sunset: {
    bpm: 84,
    reverbMix: 0.38,
    chords: [
      [50, 54, 57, 61],
      [47, 50, 54, 57],
      [43, 47, 50, 54],
      [45, 49, 52, 55],
    ],
    violin: [74, null, 78, null, 76, null, 71, null, 73, null, 76, null, 74, null, null, null],
    guitar: [62, null, 66, 69, 59, null, 62, 66, 55, null, 59, 62, 57, null, 61, 64],
    leadInst: "acoustic_guitar",
    arpInst: "piano",
    padInst: "warm_strings",
    drum: "bossa",
    bass: "warm_sub",
  },
  ethereal_mist: {
    bpm: 64,
    reverbMix: 0.56,
    chords: [
      [43, 50, 55, 59],
      [40, 47, 52, 55],
      [48, 55, 60, 64],
      [45, 52, 57, 60],
    ],
    violin: [79, null, null, null, 76, null, 74, null, 71, null, null, null, 72, null, null, null],
    guitar: [55, 59, 62, 67, 52, 55, 59, 64, 60, 64, 67, 72, 57, 60, 64, 69],
    leadInst: "flute",
    arpInst: "piano",
    padInst: "warm_strings",
    drum: "none",
    bass: "warm_sub",
  },
  cube_minimal: {
    bpm: 98,
    reverbMix: 0.42,
    chords: [
      [48, 55, 60],
      [46, 53, 58],
      [43, 50, 55],
      [45, 52, 57],
    ],
    violin: [72, null, 79, null, 77, null, 74, null, 72, null, 75, null, 74, null, 70, null],
    guitar: [60, 67, 60, 67, 58, 65, 58, 65, 55, 62, 55, 62, 57, 64, 57, 64],
    leadInst: "piano",
    arpInst: "electric_guitar",
    padInst: "cyber_pad",
    drum: "lofi",
    bass: "sub_pulse",
  },
  legend_tavern: {
    bpm: 94,
    reverbMix: 0.42,
    chords: [
      [45, 52, 57],
      [43, 50, 55],
      [41, 48, 53],
      [43, 50, 55],
    ],
    violin: [69, null, 72, 74, 76, null, 72, null, 67, null, 69, 72, 74, null, 69, null],
    guitar: [57, 64, 69, 64, 55, 62, 67, 62, 53, 60, 65, 60, 55, 62, 67, 62],
    leadInst: "flute",
    arpInst: "acoustic_guitar",
    padInst: "warm_strings",
    drum: "tabla",
    bass: "warm_sub",
  },
  frutiger_aqua: {
    bpm: 88,
    reverbMix: 0.46,
    chords: [
      [52, 56, 59, 63],
      [49, 52, 56, 59],
      [45, 49, 52, 56],
      [47, 51, 54, 59],
    ],
    violin: [76, null, 80, null, 83, null, 80, null, 78, null, 76, null, 78, null, null, null],
    guitar: [64, 68, 71, 68, 61, 64, 68, 64, 57, 61, 64, 61, 59, 63, 66, 63],
    leadInst: "piano",
    arpInst: "acoustic_guitar",
    padInst: "warm_strings",
    drum: "soft",
    bass: "warm_sub",
  },
};

TRACK_RECIPES.lofi_midnight = TRACK_RECIPES.interstellar_cosmos;
TRACK_RECIPES.default = TRACK_RECIPES.cybercity_neon;

class CinematicSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.delayGain = null;
    this.dryGain = null;
    this.noiseBuffer = null;

    this.timerId = null;
    this.isPlaying = false;
    this.currentTrack = "cybercity_neon";
    this.volume = 0.55;
    this.step = 0;
    this.nextNoteTime = 0;
    this.lookaheadSec = 0.16;
    this.scheduleMs = 45;
  }

  ensureContext() {
    if (!this.ctx || this.ctx.state === "closed") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.01;
      this.compressor.release.value = 0.25;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isPlaying ? this.volume : 0.0001;

      this.dryGain = this.ctx.createGain();
      this.dryGain.gain.value = 0.85;

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createReverbImpulse(1.8, 2.2);
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.42;

      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.34;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.26;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = "lowpass";
      delayFilter.frequency.value = 1700;
      this.delayGain = this.ctx.createGain();
      this.delayGain.gain.value = 0.2;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.delayGain);

      this.dryGain.connect(this.compressor);
      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.compressor);
      this.delayGain.connect(this.compressor);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer();
    }

    if (this.ctx.state !== "running") {
      this.ctx.resume().catch(() => {});
    }
  }

  createReverbImpulse(duration = 1.8, decay = 2.2) {
    const rate = this.ctx.sampleRate;
    const length = Math.min(rate * 2.0, Math.floor(rate * duration));
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  createNoiseBuffer() {
    const len = Math.floor(this.ctx.sampleRate * 0.25);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  routeToBus(node, sendReverb = true, sendDelay = false) {
    node.connect(this.dryGain);
    if (sendReverb && this.reverbNode) node.connect(this.reverbNode);
    if (sendDelay && this.delayNode) node.connect(this.delayNode);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val) || 0));
    if (this.masterGain && this.ctx && this.isPlaying) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  fadeOutGain(gainNode, startTime, duration) {
    const safeDur = Math.max(0.06, duration);
    gainNode.gain.setTargetAtTime(0.0001, startTime + safeDur * 0.6, safeDur * 0.14);
    return safeDur;
  }

  playViolin(freq, time, dur = 1.4, vol = 0.095) {
    const ctx = this.ctx;
    const safeDur = Math.max(0.1, dur);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1550, time);
    filter.Q.value = 1.2;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + Math.min(0.2, safeDur * 0.25));
    this.fadeOutGain(gain, time, safeDur);

    osc.connect(filter);
    filter.connect(gain);
    this.routeToBus(gain, true, true);

    osc.start(time);
    osc.stop(time + safeDur + 0.04);
  }

  playGuitar(freq, time, dur = 0.75, vol = 0.09, electric = false) {
    const ctx = this.ctx;
    const safeDur = Math.max(0.08, dur);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = electric ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(electric ? 2100 : 1650, time);
    this.fadeOutGain(gain, time, safeDur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);

    osc.connect(filter);
    filter.connect(gain);
    this.routeToBus(gain, true, true);

    osc.start(time);
    osc.stop(time + safeDur + 0.04);
  }

  playPiano(freq, time, dur = 0.95, vol = 0.095) {
    const ctx = this.ctx;
    const safeDur = Math.max(0.08, dur);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1950, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.014);
    this.fadeOutGain(gain, time, safeDur);

    osc.connect(filter);
    filter.connect(gain);
    this.routeToBus(gain, true, false);

    osc.start(time);
    osc.stop(time + safeDur + 0.04);
  }

  playFlute(freq, time, dur = 1.2, vol = 0.1) {
    const ctx = this.ctx;
    const safeDur = Math.max(0.1, dur);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + Math.min(0.16, safeDur * 0.25));
    this.fadeOutGain(gain, time, safeDur);

    osc.connect(gain);
    this.routeToBus(gain, true, true);

    osc.start(time);
    osc.stop(time + safeDur + 0.04);
  }

  playPad(midiNotes, time, dur = 2.4, vol = 0.042, cyber = false) {
    const ctx = this.ctx;
    const safeDur = Math.max(0.2, dur);
    const notesToPlay = midiNotes.slice(0, 3);
    notesToPlay.forEach((m) => {
      const freq = midiToFreq(m);
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = cyber ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(freq, time);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cyber ? 780 : 680, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol, time + Math.min(0.35, safeDur * 0.25));
      this.fadeOutGain(gain, time, safeDur);

      osc.connect(filter);
      filter.connect(gain);
      this.routeToBus(gain, true, false);

      osc.start(time);
      osc.stop(time + safeDur + 0.05);
    });
  }

  playBass(freq, time, dur = 0.6, vol = 0.15, pulse = false) {
    const ctx = this.ctx;
    const safeDur = Math.max(0.08, dur);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = pulse ? "sawtooth" : "sine";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(pulse ? 260 : 180, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.02);
    this.fadeOutGain(gain, time, safeDur);

    osc.connect(filter);
    filter.connect(gain);
    this.routeToBus(gain, false, false);

    osc.start(time);
    osc.stop(time + safeDur + 0.04);
  }

  playKick(time, vol = 0.19) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(120, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.13);

    gain.gain.setValueAtTime(vol, time);
    this.fadeOutGain(gain, time, 0.16);

    osc.connect(gain);
    this.routeToBus(gain, false, false);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  playSnare(time, vol = 0.065) {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1750, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    this.fadeOutGain(gain, time, 0.13);

    src.connect(filter);
    filter.connect(gain);
    this.routeToBus(gain, true, false);
    src.start(time);
    src.stop(time + 0.15);
  }

  playHat(time, vol = 0.025) {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(7500, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    this.fadeOutGain(gain, time, 0.045);

    src.connect(filter);
    filter.connect(gain);
    this.routeToBus(gain, true, false);
    src.start(time);
    src.stop(time + 0.055);
  }

  playTabla(time, high = false, vol = 0.11) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(high ? 300 : 145, time);
    osc.frequency.exponentialRampToValueAtTime(high ? 230 : 92, time + 0.12);

    gain.gain.setValueAtTime(vol, time);
    this.fadeOutGain(gain, time, 0.15);

    osc.connect(gain);
    this.routeToBus(gain, true, false);
    osc.start(time);
    osc.stop(time + 0.17);
  }

  triggerInst(inst, freq, time, dur) {
    if (inst === "violin") this.playViolin(freq, time, dur * 1.9, 0.095);
    else if (inst === "flute") this.playFlute(freq, time, dur * 1.8, 0.1);
    else if (inst === "electric_guitar") this.playGuitar(freq, time, dur * 1.35, 0.085, true);
    else if (inst === "acoustic_guitar") this.playGuitar(freq, time, dur * 1.35, 0.095, false);
    else this.playPiano(freq, time, dur * 1.5, 0.095);
  }

  scheduleStep(recipe, stepIdx, time) {
    const stepDur = 60 / recipe.bpm / 2;
    const barIdx = Math.floor(stepIdx / 8) % recipe.chords.length;
    const stepInBar = stepIdx % 8;
    const stepIn16 = stepIdx % 16;
    const chord = recipe.chords[barIdx];

    if (stepInBar === 0) {
      this.playPad(chord, time, stepDur * 7.6, 0.042, recipe.padInst === "cyber_pad");
    }

    const arpMidi = recipe.guitar?.[stepIn16];
    if (arpMidi) {
      this.triggerInst(recipe.arpInst, midiToFreq(arpMidi), time, stepDur * 1.05);
    }

    const leadMidi = recipe.violin?.[stepIn16];
    if (leadMidi) {
      this.triggerInst(recipe.leadInst, midiToFreq(leadMidi), time, stepDur * 1.45);
    }

    if (stepInBar === 0 || (recipe.bass === "sub_pulse" && stepInBar === 4)) {
      this.playBass(midiToFreq(chord[0] - 12), time, stepDur * 2.6, 0.15, recipe.bass === "sub_pulse");
    }

    if (recipe.drum === "cyber") {
      if (stepInBar === 0 || stepInBar === 5) this.playKick(time, 0.19);
      if (stepInBar === 4) this.playSnare(time, 0.065);
      if (stepInBar % 2 === 1) this.playHat(time, 0.025);
    } else if (recipe.drum === "lofi") {
      if (stepInBar === 0 || stepInBar === 5) this.playKick(time, 0.15);
      if (stepInBar === 4) this.playSnare(time, 0.05);
      if (stepInBar === 2 || stepInBar === 6) this.playHat(time, 0.022);
    } else if (recipe.drum === "bossa") {
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6) this.playKick(time, 0.12);
      if (stepInBar === 2 || stepInBar === 6) this.playHat(time, 0.02);
    } else if (recipe.drum === "tabla") {
      if (stepInBar === 0 || stepInBar === 4) this.playTabla(time, false, 0.11);
      if (stepInBar === 2 || stepInBar === 6) this.playTabla(time, true, 0.08);
    } else if (recipe.drum === "soft") {
      if (stepInBar === 0) this.playKick(time, 0.1);
      if (stepInBar === 4) this.playHat(time, 0.018);
    }
  }

  tick() {
    if (!this.isPlaying) return;

    try {
      this.ensureContext();
      if (!this.ctx || this.ctx.state !== "running") return;

      const recipe = TRACK_RECIPES[this.currentTrack] || TRACK_RECIPES.cybercity_neon;
      const stepDur = 60 / recipe.bpm / 2;

      if (this.reverbGain) {
        this.reverbGain.gain.setTargetAtTime(recipe.reverbMix || 0.42, this.ctx.currentTime, 0.08);
      }
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
      }

      // If browser throttled or tab was backgrounded, jump nextNoteTime forward cleanly
      if (this.nextNoteTime < this.ctx.currentTime - 0.25) {
        this.nextNoteTime = this.ctx.currentTime + 0.04;
      }

      while (this.nextNoteTime < this.ctx.currentTime + this.lookaheadSec) {
        this.scheduleStep(recipe, this.step, this.nextNoteTime);
        this.nextNoteTime += stepDur;
        this.step = (this.step + 1) % 32;
      }
    } catch {
      // Keep scheduler alive across transient audio errors
    }
  }

  start(trackId = "cybercity_neon") {
    this.stop();
    this.isPlaying = true;
    this.ensureContext();
    this.currentTrack = TRACK_RECIPES[trackId] ? trackId : "cybercity_neon";
    this.step = 0;

    if (this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }

    this.tick();
    this.timerId = setInterval(() => {
      this.tick();
    }, this.scheduleMs);
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.03);
      } catch {
        // Ignore cleanup error
      }
    }
  }
}

export const soundEngine = new CinematicSoundEngine();