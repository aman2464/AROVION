import { useEffect, useRef, useState } from "react";
import { Check, Clock, Moon, PawPrint, Sparkles, Sun, Sunset, X } from "lucide-react";
import { PET_CATALOG } from "../data/petCatalog";

function getTimePhase(date) {
  const hour = date.getHours();
  if (hour >= 22 || hour < 6) return "night";
  if (hour >= 6 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}

function formatDeviceTime(date) {
  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

// ============================================================================
// 1. AUTONOMOUS SMOOTH PET SANCTUARY (5 HABITATS + REAL-TIME CLOCK + ACTIVITIES)
// ============================================================================
export function HealthPetSanctuary({
  petId = "shiba",
  petName = "Buddy",
  isHealthy = true,
  healthScore = 80,
  theme,
}) {
  const canvasRef = useRef(null);
  const [nowDate, setNowDate] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowDate(new Date());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const timePhase = getTimePhase(nowDate);
  const isNight = timePhase === "night";
  const formattedTime = formatDeviceTime(nowDate);

  const petConfig =
    PET_CATALOG.find((p) => p.id === petId) || PET_CATALOG[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let rafId = 0;
    let lastTs = performance.now();

    const activities = petConfig.activities || ["run", "eat", "bark", "stare"];
    const sim = {
      x: 180,
      dir: 1,
      mode: isNight ? "sleep" : isHealthy ? "run" : "sad_walk",
      modeTimer: 3.5,
      actIndex: 0,
      phase: 0,
      rollAngle: 0,
      propProgress: 0,
      blinkTimer: 2.2,
      isBlinking: false,
    };

    const pickNextActivity = () => {
      sim.actIndex = (sim.actIndex + 1) % activities.length;
      const next = activities[sim.actIndex];
      sim.mode = next;
      sim.propProgress = 0;
      sim.rollAngle = 0;
      if (next === "run") sim.modeTimer = 3.8;
      else if (next === "stare") sim.modeTimer = 3.2;
      else if (next === "eat" || next === "munch_bamboo") sim.modeTimer = 3.8;
      else if (next === "bark") sim.modeTimer = 2.4;
      else if (next === "frisbee" || next === "yarn") sim.modeTimer = 3.6;
      else sim.modeTimer = 3.4;
    };

    const render = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(150, Math.round(rect.height));

      if (
        canvas.width !== Math.round(w * dpr) ||
        canvas.height !== Math.round(h * dpr)
      ) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const groundY = h - 24;
      const homeX = Math.max(66, w * 0.13);
      const foodX = Math.min(w - 66, w * 0.87);
      const centerX = w * 0.5;

      // Blinking timer
      sim.blinkTimer -= dt;
      if (sim.blinkTimer <= 0) {
        sim.isBlinking = !sim.isBlinking;
        sim.blinkTimer = sim.isBlinking ? 0.14 : 2.1 + Math.random() * 1.8;
      }

      // ----------------------------------------------------------------------
      // A. DRAW REAL-TIME SKY BACKDROP (MORNING / AFTERNOON / EVENING / NIGHT)
      // ----------------------------------------------------------------------
      const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
      if (timePhase === "night") {
        skyGrad.addColorStop(0, "rgba(15, 23, 42, 0.92)");
        skyGrad.addColorStop(1, "rgba(30, 41, 59, 0.55)");
      } else if (timePhase === "morning") {
        skyGrad.addColorStop(0, "rgba(56, 189, 248, 0.22)");
        skyGrad.addColorStop(1, "rgba(251, 191, 36, 0.18)");
      } else if (timePhase === "afternoon") {
        skyGrad.addColorStop(0, "rgba(14, 165, 233, 0.22)");
        skyGrad.addColorStop(1, "rgba(16, 185, 129, 0.12)");
      } else {
        skyGrad.addColorStop(0, "rgba(88, 28, 135, 0.32)");
        skyGrad.addColorStop(1, "rgba(249, 115, 22, 0.20)");
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, groundY);

      // Sun / Moon & Stars
      if (timePhase === "night") {
        ctx.fillStyle = "rgba(226, 232, 240, 0.65)";
        for (let i = 0; i < 14; i++) {
          const sx = ((i * 73 + 29) % (w - 40)) + 20;
          const sy = ((i * 37 + 14) % Math.max(30, groundY - 52)) + 10;
          ctx.beginPath();
          ctx.arc(sx, sy, i % 3 === 0 ? 1.5 : 1, 0, Math.PI * 2);
          ctx.fill();
        }
        // Crescent Moon
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(w - 42, 28, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#172033";
        ctx.beginPath();
        ctx.arc(w - 38, 25, 9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const sunX =
          timePhase === "morning"
            ? w * 0.22
            : timePhase === "afternoon"
            ? w * 0.52
            : w * 0.8;
        const sunY = timePhase === "afternoon" ? 24 : 34;
        ctx.save();
        ctx.fillStyle = timePhase === "evening" ? "#fb923c" : "#fde047";
        ctx.shadowColor = timePhase === "evening" ? "#f97316" : "#facc15";
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // ----------------------------------------------------------------------
      // B. DRAW SPECIES-SPECIFIC HABITAT ENVIRONMENT
      // ----------------------------------------------------------------------
      const habitat = petConfig.habitat || "park";

      // Ground strip
      const groundGrad = ctx.createLinearGradient(0, groundY - 4, 0, h);
      if (habitat === "crystals") {
        groundGrad.addColorStop(0, "rgba(30, 41, 59, 0.75)");
        groundGrad.addColorStop(1, "rgba(15, 23, 42, 0.95)");
      } else if (habitat === "patio") {
        groundGrad.addColorStop(0, "rgba(120, 53, 15, 0.42)");
        groundGrad.addColorStop(1, "rgba(69, 26, 3, 0.65)");
      } else {
        groundGrad.addColorStop(
          0,
          isHealthy ? "rgba(16, 185, 129, 0.28)" : "rgba(71, 85, 105, 0.25)"
        );
        groundGrad.addColorStop(1, "rgba(15, 23, 42, 0.55)");
      }
      ctx.fillStyle = groundGrad;
      ctx.fillRect(0, groundY - 2, w, h - groundY + 2);

      ctx.beginPath();
      ctx.moveTo(12, groundY);
      ctx.lineTo(w - 12, groundY);
      ctx.strokeStyle =
        habitat === "crystals"
          ? "rgba(52, 211, 153, 0.45)"
          : "rgba(148, 163, 184, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (habitat === "bamboo") {
        // Misty Bamboo Forest stalks
        const stalkXs = [0.08, 0.17, 0.28, 0.72, 0.84, 0.93];
        stalkXs.forEach((ratio, idx) => {
          const bx = w * ratio;
          const sway = Math.sin(now * 0.0012 + idx) * 2.5;
          ctx.strokeStyle =
            idx % 2 === 0
              ? "rgba(16, 185, 129, 0.45)"
              : "rgba(5, 150, 105, 0.35)";
          ctx.lineWidth = idx % 2 === 0 ? 5 : 3.5;
          ctx.beginPath();
          ctx.moveTo(bx, groundY);
          ctx.quadraticCurveTo(bx + sway, groundY * 0.5, bx + sway * 1.6, 8);
          ctx.stroke();

          // Bamboo leaves
          ctx.fillStyle = "rgba(52, 211, 153, 0.45)";
          ctx.beginPath();
          ctx.ellipse(bx + sway + 8, groundY * 0.38, 8, 2.5, -0.4, 0, Math.PI * 2);
          ctx.ellipse(bx + sway - 8, groundY * 0.6, 7, 2.5, 0.4, 0, Math.PI * 2);
          ctx.fill();
        });

        // Bamboo Shoot Pile on the right
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.roundRect(foodX - 8, groundY - 16, 5, 16, 2);
        ctx.roundRect(foodX, groundY - 20, 5, 20, 2);
        ctx.roundRect(foodX + 7, groundY - 13, 5, 13, 2);
        ctx.fill();
      } else if (habitat === "park") {
        // Park Fence Posts
        ctx.strokeStyle = "rgba(254, 243, 199, 0.16)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(homeX + 36, groundY - 16);
        ctx.lineTo(foodX - 28, groundY - 16);
        ctx.stroke();
        for (let fx = homeX + 46; fx < foodX - 30; fx += 44) {
          ctx.fillStyle = "rgba(254, 243, 199, 0.14)";
          ctx.fillRect(fx, groundY - 24, 4, 24);
        }

        // Cozy Doghouse on the left
        ctx.fillStyle = "#92400e";
        ctx.fillRect(homeX - 22, groundY - 26, 44, 26);
        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.moveTo(homeX - 28, groundY - 25);
        ctx.lineTo(homeX, groundY - 44);
        ctx.lineTo(homeX + 28, groundY - 25);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(homeX, groundY - 10, 9, Math.PI, 0);
        ctx.fillRect(homeX - 9, groundY - 10, 18, 10);
        ctx.fill();

        // Kibble Bowl on the right
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.roundRect(foodX - 13, groundY - 8, 26, 8, 3);
        ctx.fill();
        ctx.fillStyle = "#b45309";
        ctx.beginPath();
        ctx.ellipse(foodX, groundY - 8, 10, 3.5, 0, Math.PI, 0);
        ctx.fill();
      } else if (habitat === "patio") {
        // Cat Cushion on left
        ctx.fillStyle = "#be185d";
        ctx.beginPath();
        ctx.ellipse(homeX, groundY - 4, 22, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Potted Plant
        ctx.fillStyle = "#b45309";
        ctx.fillRect(w * 0.34, groundY - 16, 16, 16);
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.arc(w * 0.34 + 8, groundY - 22, 10, 0, Math.PI * 2);
        ctx.fill();
        // Fish Bowl on right
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.roundRect(foodX - 12, groundY - 8, 24, 8, 3);
        ctx.fill();
      } else if (habitat === "meadow") {
        // Soft Clover Mound on left
        ctx.fillStyle = "#065f46";
        ctx.beginPath();
        ctx.arc(homeX, groundY, 24, Math.PI, 0);
        ctx.fill();
        // Little Meadow Flowers
        [0.32, 0.56, 0.72].forEach((r, idx) => {
          ctx.fillStyle = idx % 2 === 0 ? "#f472b6" : "#fde047";
          ctx.beginPath();
          ctx.arc(w * r, groundY - 5, 3, 0, Math.PI * 2);
          ctx.fill();
        });
        // Carrot Patch on right
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.moveTo(foodX - 4, groundY - 12);
        ctx.lineTo(foodX + 4, groundY - 12);
        ctx.lineTo(foodX, groundY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(foodX - 3, groundY - 17, 6, 5);
      } else if (habitat === "crystals") {
        // Glowing Crystals
        [
          [homeX - 18, 28],
          [homeX + 12, 20],
          [foodX + 14, 26],
        ].forEach(([cx, ch]) => {
          ctx.fillStyle = "rgba(16, 185, 129, 0.45)";
          ctx.beginPath();
          ctx.moveTo(cx - 7, groundY);
          ctx.lineTo(cx, groundY - ch);
          ctx.lineTo(cx + 7, groundY);
          ctx.closePath();
          ctx.fill();
        });
        // Glow Berry Bush on right
        ctx.fillStyle = "#065f46";
        ctx.beginPath();
        ctx.arc(foodX, groundY - 6, 12, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#34d399";
        ctx.beginPath();
        ctx.arc(foodX - 4, groundY - 10, 2.5, 0, Math.PI * 2);
        ctx.arc(foodX + 4, groundY - 9, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // ----------------------------------------------------------------------
      // C. UPDATE PET AUTONOMOUS STATE MACHINE
      // ----------------------------------------------------------------------
      sim.phase += dt * (isNight ? 2.2 : isHealthy ? 9.2 : 3.2);
      sim.modeTimer -= dt;

      if (isNight) {
        sim.mode = "sleep";
        const sleepX = homeX + 12;
        sim.x += (sleepX - sim.x) * Math.min(1, dt * 4);
        sim.dir = 1;
      } else if (!isHealthy) {
        sim.mode = "sad_walk";
        sim.x += sim.dir * 26 * dt;
        if (sim.x > foodX - 36) {
          sim.x = foodX - 36;
          sim.dir = -1;
        } else if (sim.x < homeX + 36) {
          sim.x = homeX + 36;
          sim.dir = 1;
        }
      } else {
        if (sim.mode === "sleep" || sim.mode === "sad_walk") {
          pickNextActivity();
        }
        if (sim.modeTimer <= 0) {
          pickNextActivity();
        }

        if (sim.mode === "run" || sim.mode === "hop_play") {
          const spd = sim.mode === "hop_play" ? 96 : 86;
          sim.x += sim.dir * spd * dt;
          if (sim.x >= foodX - 24) {
            sim.x = foodX - 24;
            sim.dir = -1;
          } else if (sim.x <= homeX + 24) {
            sim.x = homeX + 24;
            sim.dir = 1;
          }
        } else if (sim.mode === "eat" || sim.mode === "munch_bamboo") {
          const target = foodX - 24;
          const dx = target - sim.x;
          if (Math.abs(dx) > 4) {
            sim.dir = dx > 0 ? 1 : -1;
            sim.x += sim.dir * 95 * dt;
          } else {
            sim.dir = 1;
          }
        } else if (sim.mode === "stare") {
          const dx = centerX - sim.x;
          if (Math.abs(dx) > 10) {
            sim.dir = dx > 0 ? 1 : -1;
            sim.x += sim.dir * 75 * dt;
          }
        } else if (sim.mode === "frisbee") {
          sim.propProgress = Math.min(1, sim.propProgress + dt * 0.45);
          const frisbeeX = homeX + 20 + (foodX - homeX - 40) * sim.propProgress;
          const dx = frisbeeX - sim.x;
          sim.dir = dx >= 0 ? 1 : -1;
          sim.x += dx * Math.min(1, dt * 6);
        } else if (sim.mode === "yarn") {
          sim.propProgress += dt * 2.4;
          const yarnX = centerX + Math.sin(sim.propProgress) * (w * 0.24);
          const dx = yarnX - sim.x;
          sim.dir = dx >= 0 ? 1 : -1;
          sim.x += dx * Math.min(1, dt * 5.5);
        } else if (sim.mode === "roll") {
          sim.x += sim.dir * 68 * dt;
          sim.rollAngle += sim.dir * dt * 7.5;
          if (sim.x > foodX - 30) sim.dir = -1;
          if (sim.x < homeX + 30) sim.dir = 1;
        }
      }

      // ----------------------------------------------------------------------
      // D. DRAW INTERACTIVE ACTIVITY PROPS (FRISBEE / YARN / EMBER)
      // ----------------------------------------------------------------------
      if (sim.mode === "frisbee") {
        const fx = homeX + 20 + (foodX - homeX - 40) * sim.propProgress;
        const fy =
          groundY - 26 - Math.sin(sim.propProgress * Math.PI) * 52;
        ctx.save();
        ctx.fillStyle = "#38bdf8";
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 11, 4, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (sim.mode === "yarn") {
        const yx = centerX + Math.sin(sim.propProgress) * (w * 0.24);
        const yy = groundY - 8 - Math.abs(Math.cos(sim.propProgress * 2)) * 12;
        ctx.save();
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.arc(yx, yy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fda4af";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(yx, yy, 5, 0.2, 2.5);
        ctx.stroke();
        ctx.restore();
      }

      if (sim.mode === "fire_puff") {
        for (let i = 0; i < 4; i++) {
          const p = ((now * 0.004 + i * 0.25) % 1);
          const ex = sim.x + sim.dir * (26 + p * 34);
          const ey = groundY - 22 - Math.sin(p * Math.PI) * 10;
          ctx.fillStyle = i % 2 === 0 ? "#fb923c" : "#fde047";
          ctx.globalAlpha = 1 - p;
          ctx.beginPath();
          ctx.arc(ex, ey, 4 * (1 - p * 0.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      // ----------------------------------------------------------------------
      // E. DRAW PET CHARACTER + MOVING NAME TAG + SPEECH / ZZZ BUBBLES
      // ----------------------------------------------------------------------
      const isSleeping = sim.mode === "sleep";
      const isStaring = sim.mode === "stare";
      const isEating = sim.mode === "eat" || sim.mode === "munch_bamboo";
      const isHovering = sim.mode === "hover";
      const isRolling = sim.mode === "roll";

      let hop = 0;
      if (isSleeping) hop = 5;
      else if (!isHealthy) hop = -Math.abs(Math.sin(sim.phase)) * 1.5;
      else if (isHovering) hop = -26 + Math.sin(sim.phase * 0.7) * 6;
      else if (sim.mode === "hop_play") hop = -Math.abs(Math.sin(sim.phase * 0.9)) * 22;
      else if (sim.mode === "frisbee") hop = -Math.sin(sim.propProgress * Math.PI) * 28;
      else if (sim.mode === "run") hop = -Math.abs(Math.sin(sim.phase)) * 8;
      else if (sim.mode === "bark") hop = -Math.abs(Math.sin(sim.phase * 1.2)) * 5;

      const petX = sim.x;
      const petY = groundY - 16 + hop;

      // Ground shadow
      ctx.save();
      ctx.fillStyle = "rgba(2, 6, 23, 0.42)";
      ctx.beginPath();
      ctx.ellipse(
        petX,
        groundY + 1,
        Math.max(10, 18 + hop * 0.25),
        4,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(petX, petY);

      // Moving Name Tag Directly Above Pet
      const displayTitle = (petName || petConfig.name).trim() || "Buddy";
      ctx.save();
      ctx.font = "bold 11px sans-serif";
      const textW = ctx.measureText(displayTitle).width;
      const pillW = textW + 16;
      const pillH = 20;
      const pillY = -46;

      ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
      ctx.strokeStyle = isSleeping
        ? "rgba(129, 140, 248, 0.7)"
        : isHealthy
        ? "rgba(52, 211, 153, 0.65)"
        : "rgba(248, 113, 113, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2, pillY, pillW, pillH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isSleeping
        ? "#c7d2fe"
        : isHealthy
        ? "#a7f3d0"
        : "#fecaca";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(displayTitle, 0, pillY + pillH / 2 + 0.5);
      ctx.restore();

      // Floating "Zzz" when sleeping at night
      if (isSleeping) {
        const zOff = (now * 0.025) % 18;
        ctx.save();
        ctx.fillStyle = "#c7d2fe";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText("Z", 18, -16 - zOff);
        ctx.font = "bold 9px sans-serif";
        ctx.fillText("z", 26, -24 - zOff * 0.8);
        ctx.restore();
      }

      // Speech Bubble when barking / meowing / crunching
      if (sim.mode === "bark") {
        ctx.save();
        const msg = petConfig.voice || "Woof!";
        ctx.font = "bold 10px sans-serif";
        const bw = ctx.measureText(msg).width + 14;
        ctx.fillStyle = "#fef3c7";
        ctx.beginPath();
        ctx.roundRect(14, -36, bw, 18, 9);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(msg, 14 + bw / 2, -27);
        ctx.restore();
      }

      if (isRolling) {
        ctx.rotate(sim.rollAngle);
      }

      if (isStaring) {
        // FRONT-FACING STARE AT USER
        ctx.fillStyle = petConfig.primary;
        ctx.beginPath();
        ctx.ellipse(0, 4, 14, 11, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = petConfig.secondary;
        ctx.beginPath();
        ctx.ellipse(0, 6, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Paws
        ctx.fillStyle = petConfig.accent;
        ctx.beginPath();
        ctx.roundRect(-9, 10, 5, 7, 2.5);
        ctx.roundRect(4, 10, 5, 7, 2.5);
        ctx.fill();

        // Head looking straight at user
        ctx.save();
        ctx.translate(0, -10);
        ctx.rotate(Math.sin(now * 0.002) * 0.08);

        // Ears
        ctx.fillStyle = petConfig.accent;
        if (petConfig.earStyle === "long") {
          ctx.beginPath();
          ctx.ellipse(-6, -15, 3.5, 9, -0.15, 0, Math.PI * 2);
          ctx.ellipse(6, -15, 3.5, 9, 0.15, 0, Math.PI * 2);
          ctx.fill();
        } else if (petConfig.earStyle === "round") {
          ctx.beginPath();
          ctx.arc(-8, -9, 4.8, 0, Math.PI * 2);
          ctx.arc(8, -9, 4.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(-10, -5);
          ctx.lineTo(-7, -16);
          ctx.lineTo(-2, -7);
          ctx.moveTo(2, -7);
          ctx.lineTo(7, -16);
          ctx.lineTo(10, -5);
          ctx.fill();
        }

        ctx.fillStyle = petConfig.primary;
        ctx.beginPath();
        ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = petConfig.secondary;
        ctx.beginPath();
        ctx.ellipse(0, 3.5, 6.5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Big expressive staring eyes
        ctx.fillStyle = "#0f172a";
        if (sim.isBlinking) {
          ctx.strokeStyle = "#0f172a";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-6, -2);
          ctx.lineTo(-2, -2);
          ctx.moveTo(2, -2);
          ctx.lineTo(6, -2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(-4.2, -2, 2.3, 0, Math.PI * 2);
          ctx.arc(4.2, -2, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(-3.5, -2.8, 0.8, 0, Math.PI * 2);
          ctx.arc(4.9, -2.8, 0.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cute nose & smile
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(0, 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 4.2, 2.6, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        ctx.restore();
      } else {
        // SIDE-PROFILE ANIMATED PET
        ctx.scale(sim.dir, 1);

        const legSwing =
          isSleeping || isHovering
            ? 0
            : Math.sin(sim.phase) * (isHealthy ? 6 : 2);
        const tailWag =
          isSleeping
            ? 0.05
            : Math.sin(sim.phase * 1.3) * (isHealthy ? 0.35 : 0.06);

        // Dragon Wings when hovering or dragon species
        if (petConfig.id === "dragon") {
          const flap = Math.sin(sim.phase * 1.8) * (isHovering ? 0.65 : 0.15);
          ctx.save();
          ctx.translate(-2, -4);
          ctx.rotate(-0.4 + flap);
          ctx.fillStyle = "#34d399";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-14, -14);
          ctx.lineTo(-4, -2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Tail
        ctx.save();
        ctx.translate(-15, 2);
        ctx.rotate(isHealthy && !isSleeping ? -0.4 + tailWag : 0.45);
        ctx.fillStyle = petConfig.primary;
        ctx.beginPath();
        if (petConfig.tailStyle === "puff") {
          ctx.arc(-4, 0, 6, 0, Math.PI * 2);
        } else {
          ctx.ellipse(-7, -2, 8, 4, -0.3, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();

        // Legs (tucked when sleeping)
        if (!isSleeping) {
          ctx.fillStyle = petConfig.accent;
          ctx.beginPath();
          ctx.roundRect(-11 - legSwing * 0.5, 7, 5, 9, 2.5);
          ctx.roundRect(5 + legSwing * 0.5, 7, 5, 9, 2.5);
          ctx.fill();
        }

        // Body
        ctx.fillStyle = petConfig.primary;
        ctx.beginPath();
        ctx.ellipse(0, isSleeping ? 6 : 2, 16, isSleeping ? 9 : 11, 0, 0, Math.PI * 2);
        ctx.fill();

        // Belly patch
        ctx.fillStyle = petConfig.secondary;
        ctx.beginPath();
        ctx.ellipse(2, isSleeping ? 8 : 5, 10, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        if (!isSleeping) {
          ctx.fillStyle = petConfig.primary;
          ctx.beginPath();
          ctx.roundRect(-8 + legSwing * 0.7, 8, 5, 9, 2.5);
          ctx.roundRect(7 - legSwing * 0.7, 8, 5, 9, 2.5);
          ctx.fill();
        }

        // Head
        const eatBob = isEating ? Math.abs(Math.sin(sim.phase * 1.1)) * 6 : 0;
        ctx.save();
        ctx.translate(
          12,
          (isSleeping ? 2 : -7) + (isHealthy ? 0 : 3) + eatBob
        );
        if (!isHealthy || isEating) ctx.rotate(isEating ? 0.35 : 0.18);

        // Ears
        ctx.fillStyle = petConfig.accent;
        const earDroop = isHealthy && !isSleeping ? 0 : 0.4;
        if (petConfig.earStyle === "long") {
          ctx.save();
          ctx.rotate(-0.15 + earDroop);
          ctx.beginPath();
          ctx.ellipse(-2, -16, 3.5, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          ctx.save();
          ctx.rotate(0.15 + earDroop);
          ctx.beginPath();
          ctx.ellipse(3, -16, 3.5, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (petConfig.earStyle === "round") {
          ctx.beginPath();
          ctx.arc(-5, -10, 5, 0, Math.PI * 2);
          ctx.arc(5, -10, 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(-7, -6);
          ctx.lineTo(-4, -16 + (isHealthy ? 0 : 5));
          ctx.lineTo(0, -7);
          ctx.moveTo(1, -7);
          ctx.lineTo(5, -16 + (isHealthy ? 0 : 5));
          ctx.lineTo(8, -6);
          ctx.fill();
        }

        // Head circle
        ctx.fillStyle = petConfig.primary;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();

        // Snout
        ctx.fillStyle = petConfig.secondary;
        ctx.beginPath();
        ctx.ellipse(4, 3, 6.5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eyes & Expression
        ctx.strokeStyle = "#0f172a";
        ctx.fillStyle = "#0f172a";
        ctx.lineWidth = 1.8;

        if (isSleeping) {
          ctx.beginPath();
          ctx.arc(4, -1, 2.5, 0.1 * Math.PI, 0.9 * Math.PI);
          ctx.stroke();
        } else if (isHealthy) {
          ctx.beginPath();
          ctx.arc(4, -2, 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(5, 3, 3, 0.1 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(4, -1, 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(1, -5);
          ctx.lineTo(7, -3);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(5, 6, 3, 1.15 * Math.PI, 1.85 * Math.PI);
          ctx.stroke();
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.arc(2, 3, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }

        // Nose
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(9, 1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [petId, petName, isHealthy, isNight, timePhase, petConfig]);

  const timeLabel =
    timePhase === "night"
      ? "Night • Sleeping"
      : timePhase === "morning"
      ? "Morning"
      : timePhase === "afternoon"
      ? "Afternoon"
      : "Evening";

  const statusText = isNight
    ? `${
        petName || petConfig.name
      } is sleeping peacefully in ${petConfig.habitatLabel} (${formattedTime}).`
    : isHealthy
    ? `${
        petName || petConfig.name
      } is playing in ${petConfig.habitatLabel} (${healthScore}% health alignment)!`
    : `${
        petName || petConfig.name
      } is feeling low because today's health score is ${healthScore}%. Log water, meals, or exercise to cheer ${
        petName || petConfig.name
      } up!`;

  return (
    <div
      className={`rounded-3xl border overflow-hidden relative ${theme.cardBg}`}
    >
      {/* Top Status Strip with Live Device Time in the middle */}
      <div className="px-5 pt-4 pb-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 ${
              isNight
                ? "text-indigo-300"
                : isHealthy
                ? "text-emerald-400"
                : "text-rose-400"
            }`}
          >
            <PawPrint className="w-3.5 h-3.5" />
            {petConfig.species} • {petConfig.habitatLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Live Device Time Pill */}
          <span className="text-[11px] font-bold px-3 py-0.5 rounded-full border border-white/15 bg-slate-950/60 text-slate-200 flex items-center gap-1.5">
            {timePhase === "night" ? (
              <Moon className="w-3 h-3 text-indigo-300" />
            ) : timePhase === "evening" ? (
              <Sunset className="w-3 h-3 text-amber-400" />
            ) : (
              <Sun className="w-3 h-3 text-amber-300" />
            )}
            <Clock className="w-3 h-3 text-slate-400" />
            {formattedTime} • {timeLabel}
          </span>

          <span
            className={`text-[11px] font-extrabold px-3 py-0.5 rounded-full border ${
              isHealthy
                ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                : "bg-rose-500/15 border-rose-400/40 text-rose-300"
            }`}
          >
            {isHealthy
              ? `Healthy • Score ${healthScore}%`
              : `Low Health • Score ${healthScore}%`}
          </span>
        </div>
      </div>

      <p className={`px-5 pb-1 text-xs ${theme.textSecondary}`}>{statusText}</p>

      {/* Non-Interactive Autonomous Pet Sanctuary Canvas */}
      <canvas
        ref={canvasRef}
        className="w-full h-[156px] block pointer-events-none select-none"
      />
    </div>
  );
}

// ============================================================================
// 2. PET SELECTOR & NAMING MODAL (OPENED FROM TOP BAR LEFT OF THEMES)
// ============================================================================
function PetSelectorModalContent({
  onClose,
  selectedPetId,
  petName,
  onSavePet,
}) {
  const [draftPetId, setDraftPetId] = useState(selectedPetId || "shiba");
  const [draftName, setDraftName] = useState(petName || "Buddy");

  const handleSave = (e) => {
    e.preventDefault();
    const chosen =
      PET_CATALOG.find((p) => p.id === draftPetId) || PET_CATALOG[0];
    const cleanName = draftName.trim().slice(0, 18) || chosen.name;
    onSavePet(chosen.id, cleanName);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="max-w-lg w-full bg-[#0f172a] border border-white/15 rounded-3xl p-6 shadow-2xl text-white space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Wellness Companion
            </span>
            <h3 className="text-xl font-extrabold text-white mt-0.5">
              Choose & Name Your Pet
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Each pet has its own habitat, playful activities, and real-time
              day/night sleep schedule.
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

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {PET_CATALOG.map((pet) => {
            const active = draftPetId === pet.id;
            return (
              <button
                key={pet.id}
                type="button"
                onClick={() => {
                  setDraftPetId(pet.id);
                  if (
                    !draftName.trim() ||
                    PET_CATALOG.some((p) => p.name === draftName)
                  ) {
                    setDraftName(pet.name);
                  }
                }}
                className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                  active
                    ? "border-emerald-400 bg-emerald-500/15 shadow-lg"
                    : "border-white/10 bg-slate-900/80 hover:border-white/30"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className="w-6 h-6 rounded-full border border-white/30 shrink-0"
                    style={{ backgroundColor: pet.primary }}
                  />
                  <span className="text-xs font-extrabold text-white truncate">
                    {pet.name}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">{pet.species}</p>
                <p className="text-[10px] text-emerald-300/80 truncate mt-0.5">
                  {pet.habitatLabel}
                </p>
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Companion Name (Moves with your pet)
          </label>
          <input
            type="text"
            maxLength={18}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder="Enter a name (e.g. Pandu, Leo, Mochi)"
            className="w-full rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-emerald-400"
          />
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
          >
            <Check className="w-4 h-4 stroke-[3]" /> Save Companion
          </button>
        </div>
      </form>
    </div>
  );
}

export function PetSelectorModal({
  isOpen,
  onClose,
  selectedPetId,
  petName,
  onSavePet,
}) {
  if (!isOpen) return null;

  return (
    <PetSelectorModalContent
      key={`${selectedPetId || "shiba"}_${petName || "Buddy"}`}
      onClose={onClose}
      selectedPetId={selectedPetId}
      petName={petName}
      onSavePet={onSavePet}
    />
  );
}