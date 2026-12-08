import { useState, useEffect, useRef } from "react";
import { Asana3DViewer, Mudra3DViewer } from "./MentalHealth3DViewer";
import {
  Brain,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  CheckCircle2,
  Clock,
  Wind,
  Music,
  Sparkles,
  Hand,
  Headphones,
  X,
} from "lucide-react";

const CHAKRAS = [
  {
    id: "sahasrara",
    name: "Sahasrara",
    english: "Crown Chakra",
    location: "Top of Head",
    mantra: "AUM",
    element: "Cosmic Consciousness",
    colorHex: "#a855f7",
    cy: 44,
    side: "right",
    badgeCls: "bg-purple-500/20 border-purple-400/50 text-purple-300",
    recommendedAsana: "shavasana",
    recommendedMudra: "dhyana",
    focus: "Deep restorative peace, mental stillness & spiritual clarity",
    affirmation: "I am calm, present, and connected to pure stillness.",
  },
  {
    id: "ajna",
    name: "Ajna",
    english: "Third Eye Chakra",
    location: "Between Eyebrows",
    mantra: "OM",
    element: "Light & Intuition",
    colorHex: "#6366f1",
    cy: 76,
    side: "left",
    badgeCls: "bg-indigo-500/20 border-indigo-400/50 text-indigo-300",
    recommendedAsana: "siddhasana",
    recommendedMudra: "gyan",
    focus: "Single-pointed concentration, intuition & clear insight",
    affirmation: "My mind is clear, focused, and guided by inner wisdom.",
  },
  {
    id: "vishuddha",
    name: "Vishuddha",
    english: "Throat Chakra",
    location: "Center of Throat",
    mantra: "HAM",
    element: "Ether / Space",
    colorHex: "#0ea5e9",
    cy: 116,
    side: "right",
    badgeCls: "bg-sky-500/20 border-sky-400/50 text-sky-300",
    recommendedAsana: "sukhasana",
    recommendedMudra: "gyan",
    focus: "Calm expression, honest communication & releasing stress",
    affirmation: "I express my truth with calmness, clarity, and ease.",
  },
  {
    id: "anahata",
    name: "Anahata",
    english: "Heart Chakra",
    location: "Center of Chest",
    mantra: "YAM",
    element: "Air",
    colorHex: "#10b981",
    cy: 168,
    side: "left",
    badgeCls: "bg-emerald-500/20 border-emerald-400/50 text-emerald-300",
    recommendedAsana: "padmasana",
    recommendedMudra: "vayu",
    focus: "Compassion, emotional balance, forgiveness & inner warmth",
    affirmation: "My heart is open, peaceful, and balanced.",
  },
  {
    id: "manipura",
    name: "Manipura",
    english: "Solar Plexus Chakra",
    location: "Upper Abdomen / Navel",
    mantra: "RAM",
    element: "Fire",
    colorHex: "#eab308",
    cy: 222,
    side: "right",
    badgeCls: "bg-amber-500/20 border-amber-400/50 text-amber-300",
    recommendedAsana: "vajrasana",
    recommendedMudra: "surya",
    focus: "Confidence, willpower, healthy digestion & mental drive",
    affirmation: "I am confident, energized, and in control of my energy.",
  },
  {
    id: "svadhisthana",
    name: "Svadhisthana",
    english: "Sacral Chakra",
    location: "Lower Abdomen",
    mantra: "VAM",
    element: "Water",
    colorHex: "#f97316",
    cy: 276,
    side: "left",
    badgeCls: "bg-orange-500/20 border-orange-400/50 text-orange-300",
    recommendedAsana: "ardha_padmasana",
    recommendedMudra: "prana",
    focus: "Emotional flow, creativity & letting go of stored tension",
    affirmation: "I allow calm energy and creativity to flow effortlessly.",
  },
  {
    id: "muladhara",
    name: "Muladhara",
    english: "Root Chakra",
    location: "Base of Spine",
    mantra: "LAM",
    element: "Earth",
    colorHex: "#ef4444",
    cy: 328,
    side: "right",
    badgeCls: "bg-red-500/20 border-red-400/50 text-red-300",
    recommendedAsana: "sukhasana",
    recommendedMudra: "apana",
    focus: "Grounding, inner safety, stability & releasing anxiety",
    affirmation: "I am grounded, safe, and supported in this moment.",
  },
];

const ASANAS = [
  {
    id: "sukhasana",
    name: "Sukhasana",
    subtitle: "Easy Cross-Legged Pose",
    level: "Beginner",
    desc: "Sit comfortably with your legs loosely crossed, spine naturally upright, shoulders relaxed, and chin parallel to the floor.",
    benefit:
      "Eases anxiety, opens the hips gently, and supports effortless breathing for any duration.",
  },
  {
    id: "padmasana",
    name: "Padmasana",
    subtitle: "Full Lotus Pose",
    level: "Advanced",
    desc: "Place each foot resting atop the opposite thigh with soles facing upward, locking the base in a stable triangular foundation.",
    benefit:
      "Aligns the spine automatically, slows the heart rate, and sustains long deep meditation.",
  },
  {
    id: "ardha_padmasana",
    name: "Ardha Padmasana",
    subtitle: "Half Lotus Pose",
    level: "Intermediate",
    desc: "Tuck one heel close to your pelvis and rest the opposite foot gently on top of the opposite thigh with a tall back.",
    benefit:
      "Gives the postural stability of Lotus Pose with far less strain on knees and ankles.",
  },
  {
    id: "vajrasana",
    name: "Vajrasana",
    subtitle: "Thunderbolt / Kneeling Pose",
    level: "Beginner",
    desc: "Kneel with knees together and sit back squarely on your heels, keeping your torso straight and hands resting on thighs.",
    benefit:
      "Keeps the spine effortlessly erect, aids digestion, and prevents slouching during breathwork.",
  },
  {
    id: "siddhasana",
    name: "Siddhasana",
    subtitle: "Accomplished Pose",
    level: "Intermediate",
    desc: "Bring one heel firmly against the perineum and tuck the other foot neatly in front of the ankle so both knees touch the mat.",
    benefit:
      "Redirects nervous energy upward, steadies the breath, and sharpens single-pointed focus.",
  },
  {
    id: "shavasana",
    name: "Shavasana",
    subtitle: "Mindful Rest / Corpse Pose",
    level: "All Levels",
    desc: "Lie flat on your back with legs slightly apart, arms relaxed away from the sides, and palms facing gently upward.",
    benefit:
      "Ideal for body-scan meditation, deep nervous system recovery, and unwinding before sleep.",
  },
];

const MUDRAS = [
  {
    id: "gyan",
    name: "Gyan Mudra",
    subtitle: "Seal of Knowledge & Focus",
    element: "Air + Space",
    desc: "Lightly touch the tip of your index finger to the tip of your thumb while keeping the other three fingers relaxed and extended.",
  },
  {
    id: "dhyana",
    name: "Dhyana Mudra",
    subtitle: "Seal of Deep Meditation",
    element: "Balance & Stillness",
    desc: "Rest your right hand over your left palm in your lap, palms facing upward, with the tips of both thumbs gently touching to form a circle.",
  },
  {
    id: "prana",
    name: "Prana Mudra",
    subtitle: "Seal of Vital Life Energy",
    element: "Earth + Water + Fire",
    desc: "Touch the tips of your ring finger and little finger to the tip of your thumb while keeping the index and middle fingers straight.",
  },
  {
    id: "apana",
    name: "Apana Mudra",
    subtitle: "Seal of Grounding & Detox",
    element: "Earth + Space",
    desc: "Join the tips of your middle finger and ring finger to the tip of your thumb while keeping the index and little fingers extended.",
  },
  {
    id: "vayu",
    name: "Vayu Mudra",
    subtitle: "Seal of Calm & Relief",
    element: "Air Balance",
    desc: "Fold your index finger toward the base of your thumb and gently press your thumb over it, keeping the other three fingers straight.",
  },
  {
    id: "surya",
    name: "Surya Mudra",
    subtitle: "Seal of Inner Fire & Warmth",
    element: "Fire Element",
    desc: "Bend your ring finger down to touch the base of your thumb and lightly press the thumb over it while keeping other fingers straight.",
  },
];

const DURATION_PRESETS = [
  { label: "5 Min", min: 5 },
  { label: "10 Min", min: 10 },
  { label: "15 Min", min: 15 },
  { label: "30 Min", min: 30 },
  { label: "1 Hr", min: 60 },
  { label: "2 Hrs", min: 120 },
];

const BREATH_PATTERNS = [
  { id: "calm", label: "4-4-6 Calming", inhale: 4, hold: 4, exhale: 6 },
  { id: "deep", label: "4-7-8 Deep Stillness", inhale: 4, hold: 7, exhale: 8 },
];

function formatDurationLabel(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} hr${h > 1 ? "s" : ""}` : `${h}h ${m}m`;
}

function formatClock(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  return hrs > 0 ? `${String(hrs).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
}

// ============================================================================
// WELL-OUTLINED MEDITATING FIGURE MATCHING SELECTED ASANA & CHAKRA
// ============================================================================
function OutlinedPostureChakraFigure({ asanaId, selectedChakra }) {
  const isShavasana = asanaId === "shavasana";
  const isVajrasana = asanaId === "vajrasana";
  const isSukhasana = asanaId === "sukhasana";
  const isArdha = asanaId === "ardha_padmasana";
  const isSiddhasana = asanaId === "siddhasana";

  // Chakra coordinates along the spine (horizontal for Shavasana, vertical for seated poses)
  const chakraPoints = isShavasana
    ? [
        { id: "sahasrara", x: 64, y: 190 },
        { id: "ajna", x: 96, y: 190 },
        { id: "vishuddha", x: 136, y: 190 },
        { id: "anahata", x: 184, y: 190 },
        { id: "manipura", x: 232, y: 190 },
        { id: "svadhisthana", x: 274, y: 190 },
        { id: "muladhara", x: 312, y: 190 },
      ]
    : [
        { id: "sahasrara", x: 220, y: 42 },
        { id: "ajna", x: 220, y: 74 },
        { id: "vishuddha", x: 220, y: 114 },
        { id: "anahata", x: 220, y: 166 },
        { id: "manipura", x: 220, y: 220 },
        { id: "svadhisthana", x: 220, y: 274 },
        { id: "muladhara", x: 220, y: 326 },
      ];

  return (
    <div className="relative rounded-2xl border border-white/10 bg-[#060b16] p-4 overflow-hidden">
      {/* Ambient Aura behind figure */}
      <div
        className="w-60 h-60 rounded-full blur-3xl opacity-30 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-colors duration-500"
        style={{ backgroundColor: selectedChakra.colorHex }}
      />

      <svg
        viewBox="0 0 440 390"
        className="w-full max-w-[420px] h-auto mx-auto relative z-10 select-none"
        role="img"
        aria-label={`Meditating figure in ${asanaId} with ${selectedChakra.name}`}
      >
        <defs>
          <linearGradient id="sessionBodyFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e293b" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#0f172a" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#080c15" stopOpacity="0.98" />
          </linearGradient>
        </defs>

        {isShavasana ? (
          <>
            {/* Yoga Mat (Horizontal) */}
            <rect
              x="28"
              y="112"
              width="384"
              height="156"
              rx="22"
              fill="rgba(20, 184, 166, 0.1)"
              stroke="rgba(45, 212, 191, 0.35)"
              strokeWidth="1.4"
            />

            {/* Supine Head */}
            <circle
              cx="92"
              cy="190"
              r="24"
              fill="url(#sessionBodyFill)"
              stroke="rgba(203, 213, 225, 0.55)"
              strokeWidth="1.8"
            />

            {/* Supine Torso, Relaxed Arms & Legs */}
            <path
              d="M 116 180
                 L 134 176
                 C 150 156, 178 148, 215 154
                 L 294 166
                 L 386 154
                 C 396 153, 400 165, 389 169
                 L 304 184
                 L 304 196
                 L 389 211
                 C 400 215, 396 227, 386 226
                 L 294 214
                 L 215 226
                 C 178 232, 150 224, 134 204
                 L 116 200 Z"
              fill="url(#sessionBodyFill)"
              stroke="rgba(203, 213, 225, 0.55)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Relaxed Outstretched Arms */}
            <path
              d="M 152 156 L 210 126 C 218 122, 224 131, 215 137 L 172 162"
              fill="url(#sessionBodyFill)"
              stroke="rgba(203, 213, 225, 0.55)"
              strokeWidth="1.6"
            />
            <path
              d="M 152 224 L 210 254 C 218 258, 224 249, 215 243 L 172 218"
              fill="url(#sessionBodyFill)"
              stroke="rgba(203, 213, 225, 0.55)"
              strokeWidth="1.6"
            />

            {/* Central Energy Line */}
            <line
              x1="64"
              y1="190"
              x2="312"
              y2="190"
              stroke={selectedChakra.colorHex}
              strokeWidth="2.5"
              strokeDasharray="4 4"
              opacity="0.7"
            />
          </>
        ) : isVajrasana ? (
          <>
            {/* Meditation Cushion / Mat */}
            <ellipse
              cx="220"
              cy="362"
              rx="105"
              ry="15"
              fill="rgba(20, 184, 166, 0.14)"
              stroke="rgba(45, 212, 191, 0.35)"
              strokeWidth="1.3"
            />

            {/* Head */}
            <circle
              cx="220"
              cy="76"
              r="26"
              fill="url(#sessionBodyFill)"
              stroke="rgba(203, 213, 225, 0.55)"
              strokeWidth="1.8"
            />

            {/* Upright Kneeling Silhouette (Vajrasana: knees together, hands on thighs) */}
            <path
              d="M 209 101
                 L 231 101
                 C 235 114, 252 122, 268 134
                 C 280 144, 284 176, 282 218
                 C 280 246, 272 268, 258 274
                 L 264 316
                 C 268 342, 254 356, 220 356
                 C 186 356, 172 342, 176 316
                 L 182 274
                 C 168 268, 160 246, 158 218
                 C 156 176, 160 144, 172 134
                 C 188 122, 205 114, 209 101 Z"
              fill="url(#sessionBodyFill)"
              stroke="rgba(203, 213, 225, 0.55)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Kneeling Thighs & Folded Shins Detail */}
            <path
              d="M 182 274 Q 220 286 258 274 M 176 322 Q 220 334 264 322"
              fill="none"
              stroke="rgba(203, 213, 225, 0.35)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />

            {/* Central Energy Line */}
            <line
              x1="220"
              y1="42"
              x2="220"
              y2="326"
              stroke={selectedChakra.colorHex}
              strokeWidth="2.5"
              strokeDasharray="4 4"
              opacity="0.7"
            />
          </>
        ) : (
          <>
            {/* Meditation Mat */}
            <ellipse
              cx="220"
              cy="364"
              rx="132"
              ry="16"
              fill="rgba(20, 184, 166, 0.14)"
              stroke="rgba(45, 212, 191, 0.35)"
              strokeWidth="1.3"
            />

            {/* Head */}
            <circle
              cx="220"
              cy="76"
              r="26"
              fill="url(#sessionBodyFill)"
              stroke="rgba(203, 213, 225, 0.55)"
              strokeWidth="1.8"
            />

            {/* Seated Cross-Legged / Lotus Silhouette */}
            <path
              d={
                isSukhasana
                  ? `M 209 101 L 231 101 C 234 112, 248 120, 268 128
                     C 286 136, 296 162, 304 200 C 310 230, 322 260, 330 278
                     C 336 291, 326 300, 310 294 C 290 286, 280 262, 270 228
                     L 263 186 L 255 266 C 288 278, 320 302, 322 328
                     C 324 352, 286 360, 220 360 C 154 360, 116 352, 118 328
                     C 120 302, 152 278, 185 266 L 177 186 L 170 228
                     C 160 262, 150 286, 130 294 C 114 300, 104 291, 110 278
                     C 118 260, 130 230, 136 200 C 144 162, 154 136, 172 128
                     C 192 120, 206 112, 209 101 Z`
                  : `M 209 101 L 231 101 C 234 112, 248 120, 268 128
                     C 286 136, 296 162, 304 200 C 311 234, 326 264, 336 284
                     C 343 297, 333 307, 316 301 C 295 293, 282 264, 272 230
                     L 264 186 L 256 266 C 296 280, 336 306, 338 332
                     C 340 354, 296 361, 220 361 C 144 361, 100 354, 102 332
                     C 104 306, 144 280, 184 266 L 176 186 L 168 230
                     C 158 264, 145 293, 124 301 C 107 307, 97 297, 104 284
                     C 114 264, 129 234, 136 200 C 144 162, 154 136, 172 128
                     C 192 120, 206 112, 209 101 Z`
              }
              fill="url(#sessionBodyFill)"
              stroke="rgba(203, 213, 225, 0.55)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />

            {/* Pose-Specific Foot / Leg Fold Outlines */}
            {isSukhasana && (
              <path
                d="M 152 326 Q 220 306 288 326 M 162 342 Q 220 326 278 342"
                fill="none"
                stroke="rgba(203, 213, 225, 0.35)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            )}
            {isArdha && (
              <>
                <ellipse
                  cx="188"
                  cy="314"
                  rx="20"
                  ry="9"
                  transform="rotate(-14 188 314)"
                  fill="rgba(251, 191, 36, 0.16)"
                  stroke="rgba(251, 191, 36, 0.5)"
                  strokeWidth="1.3"
                />
                <path
                  d="M 164 338 Q 220 324 284 334"
                  fill="none"
                  stroke="rgba(203, 213, 225, 0.35)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </>
            )}
            {isSiddhasana && (
              <>
                <circle
                  cx="220"
                  cy="322"
                  r="11"
                  fill="rgba(52, 211, 153, 0.15)"
                  stroke="rgba(52, 211, 153, 0.45)"
                  strokeWidth="1.3"
                />
                <circle
                  cx="220"
                  cy="342"
                  r="11"
                  fill="rgba(52, 211, 153, 0.15)"
                  stroke="rgba(52, 211, 153, 0.45)"
                  strokeWidth="1.3"
                />
              </>
            )}
            {!isSukhasana && !isArdha && !isSiddhasana && (
              /* Padmasana (Full Lotus: both feet resting atop opposite thighs) */
              <>
                <ellipse
                  cx="184"
                  cy="314"
                  rx="21"
                  ry="9"
                  transform="rotate(-16 184 314)"
                  fill="rgba(251, 191, 36, 0.18)"
                  stroke="rgba(251, 191, 36, 0.55)"
                  strokeWidth="1.4"
                />
                <ellipse
                  cx="256"
                  cy="314"
                  rx="21"
                  ry="9"
                  transform="rotate(16 256 314)"
                  fill="rgba(251, 191, 36, 0.18)"
                  stroke="rgba(251, 191, 36, 0.55)"
                  strokeWidth="1.4"
                />
              </>
            )}

            {/* Central Energy Spine */}
            <line
              x1="220"
              y1="42"
              x2="220"
              y2="326"
              stroke={selectedChakra.colorHex}
              strokeWidth="2.5"
              strokeDasharray="4 4"
              opacity="0.7"
            />
          </>
        )}

        {/* All 7 Chakras on the Body (Selected Chakra Pulses Brightly) */}
        {chakraPoints.map((pt) => {
          const ch = CHAKRAS.find((c) => c.id === pt.id) || selectedChakra;
          const isActive = ch.id === selectedChakra.id;

          return (
            <g key={pt.id}>
              {isActive && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="20"
                  fill="none"
                  stroke={ch.colorHex}
                  strokeWidth="2.2"
                >
                  <animate
                    attributeName="r"
                    values="13;24;13"
                    dur="2.4s"
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="opacity"
                    values="0.95;0.15;0.95"
                    dur="2.4s"
                    repeatCount="indefinite"
                  />
                </circle>
              )}

              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? "13" : "7.5"}
                fill={ch.colorHex}
                fillOpacity={isActive ? "0.42" : "0.24"}
                stroke={ch.colorHex}
                strokeWidth={isActive ? "2.2" : "1.3"}
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? "7" : "4"}
                fill={ch.colorHex}
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? "2.5" : "1.5"}
                fill="#ffffff"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function MentalHealth({ theme, onPauseSiteBeats }) {
  const [selectedChakraId, setSelectedChakraId] = useState("anahata");
  const [selectedAsanaId, setSelectedAsanaId] = useState("padmasana");
  const [selectedMudraId, setSelectedMudraId] = useState("vayu");
  const [durationMin, setDurationMin] = useState(5); // Min 5m, Max 120m (2 hrs)
  const [timeLeft, setTimeLeft] = useState(5 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [musicOn, setMusicOn] = useState(true);

  // Earphone Prompt Modal + Active Immersive Session Panel States
  const [earphonePromptOpen, setEarphonePromptOpen] = useState(false);
  const [sessionPanelOpen, setSessionPanelOpen] = useState(false);
  const [breathPatternId, setBreathPatternId] = useState("calm");
  const [breathCycleOffset, setBreathCycleOffset] = useState(0);

  const audioRef = useRef(null);

  const durationSec = durationMin * 60;
  const activeTrackUrl =
    durationMin <= 10 ? "/music/meditation1.mp3" : "/music/meditation2.mp3";
  const activeTrackName =
    durationMin <= 10 ? "Meditation 1 (Loop)" : "Meditation 2 (Loop)";

  const selectedChakra =
    CHAKRAS.find((c) => c.id === selectedChakraId) || CHAKRAS[3];
  const selectedAsana =
    ASANAS.find((a) => a.id === selectedAsanaId) || ASANAS[0];
  const selectedMudra =
    MUDRAS.find((m) => m.id === selectedMudraId) || MUDRAS[0];
  const activeBreathPattern =
    BREATH_PATTERNS.find((b) => b.id === breathPatternId) || BREATH_PATTERNS[0];

  const recommendedAsanaObj =
    ASANAS.find((a) => a.id === selectedChakra.recommendedAsana) || ASANAS[0];
  const recommendedMudraObj =
    MUDRAS.find((m) => m.id === selectedChakra.recommendedMudra) || MUDRAS[0];

  // Sync MP3 playback with running state, mute toggle, and track selection
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.loop = true;
    audio.volume = 0.75;

    if (isRunning && musicOn) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [isRunning, musicOn, activeTrackUrl]);

  // Stop audio on unmount
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    };
  }, []);

  // Countdown timer
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsRunning(false);
          setSessionDone(true);
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const handleSelectChakra = (chakra) => {
    setSelectedChakraId(chakra.id);
    setSelectedAsanaId(chakra.recommendedAsana);
    setSelectedMudraId(chakra.recommendedMudra);
  };

  const handleSelectDuration = (mins) => {
    const clamped = Math.max(5, Math.min(120, Number(mins) || 5));
    setIsRunning(false);
    setSessionDone(false);
    setDurationMin(clamped);
    setTimeLeft(clamped * 60);
    setBreathCycleOffset(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  // Step A: Clicking Start Meditation opens the Earphone / Headphone prompt first
  const handleOpenEarphonePrompt = () => {
    setEarphonePromptOpen(true);
  };

  // Step B: Clicking Done on Earphone prompt opens the Session Panel & starts timer + audio
  const handleConfirmEarphonesAndStart = () => {
    setEarphonePromptOpen(false);
    setSessionPanelOpen(true);

    if (onPauseSiteBeats) onPauseSiteBeats();
    if (timeLeft === 0) setTimeLeft(durationSec);
    setSessionDone(false);
    setBreathCycleOffset(durationSec - (timeLeft === 0 ? durationSec : timeLeft));
    setIsRunning(true);

    if (musicOn && audioRef.current) {
      audioRef.current.loop = true;
      audioRef.current.play().catch(() => {});
    }
  };

  const handleTogglePlayInSession = () => {
    if (!isRunning) {
      if (onPauseSiteBeats) onPauseSiteBeats();
      if (timeLeft === 0) setTimeLeft(durationSec);
      setSessionDone(false);
      setIsRunning(true);

      if (musicOn && audioRef.current) {
        audioRef.current.loop = true;
        audioRef.current.play().catch(() => {});
      }
    } else {
      setIsRunning(false);
      if (audioRef.current) audioRef.current.pause();
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setSessionDone(false);
    setTimeLeft(durationSec);
    setBreathCycleOffset(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  const handleCloseSessionPanel = () => {
    setIsRunning(false);
    setSessionPanelOpen(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  // Interactive Breathing Phase & Orb Scale Calculation
  const elapsed = Math.max(0, durationSec - timeLeft - breathCycleOffset);
  const totalCycle =
    activeBreathPattern.inhale +
    activeBreathPattern.hold +
    activeBreathPattern.exhale;
  const cyclePos = elapsed % totalCycle;

  let breathPhase = "Ready";
  let breathInstruction = "Tap Start or click the orb to begin breathing";
  let breathCountdown = activeBreathPattern.inhale;
  let orbScale = 0.78;

  if (isRunning) {
    if (cyclePos < activeBreathPattern.inhale) {
      breathPhase = "INHALE";
      breathInstruction = `Breathe in slowly through your nose (${activeBreathPattern.inhale}s)`;
      breathCountdown = activeBreathPattern.inhale - cyclePos;
      const ratio = (cyclePos + 1) / activeBreathPattern.inhale;
      orbScale = 0.75 + ratio * 0.42; // expands up to 1.17
    } else if (cyclePos < activeBreathPattern.inhale + activeBreathPattern.hold) {
      const holdPos = cyclePos - activeBreathPattern.inhale;
      breathPhase = "HOLD";
      breathInstruction = `Hold gently with relaxed shoulders (${activeBreathPattern.hold}s)`;
      breathCountdown = activeBreathPattern.hold - holdPos;
      orbScale = 1.17; // stays expanded
    } else {
      const exhalePos =
        cyclePos - activeBreathPattern.inhale - activeBreathPattern.hold;
      breathPhase = "EXHALE";
      breathInstruction = `Exhale slowly & chant "${selectedChakra.mantra}" (${activeBreathPattern.exhale}s)`;
      breathCountdown = activeBreathPattern.exhale - exhalePos;
      const ratio = (exhalePos + 1) / activeBreathPattern.exhale;
      orbScale = 1.17 - ratio * 0.42; // contracts back to 0.75
    }
  }

  const progressPct =
    durationSec > 0
      ? Math.round(((durationSec - timeLeft) / durationSec) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Hidden Looping Meditation Audio Player */}
      <audio ref={audioRef} src={activeTrackUrl} loop preload="auto" />

      {/* HEADER WITH SANSKRIT MOTTO */}
      <div className={`rounded-3xl border p-5 sm:p-6 ${theme.cardBg}`}>
        <span
          className={`text-xs font-bold uppercase tracking-widest flex items-center gap-1.5 ${theme.accentText}`}
        >
          <Brain className="w-4 h-4" /> Mind & Chakra Sanctuary
        </span>
        <h1
          className={`text-2xl sm:text-3xl font-extrabold mt-1 ${theme.textPrimary}`}
        >
          अन्तर्मौन • Antar Mouna
        </h1>
        <p
          className={`text-xs sm:text-sm mt-1 font-semibold ${theme.secondaryText}`}
        >
          “Inner Silence” — Quieting the restless waves of the mind into pure,
          effortless awareness.
        </p>
      </div>

      {/* 7-CHAKRA MEDITATING BODY PANEL */}
      <div className={`rounded-3xl border p-5 sm:p-6 space-y-5 ${theme.cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p
              className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 ${theme.secondaryText}`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Chakra Energy Alignment
            </p>
            <h2
              className={`text-lg sm:text-xl font-extrabold ${theme.textPrimary}`}
            >
              Tap a Chakra on the Meditating Figure
            </h2>
          </div>

          <span
            className={`text-xs font-extrabold px-3 py-1 rounded-full border ${selectedChakra.badgeCls}`}
          >
            {selectedChakra.name} ({selectedChakra.english}) • Mantra:{" "}
            {selectedChakra.mantra}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* LEFT: MEDITATING SILHOUETTE WITH 7 CLICKABLE CHAKRAS */}
          <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#070d19] p-4 relative overflow-hidden">
            <div
              className="w-56 h-56 rounded-full blur-3xl opacity-25 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-colors duration-500"
              style={{ backgroundColor: selectedChakra.colorHex }}
            />

            <svg
              viewBox="0 0 440 400"
              className="w-full max-w-[440px] h-auto mx-auto select-none relative z-10"
              role="img"
              aria-label="7 Chakras Meditating Body"
            >
              <defs>
                <linearGradient
                  id="meditatorBodyGrad"
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#1e293b" stopOpacity="0.92" />
                  <stop offset="50%" stopColor="#0f172a" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#090d16" stopOpacity="0.98" />
                </linearGradient>

                <linearGradient
                  id="sushumnaGrad"
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="20%" stopColor="#6366f1" />
                  <stop offset="35%" stopColor="#0ea5e9" />
                  <stop offset="50%" stopColor="#10b981" />
                  <stop offset="68%" stopColor="#eab308" />
                  <stop offset="84%" stopColor="#f97316" />
                  <stop offset="100%" stopColor="#ef4444" />
                </linearGradient>
              </defs>

              {/* Lotus Mat */}
              <ellipse
                cx="220"
                cy="366"
                rx="125"
                ry="16"
                fill="rgba(20, 184, 166, 0.14)"
                stroke="rgba(45, 212, 191, 0.35)"
                strokeWidth="1.2"
              />

              {/* Head */}
              <circle
                cx="220"
                cy="78"
                r="26"
                fill="url(#meditatorBodyGrad)"
                stroke="rgba(148, 163, 184, 0.38)"
                strokeWidth="1.5"
              />

              {/* Torso, Arms & Crossed Lotus Legs */}
              <path
                d="M 209 103
                   L 231 103
                   C 234 114, 248 122, 268 130
                   C 286 138, 296 164, 304 202
                   C 311 235, 326 266, 336 286
                   C 343 299, 333 309, 316 303
                   C 295 295, 282 266, 272 232
                   L 264 188
                   L 256 268
                   C 294 282, 332 308, 334 334
                   C 336 355, 294 362, 220 362
                   C 146 362, 104 355, 106 334
                   C 108 308, 146 282, 184 268
                   L 176 188
                   L 168 232
                   C 158 266, 145 295, 124 303
                   C 107 309, 97 299, 104 286
                   C 114 266, 129 235, 136 202
                   C 144 164, 154 138, 172 130
                   C 192 122, 206 114, 209 103 Z"
                fill="url(#meditatorBodyGrad)"
                stroke="rgba(148, 163, 184, 0.38)"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />

              {/* Central Energy Spine */}
              <line
                x1="220"
                y1="44"
                x2="220"
                y2="328"
                stroke="url(#sushumnaGrad)"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.75"
              />

              {/* Ida & Pingala Channels */}
              <path
                d="M 220 328 Q 196 302 220 276 Q 244 249 220 222 Q 196 195 220 168 Q 244 142 220 116 Q 202 96 220 76"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
              <path
                d="M 220 328 Q 244 302 220 276 Q 196 249 220 222 Q 244 195 220 168 Q 196 142 220 116 Q 238 96 220 76"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />

              {/* 7 Clickable Chakras */}
              {CHAKRAS.map((chakra) => {
                const isSelected = selectedChakraId === chakra.id;
                const isLeft = chakra.side === "left";
                const lineEndX = isLeft ? 132 : 308;
                const pillX = isLeft ? 12 : 312;

                return (
                  <g
                    key={chakra.id}
                    onClick={() => handleSelectChakra(chakra)}
                    className="cursor-pointer group"
                  >
                    <line
                      x1="220"
                      y1={chakra.cy}
                      x2={lineEndX}
                      y2={chakra.cy}
                      stroke={
                        isSelected ? chakra.colorHex : "rgba(148,163,184,0.28)"
                      }
                      strokeWidth={isSelected ? "1.8" : "1"}
                      strokeDasharray={isSelected ? "none" : "2 2"}
                    />

                    <rect
                      x={pillX}
                      y={chakra.cy - 13}
                      width="116"
                      height="26"
                      rx="13"
                      fill={
                        isSelected
                          ? chakra.colorHex
                          : "rgba(15, 23, 42, 0.88)"
                      }
                      fillOpacity={isSelected ? "0.24" : "0.9"}
                      stroke={
                        isSelected ? chakra.colorHex : "rgba(255,255,255,0.14)"
                      }
                      strokeWidth={isSelected ? "1.6" : "1"}
                    />

                    <text
                      x={pillX + 58}
                      y={chakra.cy + 3.5}
                      textAnchor="middle"
                      fill={isSelected ? "#ffffff" : "#cbd5e1"}
                      fontSize="10.5"
                      fontWeight={isSelected ? "800" : "600"}
                    >
                      {chakra.name} • {chakra.mantra}
                    </text>

                    {isSelected && (
                      <circle
                        cx="220"
                        cy={chakra.cy}
                        r="18"
                        fill="none"
                        stroke={chakra.colorHex}
                        strokeWidth="2"
                        opacity="0.8"
                      >
                        <animate
                          attributeName="r"
                          values="12;21;12"
                          dur="2.2s"
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="opacity"
                          values="0.9;0.15;0.9"
                          dur="2.2s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}

                    <circle
                      cx="220"
                      cy={chakra.cy}
                      r="22"
                      fill="transparent"
                    />

                    <circle
                      cx="220"
                      cy={chakra.cy}
                      r={isSelected ? "12" : "9.5"}
                      fill={chakra.colorHex}
                      fillOpacity="0.35"
                      stroke={chakra.colorHex}
                      strokeWidth="2"
                    />

                    <circle
                      cx="220"
                      cy={chakra.cy}
                      r={isSelected ? "6.5" : "5"}
                      fill={chakra.colorHex}
                    />
                    <circle
                      cx="220"
                      cy={chakra.cy}
                      r="2"
                      fill="#ffffff"
                    />
                  </g>
                );
              })}
            </svg>

            <p className="text-[11px] text-center text-slate-400 mt-1 flex items-center justify-center gap-1.5">
              <Hand className="w-3.5 h-3.5 text-amber-400" />
              Tap any glowing point on the body or side pill to inspect & align
            </p>
          </div>

          {/* RIGHT: ACTIVE CHAKRA DETAILS & RECOMMENDED PAIRING */}
          <div className="lg:col-span-6 space-y-4">
            <div
              className={`rounded-2xl border-2 p-5 space-y-4 ${theme.subCardBg}`}
              style={{ borderColor: `${selectedChakra.colorHex}80` }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className="text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: selectedChakra.colorHex }}
                  >
                    {selectedChakra.location} • Element: {selectedChakra.element}
                  </span>
                  <h3
                    className={`text-2xl font-extrabold mt-0.5 ${theme.textPrimary}`}
                  >
                    {selectedChakra.name} — {selectedChakra.english}
                  </h3>
                </div>

                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-extrabold text-white shadow-lg shrink-0"
                  style={{
                    backgroundColor: selectedChakra.colorHex,
                    boxShadow: `0 0 20px ${selectedChakra.colorHex}66`,
                  }}
                >
                  {selectedChakra.mantra}
                </div>
              </div>

              <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>
                <strong className={theme.textPrimary}>Healing Focus:</strong>{" "}
                {selectedChakra.focus}
              </p>

              <div className="rounded-xl bg-black/25 border border-white/10 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-1">
                  Guided Affirmation & Chant
                </p>
                <p className={`text-xs sm:text-sm italic ${theme.textPrimary}`}>
                  "{selectedChakra.affirmation}" — Chant{" "}
                  <strong style={{ color: selectedChakra.colorHex }}>
                    {selectedChakra.mantra}
                  </strong>{" "}
                  slowly on each exhale.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <p
                    className={`text-[10px] uppercase font-bold ${theme.textSecondary}`}
                  >
                    Paired Posture
                  </p>
                  <p
                    className={`text-xs font-extrabold mt-0.5 ${theme.accentText}`}
                  >
                    {recommendedAsanaObj.name}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <p
                    className={`text-[10px] uppercase font-bold ${theme.textSecondary}`}
                  >
                    Paired Hand Mudra
                  </p>
                  <p
                    className={`text-xs font-extrabold mt-0.5 ${theme.secondaryText}`}
                  >
                    {recommendedMudraObj.name}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick 7-Chakra Strip */}
            <div className="flex flex-wrap gap-1.5">
              {CHAKRAS.map((c) => {
                const active = c.id === selectedChakraId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectChakra(c)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      active ? "text-white shadow" : theme.pillInactive
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: `${c.colorHex}33`,
                            borderColor: c.colorHex,
                          }
                        : undefined
                    }
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: c.colorHex }}
                    />
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* STEP 1 OF 3: CHOOSE YOUR MEDITATION POSTURE (ASANA) */}
      <div className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${theme.cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p
              className={`text-[11px] font-bold uppercase tracking-wider ${theme.secondaryText}`}
            >
              Step 1 of 3
            </p>
            <h2
              className={`text-lg sm:text-xl font-extrabold ${theme.textPrimary}`}
            >
              Choose Your Meditation Posture (Asana)
            </h2>
          </div>
          <span className={`text-xs font-bold ${theme.accentText}`}>
            Selected: {selectedAsana.name}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {ASANAS.map((asana) => {
            const isSelected = selectedAsanaId === asana.id;
            return (
              <div
                key={asana.id}
                onClick={() => setSelectedAsanaId(asana.id)}
                className={`rounded-2xl border-2 p-4 transition cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? "border-emerald-400 bg-emerald-500/10 shadow-lg"
                    : `${theme.subCardBg} border-white/10 hover:border-white/30`
                }`}
              >
                <div>
                  <Asana3DViewer poseId={asana.id} height={170} />

                  <div className="flex items-start justify-between gap-2 mt-3.5">
                    <div>
                      <h3
                        className={`text-base font-extrabold ${theme.textPrimary}`}
                      >
                        {asana.name}
                      </h3>
                      <p
                        className={`text-xs font-semibold ${theme.secondaryText}`}
                      >
                        {asana.subtitle}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 shrink-0">
                      {asana.level}
                    </span>
                  </div>

                  <p
                    className={`text-xs mt-2 leading-relaxed ${theme.textSecondary}`}
                  >
                    {asana.desc}
                  </p>
                </div>

                <p className="text-[11px] mt-3 pt-2.5 border-t border-white/10 text-sky-400 leading-snug">
                  <strong>Benefit:</strong> {asana.benefit}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* STEP 2 OF 3: CHOOSE YOUR HAND MUDRA */}
      <div className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${theme.cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p
              className={`text-[11px] font-bold uppercase tracking-wider ${theme.secondaryText}`}
            >
              Step 2 of 3
            </p>
            <h2
              className={`text-lg sm:text-xl font-extrabold ${theme.textPrimary}`}
            >
              Choose Your Hand Mudra (Energy Seal)
            </h2>
          </div>
          <span className={`text-xs font-bold ${theme.accentText}`}>
            Selected: {selectedMudra.name}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {MUDRAS.map((mudra) => {
            const isSelected = selectedMudraId === mudra.id;
            return (
              <div
                key={mudra.id}
                onClick={() => setSelectedMudraId(mudra.id)}
                className={`rounded-2xl border-2 p-4 transition cursor-pointer ${
                  isSelected
                    ? "border-amber-400 bg-amber-500/10 shadow-lg"
                    : `${theme.subCardBg} border-white/10 hover:border-white/30`
                }`}
              >
                <Mudra3DViewer mudraId={mudra.id} height={155} />

                <div className="flex items-start justify-between gap-2 mt-3.5">
                  <div>
                    <h3
                      className={`text-base font-extrabold ${theme.textPrimary}`}
                    >
                      {mudra.name}
                    </h3>
                    <p
                      className={`text-xs font-semibold ${theme.secondaryText}`}
                    >
                      {mudra.subtitle}
                    </p>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-400/30 shrink-0">
                    {mudra.element}
                  </span>
                </div>

                <p
                  className={`text-xs mt-2 leading-relaxed ${theme.textSecondary}`}
                >
                  {mudra.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* STEP 3 OF 3: DURATION & LAUNCH MEDITATION SESSION */}
      <div className={`rounded-3xl border p-5 sm:p-6 ${theme.cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <p
              className={`text-[11px] font-bold uppercase tracking-wider ${theme.secondaryText}`}
            >
              Step 3 of 3 • {selectedChakra.name} ({selectedChakra.mantra})
            </p>
            <h2
              className={`text-lg sm:text-xl font-extrabold ${theme.textPrimary}`}
            >
              Set Duration & Begin Meditation
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setMusicOn((v) => !v)}
            className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              musicOn
                ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-400"
                : theme.pillInactive
            }`}
          >
            {musicOn ? (
              <>
                <Volume2 className="w-3.5 h-3.5" /> {activeTrackName} ON
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5" /> Music OFF
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Selected Posture & Mudra Preview */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Asana3DViewer poseId={selectedAsana.id} height={180} />
              <p
                className={`text-xs font-bold text-center ${theme.textPrimary}`}
              >
                {selectedAsana.name}
              </p>
            </div>
            <div className="space-y-1.5">
              <Mudra3DViewer mudraId={selectedMudra.id} height={180} />
              <p
                className={`text-xs font-bold text-center ${theme.textPrimary}`}
              >
                {selectedMudra.name}
              </p>
            </div>
          </div>

          {/* Duration Controls + Start Button */}
          <div className="lg:col-span-7 space-y-5 text-center">
            <div className="flex flex-wrap justify-center gap-2">
              {DURATION_PRESETS.map((d) => (
                <button
                  key={d.min}
                  type="button"
                  onClick={() => handleSelectDuration(d.min)}
                  className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer ${
                    durationMin === d.min
                      ? `bg-gradient-to-r ${theme.accentGradient} border-transparent`
                      : theme.pillInactive
                  }`}
                >
                  <Clock className="w-3 h-3" /> {d.label}
                </button>
              ))}
            </div>

            <div className="max-w-md mx-auto space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className={theme.textSecondary}>5 min</span>
                <span className={theme.accentText}>
                  Duration: {formatDurationLabel(durationMin)}
                </span>
                <span className={theme.textSecondary}>2 hrs</span>
              </div>
              <input
                type="range"
                min={5}
                max={120}
                step={1}
                value={durationMin}
                onChange={(e) => handleSelectDuration(Number(e.target.value))}
                className="w-full accent-emerald-500 h-2 cursor-pointer"
              />
              <p
                className={`text-[11px] flex items-center justify-center gap-1 ${theme.textSecondary}`}
              >
                <Music className="w-3 h-3 text-emerald-400" />
                Audio:{" "}
                <strong className={theme.textPrimary}>
                  {durationMin <= 10 ? "meditation1.mp3" : "meditation2.mp3"}
                </strong>{" "}
                (loops automatically)
              </p>
            </div>

            <div>
              <p
                className={`text-5xl sm:text-6xl font-extrabold font-mono ${theme.textPrimary}`}
              >
                {formatClock(timeLeft)}
              </p>
              <p className={`text-xs mt-1.5 ${theme.textSecondary}`}>
                Chakra:{" "}
                <strong style={{ color: selectedChakra.colorHex }}>
                  {selectedChakra.name}
                </strong>{" "}
                • Posture:{" "}
                <strong className={theme.textPrimary}>
                  {selectedAsana.name}
                </strong>{" "}
                • Mudra:{" "}
                <strong className={theme.textPrimary}>
                  {selectedMudra.name}
                </strong>
              </p>
            </div>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={handleOpenEarphonePrompt}
                className={`px-8 py-3.5 rounded-2xl bg-gradient-to-r ${theme.accentGradient} font-extrabold text-sm flex items-center gap-2 cursor-pointer shadow-xl`}
              >
                <Play className="w-4 h-4 fill-current" /> Start Meditation
              </button>

              {timeLeft < durationSec && (
                <button
                  type="button"
                  onClick={handleReset}
                  className={`px-5 py-3.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${theme.subCardBg} ${theme.textPrimary}`}
                >
                  <RotateCcw className="w-4 h-4" /> Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* MODAL 1: WEAR EARPHONES / EARPIECES / HEADPHONES PROMPT             */}
      {/* =================================================================== */}
      {earphonePromptOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setEarphonePromptOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-[#0f172a] border border-emerald-400/40 rounded-3xl p-6 sm:p-7 text-center shadow-2xl text-white"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-amber-500/25 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto mb-4 shadow-lg">
              <Headphones className="w-8 h-8" />
            </div>

            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
              Prepare Your Sanctuary
            </span>
            <h3 className="text-xl font-extrabold text-white mt-1">
              Wear Earphones or Headphones
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-2.5 leading-relaxed">
              For the deepest focus and spatial sound immersion during your{" "}
              <strong className="text-emerald-300">
                {formatDurationLabel(durationMin)}
              </strong>{" "}
              <strong style={{ color: selectedChakra.colorHex }}>
                {selectedChakra.name}
              </strong>{" "}
              session, please put on your earphones, earpieces, or headphones.
            </p>

            <div className="mt-4 rounded-2xl bg-slate-950/90 border border-white/10 p-3 text-xs text-slate-300 flex items-center justify-around">
              <span>
                Posture: <strong className="text-white">{selectedAsana.name}</strong>
              </span>
              <span>•</span>
              <span>
                Mudra: <strong className="text-white">{selectedMudra.name}</strong>
              </span>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => setEarphonePromptOpen(false)}
                className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmEarphonesAndStart}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
              >
                <CheckCircle2 className="w-4 h-4" /> Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 2: IMMERSIVE MEDITATION PANEL (POSTURE+CHAKRA + BREATH+TIMER) */}
      {/* =================================================================== */}
      {sessionPanelOpen && (
        <div className="fixed inset-0 z-50 bg-[#040812]/95 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="max-w-5xl w-full bg-[#0b1222] border border-white/15 rounded-3xl p-5 sm:p-7 shadow-2xl text-white my-auto">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/10">
              <div>
                <span
                  className="text-[11px] font-extrabold uppercase tracking-widest"
                  style={{ color: selectedChakra.colorHex }}
                >
                  अन्तर्मौन • {selectedChakra.name} ({selectedChakra.english})
                </span>
                <h2 className="text-lg sm:text-2xl font-extrabold text-white mt-0.5">
                  {selectedAsana.name} & {selectedMudra.name}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMusicOn((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    musicOn
                      ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                      : "bg-slate-800 border-white/10 text-slate-400"
                  }`}
                >
                  {musicOn ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5" /> {activeTrackName}
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5" /> Muted
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCloseSessionPanel}
                  title="End & Close Session"
                  className="p-2 rounded-xl bg-white/10 hover:bg-red-500/25 text-slate-200 hover:text-red-300 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Main 2-Column Active Session Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* LEFT: OUTLINED FIGURE IN SELECTED POSTURE & PULSING CHAKRA */}
              <div className="lg:col-span-6 space-y-3">
                <OutlinedPostureChakraFigure
                  asanaId={selectedAsana.id}
                  selectedChakra={selectedChakra}
                />
                <div className="rounded-2xl bg-white/5 border border-white/10 px-4 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-300">
                    Focus:{" "}
                    <strong style={{ color: selectedChakra.colorHex }}>
                      {selectedChakra.name}
                    </strong>
                  </span>
                  <span className="text-amber-300 font-bold">
                    Chant: {selectedChakra.mantra}
                  </span>
                </div>
              </div>

              {/* RIGHT: INTERACTIVE BREATHING PANEL + TIMER */}
              <div className="lg:col-span-6 flex flex-col items-center text-center space-y-5">
                {/* Breath Rhythm Switcher */}
                <div className="flex gap-2 bg-slate-950/80 border border-white/10 rounded-2xl p-1">
                  {BREATH_PATTERNS.map((bp) => (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => {
                        setBreathPatternId(bp.id);
                        setBreathCycleOffset(durationSec - timeLeft);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        breathPatternId === bp.id
                          ? "bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {bp.label}
                    </button>
                  ))}
                </div>

                {/* Interactive Expanding / Contracting Breathing Orb */}
                <div className="relative w-48 h-48 flex items-center justify-center">
                  {/* Outer Guide Ring */}
                  <div
                    className="absolute inset-2 rounded-full border-2 border-dashed opacity-40"
                    style={{ borderColor: selectedChakra.colorHex }}
                  />

                  {/* Animated Breathing Circle (Tap to sync breath) */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!isRunning) {
                        handleTogglePlayInSession();
                      } else {
                        setBreathCycleOffset(durationSec - timeLeft);
                      }
                    }}
                    title="Tap to sync breath cycle"
                    style={{
                      transform: `scale(${orbScale})`,
                      backgroundColor: `${selectedChakra.colorHex}33`,
                      borderColor: selectedChakra.colorHex,
                      boxShadow: `0 0 36px ${selectedChakra.colorHex}66`,
                    }}
                    className="w-36 h-36 rounded-full border-2 flex flex-col items-center justify-center transition-transform duration-1000 ease-in-out cursor-pointer"
                  >
                    <span className="text-xs font-extrabold tracking-widest uppercase text-white">
                      {sessionDone ? "DONE" : breathPhase}
                    </span>
                    {isRunning && !sessionDone && (
                      <span className="text-2xl font-extrabold font-mono text-white mt-0.5">
                        {breathCountdown}s
                      </span>
                    )}
                  </button>
                </div>

                <p className="text-xs sm:text-sm font-semibold text-emerald-300 flex items-center justify-center gap-1.5">
                  <Wind className="w-4 h-4 shrink-0" />
                  {sessionDone
                    ? "Namaste — Your meditation session is complete."
                    : breathInstruction}
                </p>

                {/* Countdown Clock & Progress Bar */}
                <div className="w-full max-w-sm space-y-2">
                  <p className="text-5xl font-extrabold font-mono text-white">
                    {formatClock(timeLeft)}
                  </p>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {sessionDone && (
                  <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" /> Session Complete
                  </div>
                )}

                {/* Session Controls */}
                <div className="flex flex-wrap justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleTogglePlayInSession}
                    className="px-7 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-lg"
                  >
                    {isRunning ? (
                      <>
                        <Pause className="w-4 h-4" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />{" "}
                        {timeLeft < durationSec && timeLeft > 0
                          ? "Resume"
                          : "Restart"}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseSessionPanel}
                    className="px-5 py-3 rounded-2xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-xs font-bold text-red-300 cursor-pointer"
                  >
                    End Session
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}