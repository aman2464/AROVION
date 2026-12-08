import { useEffect, useRef } from "react";
import { Move3D } from "lucide-react";

// ============================================================================
// SHARED 3D PROJECTION & SHADED CAPSULE RENDERER
// ============================================================================
function project3D(pt, w, h, cam, targetY = 0.55, camDist = 3.1, fovScale = 1.18) {
  const [px, py, pz] = pt;
  const cx = px;
  const cy = py - targetY;
  const cz = pz;

  const cosY = Math.cos(cam.yaw);
  const sinY = Math.sin(cam.yaw);
  const rx = cx * cosY + cz * sinY;
  const rz1 = -cx * sinY + cz * cosY;

  const cosP = Math.cos(cam.pitch);
  const sinP = Math.sin(cam.pitch);
  const ry = cy * cosP - rz1 * sinP;
  const rz = cy * sinP + rz1 * cosP;

  const depth = Math.max(0.5, camDist - rz);
  const fov = Math.min(w, h) * fovScale;
  const scale = fov / depth;

  return {
    x: w * 0.5 + rx * scale,
    y: h * 0.54 - ry * scale,
    z: rz,
    scale,
  };
}

function drawCapsule(ctx, p1, p2, r1, r2, palette = "body") {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const grad = ctx.createLinearGradient(
    p1.x - nx * r1,
    p1.y - ny * r1,
    p1.x + nx * r1,
    p1.y + ny * r1
  );

  if (palette === "chakra") {
    grad.addColorStop(0, "#059669");
    grad.addColorStop(0.4, "#34d399");
    grad.addColorStop(0.8, "#fbbf24");
    grad.addColorStop(1, "#065f46");
  } else if (palette === "skin") {
    grad.addColorStop(0, "#b45309");
    grad.addColorStop(0.35, "#fbbf24");
    grad.addColorStop(0.7, "#f59e0b");
    grad.addColorStop(1, "#78350f");
  } else {
    grad.addColorStop(0, "#0f766e");
    grad.addColorStop(0.35, "#2dd4bf");
    grad.addColorStop(0.72, "#0d9488");
    grad.addColorStop(1, "#134e4a");
  }

  ctx.beginPath();
  ctx.moveTo(p1.x + nx * r1, p1.y + ny * r1);
  ctx.lineTo(p2.x + nx * r2, p2.y + ny * r2);
  ctx.arc(p2.x, p2.y, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
  ctx.lineTo(p1.x - nx * r1, p1.y - ny * r1);
  ctx.arc(p1.x, p1.y, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  ctx.closePath();

  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle =
    palette === "skin"
      ? "rgba(254, 243, 199, 0.35)"
      : "rgba(153, 246, 228, 0.3)";
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

function drawSphere(ctx, p, r, colors = ["#fef3c7", "#f59e0b", "#92400e"], glow = null) {
  const grad = ctx.createRadialGradient(
    p.x - r * 0.32,
    p.y - r * 0.32,
    r * 0.1,
    p.x,
    p.y,
    r
  );
  grad.addColorStop(0, colors[0]);
  grad.addColorStop(0.55, colors[1]);
  grad.addColorStop(1, colors[2]);

  ctx.save();
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
  }
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// PART 1: 3D MEDITATION ASANA VIEWER (6 POSTURES + BREATHING + CHAKRA GLOW)
// ============================================================================
const ASANA_SEGMENTS = [
  ["pelvis", "waist", 0.115, 0.105, "body"],
  ["waist", "chest", 0.11, 0.135, "chakra"],
  ["chest", "neck", 0.065, 0.052, "body"],
  ["lShoulder", "rShoulder", 0.062, 0.062, "body"],
  ["lHip", "rHip", 0.075, 0.075, "body"],
  ["lShoulder", "lElbow", 0.05, 0.042, "body"],
  ["lElbow", "lWrist", 0.04, 0.032, "body"],
  ["rShoulder", "rElbow", 0.05, 0.042, "body"],
  ["rElbow", "rWrist", 0.04, 0.032, "body"],
  ["lHip", "lKnee", 0.072, 0.056, "body"],
  ["lKnee", "lAnkle", 0.052, 0.038, "body"],
  ["rHip", "rKnee", 0.072, 0.056, "body"],
  ["rKnee", "rAnkle", 0.052, 0.038, "body"],
];

function getAsanaPose(poseKey = "sukhasana", breath = 0) {
  const b = breath * 0.022;
  const k = (poseKey || "sukhasana").toLowerCase();

  // Seated base (upright spine)
  const seated = {
    head: [0, 0.99 + b, 0],
    neck: [0, 0.83 + b, 0],
    chest: [0, 0.70 + b * 1.2, 0.01],
    waist: [0, 0.45 + b * 0.5, 0],
    pelvis: [0, 0.18, 0],
    lShoulder: [0.21, 0.72 + b, 0],
    rShoulder: [-0.21, 0.72 + b, 0],
    lElbow: [0.29, 0.45, 0.08],
    rElbow: [-0.29, 0.45, 0.08],
    lWrist: [0.36, 0.25, 0.26],
    rWrist: [-0.36, 0.25, 0.26],
    lHip: [0.13, 0.16, 0.02],
    rHip: [-0.13, 0.16, 0.02],
    lKnee: [0.37, 0.12, 0.24],
    rKnee: [-0.37, 0.12, 0.24],
    lAnkle: [-0.07, 0.07, 0.30],
    rAnkle: [0.07, 0.07, 0.22],
  };

  if (k.includes("ardha")) {
    // Ardha Padmasana (Half Lotus: one foot tucked on opposite thigh)
    return {
      ...seated,
      lKnee: [0.38, 0.11, 0.22],
      rKnee: [-0.38, 0.11, 0.22],
      lAnkle: [-0.14, 0.19, 0.14], // resting up on right thigh
      rAnkle: [0.04, 0.06, 0.20],  // tucked under pelvis
    };
  }

  if (k.includes("padma")) {
    // Padmasana (Full Lotus: both feet resting high on opposite thighs)
    return {
      ...seated,
      lKnee: [0.40, 0.10, 0.20],
      rKnee: [-0.40, 0.10, 0.20],
      lAnkle: [-0.15, 0.21, 0.14],
      rAnkle: [0.15, 0.23, 0.12],
      lWrist: [0.38, 0.22, 0.22],
      rWrist: [-0.38, 0.22, 0.22],
    };
  }

  if (k.includes("vajra")) {
    // Vajrasana (Kneeling / Thunderbolt pose)
    return {
      ...seated,
      head: [0, 1.12 + b, 0.02],
      neck: [0, 0.96 + b, 0.02],
      chest: [0, 0.83 + b * 1.2, 0.03],
      waist: [0, 0.58 + b * 0.5, 0.02],
      pelvis: [0, 0.32, 0.0],
      lShoulder: [0.21, 0.85 + b, 0.02],
      rShoulder: [-0.21, 0.85 + b, 0.02],
      lElbow: [0.25, 0.57, 0.06],
      rElbow: [-0.25, 0.57, 0.06],
      lWrist: [0.16, 0.36, 0.28],
      rWrist: [-0.16, 0.36, 0.28],
      lHip: [0.11, 0.30, 0.0],
      rHip: [-0.11, 0.30, 0.0],
      lKnee: [0.12, 0.09, 0.38],
      rKnee: [-0.12, 0.09, 0.38],
      lAnkle: [0.11, 0.07, -0.14],
      rAnkle: [-0.11, 0.07, -0.14],
    };
  }

  if (k.includes("siddha")) {
    // Siddhasana (Accomplished Pose: heels aligned along centerline)
    return {
      ...seated,
      lKnee: [0.39, 0.10, 0.18],
      rKnee: [-0.39, 0.10, 0.18],
      lAnkle: [0.0, 0.07, 0.14],
      rAnkle: [0.0, 0.14, 0.20],
    };
  }

  if (k.includes("shava") || k.includes("corpse")) {
    // Shavasana (Supine Mindful Rest)
    return {
      head: [0, 0.12, -0.68],
      neck: [0, 0.10, -0.54],
      chest: [0, 0.12 + b * 1.4, -0.36],
      waist: [0, 0.10 + b * 0.8, -0.12],
      pelvis: [0, 0.10, 0.08],
      lShoulder: [0.20, 0.10, -0.38],
      rShoulder: [-0.20, 0.10, -0.38],
      lElbow: [0.34, 0.07, -0.14],
      rElbow: [-0.34, 0.07, -0.14],
      lWrist: [0.46, 0.06, 0.10],
      rWrist: [-0.46, 0.06, 0.10],
      lHip: [0.11, 0.10, 0.10],
      rHip: [-0.11, 0.10, 0.10],
      lKnee: [0.18, 0.09, 0.46],
      rKnee: [-0.18, 0.09, 0.46],
      lAnkle: [0.24, 0.07, 0.82],
      rAnkle: [-0.24, 0.07, 0.82],
    };
  }

  // Default: Sukhasana
  return seated;
}

export function Asana3DViewer({
  poseId = "sukhasana",
  height = 175,
  autoRotate = true,
}) {
  const canvasRef = useRef(null);
  const isVajra = (poseId || "").toLowerCase().includes("vajra");
  const isShava = (poseId || "").toLowerCase().includes("shava");

  const camRef = useRef({
    yaw: isVajra ? 1.15 : isShava ? 0.85 : 0.48,
    pitch: isShava ? 0.42 : 0.22,
  });
  const dragRef = useRef(null);
  const userDraggedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let rafId = 0;
    const startTime = performance.now();

    const render = (now) => {
      const elapsed = (now - startTime) / 1000;
      const breath = 0.5 - 0.5 * Math.cos(elapsed * 1.4);

      if (autoRotate && !dragRef.current && !userDraggedRef.current) {
        const baseYaw = isVajra ? 1.15 : isShava ? 0.85 : 0.48;
        camRef.current.yaw = baseYaw + Math.sin(elapsed * 0.55) * 0.35;
      }

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(160, Math.round(rect.width));
      const h = Math.max(120, Math.round(rect.height));

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Deep meditation backdrop with subtle aura
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bg.addColorStop(0, "#132c33");
      bg.addColorStop(0.55, "#0b1929");
      bg.addColorStop(1, "#050b14");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cam = camRef.current;
      const targetY = isShava ? 0.16 : isVajra ? 0.56 : 0.48;
      const camDist = isShava ? 2.8 : 2.45;
      const proj = (pt) => project3D(pt, w, h, cam, targetY, camDist, 1.32);

      // 3D Meditation Mat
      const matPts = [
        proj([-0.68, 0.004, -0.95]),
        proj([0.68, 0.004, -0.95]),
        proj([0.68, 0.004, 0.95]),
        proj([-0.68, 0.004, 0.95]),
      ];
      ctx.beginPath();
      ctx.moveTo(matPts[0].x, matPts[0].y);
      matPts.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.fillStyle = "rgba(20, 184, 166, 0.14)";
      ctx.fill();
      ctx.strokeStyle = "rgba(45, 212, 191, 0.4)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const pose = getAsanaPose(poseId, breath);
      const projected = {};
      Object.keys(pose).forEach((k) => {
        projected[k] = proj(pose[k]);
      });

      // Soft floor shadow
      ctx.save();
      ctx.strokeStyle = "rgba(2, 6, 23, 0.55)";
      ctx.lineCap = "round";
      ASANA_SEGMENTS.forEach(([aKey, bKey, rA]) => {
        const a = pose[aKey];
        const b = pose[bKey];
        const s1 = proj([a[0], 0.008, a[2]]);
        const s2 = proj([b[0], 0.008, b[2]]);
        ctx.lineWidth = Math.max(3, rA * s1.scale * 1.4);
        ctx.beginPath();
        ctx.moveTo(s1.x, s1.y);
        ctx.lineTo(s2.x, s2.y);
        ctx.stroke();
      });
      ctx.restore();

      // Depth-sorted draw list
      const drawables = ASANA_SEGMENTS.map(([aKey, bKey, r1, r2, pal]) => {
        const p1 = projected[aKey];
        const p2 = projected[bKey];
        return {
          type: "capsule",
          z: (p1.z + p2.z) * 0.5,
          p1,
          p2,
          r1: Math.max(3, r1 * p1.scale),
          r2: Math.max(3, r2 * p2.scale),
          pal,
        };
      });

      // Head sphere
      const headP = projected.head;
      drawables.push({
        type: "head",
        z: headP.z + 0.04,
        p: headP,
        r: Math.max(7, 0.115 * headP.scale),
      });

      // Glowing Chakra Energy Point at Heart/Chest
      const chestP = projected.chest;
      drawables.push({
        type: "chakra",
        z: chestP.z + 0.12,
        p: chestP,
        r: Math.max(3.5, (0.038 + breath * 0.012) * chestP.scale),
      });

      // Joint spheres
      ["lKnee", "rKnee", "lWrist", "rWrist"].forEach((jKey) => {
        const jp = projected[jKey];
        drawables.push({
          type: "joint",
          z: jp.z + 0.01,
          p: jp,
          r: Math.max(2.5, 0.042 * jp.scale),
        });
      });

      drawables.sort((a, b) => a.z - b.z);

      drawables.forEach((item) => {
        if (item.type === "capsule") {
          drawCapsule(ctx, item.p1, item.p2, item.r1, item.r2, item.pal);
        } else if (item.type === "head") {
          drawSphere(
            ctx,
            item.p,
            item.r,
            ["#fef3c7", "#f59e0b", "#92400e"],
            "rgba(251, 191, 36, 0.4)"
          );
        } else if (item.type === "chakra") {
          drawSphere(
            ctx,
            item.p,
            item.r,
            ["#ffffff", "#34d399", "#059669"],
            "rgba(52, 211, 153, 0.85)"
          );
        } else if (item.type === "joint") {
          drawSphere(ctx, item.p, item.r, ["#fde68a", "#d97706", "#78350f"]);
        }
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [poseId, autoRotate, isVajra, isShava]);

  const handlePointerDown = (e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    userDraggedRef.current = true;
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      yaw: camRef.current.yaw,
      pitch: camRef.current.pitch,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    camRef.current = {
      yaw: dragRef.current.yaw - dx * 0.015,
      pitch: Math.max(-0.2, Math.min(0.95, dragRef.current.pitch + dy * 0.01)),
    };
  };

  const handlePointerUp = (e) => {
    e.stopPropagation();
    dragRef.current = null;
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#050b14] select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ height: `${height}px` }}
        className="w-full block cursor-grab active:cursor-grabbing touch-none"
      />
      <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/55 backdrop-blur-md border border-white/10 rounded-full px-2 py-0.5 pointer-events-none">
        <Move3D className="w-3 h-3 text-emerald-400" />
        <span className="text-[9px] font-bold text-slate-200">3D • Drag</span>
      </div>
    </div>
  );
}

// ============================================================================
// PART 2: 3D HAND MUDRA VIEWER (ARTICULATED 3D FINGERS + ENERGY SEAL GLOW)
// ============================================================================
function buildHandMudraGeometry(mudraId = "gyan") {
  const k = (mudraId || "gyan").toLowerCase();

  // Special two-hand bowl pose for Dhyana Mudra
  if (k.includes("dhyana")) {
    const segments = [
      // Left cupped hand (bottom)
      [[-0.44, 0.04, 0.02], [-0.20, -0.06, 0.08], 0.075, 0.07, "skin"],
      [[-0.20, -0.06, 0.08], [0.14, -0.08, 0.08], 0.07, 0.065, "skin"],
      [[0.14, -0.08, 0.08], [0.40, -0.02, 0.04], 0.06, 0.045, "skin"],
      // Right cupped hand resting on top
      [[0.44, 0.14, 0.02], [0.20, 0.04, 0.06], 0.075, 0.07, "skin"],
      [[0.20, 0.04, 0.06], [-0.14, 0.02, 0.06], 0.07, 0.065, "skin"],
      [[-0.14, 0.02, 0.06], [-0.36, 0.08, 0.02], 0.058, 0.042, "skin"],
      // Thumbs arching up to touch at center
      [[-0.22, 0.08, 0.06], [-0.10, 0.24, 0.06], 0.048, 0.04, "skin"],
      [[-0.10, 0.24, 0.06], [0.0, 0.28, 0.06], 0.04, 0.034, "skin"],
      [[0.22, 0.14, 0.06], [0.10, 0.24, 0.06], 0.048, 0.04, "skin"],
      [[0.10, 0.24, 0.06], [0.0, 0.28, 0.06], 0.04, 0.034, "skin"],
    ];
    return {
      segments,
      energyPoint: [0, 0.28, 0.06],
      energyColor: "rgba(192, 132, 252, 0.9)",
    };
  }

  // Articulated 5-finger single hand helper
  // fingerStates: "straight" | "touch_thumb" | "curl_palm"
  let states = {
    index: "touch_thumb",
    middle: "straight",
    ring: "straight",
    pinky: "straight",
  };
  let thumbTip = [-0.08, 0.34, 0.18];
  let energyColor = "rgba(52, 211, 153, 0.9)";

  if (k.includes("prana")) {
    // Ring + Pinky touch Thumb
    states = { index: "straight", middle: "straight", ring: "touch_thumb", pinky: "touch_thumb" };
    thumbTip = [0.08, 0.30, 0.20];
    energyColor = "rgba(251, 191, 36, 0.9)";
  } else if (k.includes("apana")) {
    // Middle + Ring touch Thumb
    states = { index: "straight", middle: "touch_thumb", ring: "touch_thumb", pinky: "straight" };
    thumbTip = [0.02, 0.32, 0.20];
    energyColor = "rgba(56, 189, 248, 0.9)";
  } else if (k.includes("vayu")) {
    // Index curled to base of thumb
    states = { index: "curl_palm", middle: "straight", ring: "straight", pinky: "straight" };
    thumbTip = [-0.14, 0.18, 0.16];
    energyColor = "rgba(167, 139, 250, 0.9)";
  } else if (k.includes("surya")) {
    // Ring curled to palm, thumb presses over it
    states = { index: "straight", middle: "straight", ring: "curl_palm", pinky: "straight" };
    thumbTip = [0.06, 0.16, 0.16];
    energyColor = "rgba(249, 115, 22, 0.95)";
  }

  const segments = [
    // Wrist & Palm core
    [[0, -0.44, 0], [0, -0.22, 0], 0.11, 0.12, "skin"],
    [[-0.14, -0.22, 0], [0.15, -0.22, 0], 0.08, 0.08, "skin"],
    [[-0.17, -0.20, 0], [-0.17, 0.10, 0], 0.075, 0.07, "skin"],
    [[0.0, -0.22, 0], [0.0, 0.12, 0], 0.095, 0.09, "skin"],
    [[0.16, -0.20, 0], [0.16, 0.08, 0], 0.07, 0.065, "skin"],
    [[-0.17, 0.10, 0], [0.16, 0.08, 0], 0.068, 0.064, "skin"],
    // Thumb (2 segments)
    [[-0.18, -0.14, 0.04], [-0.26, 0.10, 0.14], 0.058, 0.048, "skin"],
    [[-0.26, 0.10, 0.14], thumbTip, 0.046, 0.036, "skin"],
  ];

  const fingerConfigs = [
    { key: "index", base: [-0.16, 0.12, 0], len: 0.44, xSpread: -0.22 },
    { key: "middle", base: [-0.05, 0.14, 0], len: 0.50, xSpread: -0.06 },
    { key: "ring", base: [0.06, 0.13, 0], len: 0.46, xSpread: 0.10 },
    { key: "pinky", base: [0.16, 0.09, 0], len: 0.37, xSpread: 0.24 },
  ];

  fingerConfigs.forEach(({ key, base, len, xSpread }) => {
    const mode = states[key];
    let mid, tip;

    if (mode === "straight") {
      mid = [base[0] + (xSpread - base[0]) * 0.5, base[1] + len * 0.55, 0.02];
      tip = [xSpread, base[1] + len, 0.03];
    } else if (mode === "touch_thumb") {
      mid = [(base[0] + thumbTip[0]) * 0.5, base[1] + len * 0.52, 0.18];
      tip = [thumbTip[0], thumbTip[1], thumbTip[2]];
    } else {
      // curl_palm
      mid = [base[0], base[1] + 0.12, 0.14];
      tip = [base[0] * 0.5, -0.02, 0.13];
    }

    segments.push([base, mid, 0.044, 0.038, "skin"]);
    segments.push([mid, tip, 0.037, 0.029, "skin"]);
  });

  return { segments, energyPoint: thumbTip, energyColor };
}

export function Mudra3DViewer({
  mudraId = "gyan",
  height = 155,
  autoRotate = true,
}) {
  const canvasRef = useRef(null);
  const camRef = useRef({ yaw: 0.35, pitch: 0.18 });
  const dragRef = useRef(null);
  const userDraggedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let rafId = 0;
    const startTime = performance.now();
    const geom = buildHandMudraGeometry(mudraId);

    const render = (now) => {
      const elapsed = (now - startTime) / 1000;
      const pulse = 0.5 - 0.5 * Math.cos(elapsed * 2.4);

      if (autoRotate && !dragRef.current && !userDraggedRef.current) {
        camRef.current.yaw = 0.35 + Math.sin(elapsed * 0.65) * 0.42;
      }

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(160, Math.round(rect.width));
      const h = Math.max(120, Math.round(rect.height));

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 8, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bg.addColorStop(0, "#1f1d36");
      bg.addColorStop(0.6, "#0d1326");
      bg.addColorStop(1, "#050711");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cam = camRef.current;
      const proj = (pt) => project3D(pt, w, h, cam, 0.12, 2.2, 1.38);

      const drawables = geom.segments.map(([a, b, r1, r2, pal]) => {
        const p1 = proj(a);
        const p2 = proj(b);
        return {
          type: "capsule",
          z: (p1.z + p2.z) * 0.5,
          p1,
          p2,
          r1: Math.max(3, r1 * p1.scale),
          r2: Math.max(2.5, r2 * p2.scale),
          pal,
        };
      });

      // Glowing Energy Seal Orb where fingertips meet
      if (geom.energyPoint) {
        const ep = proj(geom.energyPoint);
        drawables.push({
          type: "energy",
          z: ep.z + 0.14,
          p: ep,
          r: Math.max(4, (0.048 + pulse * 0.018) * ep.scale),
        });
      }

      drawables.sort((a, b) => a.z - b.z);

      drawables.forEach((item) => {
        if (item.type === "capsule") {
          drawCapsule(ctx, item.p1, item.p2, item.r1, item.r2, item.pal);
        } else if (item.type === "energy") {
          drawSphere(
            ctx,
            item.p,
            item.r,
            ["#ffffff", "#34d399", "#059669"],
            geom.energyColor
          );
        }
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [mudraId, autoRotate]);

  const handlePointerDown = (e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    userDraggedRef.current = true;
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      yaw: camRef.current.yaw,
      pitch: camRef.current.pitch,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    camRef.current = {
      yaw: dragRef.current.yaw - dx * 0.015,
      pitch: Math.max(-0.4, Math.min(0.85, dragRef.current.pitch + dy * 0.01)),
    };
  };

  const handlePointerUp = (e) => {
    e.stopPropagation();
    dragRef.current = null;
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#050711] select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ height: `${height}px` }}
        className="w-full block cursor-grab active:cursor-grabbing touch-none"
      />
      <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/55 backdrop-blur-md border border-white/10 rounded-full px-2 py-0.5 pointer-events-none">
        <Move3D className="w-3 h-3 text-amber-400" />
        <span className="text-[9px] font-bold text-slate-200">3D • Drag</span>
      </div>
    </div>
  );
}