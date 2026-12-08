import { useEffect, useRef, useState } from "react";
import {
  blendPoses,
  getExactExercisePose,
  getSceneMetadata,
} from "../utils/exerciseKeyframes3D";
import {
  Move3D,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

const CAMERA_PRESETS = {
  "3d": { yaw: 0.68, pitch: 0.26 },
  side: { yaw: 1.57, pitch: 0.14 },
  front: { yaw: 0.0, pitch: 0.16 },
};

const BODY_SEGMENTS = [
  ["pelvis", "waist", 0.105, 0.098, "torso"],
  ["waist", "chest", 0.102, 0.125, "torso"],
  ["chest", "neck", 0.058, 0.046, "limb"],
  ["lShoulder", "rShoulder", 0.056, 0.056, "torso"],
  ["lHip", "rHip", 0.068, 0.068, "torso"],
  ["lShoulder", "lElbow", 0.044, 0.036, "limb"],
  ["lElbow", "lWrist", 0.035, 0.028, "limb"],
  ["lWrist", "lHand", 0.028, 0.024, "hand"],
  ["rShoulder", "rElbow", 0.044, 0.036, "limb"],
  ["rElbow", "rWrist", 0.035, 0.028, "limb"],
  ["rWrist", "rHand", 0.028, 0.024, "hand"],
  ["lHip", "lKnee", 0.064, 0.05, "limb"],
  ["lKnee", "lAnkle", 0.048, 0.034, "limb"],
  ["rHip", "rKnee", 0.064, 0.05, "limb"],
  ["rKnee", "rAnkle", 0.048, 0.034, "limb"],
];

const EXTRA_GROUND_IDS = new Set([
  "cat_cow",
  "hamstring_stretch",
  "slow_breathing",
  "mountain_climber",
  "slow_knee_drive",
  "no_jump_burpee",
]);

function project3D(pt, w, h, cam, targetY = 0.62, camDist = 2.95, zoom = 1) {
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

  const effectiveDist = Math.max(0.75, camDist / zoom);
  const depth = Math.max(0.45, effectiveDist - rz);
  const fov = Math.min(w, h) * 1.26;
  const scale = fov / depth;

  return {
    x: w * 0.5 + rx * scale,
    y: h * 0.54 - ry * scale,
    z: rz,
    scale,
  };
}

function drawCapsule(ctx, p1, p2, r1, r2, style = "limb") {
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

  if (style === "torso") {
    grad.addColorStop(0, "#0f766e");
    grad.addColorStop(0.45, "#2dd4bf");
    grad.addColorStop(1, "#115e59");
  } else if (style === "hand") {
    grad.addColorStop(0, "#d97706");
    grad.addColorStop(0.45, "#fbbf24");
    grad.addColorStop(1, "#92400e");
  } else {
    grad.addColorStop(0, "#475569");
    grad.addColorStop(0.45, "#94a3b8");
    grad.addColorStop(1, "#334155");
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
    style === "torso"
      ? "rgba(153, 246, 228, 0.35)"
      : style === "hand"
      ? "rgba(254, 243, 199, 0.45)"
      : "rgba(226, 232, 240, 0.25)";
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

function drawSphere(ctx, p, r, colors, glow = null) {
  const grad = ctx.createRadialGradient(
    p.x - r * 0.3,
    p.y - r * 0.3,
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
    ctx.shadowBlur = 14;
  }
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

// Render 3D Translucent Wall with Architectural Grid & Seam Highlight
function drawWall3D(ctx, proj, wallInfo) {
  if (!wallInfo) return;

  let corners3D;
  let labelPos3D;

  if (wallInfo.wall === "front") {
    const z = wallInfo.z ?? 0.72;
    corners3D = [
      [-0.65, 0.0, z],
      [0.65, 0.0, z],
      [0.65, 1.95, z],
      [-0.65, 1.95, z],
    ];
    labelPos3D = [0, 1.82, z];
  } else if (wallInfo.wall === "back") {
    const z = wallInfo.z ?? -0.78;
    corners3D = [
      [-0.65, 0.0, z],
      [0.65, 0.0, z],
      [0.65, 2.05, z],
      [-0.65, 2.05, z],
    ];
    labelPos3D = [0, 1.9, z];
  } else {
    const x = wallInfo.x ?? 0.44;
    corners3D = [
      [x, 0.0, -0.82],
      [x, 0.0, 0.82],
      [x, 1.95, 0.82],
      [x, 1.95, -0.82],
    ];
    labelPos3D = [x, 1.82, 0];
  }

  const pts = corners3D.map((c) => proj(c));

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  pts.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.closePath();

  ctx.fillStyle = "rgba(56, 189, 248, 0.11)";
  ctx.fill();
  ctx.strokeStyle = "rgba(125, 211, 252, 0.45)";
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  ctx.lineTo(pts[1].x, pts[1].y);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = "rgba(125, 211, 252, 0.14)";
  ctx.lineWidth = 0.8;
  for (let frac = 0.25; frac < 1; frac += 0.25) {
    const leftPt = {
      x: pts[0].x + (pts[3].x - pts[0].x) * frac,
      y: pts[0].y + (pts[3].y - pts[0].y) * frac,
    };
    const rightPt = {
      x: pts[1].x + (pts[2].x - pts[1].x) * frac,
      y: pts[1].y + (pts[2].y - pts[1].y) * frac,
    };
    ctx.beginPath();
    ctx.moveTo(leftPt.x, leftPt.y);
    ctx.lineTo(rightPt.x, rightPt.y);
    ctx.stroke();
  }

  const lp = proj(labelPos3D);
  ctx.fillStyle = "rgba(186, 230, 253, 0.75)";
  ctx.font = "bold 9px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("WALL", lp.x, lp.y);
  ctx.restore();
}

// Render Articulated Fingers & Hand Formations (Diamond, Flat Splayed, Clap)
function drawArticulatedHands(ctx, pose, proj) {
  const mode = pose.handMode || "neutral";
  const lWrist = pose.lWrist;
  const rWrist = pose.rWrist;
  const lHand = pose.lHand || lWrist;
  const rHand = pose.rHand || rWrist;

  if (mode === "diamond") {
    const midX = (lHand[0] + rHand[0]) * 0.5;
    const midY = Math.min(lHand[1], rHand[1]);
    const frontZ = Math.max(lHand[2], rHand[2]) + 0.05;
    const backZ = Math.min(lWrist[2], rWrist[2]) - 0.02;

    const indexApex = proj([midX, midY, frontZ]);
    const thumbBase = proj([midX, midY, backZ]);
    const leftKnuckle = proj([lHand[0] - 0.035, midY, (frontZ + backZ) * 0.5]);
    const rightKnuckle = proj([rHand[0] + 0.035, midY, (frontZ + backZ) * 0.5]);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(indexApex.x, indexApex.y);
    ctx.lineTo(leftKnuckle.x, leftKnuckle.y);
    ctx.lineTo(thumbBase.x, thumbBase.y);
    ctx.lineTo(rightKnuckle.x, rightKnuckle.y);
    ctx.closePath();
    ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
    ctx.fill();
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2.2;
    ctx.shadowColor = "rgba(251, 191, 36, 0.85)";
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (mode === "clap") {
    const mid = proj([
      (lHand[0] + rHand[0]) * 0.5,
      (lHand[1] + rHand[1]) * 0.5,
      (lHand[2] + rHand[2]) * 0.5,
    ]);
    drawSphere(
      ctx,
      mid,
      Math.max(5, 0.048 * mid.scale),
      ["#fef3c7", "#fbbf24", "#b45309"],
      "rgba(251, 191, 36, 0.65)"
    );
    return;
  }

  if (mode === "flat") {
    [
      [lWrist, lHand],
      [rWrist, rHand],
    ].forEach(([w3, h3]) => {
      const dir = [h3[0] - w3[0], h3[1] - w3[1], h3[2] - w3[2]];
      const len = Math.hypot(dir[0], dir[1], dir[2]) || 0.08;
      const ux = dir[0] / len;
      const uy = dir[1] / len;
      const uz = dir[2] / len;

      const hp = proj(h3);
      ctx.save();
      ctx.strokeStyle = "#fcd34d";
      ctx.lineWidth = Math.max(1.4, 0.011 * hp.scale);
      ctx.lineCap = "round";

      [-0.032, -0.011, 0.011, 0.032].forEach((spread) => {
        const fingerTip = proj([
          h3[0] + ux * 0.048 + spread,
          h3[1] + uy * 0.048,
          h3[2] + uz * 0.048 + Math.abs(spread) * 0.3,
        ]);
        ctx.beginPath();
        ctx.moveTo(hp.x, hp.y);
        ctx.lineTo(fingerTip.x, fingerTip.y);
        ctx.stroke();
      });
      ctx.restore();
    });
  }
}

// ============================================================================
// DISTINCT POSES FOR WARM-UPS, COOL-DOWNS, CARDIO & DYNAMIC MOVES
// ============================================================================
function resolveDistinctPose(exerciseId, animType, tSec) {
  const id = (exerciseId || "").toLowerCase();
  const wave = 0.5 - 0.5 * Math.cos(tSec * 2.6);
  const alt = Math.sin(tSec * 2.8);
  const spin = tSec * 3.4;

  // 1. ARM CIRCLES (Standing upright, arms extended out in T rotating in 3D circles)
  if (id === "arm_circle") {
    const cy = Math.sin(spin) * 0.14;
    const cz = Math.cos(spin) * 0.14;
    return {
      handMode: "neutral",
      head: [0, 1.58, 0],
      neck: [0, 1.42, 0],
      chest: [0, 1.26, 0],
      waist: [0, 1.03, 0],
      pelvis: [0, 0.85, 0],
      lShoulder: [0.19, 1.34, 0],
      rShoulder: [-0.19, 1.34, 0],
      lElbow: [0.46, 1.34 + cy * 0.55, cz * 0.55],
      rElbow: [-0.46, 1.34 + cy * 0.55, cz * 0.55],
      lWrist: [0.72, 1.34 + cy, cz],
      rWrist: [-0.72, 1.34 + cy, cz],
      lHand: [0.82, 1.34 + cy * 1.15, cz * 1.15],
      rHand: [-0.82, 1.34 + cy * 1.15, cz * 1.15],
      lHip: [0.11, 0.83, 0],
      rHip: [-0.11, 0.83, 0],
      lKnee: [0.12, 0.45, 0.01],
      rKnee: [-0.12, 0.45, 0.01],
      lAnkle: [0.12, 0.06, 0],
      rAnkle: [-0.12, 0.06, 0],
    };
  }

  // 2. HIP CIRCLES (Standing, hands on waist, hips orbiting smoothly)
  if (id === "hip_circle") {
    const hx = Math.sin(spin * 0.85) * 0.11;
    const hz = Math.cos(spin * 0.85) * 0.10;
    return {
      handMode: "neutral",
      head: [-hx * 0.25, 1.58, -hz * 0.2],
      neck: [-hx * 0.15, 1.42, -hz * 0.15],
      chest: [hx * 0.25, 1.26, hz * 0.25],
      waist: [hx * 0.75, 1.03, hz * 0.75],
      pelvis: [hx, 0.85, hz],
      lShoulder: [0.19 + hx * 0.25, 1.34, hz * 0.25],
      rShoulder: [-0.19 + hx * 0.25, 1.34, hz * 0.25],
      lElbow: [0.28 + hx * 0.4, 1.10, -0.05 + hz * 0.4],
      rElbow: [-0.28 + hx * 0.4, 1.10, -0.05 + hz * 0.4],
      lWrist: [0.18 + hx * 0.85, 0.94, 0.04 + hz * 0.85],
      rWrist: [-0.18 + hx * 0.85, 0.94, 0.04 + hz * 0.85],
      lHand: [0.14 + hx * 0.9, 0.90, 0.10 + hz * 0.9],
      rHand: [-0.14 + hx * 0.9, 0.90, 0.10 + hz * 0.9],
      lHip: [0.11 + hx, 0.83, hz],
      rHip: [-0.11 + hx, 0.83, hz],
      lKnee: [0.13 + hx * 0.45, 0.45, 0.02 + hz * 0.45],
      rKnee: [-0.13 + hx * 0.45, 0.45, 0.02 + hz * 0.45],
      lAnkle: [0.14, 0.06, 0],
      rAnkle: [-0.14, 0.06, 0],
    };
  }

  // 3. CAT-COW (Quadruped spine arch & round)
  if (id === "cat_cow" || id === "marjaryasana_bitilasana") {
    const cow = {
      handMode: "flat",
      head: [0, 0.68, 0.46],
      neck: [0, 0.58, 0.34],
      chest: [0, 0.50, 0.18],
      waist: [0, 0.44, -0.06],
      pelvis: [0, 0.54, -0.28],
      lShoulder: [0.17, 0.52, 0.20],
      rShoulder: [-0.17, 0.52, 0.20],
      lElbow: [0.17, 0.28, 0.20],
      rElbow: [-0.17, 0.28, 0.20],
      lWrist: [0.17, 0.04, 0.20],
      rWrist: [-0.17, 0.04, 0.20],
      lHand: [0.17, 0.02, 0.29],
      rHand: [-0.17, 0.02, 0.29],
      lHip: [0.11, 0.52, -0.28],
      rHip: [-0.11, 0.52, -0.28],
      lKnee: [0.11, 0.06, -0.28],
      rKnee: [-0.11, 0.06, -0.28],
      lAnkle: [0.11, 0.06, -0.58],
      rAnkle: [-0.11, 0.06, -0.58],
    };
    const cat = {
      ...cow,
      head: [0, 0.46, 0.42],
      neck: [0, 0.54, 0.32],
      chest: [0, 0.60, 0.16],
      waist: [0, 0.66, -0.06],
      pelvis: [0, 0.50, -0.28],
    };
    return blendPoses(cow, cat, wave);
  }

  // 4. MARCH IN PLACE / HIGH KNEES / SPRINT IN PLACE
  if (
    id === "march_in_place" ||
    id === "high_knees" ||
    id === "sprint_in_place" ||
    id === "fast_feet"
  ) {
    const fastAlt = Math.sin(tSec * (id === "march_in_place" ? 3.2 : 5.2));
    const liftL = Math.max(0, fastAlt);
    const liftR = Math.max(0, -fastAlt);
    const kneeH = id === "fast_feet" ? 0.16 : 0.38;

    return {
      handMode: "neutral",
      head: [0, 1.58 + Math.abs(fastAlt) * 0.02, 0],
      neck: [0, 1.42, 0],
      chest: [0, 1.26, 0],
      waist: [0, 1.03, 0],
      pelvis: [0, 0.85, 0],
      lShoulder: [0.19, 1.34, 0],
      rShoulder: [-0.19, 1.34, 0],
      lElbow: [0.21, 1.08, -fastAlt * 0.14],
      rElbow: [-0.21, 1.08, fastAlt * 0.14],
      lWrist: [0.18, 1.18 + liftR * 0.14, 0.16 + liftR * 0.16],
      rWrist: [-0.18, 1.18 + liftL * 0.14, 0.16 + liftL * 0.16],
      lHand: [0.17, 1.24 + liftR * 0.14, 0.22 + liftR * 0.16],
      rHand: [-0.17, 1.24 + liftL * 0.14, 0.22 + liftL * 0.16],
      lHip: [0.11, 0.83, 0],
      rHip: [-0.11, 0.83, 0],
      lKnee: [0.12, 0.45 + liftL * kneeH, 0.02 + liftL * 0.32],
      rKnee: [-0.12, 0.45 + liftR * kneeH, 0.02 + liftR * 0.32],
      lAnkle: [0.12, 0.06 + liftL * (kneeH * 1.1), liftL * 0.24],
      rAnkle: [-0.12, 0.06 + liftR * (kneeH * 1.1), liftR * 0.24],
    };
  }

  // 5. JUMPING JACK & STEP JACK
  if (id === "jumping_jack" || id === "step_jack") {
    const hop = id === "jumping_jack" ? Math.sin(wave * Math.PI) * 0.09 : 0;
    const closed = {
      handMode: "neutral",
      head: [0, 1.58, 0],
      neck: [0, 1.42, 0],
      chest: [0, 1.26, 0],
      waist: [0, 1.03, 0],
      pelvis: [0, 0.85, 0],
      lShoulder: [0.19, 1.34, 0],
      rShoulder: [-0.19, 1.34, 0],
      lElbow: [0.22, 1.07, 0],
      rElbow: [-0.22, 1.07, 0],
      lWrist: [0.23, 0.81, 0],
      rWrist: [-0.23, 0.81, 0],
      lHand: [0.23, 0.71, 0],
      rHand: [-0.23, 0.71, 0],
      lHip: [0.11, 0.83, 0],
      rHip: [-0.11, 0.83, 0],
      lKnee: [0.09, 0.45, 0],
      rKnee: [-0.09, 0.45, 0],
      lAnkle: [0.08, 0.06, 0],
      rAnkle: [-0.08, 0.06, 0],
    };
    const open = {
      handMode: "clap",
      head: [0, 1.58 + hop, 0],
      neck: [0, 1.42 + hop, 0],
      chest: [0, 1.26 + hop, 0],
      waist: [0, 1.03 + hop, 0],
      pelvis: [0, 0.85 + hop, 0],
      lShoulder: [0.19, 1.34 + hop, 0],
      rShoulder: [-0.19, 1.34 + hop, 0],
      lElbow: [0.26, 1.56 + hop, 0],
      rElbow: [-0.26, 1.56 + hop, 0],
      lWrist: [0.10, 1.82 + hop, 0],
      rWrist: [-0.10, 1.82 + hop, 0],
      lHand: [0.03, 1.91 + hop, 0],
      rHand: [-0.03, 1.91 + hop, 0],
      lHip: [0.11, 0.83 + hop, 0],
      rHip: [-0.11, 0.83 + hop, 0],
      lKnee: [0.24, 0.45 + hop, 0],
      rKnee: [-0.24, 0.45 + hop, 0],
      lAnkle: [0.34, 0.06 + hop, 0],
      rAnkle: [-0.34, 0.06 + hop, 0],
    };
    return blendPoses(closed, open, wave);
  }

  // 6. SHADOW BOXING (Guarded stance throwing alternating jab-cross punches)
  if (id === "shadow_boxing") {
    const punchL = Math.max(0, alt);
    const punchR = Math.max(0, -alt);
    return {
      handMode: "clap",
      head: [0, 1.54, 0.04],
      neck: [0, 1.38, 0.03],
      chest: [0, 1.22, 0.02],
      waist: [0, 1.00, 0],
      pelvis: [0, 0.82, 0],
      lShoulder: [0.19, 1.30, 0.04 + punchL * 0.06],
      rShoulder: [-0.19, 1.30, -0.02 + punchR * 0.08],
      lElbow: [0.16 - punchL * 0.04, 1.14 + punchL * 0.16, 0.16 + punchL * 0.24],
      rElbow: [-0.16 + punchR * 0.04, 1.14 + punchR * 0.16, 0.14 + punchR * 0.26],
      lWrist: [0.11 - punchL * 0.05, 1.36 - punchL * 0.04, 0.24 + punchL * 0.46],
      rWrist: [-0.11 + punchR * 0.05, 1.36 - punchR * 0.04, 0.20 + punchR * 0.50],
      lHand: [0.10 - punchL * 0.05, 1.38 - punchL * 0.04, 0.30 + punchL * 0.52],
      rHand: [-0.10 + punchR * 0.05, 1.38 - punchR * 0.04, 0.26 + punchR * 0.56],
      lHip: [0.11, 0.80, 0.04],
      rHip: [-0.11, 0.80, -0.04],
      lKnee: [0.13, 0.44, 0.14],
      rKnee: [-0.13, 0.44, -0.14],
      lAnkle: [0.13, 0.06, 0.18],
      rAnkle: [-0.13, 0.06, -0.22],
    };
  }

  // 7. MOUNTAIN CLIMBER & SLOW KNEE DRIVE (High plank driving knees alternately)
  if (id === "mountain_climber" || id === "slow_knee_drive") {
    const speedMult = id === "mountain_climber" ? 4.4 : 2.4;
    const drive = Math.sin(tSec * speedMult);
    const driveL = Math.max(0, drive);
    const driveR = Math.max(0, -drive);
    return {
      handMode: "flat",
      head: [0, 0.56, 0.64],
      neck: [0, 0.49, 0.50],
      chest: [0, 0.45, 0.34],
      waist: [0, 0.36, 0.02],
      pelvis: [0, 0.28, -0.26],
      lShoulder: [0.18, 0.45, 0.36],
      rShoulder: [-0.18, 0.45, 0.36],
      lElbow: [0.19, 0.25, 0.36],
      rElbow: [-0.19, 0.25, 0.36],
      lWrist: [0.19, 0.04, 0.36],
      rWrist: [-0.19, 0.04, 0.36],
      lHand: [0.19, 0.02, 0.45],
      rHand: [-0.19, 0.02, 0.45],
      lHip: [0.10, 0.27, -0.28],
      rHip: [-0.10, 0.27, -0.28],
      lKnee: [0.10, 0.16 + driveL * 0.10, -0.56 + driveL * 0.68],
      rKnee: [-0.10, 0.16 + driveR * 0.10, -0.56 + driveR * 0.68],
      lAnkle: [0.10, 0.06 + driveL * 0.06, -0.84 + driveL * 0.58],
      rAnkle: [-0.10, 0.06 + driveR * 0.06, -0.84 + driveR * 0.58],
    };
  }

  // 8. BURPEE & NO-JUMP BURPEE (Plank -> Reach Stand)
  if (id === "burpee" || id === "no_jump_burpee") {
    const plankPose = {
      handMode: "flat",
      head: [0, 0.54, 0.64],
      neck: [0, 0.48, 0.50],
      chest: [0, 0.44, 0.34],
      waist: [0, 0.34, 0.02],
      pelvis: [0, 0.25, -0.26],
      lShoulder: [0.18, 0.44, 0.36],
      rShoulder: [-0.18, 0.44, 0.36],
      lElbow: [0.19, 0.25, 0.36],
      rElbow: [-0.19, 0.25, 0.36],
      lWrist: [0.19, 0.04, 0.36],
      rWrist: [-0.19, 0.04, 0.36],
      lHand: [0.19, 0.02, 0.45],
      rHand: [-0.19, 0.02, 0.45],
      lHip: [0.10, 0.24, -0.28],
      rHip: [-0.10, 0.24, -0.28],
      lKnee: [0.10, 0.15, -0.56],
      rKnee: [-0.10, 0.15, -0.56],
      lAnkle: [0.10, 0.06, -0.84],
      rAnkle: [-0.10, 0.06, -0.84],
    };
    const reachUp = {
      handMode: "neutral",
      head: [0, 1.72, 0.14],
      neck: [0, 1.56, 0.14],
      chest: [0, 1.40, 0.14],
      waist: [0, 1.17, 0.14],
      pelvis: [0, 0.99, 0.14],
      lShoulder: [0.19, 1.48, 0.14],
      rShoulder: [-0.19, 1.48, 0.14],
      lElbow: [0.16, 1.74, 0.14],
      rElbow: [-0.16, 1.74, 0.14],
      lWrist: [0.12, 1.98, 0.14],
      rWrist: [-0.12, 1.98, 0.14],
      lHand: [0.11, 2.08, 0.14],
      rHand: [-0.11, 2.08, 0.14],
      lHip: [0.11, 0.97, 0.14],
      rHip: [-0.11, 0.97, 0.14],
      lKnee: [0.12, 0.59, 0.14],
      rKnee: [-0.12, 0.59, 0.14],
      lAnkle: [0.12, 0.20, 0.14],
      rAnkle: [-0.12, 0.20, 0.14],
    };
    return blendPoses(plankPose, reachUp, wave);
  }

  // 9. COOL-DOWN: HAMSTRING STRETCH (Seated forward reach toward straight leg)
  if (id === "hamstring_stretch" || id === "janu_sirsasana") {
    const fold = wave * 0.26;
    return {
      handMode: "neutral",
      head: [0, 0.78 - fold * 0.9, -0.10 + fold],
      neck: [0, 0.64 - fold * 0.8, -0.14 + fold * 0.9],
      chest: [0, 0.52 - fold * 0.6, -0.16 + fold * 0.8],
      waist: [0, 0.30 - fold * 0.3, -0.20 + fold * 0.5],
      pelvis: [0, 0.12, -0.24],
      lShoulder: [0.18, 0.56 - fold * 0.6, -0.14 + fold * 0.8],
      rShoulder: [-0.18, 0.56 - fold * 0.6, -0.14 + fold * 0.8],
      lElbow: [0.15, 0.38 - fold * 0.5, 0.08 + fold * 0.9],
      rElbow: [-0.15, 0.38 - fold * 0.5, 0.08 + fold * 0.9],
      lWrist: [0.12, 0.24 - fold * 0.4, 0.30 + fold * 0.9],
      rWrist: [-0.12, 0.24 - fold * 0.4, 0.30 + fold * 0.9],
      lHand: [0.11, 0.20 - fold * 0.35, 0.38 + fold * 0.9],
      rHand: [-0.11, 0.20 - fold * 0.35, 0.38 + fold * 0.9],
      lHip: [0.11, 0.11, -0.22],
      rHip: [-0.11, 0.11, -0.22],
      lKnee: [0.11, 0.09, 0.18],
      lAnkle: [0.11, 0.08, 0.56],
      rKnee: [-0.30, 0.08, -0.04],
      rAnkle: [-0.04, 0.07, 0.04],
    };
  }

  // 10. COOL-DOWN: WALL-SUPPORTED QUAD STRETCH (Left hand on front wall, right heel held behind)
  if (id === "quad_stretch") {
    return {
      handMode: "flat",
      head: [0, 1.58, 0],
      neck: [0, 1.42, 0],
      chest: [0, 1.26, 0],
      waist: [0, 1.03, 0],
      pelvis: [0, 0.85, 0],
      lShoulder: [0.19, 1.34, 0],
      rShoulder: [-0.19, 1.34, 0],
      lElbow: [0.19, 1.28, 0.22],
      lWrist: [0.19, 1.28, 0.42],
      lHand: [0.19, 1.37, 0.43],
      rElbow: [-0.21, 1.06, -0.10],
      rWrist: [-0.14, 0.84, -0.22],
      rHand: [-0.12, 0.80, -0.26],
      lHip: [0.11, 0.83, 0],
      rHip: [-0.11, 0.83, 0],
      lKnee: [0.11, 0.45, 0.01],
      lAnkle: [0.11, 0.06, 0],
      rKnee: [-0.11, 0.46, -0.02],
      rAnkle: [-0.11, 0.78, -0.26],
    };
  }

  // 11. COOL-DOWN: WALL CHEST STRETCH (Forearm on side wall x=0.44, chest rotated away)
  if (id === "chest_stretch") {
    return {
      handMode: "flat",
      head: [-0.04, 1.58, 0.02],
      neck: [-0.03, 1.42, 0.01],
      chest: [-0.02, 1.26, 0],
      waist: [0, 1.03, 0],
      pelvis: [0, 0.85, 0],
      lShoulder: [0.18, 1.34, -0.06],
      rShoulder: [-0.20, 1.34, 0.06],
      lElbow: [0.42, 1.32, -0.14],
      lWrist: [0.43, 1.54, -0.14],
      lHand: [0.43, 1.63, -0.14],
      rElbow: [-0.24, 1.06, 0.06],
      rWrist: [-0.24, 0.82, 0.06],
      rHand: [-0.24, 0.72, 0.06],
      lHip: [0.11, 0.83, 0],
      rHip: [-0.11, 0.83, 0],
      lKnee: [0.12, 0.45, 0.06],
      rKnee: [-0.12, 0.45, -0.06],
      lAnkle: [0.12, 0.06, 0.08],
      rAnkle: [-0.12, 0.06, -0.08],
    };
  }

  // 12. COOL-DOWN: WALL CALF STRETCH (Hands on front wall z=0.56, split lunge stretch)
  if (id === "calf_stretch") {
    return {
      handMode: "flat",
      head: [0, 1.52, 0.14],
      neck: [0, 1.36, 0.12],
      chest: [0, 1.20, 0.10],
      waist: [0, 0.98, 0.02],
      pelvis: [0, 0.80, -0.04],
      lShoulder: [0.19, 1.28, 0.12],
      rShoulder: [-0.19, 1.28, 0.12],
      lElbow: [0.20, 1.24, 0.34],
      rElbow: [-0.20, 1.24, 0.34],
      lWrist: [0.19, 1.26, 0.54],
      rWrist: [-0.19, 1.26, 0.54],
      lHand: [0.19, 1.35, 0.55],
      rHand: [-0.19, 1.35, 0.55],
      lHip: [0.11, 0.78, -0.02],
      rHip: [-0.11, 0.78, -0.06],
      lKnee: [0.11, 0.44, 0.24],
      lAnkle: [0.11, 0.06, 0.26],
      rKnee: [-0.11, 0.42, -0.26],
      rAnkle: [-0.11, 0.06, -0.46],
    };
  }

  // Delegate all other exercises to exact biomechanical library
  return getExactExercisePose(exerciseId, animType, tSec);
}

export default function Exercise3DViewer({
  exerciseId,
  animType,
  muscle,
  exercise,
  height = 300,
}) {
  const resolvedId =
    exerciseId || exercise?.id || exercise?.exercise_id || "";
  const resolvedAnimType = animType || exercise?.animType || "squat";
  const resolvedMuscle = muscle || exercise?.muscle || "Full Body";

  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [activeView, setActiveView] = useState("3d");
  const [zoom, setZoom] = useState(1);

  const canvasRef = useRef(null);
  const camRef = useRef({ ...CAMERA_PRESETS["3d"] });
  const dragRef = useRef(null);
  const pinchRef = useRef(null);
  const pausedRef = useRef(paused);
  const speedRef = useRef(speed);
  const zoomRef = useRef(zoom);
  const animTimeRef = useRef(0);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    animTimeRef.current = 0;
  }, [resolvedId, resolvedAnimType]);

  // Mouse-wheel & two-finger touch pinch-to-zoom over 3D canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      setZoom(
        (z) =>
          Math.round(Math.max(0.65, Math.min(1.9, z + delta)) * 100) / 100
      );
    };

    const onTouchStart = (e) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchRef.current = {
          dist: Math.hypot(dx, dy) || 1,
          startZoom: zoomRef.current,
        };
      }
    };

    const onTouchMove = (e) => {
      if (e.touches.length === 2 && pinchRef.current) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy) || 1;
        const ratio = dist / pinchRef.current.dist;
        const next = Math.max(
          0.65,
          Math.min(1.9, pinchRef.current.startZoom * ratio)
        );
        setZoom(Math.round(next * 100) / 100);
      }
    };

    const onTouchEnd = () => {
      pinchRef.current = null;
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas.addEventListener("touchend", onTouchEnd);

    return () => {
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let rafId = 0;
    let lastTs = performance.now();

    const render = (now) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      if (!pausedRef.current) {
        animTimeRef.current += dt * speedRef.current;
      }

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(220, Math.round(rect.width));
      const h = Math.max(180, Math.round(rect.height));

      if (
        canvas.width !== Math.round(w * dpr) ||
        canvas.height !== Math.round(h * dpr)
      ) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Deep Studio Gradient Backdrop
      const bg = ctx.createRadialGradient(
        w * 0.5,
        h * 0.45,
        20,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.78
      );
      bg.addColorStop(0, "#132238");
      bg.addColorStop(0.6, "#091322");
      bg.addColorStop(1, "#050a14");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cam = camRef.current;
      const currentZoom = zoomRef.current;
      const cleanId = (resolvedId || "").toLowerCase();
      const { wallInfo, isGround } = getSceneMetadata(
        cleanId,
        resolvedAnimType
      );
      const effectiveGround = isGround || EXTRA_GROUND_IDS.has(cleanId);

      const targetY = effectiveGround ? 0.34 : 0.82;
      const camDist = effectiveGround ? 2.62 : 3.05;
      const proj = (pt) =>
        project3D(pt, w, h, cam, targetY, camDist, currentZoom);

      // Perspective Yoga Mat & Grid
      const matCorners = [
        proj([-0.55, 0.002, -0.95]),
        proj([0.55, 0.002, -0.95]),
        proj([0.55, 0.002, 0.95]),
        proj([-0.55, 0.002, 0.95]),
      ];
      ctx.beginPath();
      ctx.moveTo(matCorners[0].x, matCorners[0].y);
      matCorners.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.fillStyle = "rgba(16, 185, 129, 0.10)";
      ctx.fill();
      ctx.strokeStyle = "rgba(45, 212, 191, 0.42)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 0.8;
      for (let gz = -0.6; gz <= 0.61; gz += 0.3) {
        const a = proj([-0.55, 0.003, gz]);
        const b = proj([0.55, 0.003, gz]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let gx = -0.275; gx <= 0.28; gx += 0.275) {
        const a = proj([gx, 0.003, -0.95]);
        const b = proj([gx, 0.003, 0.95]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      const pose = resolveDistinctPose(
        cleanId,
        resolvedAnimType,
        animTimeRef.current
      );
      const projected = {};
      for (const k of Object.keys(pose)) {
        if (Array.isArray(pose[k])) {
          projected[k] = proj(pose[k]);
        }
      }

      // Floor Contact Shadow
      ctx.save();
      ctx.strokeStyle = "rgba(2, 6, 23, 0.55)";
      ctx.lineCap = "round";
      BODY_SEGMENTS.forEach(([aKey, bKey, rA]) => {
        const a = pose[aKey];
        const b = pose[bKey];
        if (!a || !b) return;
        const s1 = proj([a[0], 0.006, a[2]]);
        const s2 = proj([b[0], 0.006, b[2]]);
        ctx.lineWidth = Math.max(3, rA * s1.scale * 1.3);
        ctx.beginPath();
        ctx.moveTo(s1.x, s1.y);
        ctx.lineTo(s2.x, s2.y);
        ctx.stroke();
      });
      ctx.restore();

      // Depth-Sorted 3D Primitives (including 3D Wall)
      const drawList = [];

      if (wallInfo) {
        const wallCenter =
          wallInfo.wall === "side"
            ? [wallInfo.x ?? 0.44, 0.95, 0]
            : [0, 0.95, wallInfo.z ?? 0.72];
        drawList.push({
          kind: "wall",
          z: proj(wallCenter).z,
        });
      }

      BODY_SEGMENTS.forEach(([aKey, bKey, r1, r2, style]) => {
        const p1 = projected[aKey];
        const p2 = projected[bKey];
        if (!p1 || !p2) return;
        drawList.push({
          kind: "capsule",
          z: (p1.z + p2.z) * 0.5,
          p1,
          p2,
          r1: Math.max(2.5, r1 * p1.scale),
          r2: Math.max(2, r2 * p2.scale),
          style,
        });
      });

      const headP = projected.head;
      if (headP) {
        drawList.push({
          kind: "head",
          z: headP.z + 0.04,
          p: headP,
          r: Math.max(8, 0.11 * headP.scale),
        });
      }

      [
        "lShoulder",
        "rShoulder",
        "lElbow",
        "rElbow",
        "lWrist",
        "rWrist",
        "lKnee",
        "rKnee",
        "lAnkle",
        "rAnkle",
      ].forEach((jKey) => {
        const jp = projected[jKey];
        if (!jp) return;
        drawList.push({
          kind: "joint",
          z: jp.z + 0.01,
          p: jp,
          r: Math.max(2.6, 0.04 * jp.scale),
        });
      });

      drawList.sort((a, b) => a.z - b.z);

      drawList.forEach((item) => {
        if (item.kind === "wall") {
          drawWall3D(ctx, proj, wallInfo);
        } else if (item.kind === "capsule") {
          drawCapsule(ctx, item.p1, item.p2, item.r1, item.r2, item.style);
        } else if (item.kind === "head") {
          drawSphere(
            ctx,
            item.p,
            item.r,
            ["#fef3c7", "#f59e0b", "#92400e"],
            "rgba(251, 191, 36, 0.35)"
          );
        } else {
          drawSphere(ctx, item.p, item.r, ["#e2e8f0", "#64748b", "#1e293b"]);
        }
      });

      // Render Articulated Hand & Finger Formations on top
      drawArticulatedHands(ctx, pose, proj);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [resolvedId, resolvedAnimType]);

  const handlePointerDown = (e) => {
    if (pinchRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      yaw: camRef.current.yaw,
      pitch: camRef.current.pitch,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current || pinchRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setActiveView("custom");
    camRef.current = {
      yaw: dragRef.current.yaw - dx * 0.014,
      pitch: Math.max(
        -0.15,
        Math.min(0.95, dragRef.current.pitch + dy * 0.01)
      ),
    };
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleSelectCameraPreset = (presetKey) => {
    setActiveView(presetKey);
    camRef.current = { ...CAMERA_PRESETS[presetKey] };
  };

  const handleZoomIn = () => {
    setZoom((z) => Math.round(Math.min(1.9, z + 0.18) * 100) / 100);
  };

  const handleZoomOut = () => {
    setZoom((z) => Math.round(Math.max(0.65, z - 0.18) * 100) / 100);
  };

  const handleCycleSpeed = () => {
    setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 0.5 : 1));
  };

  const handleResetViewer = () => {
    setActiveView("3d");
    camRef.current = { ...CAMERA_PRESETS["3d"] };
    animTimeRef.current = 0;
    setPaused(false);
    setSpeed(1);
    setZoom(1);
  };

  return (
    <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-[#050a14] select-none shadow-xl">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ height: `${height}px` }}
        className="w-full block cursor-grab active:cursor-grabbing touch-none"
      />

      {/* Top Left Badge */}
      <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-full px-3 py-1 pointer-events-none">
        <Move3D className="w-3.5 h-3.5 text-emerald-400" />
        <span className="text-[11px] font-bold text-slate-200">
          Drag to Rotate • Zoom
        </span>
      </div>

      {/* Top Right Muscle Badge */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-slate-950/75 backdrop-blur-md border border-emerald-400/30 rounded-full px-3 py-1 pointer-events-none">
        <span className="w-2 h-2 rounded-full bg-emerald-400" />
        <span className="text-[11px] font-bold text-emerald-300">
          {resolvedMuscle}
        </span>
      </div>

      {/* Bottom Left Camera View Pills + Zoom In / Out */}
      <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-1 bg-slate-950/80 backdrop-blur-md border border-white/10 rounded-xl p-1">
          {[
            { id: "3d", label: "3D" },
            { id: "side", label: "Side" },
            { id: "front", label: "Front" },
          ].map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => handleSelectCameraPreset(v.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                activeView === v.id
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        {/* Zoom In / Zoom Out Controls */}
        <div className="flex items-center gap-0.5 bg-slate-950/80 backdrop-blur-md border border-white/10 rounded-xl p-1">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 0.65}
            title="Zoom Out"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-35 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-bold text-slate-300 px-1 min-w-[34px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 1.9}
            title="Zoom In"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-35 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Right Playback Controls (Pause / Speed / Reset) */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-slate-950/80 backdrop-blur-md border border-white/10 rounded-xl p-1">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-200 hover:text-white flex items-center gap-1 cursor-pointer"
        >
          {paused ? (
            <>
              <Play className="w-3 h-3 fill-current text-emerald-400" /> Play
            </>
          ) : (
            <>
              <Pause className="w-3 h-3" /> Pause
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleCycleSpeed}
          title="Change animation speed"
          className="px-2 py-1 rounded-lg text-[11px] font-extrabold text-amber-300 hover:bg-white/10 cursor-pointer"
        >
          {speed}x
        </button>

        <button
          type="button"
          onClick={handleResetViewer}
          title="Reset camera, zoom, and animation"
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}