import { useState } from "react";
import { THEME_LIST, MUSIC_TRACKS } from "../data/themes";
import { X, Check, Music, Sparkles, Palette } from "lucide-react";

const TRACK_MAP = MUSIC_TRACKS.reduce((acc, t) => {
  acc[t.id] = t;
  return acc;
}, {});

const WALLPAPER_STYLES = `
  @keyframes arvFloat {
    0%, 100% { transform: translateY(0px) translateX(0px); }
    50% { transform: translateY(-18px) translateX(10px); }
  }
  @keyframes arvDrift {
    0% { transform: translateX(-8%); }
    50% { transform: translateX(8%); }
    100% { transform: translateX(-8%); }
  }
  @keyframes arvWave {
    0%, 100% { transform: translateX(0px) translateY(0px); }
    50% { transform: translateX(-32px) translateY(6px); }
  }
  @keyframes arvRise {
    0% { transform: translateY(40px) scale(0.9); opacity: 0; }
    30% { opacity: 0.85; }
    100% { transform: translateY(-220px) scale(1.15); opacity: 0; }
  }
  @keyframes arvFall {
    0% { transform: translateY(-40px) translateX(0px) rotate(0deg); opacity: 0; }
    20% { opacity: 0.9; }
    100% { transform: translateY(320px) translateX(45px) rotate(180deg); opacity: 0; }
  }
  @keyframes arvRain {
    0% { transform: translateY(-60px); opacity: 0; }
    30% { opacity: 0.65; }
    100% { transform: translateY(320px); opacity: 0; }
  }
  @keyframes arvSpinSlow {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  @keyframes arvGridMove {
    0% { background-position: 0px 0px; }
    100% { background-position: 0px 56px; }
  }
  @keyframes arvShoot {
    0% { transform: translate(0, 0); opacity: 0; }
    10% { opacity: 1; }
    35% { transform: translate(-260px, 120px); opacity: 0; }
    100% { transform: translate(-260px, 120px); opacity: 0; }
  }
  @keyframes arvScan {
    0%, 100% { transform: translateY(0%); opacity: 0.25; }
    50% { transform: translateY(85vh); opacity: 0.6; }
  }
  .arv-float { animation: arvFloat 7s ease-in-out infinite; }
  .arv-float-slow { animation: arvFloat 11s ease-in-out infinite; }
  .arv-drift { animation: arvDrift 16s ease-in-out infinite; }
  .arv-wave { animation: arvWave 9s ease-in-out infinite; }
  .arv-rise { animation: arvRise 6s linear infinite; }
  .arv-fall { animation: arvFall 8s linear infinite; }
  .arv-rain { animation: arvRain 1.6s linear infinite; }
  .arv-spin { animation: arvSpinSlow 28s linear infinite; transform-origin: center; }
  .arv-grid { animation: arvGridMove 3s linear infinite; }
  .arv-shoot { animation: arvShoot 7s ease-out infinite; }
  .arv-scan { animation: arvScan 8s ease-in-out infinite; }
`;

// ============================================================================
// LIVE ANIMATED SCENE WALLPAPERS (ALL 23 THEMES)
// ============================================================================
export function ThemeWallpaper({ themeId = "interstellar" }) {
  const id = themeId === "midnight" ? "interstellar" : themeId;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      <style>{WALLPAPER_STYLES}</style>

      {/* 1. AYURVEDIC — Sacred Lotus Glow, Layered Hills & Rising Fireflies */}
      {id === "ayurvedic" && (
        <div className="w-full h-full bg-gradient-to-br from-[#04120c] via-[#092417] to-[#123822] relative">
          <div className="absolute -top-20 right-1/4 w-96 h-96 rounded-full bg-amber-400/10 blur-3xl arv-float-slow" />
          <div className="absolute bottom-0 left-10 w-[30rem] h-[30rem] rounded-full bg-emerald-500/15 blur-3xl arv-float" />
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800" preserveAspectRatio="none">
            <path d="M0 640 Q260 540 560 630 T1200 590 L1200 800 L0 800 Z" fill="#0b2e1c" opacity="0.8" className="arv-wave" />
            <path d="M0 700 Q340 610 720 690 T1200 660 L1200 800 L0 800 Z" fill="#071f13" />
            {/* Glowing Lotus / Mandala Aura */}
            <g transform="translate(940, 220)" opacity="0.22" className="arv-spin">
              <circle cx="0" cy="0" r="85" fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="6 6" />
              <circle cx="0" cy="0" r="55" fill="none" stroke="#34d399" strokeWidth="1.5" />
            </g>
            {/* Rising Golden Fireflies */}
            {[180, 340, 520, 740, 910, 1080].map((cx, i) => (
              <circle
                key={cx}
                cx={cx}
                cy={580 + (i % 3) * 40}
                r={i % 2 === 0 ? 3.5 : 2.5}
                fill={i % 2 === 0 ? "#fbbf24" : "#6ee7b7"}
                className="arv-rise"
                style={{ animationDelay: `${i * 0.9}s`, animationDuration: `${5 + (i % 3)}s` }}
              />
            ))}
          </svg>
        </div>
      )}

      {/* 2. ZEON — Moving Cyber Grid, Scanning Laser & Neon Core */}
      {id === "zeon" && (
        <div className="w-full h-full bg-gradient-to-b from-[#04070f] via-[#09171a] to-[#07242e] relative">
          <div
            className="absolute inset-0 opacity-25 arv-grid"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(163,230,53,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.22) 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
          />
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-lime-400 to-transparent arv-scan" />
          <div className="absolute top-1/3 left-1/4 w-80 h-80 rounded-full bg-lime-400/12 blur-3xl arv-float" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-cyan-400/15 blur-3xl arv-float-slow" />
        </div>
      )}

      {/* 3. CLASSIC — Daylight Sunbeams & Drifting Soft Clouds */}
      {id === "classic" && (
        <div className="w-full h-full bg-gradient-to-br from-[#f8fafc] via-[#e4f3fb] to-[#e2f8ec] relative">
          <div className="absolute -top-16 right-16 w-72 h-72 rounded-full bg-amber-200/50 blur-3xl arv-float-slow" />
          <svg className="absolute inset-0 w-full h-full opacity-50" viewBox="0 0 1200 800" preserveAspectRatio="none">
            <path d="M-100 580 Q300 480 650 560 T1300 520" fill="none" stroke="#38bdf8" strokeWidth="3" opacity="0.35" className="arv-wave" />
            <path d="M-100 620 Q340 520 700 600 T1300 560" fill="none" stroke="#10b981" strokeWidth="3" opacity="0.3" className="arv-wave" style={{ animationDelay: "1.5s" }} />
            <ellipse cx="260" cy="180" rx="110" ry="34" fill="#ffffff" opacity="0.7" className="arv-drift" />
            <ellipse cx="860" cy="240" rx="140" ry="40" fill="#ffffff" opacity="0.6" className="arv-drift" style={{ animationDelay: "3s" }} />
          </svg>
        </div>
      )}

      {/* 4. INTERSTELLAR — Deep Cosmos, Ringed Planet, Nebula & Shooting Star */}
      {id === "interstellar" && (
        <div className="w-full h-full bg-gradient-to-br from-[#060411] via-[#1a0c2e] to-[#2e132b] relative">
          <div className="absolute top-12 right-12 w-80 h-80 rounded-full bg-amber-500/15 blur-3xl arv-float-slow" />
          <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-fuchsia-600/15 blur-3xl arv-float" />
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800">
            <defs>
              <linearGradient id="arvPlanet" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#7e22ce" />
              </linearGradient>
            </defs>
            {/* Twinkling Stars */}
            {[
              [120, 110], [260, 220], [410, 90], [580, 170], [720, 80],
              [190, 440], [340, 560], [640, 480], [820, 540], [1080, 390],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={i % 3 === 0 ? 2.4 : 1.5}
                fill={i % 2 === 0 ? "#ffffff" : "#fde68a"}
                className="animate-pulse"
                style={{ animationDelay: `${i * 0.4}s` }}
              />
            ))}
            {/* Shooting Star */}
            <line x1="900" y1="90" x2="965" y2="60" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" className="arv-shoot" />
            {/* Ringed Planet */}
            <g className="arv-float-slow">
              <circle cx="960" cy="200" r="72" fill="url(#arvPlanet)" opacity="0.8" />
              <ellipse cx="960" cy="200" rx="145" ry="28" fill="none" stroke="#fbbf24" strokeWidth="3.5" transform="rotate(-18 960 200)" opacity="0.65" />
            </g>
          </svg>
        </div>
      )}

      {/* 5. MIRAGE — Dark Moonlit Ocean Waves & Rain Streaks */}
      {id === "mirage" && (
        <div className="w-full h-full bg-gradient-to-b from-[#07090e] via-[#101724] to-[#1a2434] relative">
          <div className="absolute top-16 right-24 w-44 h-44 rounded-full bg-sky-200/15 blur-2xl arv-float-slow" />
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800" preserveAspectRatio="none">
            {[140, 290, 450, 620, 790, 940, 1090].map((x, i) => (
              <line
                key={x}
                x1={x}
                y1={0}
                x2={x - 16}
                y2={42}
                stroke="#7dd3fc"
                strokeWidth="1.5"
                opacity="0.35"
                className="arv-rain"
                style={{ animationDelay: `${i * 0.25}s` }}
              />
            ))}
            <path d="M-40 620 Q280 560 600 620 T1240 620 L1240 800 L-40 800 Z" fill="#1e293b" opacity="0.7" className="arv-wave" />
            <path d="M-40 675 Q300 625 620 675 T1240 675 L1240 800 L-40 800 Z" fill="#0f172a" opacity="0.9" className="arv-wave" style={{ animationDelay: "2s" }} />
          </svg>
        </div>
      )}

      {/* 6. CAT CORNER — Sunny Garden Breeze & Floating Sun Motes */}
      {id === "cat_corner" && (
        <div className="w-full h-full bg-gradient-to-br from-[#dff2fe] via-[#fef7e4] to-[#dcfce7] relative">
          <div className="absolute top-8 left-12 w-72 h-72 rounded-full bg-amber-300/35 blur-3xl arv-float-slow" />
          <svg className="absolute inset-0 w-full h-full opacity-55" viewBox="0 0 1200 800" preserveAspectRatio="none">
            <path d="M0 680 Q320 600 680 670 T1200 640 L1200 800 L0 800 Z" fill="#86efac" opacity="0.45" className="arv-wave" />
            {[200, 420, 690, 950].map((cx, i) => (
              <circle key={cx} cx={cx} cy={520} r={5} fill="#fb7185" opacity="0.4" className="arv-rise" style={{ animationDelay: `${i * 1.2}s` }} />
            ))}
          </svg>
        </div>
      )}

      {/* 7. CYBERCITY — Neon Skyline, Synth Sun, Rain & Flying Light Trails */}
      {id === "cybercity" && (
        <div className="w-full h-full bg-gradient-to-b from-[#060417] via-[#190a3b] to-[#320a45] relative">
          <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-gradient-to-t from-pink-500/30 to-amber-400/20 blur-2xl arv-float-slow" />
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800" preserveAspectRatio="none">
            {/* Neon Rain */}
            {[110, 250, 390, 540, 690, 840, 990, 1110].map((x, i) => (
              <line
                key={x}
                x1={x}
                y1={0}
                x2={x}
                y2={36}
                stroke={i % 2 === 0 ? "#22d3ee" : "#f472b6"}
                strokeWidth="1.5"
                opacity="0.45"
                className="arv-rain"
                style={{ animationDelay: `${i * 0.2}s` }}
              />
            ))}
            {/* City Skyline Silhouette */}
            <g opacity="0.65">
              <rect x="20" y="540" width="85" height="260" fill="#09071a" stroke="#22d3ee" strokeWidth="1.5" />
              <rect x="120" y="450" width="95" height="350" fill="#09071a" stroke="#f472b6" strokeWidth="1.5" />
              <rect x="235" y="580" width="80" height="220" fill="#09071a" stroke="#22d3ee" strokeWidth="1.5" />
              <rect x="870" y="500" width="90" height="300" fill="#09071a" stroke="#f472b6" strokeWidth="1.5" />
              <rect x="980" y="430" width="100" height="370" fill="#09071a" stroke="#22d3ee" strokeWidth="1.5" />
              <rect x="1095" y="550" width="85" height="250" fill="#09071a" stroke="#f472b6" strokeWidth="1.5" />
            </g>
            {/* Drifting Light Traffic */}
            <line x1="100" y1="680" x2="260" y2="680" stroke="#22d3ee" strokeWidth="2.5" opacity="0.7" className="arv-drift" />
            <line x1="820" y1="720" x2="980" y2="720" stroke="#f472b6" strokeWidth="2.5" opacity="0.7" className="arv-drift" style={{ animationDelay: "2s" }} />
          </svg>
        </div>
      )}

      {/* 8. CARNIVAL — Rotating Midnight Ferris Wheel & Warm String Lights */}
      {id === "carnival" && (
        <div className="w-full h-full bg-gradient-to-br from-[#05131a] via-[#0c2d38] to-[#262113] relative">
          <div className="absolute top-12 right-20 w-72 h-72 rounded-full bg-amber-400/15 blur-3xl arv-float-slow" />
          <svg className="absolute inset-0 w-full h-full opacity-45" viewBox="0 0 1200 800">
            <g transform="translate(950, 260)" className="arv-spin">
              <circle cx="0" cy="0" r="110" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="8 8" />
              <circle cx="0" cy="0" r="70" fill="none" stroke="#2dd4bf" strokeWidth="1.5" />
              <line x1="-110" y1="0" x2="110" y2="0" stroke="#fbbf24" strokeWidth="1.2" />
              <line x1="0" y1="-110" x2="0" y2="110" stroke="#fbbf24" strokeWidth="1.2" />
            </g>
          </svg>
        </div>
      )}

      {/* 9. WICK — Candlelight Hearth & Rising Embers */}
      {id === "wick" && (
        <div className="w-full h-full bg-gradient-to-t from-[#2b1006] via-[#160a06] to-[#0a0605] relative">
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[34rem] h-80 rounded-full bg-orange-500/20 blur-3xl animate-pulse" />
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800">
            {[220, 380, 540, 680, 820, 960].map((cx, i) => (
              <circle
                key={cx}
                cx={cx}
                cy={680}
                r={i % 2 === 0 ? 3.5 : 2}
                fill={i % 2 === 0 ? "#fb923c" : "#fde047"}
                className="arv-rise"
                style={{ animationDelay: `${i * 0.8}s`, animationDuration: `${4.5 + (i % 3)}s` }}
              />
            ))}
          </svg>
        </div>
      )}

      {/* 10. LIMINAL — Fluorescent Hallway Beams & Tile Grid */}
      {id === "liminal" && (
        <div className="w-full h-full bg-gradient-to-b from-[#17160b] via-[#262413] to-[#0f2124] relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[36rem] h-44 bg-yellow-300/12 blur-3xl animate-pulse" />
          <div
            className="absolute inset-0 opacity-20 arv-grid"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(250,204,21,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(45,212,191,0.16) 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
          />
        </div>
      )}

      {/* 11. METAMORPHIC — Floating Liquid Glass Orbs */}
      {id === "metamorphic" && (
        <div className="w-full h-full bg-gradient-to-br from-[#0b0817] via-[#21163b] to-[#11273b] relative">
          <div className="absolute top-1/4 right-1/4 w-96 h-96 rounded-full bg-violet-400/20 blur-3xl arv-float" />
          <div className="absolute bottom-1/4 left-1/4 w-80 h-80 rounded-full bg-sky-400/20 blur-3xl arv-float-slow" />
        </div>
      )}

      {/* 12. MEOW & PURR — Cozy Twilight Window & Stars */}
      {id === "meow_purr" && (
        <div className="w-full h-full bg-gradient-to-br from-[#161236] via-[#341866] to-[#591641] relative">
          <div className="absolute top-12 right-24 w-72 h-72 rounded-full bg-pink-400/20 blur-3xl arv-float-slow" />
          <svg className="absolute inset-0 w-full h-full opacity-55" viewBox="0 0 1200 800">
            <circle cx="980" cy="150" r="42" fill="#fde68a" opacity="0.8" className="arv-float" />
            {[160, 340, 520, 740, 880].map((cx, i) => (
              <circle key={cx} cx={cx} cy={140 + (i % 3) * 70} r={2.5} fill="#fbcfe8" className="animate-pulse" style={{ animationDelay: `${i * 0.5}s` }} />
            ))}
          </svg>
        </div>
      )}

      {/* 13. MATCHDAY — Sweeping Stadium Floodlights & Rising Sparks */}
      {id === "matchday" && (
        <div className="w-full h-full bg-gradient-to-br from-[#1a082e] via-[#5e1139] to-[#7c2d12] relative">
          <div className="absolute -top-12 left-1/4 w-96 h-72 rounded-full bg-rose-400/25 blur-3xl arv-drift" />
          <div className="absolute -top-12 right-1/4 w-96 h-72 rounded-full bg-amber-400/25 blur-3xl arv-drift" style={{ animationDelay: "3s" }} />
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800">
            {[200, 420, 640, 860, 1040].map((cx, i) => (
              <circle key={cx} cx={cx} cy={700} r={3} fill="#fde047" className="arv-rise" style={{ animationDelay: `${i * 0.6}s` }} />
            ))}
          </svg>
        </div>
      )}

      {/* 14. WEB REWIND — Retro CRT Scanlines & Vaporwave Horizon */}
      {id === "web_rewind" && (
        <div className="w-full h-full bg-gradient-to-br from-[#0c0d14] via-[#1c1e2e] to-[#2c213b] relative">
          <div className="absolute top-20 left-20 w-72 h-72 rounded-full bg-purple-400/20 blur-3xl arv-float" />
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 1px, transparent 1px, transparent 4px)",
            }}
          />
          <div className="absolute inset-x-0 top-0 h-1 bg-amber-300/25 arv-scan" />
        </div>
      )}

      {/* 15. CYBERVROOM — Moving Outrun Grid & Turbo Glow */}
      {id === "cybervroom" && (
        <div className="w-full h-full bg-gradient-to-b from-[#041017] via-[#092938] to-[#133b4a] relative">
          <div
            className="absolute inset-0 opacity-25 arv-grid"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(34,211,238,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(251,146,60,0.22) 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
          />
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[38rem] h-56 rounded-full bg-cyan-400/20 blur-3xl animate-pulse" />
        </div>
      )}

      {/* 16. MIZUMI — Falling Sakura Petals & Glowing Moon */}
      {id === "mizumi" && (
        <div className="w-full h-full bg-gradient-to-br from-[#1b0b26] via-[#3d1638] to-[#63243d] relative">
          <div className="absolute top-12 right-16 w-72 h-72 rounded-full bg-pink-400/20 blur-3xl arv-float-slow" />
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800">
            <circle cx="960" cy="170" r="56" fill="#fbcfe8" opacity="0.3" className="arv-float-slow" />
            {[120, 260, 410, 580, 740, 890, 1050].map((cx, i) => (
              <ellipse
                key={cx}
                cx={cx}
                cy={40}
                rx="6"
                ry="3.5"
                fill="#f9a8d4"
                className="arv-fall"
                style={{ animationDelay: `${i * 1.1}s`, animationDuration: `${6 + (i % 3)}s` }}
              />
            ))}
          </svg>
        </div>
      )}

      {/* 17. CORDELIA — Velvet Crimson Mist & Golden Dust */}
      {id === "cordelia" && (
        <div className="w-full h-full bg-gradient-to-br from-[#1c0a17] via-[#3b1227] to-[#1b1836] relative">
          <div className="absolute top-1/3 left-1/3 w-96 h-96 rounded-full bg-rose-500/20 blur-3xl arv-float-slow" />
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800">
            {[240, 480, 720, 960].map((cx, i) => (
              <circle key={cx} cx={cx} cy={620} r={2.5} fill="#fda4af" className="arv-rise" style={{ animationDelay: `${i * 1.3}s` }} />
            ))}
          </svg>
        </div>
      )}

      {/* 18. CALMA — Pastel Mountains & Drifting Clouds */}
      {id === "calma" && (
        <div className="w-full h-full bg-gradient-to-br from-[#e0e7ff] via-[#ecfdf5] to-[#fce7f3] relative">
          <svg className="absolute inset-0 w-full h-full opacity-60" viewBox="0 0 1200 800" preserveAspectRatio="none">
            <path d="M0 680 L260 480 L520 660 L820 460 L1200 690 L1200 800 L0 800 Z" fill="#a5b4fc" opacity="0.4" />
            <path d="M0 730 L340 560 L680 710 L980 540 L1200 730 L1200 800 L0 800 Z" fill="#6ee7b7" opacity="0.45" className="arv-wave" />
          </svg>
        </div>
      )}

      {/* 19. SOSSEGO — Warm Sunset Hills & Shimmering Horizon */}
      {id === "sossego" && (
        <div className="w-full h-full bg-gradient-to-br from-[#fef3c7] via-[#ffedd5] to-[#d1fae5] relative">
          <div className="absolute top-16 right-24 w-64 h-64 rounded-full bg-orange-400/35 blur-2xl arv-float-slow" />
          <svg className="absolute inset-0 w-full h-full opacity-55" viewBox="0 0 1200 800" preserveAspectRatio="none">
            <path d="M0 660 Q320 560 660 650 T1200 620 L1200 800 L0 800 Z" fill="#fdba74" opacity="0.5" className="arv-wave" />
          </svg>
        </div>
      )}

      {/* 20. ETHEREAL — Misty Teal Peaks & Drifting Fog */}
      {id === "ethereal" && (
        <div className="w-full h-full bg-gradient-to-b from-[#081517] via-[#142c31] to-[#234348] relative">
          <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[36rem] h-64 rounded-full bg-teal-300/15 blur-3xl arv-drift" />
          <svg className="absolute inset-0 w-full h-full opacity-45" viewBox="0 0 1200 800" preserveAspectRatio="none">
            <path d="M0 720 L300 480 L600 680 L920 440 L1200 700 L1200 800 L0 800 Z" fill="#0d2226" />
          </svg>
        </div>
      )}

      {/* 21. CUBE — Isometric Geometric Matrix */}
      {id === "cube" && (
        <div className="w-full h-full bg-gradient-to-br from-[#0b0d12] via-[#1b202b] to-[#2e3647] relative">
          <div
            className="absolute inset-0 opacity-25 arv-grid"
            style={{
              backgroundImage:
                "linear-gradient(30deg, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(150deg, rgba(148,163,184,0.18) 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
          />
        </div>
      )}

      {/* 22. LEGEND — Parchment Compass Rose & Adventure Clouds */}
      {id === "legend" && (
        <div className="w-full h-full bg-gradient-to-br from-[#fbf6ea] via-[#f5e8cc] to-[#e3f2e6] relative">
          <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 1200 800">
            <g transform="translate(960, 220)" className="arv-spin">
              <circle cx="0" cy="0" r="95" fill="none" stroke="#b45309" strokeWidth="2" strokeDasharray="6 6" />
              <polygon points="0,-80 14,0 0,80 -14,0" fill="#d97706" opacity="0.5" />
              <polygon points="-80,0 0,-14 80,0 0,14" fill="#059669" opacity="0.5" />
            </g>
          </svg>
        </div>
      )}

      {/* 23. FRUTIGER AERO — Glossy Sky, Rolling Green Hills & Rising Bubbles */}
      {id === "frutiger" && (
        <div className="w-full h-full bg-gradient-to-b from-[#7dd3fc] via-[#e0f2fe] to-[#bbf7d0] relative">
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800" preserveAspectRatio="none">
            <path d="M0 660 Q320 560 660 650 T1200 610 L1200 800 L0 800 Z" fill="#4ade80" opacity="0.45" className="arv-wave" />
            {[160, 340, 560, 780, 960, 1100].map((cx, i) => (
              <circle
                key={cx}
                cx={cx}
                cy={680}
                r={10 + (i % 3) * 8}
                fill="rgba(255,255,255,0.45)"
                stroke="rgba(255,255,255,0.85)"
                strokeWidth="1.5"
                className="arv-rise"
                style={{ animationDelay: `${i * 0.9}s`, animationDuration: `${5.5 + (i % 3)}s` }}
              />
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 23-THEME GALLERY MODAL
// ============================================================================
export function ThemeGalleryModal({ currentThemeId, onSelectTheme, onClose }) {
  const [filter, setFilter] = useState("all"); // "all" | "dark" | "light"
  const activeId = currentThemeId === "midnight" ? "interstellar" : currentThemeId;

  const visibleThemes = THEME_LIST.filter((t) => {
    if (filter === "dark") return !t.isLight;
    if (filter === "light") return t.isLight;
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-50 safe-area-shell bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[86dvh] bg-[#0f172a] border border-white/15 rounded-3xl p-4 sm:p-6 shadow-2xl text-white flex flex-col gap-3.5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-extrabold flex items-center gap-2 text-white">
              <Palette className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="truncate">
                AROVION Theme Gallery ({THEME_LIST.length} Live Themes)
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">
                Live animated scenes paired with cinematic multi-instrument music mixes.
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="flex rounded-xl bg-slate-950 border border-white/10 p-0.5 text-[11px] sm:text-xs font-bold">
              {[
                { id: "all", label: `All (${THEME_LIST.length})` },
                { id: "dark", label: "Dark" },
                { id: "light", label: "Light" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg cursor-pointer transition ${
                    filter === f.id
                      ? "bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close theme gallery"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 overflow-y-auto pr-1">
          {visibleThemes.map((t) => {
            const isSelected = activeId === t.id;
            const track = TRACK_MAP[t.musicTrack];

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTheme(t.id)}
                className={`group relative rounded-2xl overflow-hidden border-2 text-left transition-all cursor-pointer flex flex-col ${
                  isSelected
                    ? "border-emerald-400 ring-2 ring-emerald-400/30 scale-[1.01]"
                    : "border-white/10 hover:border-white/30"
                }`}
              >
                <div
                  className={`h-28 w-full bg-gradient-to-br ${t.previewGrad} relative p-3 flex flex-col justify-between overflow-hidden`}
                >
                  <div className="flex items-center justify-between gap-2 z-10">
                    <span className="px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-[10px] font-bold text-amber-300 flex items-center gap-1">
                      <Music className="w-2.5 h-2.5" />
                      {track?.bpm || 80} BPM
                    </span>

                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-white/15 blur-xl group-hover:scale-125 transition-transform" />

                  <div className="z-10 flex items-center justify-between gap-2 bg-white/90 text-slate-900 rounded-xl px-2.5 py-1.5 shadow">
                    <span className="text-xs font-extrabold truncate">
                      {t.badge} {t.name}
                    </span>
                    <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-900/10 text-slate-700 shrink-0">
                      {t.isLight ? "LIGHT" : "DARK"}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-950/90 px-3 py-2 border-t border-white/10">
                  <p className="text-[11px] font-bold text-slate-200 truncate">
                    {track?.name || t.name}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate mt-0.5">
                    {track?.subtitle || "Cinematic Instrumental Mix"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}