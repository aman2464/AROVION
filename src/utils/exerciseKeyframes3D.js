// Precision 3D Biomechanical Poses, Hand Formations & Wall Metadata by Exact Exercise ID

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpVec(v1, v2, t) {
  return [
    lerp(v1[0], v2[0], t),
    lerp(v1[1], v2[1], t),
    lerp(v1[2], v2[2], t),
  ];
}

export function blendPoses(poseA, poseB, t) {
  const out = {};
  for (const key of Object.keys(poseA)) {
    if (Array.isArray(poseA[key]) && Array.isArray(poseB[key])) {
      out[key] = lerpVec(poseA[key], poseB[key], t);
    } else {
      out[key] = poseA[key];
    }
  }
  return out;
}

// Exercises that require a 3D Wall rendered in the scene
const WALL_CONFIG = {
  wall_pushup: { wall: "front", z: 0.72 },
  wall_isometric_side_raise: { wall: "side", x: 0.42 },
  wall_walk: { wall: "back", z: -0.78 },
  wall_handstand_hold: { wall: "back", z: -0.78 },
  wall_handstand_negative: { wall: "back", z: -0.78 },
  wall_feet_decline_pushup: { wall: "back", z: -0.82 },
  wall_angel: { wall: "back", z: -0.22 },
  wall_sit: { wall: "back", z: -0.34 },
  calf_raise: { wall: "front", z: 0.44 },
  single_leg_calf_raise: { wall: "front", z: 0.44 },
  single_leg_rdl: { wall: "side", x: 0.48 },
  assisted_pistol: { wall: "side", x: 0.44 },
  single_leg_stand: { wall: "side", x: 0.44 },
  quad_stretch: { wall: "front", z: 0.44 },
  chest_stretch: { wall: "side", x: 0.44 },
  calf_stretch: { wall: "front", z: 0.56 },
  vrikshasana: { wall: "side", x: 0.46 },
  garudasana: { wall: "side", x: 0.46 },
  natarajasana: { wall: "front", z: 0.52 },
  viparita_karani: { wall: "back", z: -0.45 },
};

const GROUND_IDS = new Set([
  "knee_pushup",
  "pushup",
  "wide_pushup",
  "close_pushup",
  "diamond_pushup",
  "wall_feet_decline_pushup",
  "pseudo_planche_pushup",
  "archer_pushup",
  "clap_pushup",
  "pike_pushup",
  "wall_walk",
  "bird_dog",
  "superman_hold",
  "superman_pull",
  "reverse_snow_angel",
  "prone_swimmer",
  "prone_ytw",
  "glute_bridge",
  "single_leg_glute_bridge",
  "dead_bug",
  "knee_plank",
  "plank",
  "side_plank",
  "bicycle_crunch",
  "russian_twist",
  "leg_raise",
  "plank_shoulder_tap",
  "plank_to_pushup",
  "hollow_hold",
  "v_up",
  "mountain_climber",
  "slow_knee_drive",
  "no_jump_burpee",
  "cat_cow",
  "side_lying_leg_raise",
  "hamstring_stretch",
  "slow_breathing",
  "balasana",
  "baddha_konasana",
  "supta_baddha_konasana",
  "phalakasana",
  "bhujangasana",
  "shalabhasana",
  "navasana",
  "marjaryasana_bitilasana",
  "ardha_matsyendrasana",
  "setu_bandhasana",
  "apanasana",
  "paschimottanasana",
  "janu_sirsasana",
  "upavistha_konasana",
  "adho_mukha_svanasana",
  "viparita_karani",
  "sukhasana",
  "anulom_vilom",
  "bhramari",
  "kapalbhati",
  "shavasana",
  "meditation",
]);

export function getSceneMetadata(exerciseId = "", animType = "squat") {
  const id = (exerciseId || "").toLowerCase();
  const wallInfo = WALL_CONFIG[id] || null;
  const isGround =
    GROUND_IDS.has(id) ||
    ["pushup", "plank", "row", "bridge", "crunch", "yoga_seat"].includes(
      (animType || "").toLowerCase()
    );

  return {
    wallInfo,
    isGround,
  };
}

// Base neutral standing skeleton with articulated hand tips (lHand, rHand)
function makeStanding(opts = {}) {
  const armUp = opts.armUp || 0;
  const armOut = opts.armOut || 0;
  const stanceX = opts.stanceX || 0.12;

  return {
    handMode: opts.handMode || "neutral",
    head: [0, 1.58, 0],
    neck: [0, 1.42, 0],
    chest: [0, 1.26, 0],
    waist: [0, 1.03, 0],
    pelvis: [0, 0.85, 0],
    lShoulder: [0.19, 1.34, 0],
    rShoulder: [-0.19, 1.34, 0],
    lElbow: [
      0.23 + armOut * 0.24 - armUp * 0.04,
      1.07 + armOut * 0.25 + armUp * 0.45,
      armUp * 0.04,
    ],
    rElbow: [
      -0.23 - armOut * 0.24 + armUp * 0.04,
      1.07 + armOut * 0.25 + armUp * 0.45,
      armUp * 0.04,
    ],
    lWrist: [
      0.24 + armOut * 0.48 - armUp * 0.12,
      0.81 + armOut * 0.51 + armUp * 0.96,
      armUp * 0.06,
    ],
    rWrist: [
      -0.24 - armOut * 0.48 + armUp * 0.12,
      0.81 + armOut * 0.51 + armUp * 0.96,
      armUp * 0.06,
    ],
    lHand: [
      0.24 + armOut * 0.58 - armUp * 0.12,
      0.71 + armOut * 0.61 + armUp * 1.07,
      armUp * 0.06,
    ],
    rHand: [
      -0.24 - armOut * 0.58 + armUp * 0.12,
      0.71 + armOut * 0.61 + armUp * 1.07,
      armUp * 0.06,
    ],
    lHip: [0.11, 0.83, 0],
    rHip: [-0.11, 0.83, 0],
    lKnee: [stanceX, 0.45, 0.01],
    rKnee: [-stanceX, 0.45, 0.01],
    lAnkle: [stanceX, 0.06, 0],
    rAnkle: [-stanceX, 0.06, 0],
  };
}

// Build push-up variant with exact hand spacing, diamond hands, knee or wall-feet support
function makePushupVariant(wave, config = {}) {
  const handX = config.handX ?? 0.22; // 0.045 for diamond, 0.14 for close, 0.36 for wide
  const handZ = config.handZ ?? 0.38;
  const handMode = config.handMode || "flat";
  const kneeDown = Boolean(config.kneeDown);
  const feetOnWall = Boolean(config.feetOnWall);
  const leanForward = config.leanForward || 0;

  const topChestY = feetOnWall ? 0.42 : 0.46;
  const topPelvisY = feetOnWall ? 0.66 : kneeDown ? 0.30 : 0.26;
  const topAnkleY = feetOnWall ? 0.88 : kneeDown ? 0.34 : 0.06;
  const topAnkleZ = feetOnWall ? -0.80 : kneeDown ? -0.58 : -0.84;

  const top = {
    handMode,
    head: [0, topChestY + 0.12, handZ + 0.26 + leanForward],
    neck: [0, topChestY + 0.05, handZ + 0.12 + leanForward],
    chest: [0, topChestY, handZ - 0.02 + leanForward],
    waist: [0, (topChestY + topPelvisY) * 0.5, -0.02 + leanForward * 0.5],
    pelvis: [0, topPelvisY, -0.28],
    lShoulder: [0.18, topChestY, handZ + leanForward],
    rShoulder: [-0.18, topChestY, handZ + leanForward],
    lElbow: [handX + 0.02, topChestY * 0.56, handZ - 0.03],
    rElbow: [-handX - 0.02, topChestY * 0.56, handZ - 0.03],
    lWrist: [handX, 0.04, handZ],
    rWrist: [-handX, 0.04, handZ],
    lHand: [handX * 0.65, 0.02, handZ + 0.09],
    rHand: [-handX * 0.65, 0.02, handZ + 0.09],
    lHip: [0.10, topPelvisY - 0.01, -0.30],
    rHip: [-0.10, topPelvisY - 0.01, -0.30],
    lKnee: [0.10, kneeDown ? 0.06 : (topPelvisY + topAnkleY) * 0.48, -0.54],
    rKnee: [-0.10, kneeDown ? 0.06 : (topPelvisY + topAnkleY) * 0.48, -0.54],
    lAnkle: [0.10, topAnkleY, topAnkleZ],
    rAnkle: [-0.10, topAnkleY, topAnkleZ],
  };

  const botChestY = 0.18;
  const botPelvisY = feetOnWall ? 0.58 : kneeDown ? 0.15 : 0.14;
  const elbowFlareX =
    handMode === "diamond" ? 0.26 : handX <= 0.16 ? handX + 0.05 : handX + 0.12;
  const elbowBackZ = handX <= 0.16 ? handZ - 0.18 : handZ - 0.10;

  const bottom = {
    ...top,
    head: [0, botChestY + 0.08, handZ + 0.28 + leanForward],
    neck: [0, botChestY + 0.03, handZ + 0.14 + leanForward],
    chest: [0, botChestY, handZ + leanForward],
    waist: [0, (botChestY + botPelvisY) * 0.5, 0.0],
    pelvis: [0, botPelvisY, -0.28],
    lShoulder: [0.18, botChestY + 0.01, handZ + 0.02 + leanForward],
    rShoulder: [-0.18, botChestY + 0.01, handZ + 0.02 + leanForward],
    lElbow: [elbowFlareX, botChestY + 0.04, elbowBackZ],
    rElbow: [-elbowFlareX, botChestY + 0.04, elbowBackZ],
    lHip: [0.10, botPelvisY - 0.01, -0.30],
    rHip: [-0.10, botPelvisY - 0.01, -0.30],
  };

  return blendPoses(top, bottom, wave);
}

export function getExactExercisePose(exerciseId = "", animType = "squat", tSec = 0) {
  const id = (exerciseId || "").toLowerCase();
  const wave = 0.5 - 0.5 * Math.cos(tSec * 2.5); // 0 -> 1 -> 0
  const alt = Math.sin(tSec * 2.5); // -1 -> +1

  // =========================================================================
  // 1. PUSH-UP VARIANTS (DISTINCT HAND POSITIONS, WALLS, ARCHER, CLAP)
  // =========================================================================
  if (id === "wall_pushup") {
    const start = {
      handMode: "flat",
      head: [0, 1.56, 0.12],
      neck: [0, 1.40, 0.10],
      chest: [0, 1.24, 0.08],
      waist: [0, 1.02, 0.02],
      pelvis: [0, 0.84, -0.02],
      lShoulder: [0.19, 1.32, 0.10],
      rShoulder: [-0.19, 1.32, 0.10],
      lElbow: [0.22, 1.26, 0.40],
      rElbow: [-0.22, 1.26, 0.40],
      lWrist: [0.21, 1.26, 0.68],
      rWrist: [-0.21, 1.26, 0.68],
      lHand: [0.21, 1.36, 0.69],
      rHand: [-0.21, 1.36, 0.69],
      lHip: [0.11, 0.82, -0.02],
      rHip: [-0.11, 0.82, -0.02],
      lKnee: [0.11, 0.44, -0.06],
      rKnee: [-0.11, 0.44, -0.06],
      lAnkle: [0.11, 0.06, -0.10],
      rAnkle: [-0.11, 0.06, -0.10],
    };
    const leanIn = {
      ...start,
      head: [0, 1.48, 0.44],
      neck: [0, 1.33, 0.38],
      chest: [0, 1.18, 0.34],
      waist: [0, 0.98, 0.20],
      pelvis: [0, 0.81, 0.10],
      lShoulder: [0.19, 1.25, 0.36],
      rShoulder: [-0.19, 1.25, 0.36],
      lElbow: [0.30, 1.16, 0.46],
      rElbow: [-0.30, 1.16, 0.46],
    };
    return blendPoses(start, leanIn, wave);
  }

  if (id === "knee_pushup") {
    return makePushupVariant(wave, { handX: 0.22, kneeDown: true });
  }
  if (id === "pushup") {
    return makePushupVariant(wave, { handX: 0.22 });
  }
  if (id === "wide_pushup") {
    // Noticeably wide hands outside shoulder width
    return makePushupVariant(wave, { handX: 0.40, handZ: 0.36 });
  }
  if (id === "close_pushup") {
    // Narrow hands tucked directly beneath shoulders
    return makePushupVariant(wave, { handX: 0.12, handZ: 0.38 });
  }
  if (id === "diamond_pushup") {
    // Thumbs & index fingers touching in a diamond directly under sternum
    return makePushupVariant(wave, {
      handX: 0.042,
      handZ: 0.36,
      handMode: "diamond",
    });
  }
  if (id === "wall_feet_decline_pushup") {
    // Feet propped up on the 3D back wall
    return makePushupVariant(wave, { handX: 0.22, handZ: 0.42, feetOnWall: true });
  }
  if (id === "pseudo_planche_pushup") {
    // Shoulders shifted strongly forward past wrists
    return makePushupVariant(wave, { handX: 0.22, handZ: 0.22, leanForward: 0.18 });
  }
  if (id === "archer_pushup") {
    // Lateral shift: one arm bends deep while opposite arm extends straight out
    const base = makePushupVariant(0, { handX: 0.44, handZ: 0.36 });
    const shiftRight = {
      ...base,
      head: [0.24, 0.30, 0.64],
      neck: [0.24, 0.24, 0.50],
      chest: [0.24, 0.21, 0.36],
      waist: [0.14, 0.19, 0.02],
      pelvis: [0.06, 0.17, -0.28],
      lShoulder: [0.40, 0.21, 0.38],
      rShoulder: [0.06, 0.23, 0.38],
      lElbow: [0.52, 0.22, 0.26],
      rElbow: [-0.20, 0.14, 0.37], // straight extended arm
    };
    const shiftLeft = {
      ...base,
      head: [-0.24, 0.30, 0.64],
      neck: [-0.24, 0.24, 0.50],
      chest: [-0.24, 0.21, 0.36],
      waist: [-0.14, 0.19, 0.02],
      pelvis: [-0.06, 0.17, -0.28],
      lShoulder: [-0.06, 0.23, 0.38],
      rShoulder: [-0.40, 0.21, 0.38],
      lElbow: [0.20, 0.14, 0.37], // straight extended arm
      rElbow: [-0.52, 0.22, 0.26],
    };
    if (alt >= 0) return blendPoses(base, shiftRight, alt);
    return blendPoses(base, shiftLeft, -alt);
  }
  if (id === "clap_pushup") {
    // Bottom pushup -> explosive launch where hands clap together mid-air
    const bottom = makePushupVariant(1, { handX: 0.24 });
    const midAirClap = {
      ...bottom,
      handMode: "clap",
      head: [0, 0.72, 0.62],
      neck: [0, 0.64, 0.48],
      chest: [0, 0.58, 0.34],
      waist: [0, 0.42, 0.02],
      pelvis: [0, 0.28, -0.28],
      lShoulder: [0.18, 0.58, 0.36],
      rShoulder: [-0.18, 0.58, 0.36],
      lElbow: [0.22, 0.40, 0.38],
      rElbow: [-0.22, 0.40, 0.38],
      lWrist: [0.04, 0.36, 0.40],
      rWrist: [-0.04, 0.36, 0.40],
      lHand: [0.01, 0.36, 0.46],
      rHand: [-0.01, 0.36, 0.46],
    };
    return blendPoses(bottom, midAirClap, wave);
  }

  // =========================================================================
  // 2. VERTICAL PUSH / WALL HANDSTAND / PIKE PUSH-UP
  // =========================================================================
  if (id === "wall_isometric_side_raise") {
    const base = makeStanding({ stanceX: 0.11 });
    const pulse = 0.015 * wave;
    return {
      ...base,
      lElbow: [0.30 + pulse, 1.08, 0],
      lWrist: [0.39 + pulse, 0.84, 0],
      lHand: [0.40 + pulse, 0.73, 0], // pressing against side wall at x=0.42
    };
  }

  if (id === "pike_pushup") {
    // Inverted V pike position, lowering head toward mat
    const topPike = {
      handMode: "flat",
      head: [0, 0.46, 0.32],
      neck: [0, 0.58, 0.24],
      chest: [0, 0.72, 0.14],
      waist: [0, 0.92, -0.04],
      pelvis: [0, 1.04, -0.18],
      lShoulder: [0.18, 0.68, 0.18],
      rShoulder: [-0.18, 0.68, 0.18],
      lElbow: [0.22, 0.38, 0.24],
      rElbow: [-0.22, 0.38, 0.24],
      lWrist: [0.22, 0.04, 0.28],
      rWrist: [-0.22, 0.04, 0.28],
      lHand: [0.22, 0.02, 0.37],
      rHand: [-0.22, 0.02, 0.37],
      lHip: [0.11, 1.02, -0.20],
      rHip: [-0.11, 1.02, -0.20],
      lKnee: [0.12, 0.54, -0.42],
      rKnee: [-0.12, 0.54, -0.42],
      lAnkle: [0.12, 0.06, -0.62],
      rAnkle: [-0.12, 0.06, -0.62],
    };
    const botPike = {
      ...topPike,
      head: [0, 0.18, 0.42],
      neck: [0, 0.32, 0.32],
      chest: [0, 0.48, 0.20],
      waist: [0, 0.76, -0.02],
      pelvis: [0, 0.94, -0.18],
      lShoulder: [0.18, 0.44, 0.24],
      rShoulder: [-0.18, 0.44, 0.24],
      lElbow: [0.32, 0.26, 0.16],
      rElbow: [-0.32, 0.26, 0.16],
    };
    return blendPoses(topPike, botPike, wave);
  }

  if (
    id === "wall_walk" ||
    id === "wall_handstand_hold" ||
    id === "wall_handstand_negative"
  ) {
    // Full vertical handstand with heels resting on the 3D back wall (z = -0.78)
    const dip = id === "wall_handstand_negative" ? wave * 0.24 : wave * 0.03;
    const handstand = {
      handMode: "flat",
      head: [0, 0.48 - dip, -0.54],
      neck: [0, 0.62 - dip, -0.56],
      chest: [0, 0.78 - dip, -0.58],
      waist: [0, 1.02 - dip * 0.8, -0.62],
      pelvis: [0, 1.22 - dip * 0.7, -0.66],
      lShoulder: [0.18, 0.72 - dip, -0.56],
      rShoulder: [-0.18, 0.72 - dip, -0.56],
      lElbow: [0.20 + dip * 0.4, 0.38 - dip * 0.5, -0.55],
      rElbow: [-0.20 - dip * 0.4, 0.38 - dip * 0.5, -0.55],
      lWrist: [0.20, 0.04, -0.54],
      rWrist: [-0.20, 0.04, -0.54],
      lHand: [0.20, 0.02, -0.45],
      rHand: [-0.20, 0.02, -0.45],
      lHip: [0.10, 1.24 - dip * 0.7, -0.66],
      rHip: [-0.10, 1.24 - dip * 0.7, -0.66],
      lKnee: [0.10, 1.56 - dip * 0.5, -0.72],
      rKnee: [-0.10, 1.56 - dip * 0.5, -0.72],
      lAnkle: [0.10, 1.88 - dip * 0.4, -0.76],
      rAnkle: [-0.10, 1.88 - dip * 0.4, -0.76],
    };

    if (id === "wall_walk") {
      const plankStart = makePushupVariant(0, { handX: 0.20, handZ: 0.14 });
      return blendPoses(plankStart, handstand, wave);
    }
    return handstand;
  }

  // =========================================================================
  // 3. PULL / BACK / POSTURE (WALL ANGELS, BIRD-DOG, Y-T-W, SNOW ANGELS)
  // =========================================================================
  if (id === "wall_angel") {
    // Standing with back against 3D wall (z = -0.22), sliding arms from W to Y
    const wPose = {
      handMode: "neutral",
      head: [0, 1.58, -0.10],
      neck: [0, 1.42, -0.11],
      chest: [0, 1.26, -0.11],
      waist: [0, 1.03, -0.12],
      pelvis: [0, 0.85, -0.12],
      lShoulder: [0.19, 1.34, -0.12],
      rShoulder: [-0.19, 1.34, -0.12],
      lElbow: [0.36, 1.18, -0.18],
      rElbow: [-0.36, 1.18, -0.18],
      lWrist: [0.38, 1.44, -0.19],
      rWrist: [-0.38, 1.44, -0.19],
      lHand: [0.38, 1.54, -0.19],
      rHand: [-0.38, 1.54, -0.19],
      lHip: [0.11, 0.83, -0.12],
      rHip: [-0.11, 0.83, -0.12],
      lKnee: [0.12, 0.45, -0.06],
      rKnee: [-0.12, 0.45, -0.06],
      lAnkle: [0.12, 0.06, 0.02],
      rAnkle: [-0.12, 0.06, 0.02],
    };
    const yPose = {
      ...wPose,
      lElbow: [0.28, 1.56, -0.18],
      rElbow: [-0.28, 1.56, -0.18],
      lWrist: [0.24, 1.82, -0.19],
      rWrist: [-0.24, 1.82, -0.19],
      lHand: [0.22, 1.92, -0.19],
      rHand: [-0.22, 1.92, -0.19],
    };
    return blendPoses(wPose, yPose, wave);
  }

  if (id === "bird_dog") {
    // Quadruped on hands & knees extending opposite arm & leg
    const neutralQuad = {
      handMode: "flat",
      head: [0, 0.62, 0.46],
      neck: [0, 0.56, 0.34],
      chest: [0, 0.54, 0.18],
      waist: [0, 0.53, -0.06],
      pelvis: [0, 0.52, -0.28],
      lShoulder: [0.17, 0.53, 0.20],
      rShoulder: [-0.17, 0.53, 0.20],
      lElbow: [0.17, 0.29, 0.20],
      rElbow: [-0.17, 0.29, 0.20],
      lWrist: [0.17, 0.04, 0.20],
      rWrist: [-0.17, 0.04, 0.20],
      lHand: [0.17, 0.02, 0.29],
      rHand: [-0.17, 0.02, 0.29],
      lHip: [0.11, 0.51, -0.28],
      rHip: [-0.11, 0.51, -0.28],
      lKnee: [0.11, 0.06, -0.28],
      rKnee: [-0.11, 0.06, -0.28],
      lAnkle: [0.11, 0.06, -0.58],
      rAnkle: [-0.11, 0.06, -0.58],
    };
    const extendRightArmLeftLeg = {
      ...neutralQuad,
      rElbow: [-0.14, 0.55, 0.48],
      rWrist: [-0.12, 0.56, 0.74],
      rHand: [-0.12, 0.56, 0.84],
      lKnee: [0.11, 0.51, -0.60],
      lAnkle: [0.11, 0.51, -0.90],
    };
    const extendLeftArmRightLeg = {
      ...neutralQuad,
      lElbow: [0.14, 0.55, 0.48],
      lWrist: [0.12, 0.56, 0.74],
      lHand: [0.12, 0.56, 0.84],
      rKnee: [-0.11, 0.51, -0.60],
      rAnkle: [-0.11, 0.51, -0.90],
    };
    if (alt >= 0) return blendPoses(neutralQuad, extendRightArmLeftLeg, alt);
    return blendPoses(neutralQuad, extendLeftArmRightLeg, -alt);
  }

  if (
    id === "reverse_snow_angel" ||
    id === "prone_swimmer" ||
    id === "prone_ytw"
  ) {
    // Prone wide arm sweep (Hips -> T -> Y overhead)
    const baseProne = {
      handMode: "neutral",
      head: [0, 0.22, 0.52],
      neck: [0, 0.17, 0.39],
      chest: [0, 0.15, 0.24],
      waist: [0, 0.10, -0.02],
      pelvis: [0, 0.09, -0.24],
      lShoulder: [0.18, 0.16, 0.26],
      rShoulder: [-0.18, 0.16, 0.26],
      lElbow: [0.24, 0.14, -0.02],
      rElbow: [-0.24, 0.14, -0.02],
      lWrist: [0.22, 0.14, -0.28],
      rWrist: [-0.22, 0.14, -0.28],
      lHand: [0.20, 0.14, -0.38],
      rHand: [-0.20, 0.14, -0.38],
      lHip: [0.10, 0.09, -0.26],
      rHip: [-0.10, 0.09, -0.26],
      lKnee: [0.10, 0.08, -0.54],
      rKnee: [-0.10, 0.08, -0.54],
      lAnkle: [0.10, 0.07, -0.82],
      rAnkle: [-0.10, 0.07, -0.82],
    };
    const overheadY = {
      ...baseProne,
      lElbow: [0.34, 0.18, 0.48],
      rElbow: [-0.34, 0.18, 0.48],
      lWrist: [0.24, 0.20, 0.74],
      rWrist: [-0.24, 0.20, 0.74],
      lHand: [0.22, 0.20, 0.84],
      rHand: [-0.22, 0.20, 0.84],
    };
    return blendPoses(baseProne, overheadY, wave);
  }

  // =========================================================================
  // 4. ARMS (SELF-RESISTED CURL & ISOMETRIC HAMMER HOLD)
  // =========================================================================
  if (id === "isometric_hammer_hold" || id === "self_resisted_curl") {
    const base = makeStanding();
    const curlLift = id === "self_resisted_curl" ? wave * 0.28 : 0.14 + wave * 0.02;
    return {
      ...base,
      handMode: "clap",
      lElbow: [0.20, 1.05, 0.04],
      rElbow: [-0.20, 1.05, 0.04],
      lWrist: [0.06, 1.02 + curlLift, 0.24],
      rWrist: [-0.04, 1.06 + curlLift, 0.25],
      lHand: [0.02, 1.04 + curlLift, 0.30],
      rHand: [-0.02, 1.08 + curlLift, 0.30],
    };
  }

  // =========================================================================
  // 5. LEGS & GLUTES (WALL SIT, SINGLE-LEG BRIDGE, COSSACK, PISTOL, RDL, CALF)
  // =========================================================================
  if (id === "wall_sit") {
    // Seated 90-degree chair position with back pressed against 3D wall (z = -0.34)
    return {
      handMode: "neutral",
      head: [0, 1.18, -0.22],
      neck: [0, 1.02, -0.23],
      chest: [0, 0.86, -0.24],
      waist: [0, 0.64, -0.25],
      pelvis: [0, 0.48, -0.24],
      lShoulder: [0.19, 0.94, -0.24],
      rShoulder: [-0.19, 0.94, -0.24],
      lElbow: [0.22, 0.70, -0.14],
      rElbow: [-0.22, 0.70, -0.14],
      lWrist: [0.20, 0.56, 0.04],
      rWrist: [-0.20, 0.56, 0.04],
      lHand: [0.20, 0.54, 0.13],
      rHand: [-0.20, 0.54, 0.13],
      lHip: [0.12, 0.46, -0.22],
      rHip: [-0.12, 0.46, -0.22],
      lKnee: [0.13, 0.46, 0.16],
      rKnee: [-0.13, 0.46, 0.16],
      lAnkle: [0.13, 0.06, 0.16],
      rAnkle: [-0.13, 0.06, 0.16],
    };
  }

  if (id === "single_leg_glute_bridge") {
    const base = {
      handMode: "flat",
      head: [0, 0.12, -0.58],
      neck: [0, 0.10, -0.44],
      chest: [0, 0.11, -0.26],
      waist: [0, 0.10, -0.04],
      pelvis: [0, 0.10, 0.16],
      lShoulder: [0.18, 0.10, -0.28],
      rShoulder: [-0.18, 0.10, -0.28],
      lElbow: [0.24, 0.08, -0.04],
      rElbow: [-0.24, 0.08, -0.04],
      lWrist: [0.26, 0.05, 0.20],
      rWrist: [-0.26, 0.05, 0.20],
      lHand: [0.26, 0.03, 0.29],
      rHand: [-0.26, 0.03, 0.29],
      lHip: [0.11, 0.10, 0.18],
      rHip: [-0.11, 0.10, 0.18],
      lKnee: [0.12, 0.38, 0.34],
      rKnee: [-0.12, 0.38, 0.44],
      lAnkle: [0.12, 0.06, 0.48],
      rAnkle: [-0.12, 0.62, 0.68], // right leg extended straight up
    };
    const up = {
      ...base,
      chest: [0, 0.18, -0.26],
      waist: [0, 0.30, -0.04],
      pelvis: [0, 0.38, 0.16],
      lHip: [0.11, 0.38, 0.18],
      rHip: [-0.11, 0.38, 0.18],
      lKnee: [0.12, 0.44, 0.36],
      rKnee: [-0.12, 0.64, 0.42],
      rAnkle: [-0.12, 0.88, 0.66],
    };
    return blendPoses(base, up, wave);
  }

  if (id === "cossack_squat") {
    const wideStand = makeStanding({ stanceX: 0.38 });
    const leftCossack = {
      ...wideStand,
      head: [0.26, 1.14, 0.06],
      neck: [0.26, 0.98, 0.03],
      chest: [0.26, 0.84, 0.0],
      waist: [0.26, 0.62, -0.08],
      pelvis: [0.26, 0.46, -0.14],
      lShoulder: [0.44, 0.91, 0.0],
      rShoulder: [0.08, 0.91, 0.0],
      lElbow: [0.36, 0.88, 0.24],
      rElbow: [0.16, 0.88, 0.24],
      lWrist: [0.30, 0.88, 0.44],
      rWrist: [0.22, 0.88, 0.44],
      lHand: [0.28, 0.88, 0.52],
      rHand: [0.24, 0.88, 0.52],
      lHip: [0.36, 0.44, -0.14],
      rHip: [0.16, 0.44, -0.14],
      lKnee: [0.42, 0.44, 0.18],
      rKnee: [-0.14, 0.26, -0.04],
      lAnkle: [0.40, 0.06, 0.02],
      rAnkle: [-0.46, 0.08, 0.02],
    };
    const rightCossack = {
      ...leftCossack,
      head: [-0.26, 1.14, 0.06],
      neck: [-0.26, 0.98, 0.03],
      chest: [-0.26, 0.84, 0.0],
      waist: [-0.26, 0.62, -0.08],
      pelvis: [-0.26, 0.46, -0.14],
      lShoulder: [-0.08, 0.91, 0.0],
      rShoulder: [-0.44, 0.91, 0.0],
      lElbow: [-0.16, 0.88, 0.24],
      rElbow: [-0.36, 0.88, 0.24],
      lWrist: [-0.22, 0.88, 0.44],
      rWrist: [-0.30, 0.88, 0.44],
      lHand: [-0.24, 0.88, 0.52],
      rHand: [-0.28, 0.88, 0.52],
      lHip: [-0.16, 0.44, -0.14],
      rHip: [-0.36, 0.44, -0.14],
      lKnee: [0.14, 0.26, -0.04],
      rKnee: [-0.42, 0.44, 0.18],
      lAnkle: [0.46, 0.08, 0.02],
      rAnkle: [-0.40, 0.06, 0.02],
    };
    if (alt >= 0) return blendPoses(wideStand, leftCossack, alt);
    return blendPoses(wideStand, rightCossack, -alt);
  }

  if (id === "assisted_pistol") {
    // Single-leg pistol squat with left hand touching side wall (x = 0.44)
    const start = {
      ...makeStanding(),
      lElbow: [0.34, 1.14, 0.06],
      lWrist: [0.42, 1.06, 0.10],
      lHand: [0.43, 1.06, 0.18],
    };
    const deep = {
      ...start,
      head: [0, 1.06, 0.10],
      neck: [0, 0.90, 0.06],
      chest: [0, 0.76, 0.02],
      waist: [0, 0.54, -0.08],
      pelvis: [0, 0.38, -0.14],
      lShoulder: [0.19, 0.84, 0.02],
      rShoulder: [-0.19, 0.84, 0.02],
      lElbow: [0.34, 0.82, 0.08],
      lWrist: [0.42, 0.82, 0.12],
      lHand: [0.43, 0.82, 0.20],
      rElbow: [-0.18, 0.82, 0.24],
      rWrist: [-0.14, 0.82, 0.46],
      rHand: [-0.14, 0.82, 0.55],
      lHip: [0.11, 0.36, -0.14],
      rHip: [-0.11, 0.36, -0.14],
      lKnee: [0.12, 0.40, 0.22],
      lAnkle: [0.12, 0.06, 0.02],
      rKnee: [-0.12, 0.38, 0.24],
      rAnkle: [-0.12, 0.40, 0.62], // extended leg forward
    };
    return blendPoses(start, deep, wave);
  }

  if (id === "single_leg_rdl") {
    // Hip hinge on one leg with back leg extending straight behind
    const start = {
      ...makeStanding(),
      lElbow: [0.34, 1.12, 0.04],
      lWrist: [0.44, 1.04, 0.08],
      lHand: [0.46, 1.04, 0.16],
    };
    const hinge = {
      ...start,
      head: [0, 0.94, 0.54],
      neck: [0, 0.92, 0.38],
      chest: [0, 0.90, 0.22],
      waist: [0, 0.88, -0.02],
      pelvis: [0, 0.86, -0.18],
      lShoulder: [0.18, 0.90, 0.24],
      rShoulder: [-0.18, 0.90, 0.24],
      lElbow: [0.34, 0.88, 0.22],
      lWrist: [0.45, 0.88, 0.22],
      lHand: [0.46, 0.88, 0.30],
      rElbow: [-0.16, 0.62, 0.26],
      rWrist: [-0.14, 0.36, 0.28],
      rHand: [-0.14, 0.26, 0.28],
      lHip: [0.10, 0.84, -0.18],
      rHip: [-0.10, 0.84, -0.18],
      lKnee: [0.10, 0.45, -0.12],
      lAnkle: [0.10, 0.06, -0.08],
      rKnee: [-0.10, 0.86, -0.52],
      rAnkle: [-0.10, 0.88, -0.84],
    };
    return blendPoses(start, hinge, wave);
  }

  if (id === "calf_raise" || id === "single_leg_calf_raise") {
    const lift = wave * 0.09;
    const base = makeStanding();
    return {
      ...base,
      head: [0, 1.58 + lift, 0],
      neck: [0, 1.42 + lift, 0],
      chest: [0, 1.26 + lift, 0],
      waist: [0, 1.03 + lift, 0],
      pelvis: [0, 0.85 + lift, 0],
      lShoulder: [0.19, 1.34 + lift, 0],
      rShoulder: [-0.19, 1.34 + lift, 0],
      lElbow: [0.20, 1.26 + lift, 0.22],
      rElbow: [-0.20, 1.26 + lift, 0.22],
      lWrist: [0.18, 1.26 + lift, 0.42], // hands on front wall (z=0.44)
      rWrist: [-0.18, 1.26 + lift, 0.42],
      lHand: [0.18, 1.35 + lift, 0.43],
      rHand: [-0.18, 1.35 + lift, 0.43],
      lHip: [0.11, 0.83 + lift, 0],
      rHip: [-0.11, 0.83 + lift, 0],
      lKnee: [0.12, 0.45 + lift, 0.01],
      rKnee: [-0.12, id === "single_leg_calf_raise" ? 0.42 : 0.45 + lift, id === "single_leg_calf_raise" ? -0.12 : 0.01],
      lAnkle: [0.12, 0.06 + lift, 0.02],
      rAnkle: [-0.12, id === "single_leg_calf_raise" ? 0.24 : 0.06 + lift, id === "single_leg_calf_raise" ? -0.26 : 0.02],
    };
  }

  // =========================================================================
  // 6. CORE (SIDE PLANK, RUSSIAN TWIST, V-UP, HOLLOW HOLD, LEG RAISE)
  // =========================================================================
  if (id === "side_plank") {
    const b = wave * 0.03;
    return {
      handMode: "flat",
      head: [0, 0.56 + b, 0.54],
      neck: [0, 0.49 + b, 0.42],
      chest: [0, 0.44 + b, 0.26],
      waist: [0, 0.34 + b, 0.0],
      pelvis: [0, 0.26 + b, -0.24],
      lShoulder: [0.04, 0.56 + b, 0.26],
      rShoulder: [-0.04, 0.32 + b, 0.26],
      lElbow: [0.06, 0.82 + b, 0.26],
      rElbow: [-0.04, 0.06, 0.26], // bottom forearm on mat
      lWrist: [0.06, 1.06 + b, 0.26], // top arm reaching straight up
      rWrist: [0.16, 0.05, 0.34],
      lHand: [0.06, 1.16 + b, 0.26],
      rHand: [0.24, 0.03, 0.36],
      lHip: [0.03, 0.34 + b, -0.24],
      rHip: [-0.03, 0.18 + b, -0.24],
      lKnee: [0.03, 0.24 + b * 0.5, -0.52],
      rKnee: [-0.03, 0.12 + b * 0.5, -0.52],
      lAnkle: [0.03, 0.14, -0.80],
      rAnkle: [-0.03, 0.06, -0.80],
    };
  }

  if (id === "russian_twist") {
    // V-sit rotating torso and clasped hands left and right
    const twistLeft = {
      handMode: "clap",
      head: [0.06, 0.66, -0.14],
      neck: [0.04, 0.52, -0.12],
      chest: [0.02, 0.38, -0.08],
      waist: [0, 0.22, 0.0],
      pelvis: [0, 0.12, 0.08],
      lShoulder: [0.16, 0.44, -0.16],
      rShoulder: [-0.14, 0.44, 0.02],
      lElbow: [0.30, 0.34, -0.02],
      rElbow: [0.12, 0.34, 0.16],
      lWrist: [0.28, 0.32, 0.14],
      rWrist: [0.24, 0.32, 0.18],
      lHand: [0.28, 0.32, 0.22],
      rHand: [0.26, 0.32, 0.22],
      lHip: [0.10, 0.12, 0.10],
      rHip: [-0.10, 0.12, 0.10],
      lKnee: [0.11, 0.38, 0.34],
      rKnee: [-0.11, 0.38, 0.34],
      lAnkle: [0.11, 0.22, 0.60],
      rAnkle: [-0.11, 0.22, 0.60],
    };
    const twistRight = {
      ...twistLeft,
      head: [-0.06, 0.66, -0.14],
      neck: [-0.04, 0.52, -0.12],
      chest: [-0.02, 0.38, -0.08],
      lShoulder: [0.14, 0.44, 0.02],
      rShoulder: [-0.16, 0.44, -0.16],
      lElbow: [-0.12, 0.34, 0.16],
      rElbow: [-0.30, 0.34, -0.02],
      lWrist: [-0.24, 0.32, 0.18],
      rWrist: [-0.28, 0.32, 0.14],
      lHand: [-0.26, 0.32, 0.22],
      rHand: [-0.28, 0.32, 0.22],
    };
    return blendPoses(twistLeft, twistRight, 0.5 + 0.5 * alt);
  }

  if (id === "v_up" || id === "hollow_hold" || id === "leg_raise") {
    const flatHollow = {
      handMode: "neutral",
      head: [0, 0.22, -0.52],
      neck: [0, 0.16, -0.40],
      chest: [0, 0.13, -0.24],
      waist: [0, 0.09, -0.02],
      pelvis: [0, 0.10, 0.16],
      lShoulder: [0.18, 0.15, -0.26],
      rShoulder: [-0.18, 0.15, -0.26],
      lElbow: [0.16, 0.22, -0.52],
      rElbow: [-0.16, 0.22, -0.52],
      lWrist: [0.14, 0.26, -0.76],
      rWrist: [-0.14, 0.26, -0.76],
      lHand: [0.14, 0.28, -0.86],
      rHand: [-0.14, 0.28, -0.86],
      lHip: [0.10, 0.10, 0.18],
      rHip: [-0.10, 0.10, 0.18],
      lKnee: [0.10, 0.16, 0.52],
      rKnee: [-0.10, 0.16, 0.52],
      lAnkle: [0.10, 0.22, 0.84],
      rAnkle: [-0.10, 0.22, 0.84],
    };
    if (id === "hollow_hold") return flatHollow;

    const jackknife = {
      ...flatHollow,
      head: id === "leg_raise" ? [0, 0.12, -0.56] : [0, 0.68, -0.14],
      neck: id === "leg_raise" ? [0, 0.10, -0.42] : [0, 0.54, -0.10],
      chest: id === "leg_raise" ? [0, 0.11, -0.24] : [0, 0.40, -0.04],
      lShoulder: id === "leg_raise" ? [0.18, 0.10, -0.26] : [0.18, 0.44, -0.04],
      rShoulder: id === "leg_raise" ? [-0.18, 0.10, -0.26] : [-0.18, 0.44, -0.04],
      lElbow: id === "leg_raise" ? [0.22, 0.08, 0.0] : [0.16, 0.54, 0.14],
      rElbow: id === "leg_raise" ? [-0.22, 0.08, 0.0] : [-0.16, 0.54, 0.14],
      lWrist: id === "leg_raise" ? [0.22, 0.05, 0.22] : [0.14, 0.66, 0.30],
      rWrist: id === "leg_raise" ? [-0.22, 0.05, 0.22] : [-0.14, 0.66, 0.30],
      lHand: id === "leg_raise" ? [0.22, 0.04, 0.30] : [0.14, 0.72, 0.36],
      rHand: id === "leg_raise" ? [-0.22, 0.04, 0.30] : [-0.14, 0.72, 0.36],
      lKnee: [0.10, 0.46, 0.24],
      rKnee: [-0.10, 0.46, 0.24],
      lAnkle: [0.10, 0.78, 0.30],
      rAnkle: [-0.10, 0.78, 0.30],
    };
    return blendPoses(flatHollow, jackknife, wave);
  }

  // =========================================================================
  // 7. SPECIFIC YOGA POSES (TREE, WARRIOR II, COBRA, CHILD'S POSE, LEGS UP WALL)
  // =========================================================================
  if (id === "vrikshasana") {
    // Tree pose with hand on side wall (x = 0.46)
    const base = makeStanding({ armUp: 1 });
    return {
      ...base,
      handMode: "clap",
      lElbow: [0.34, 1.24, 0],
      lWrist: [0.44, 1.24, 0],
      lHand: [0.45, 1.34, 0],
      rWrist: [0.02, 1.54, 0.14],
      rHand: [0.0, 1.64, 0.14],
      rKnee: [-0.32, 0.54, 0.06],
      rAnkle: [-0.04, 0.48, 0.02], // foot resting on inner standing thigh
    };
  }

  if (id === "virabhadrasana_2") {
    // Warrior II: wide stance, arms extended parallel to floor
    return {
      handMode: "neutral",
      head: [0, 1.32, 0.12],
      neck: [0, 1.16, 0.10],
      chest: [0, 1.01, 0.08],
      waist: [0, 0.78, 0.04],
      pelvis: [0, 0.60, 0.02],
      lShoulder: [0.19, 1.08, 0.08],
      rShoulder: [-0.19, 1.08, 0.08],
      lElbow: [0.44, 1.08, 0.08],
      rElbow: [-0.44, 1.08, 0.08],
      lWrist: [0.68, 1.08, 0.08],
      rWrist: [-0.68, 1.08, 0.08],
      lHand: [0.78, 1.08, 0.08],
      rHand: [-0.78, 1.08, 0.08],
      lHip: [0.12, 0.58, 0.04],
      rHip: [-0.12, 0.58, -0.02],
      lKnee: [0.14, 0.48, 0.38],
      rKnee: [-0.14, 0.34, -0.32],
      lAnkle: [0.14, 0.06, 0.38],
      rAnkle: [-0.14, 0.06, -0.62],
    };
  }

  if (id === "bhujangasana") {
    // Cobra pose: hips & legs on mat, chest lifted upward
    const b = wave * 0.04;
    return {
      handMode: "flat",
      head: [0, 0.52 + b, 0.32],
      neck: [0, 0.40 + b, 0.28],
      chest: [0, 0.30 + b, 0.22],
      waist: [0, 0.14, 0.02],
      pelvis: [0, 0.10, -0.22],
      lShoulder: [0.18, 0.32 + b, 0.24],
      rShoulder: [-0.18, 0.32 + b, 0.24],
      lElbow: [0.22, 0.18, 0.16],
      rElbow: [-0.22, 0.18, 0.16],
      lWrist: [0.19, 0.04, 0.24],
      rWrist: [-0.19, 0.04, 0.24],
      lHand: [0.19, 0.02, 0.33],
      rHand: [-0.19, 0.02, 0.33],
      lHip: [0.10, 0.09, -0.24],
      rHip: [-0.10, 0.09, -0.24],
      lKnee: [0.10, 0.08, -0.54],
      rKnee: [-0.10, 0.08, -0.54],
      lAnkle: [0.10, 0.07, -0.82],
      rAnkle: [-0.10, 0.07, -0.82],
    };
  }

  if (id === "balasana") {
    // Child's pose: kneeling folded forward with arms extended
    return {
      handMode: "flat",
      head: [0, 0.12, 0.28],
      neck: [0, 0.16, 0.16],
      chest: [0, 0.20, 0.02],
      waist: [0, 0.24, -0.18],
      pelvis: [0, 0.22, -0.36],
      lShoulder: [0.17, 0.20, 0.06],
      rShoulder: [-0.17, 0.20, 0.06],
      lElbow: [0.18, 0.10, 0.34],
      rElbow: [-0.18, 0.10, 0.34],
      lWrist: [0.16, 0.04, 0.60],
      rWrist: [-0.16, 0.04, 0.60],
      lHand: [0.16, 0.02, 0.69],
      rHand: [-0.16, 0.02, 0.69],
      lHip: [0.11, 0.20, -0.36],
      rHip: [-0.11, 0.20, -0.36],
      lKnee: [0.13, 0.07, -0.04],
      rKnee: [-0.13, 0.07, -0.04],
      lAnkle: [0.10, 0.06, -0.44],
      rAnkle: [-0.10, 0.06, -0.44],
    };
  }

  if (id === "viparita_karani") {
    // Legs up the 3D back wall (z = -0.45)
    return {
      handMode: "neutral",
      head: [0, 0.12, 0.38],
      neck: [0, 0.10, 0.24],
      chest: [0, 0.11, 0.06],
      waist: [0, 0.10, -0.16],
      pelvis: [0, 0.12, -0.34],
      lShoulder: [0.18, 0.10, 0.08],
      rShoulder: [-0.18, 0.10, 0.08],
      lElbow: [0.34, 0.07, 0.02],
      rElbow: [-0.34, 0.07, 0.02],
      lWrist: [0.48, 0.06, -0.04],
      rWrist: [-0.48, 0.06, -0.04],
      lHand: [0.56, 0.06, -0.04],
      rHand: [-0.56, 0.06, -0.04],
      lHip: [0.10, 0.14, -0.36],
      rHip: [-0.10, 0.14, -0.36],
      lKnee: [0.10, 0.52, -0.40],
      rKnee: [-0.10, 0.52, -0.40],
      lAnkle: [0.10, 0.90, -0.42],
      rAnkle: [-0.10, 0.90, -0.42],
    };
  }

  // =========================================================================
  // 8. FALLBACK TO IMPROVED ANIMATION BUCKETS (WITH HANDS INCLUDED)
  // =========================================================================
  const type = (animType || "squat").toLowerCase();

  if (type === "pushup") {
    return makePushupVariant(wave, { handX: 0.22 });
  }

  if (type === "plank") {
    const b = wave * 0.025;
    return {
      handMode: "flat",
      head: [0, 0.36 + b, 0.64],
      neck: [0, 0.31 + b, 0.50],
      chest: [0, 0.29 + b, 0.34],
      waist: [0, 0.26 + b * 1.3, 0.02],
      pelvis: [0, 0.23 + b, -0.26],
      lShoulder: [0.17, 0.28 + b, 0.36],
      rShoulder: [-0.17, 0.28 + b, 0.36],
      lElbow: [0.17, 0.06, 0.36],
      rElbow: [-0.17, 0.06, 0.36],
      lWrist: [0.12, 0.05, 0.58],
      rWrist: [-0.12, 0.05, 0.58],
      lHand: [0.10, 0.03, 0.67],
      rHand: [-0.10, 0.03, 0.67],
      lHip: [0.10, 0.22 + b, -0.28],
      rHip: [-0.10, 0.22 + b, -0.28],
      lKnee: [0.10, 0.14, -0.56],
      rKnee: [-0.10, 0.14, -0.56],
      lAnkle: [0.10, 0.06, -0.84],
      rAnkle: [-0.10, 0.06, -0.84],
    };
  }

  if (type === "row") {
    const restPose = {
      handMode: "neutral",
      head: [0, 0.12, 0.54],
      neck: [0, 0.10, 0.40],
      chest: [0, 0.10, 0.24],
      waist: [0, 0.09, -0.02],
      pelvis: [0, 0.09, -0.24],
      lShoulder: [0.17, 0.10, 0.26],
      rShoulder: [-0.17, 0.10, 0.26],
      lElbow: [0.19, 0.09, 0.54],
      rElbow: [-0.19, 0.09, 0.54],
      lWrist: [0.18, 0.08, 0.80],
      rWrist: [-0.18, 0.08, 0.80],
      lHand: [0.18, 0.08, 0.90],
      rHand: [-0.18, 0.08, 0.90],
      lHip: [0.10, 0.09, -0.26],
      rHip: [-0.10, 0.09, -0.26],
      lKnee: [0.10, 0.08, -0.54],
      rKnee: [-0.10, 0.08, -0.54],
      lAnkle: [0.10, 0.07, -0.82],
      rAnkle: [-0.10, 0.07, -0.82],
    };
    const pullPose = {
      ...restPose,
      head: [0, 0.28, 0.52],
      neck: [0, 0.22, 0.39],
      chest: [0, 0.19, 0.24],
      lShoulder: [0.18, 0.20, 0.26],
      rShoulder: [-0.18, 0.20, 0.26],
      lElbow: [0.28, 0.22, 0.04],
      rElbow: [-0.28, 0.22, 0.04],
      lWrist: [0.24, 0.18, 0.24],
      rWrist: [-0.24, 0.18, 0.24],
      lHand: [0.24, 0.18, 0.33],
      rHand: [-0.24, 0.18, 0.33],
      lKnee: [0.10, 0.13, -0.54],
      rKnee: [-0.10, 0.13, -0.54],
      lAnkle: [0.10, 0.18, -0.80],
      rAnkle: [-0.10, 0.18, -0.80],
    };
    return blendPoses(restPose, pullPose, wave);
  }

  if (type === "bridge") {
    const down = {
      handMode: "flat",
      head: [0, 0.12, -0.58],
      neck: [0, 0.10, -0.44],
      chest: [0, 0.11, -0.26],
      waist: [0, 0.10, -0.04],
      pelvis: [0, 0.10, 0.16],
      lShoulder: [0.18, 0.10, -0.28],
      rShoulder: [-0.18, 0.10, -0.28],
      lElbow: [0.24, 0.08, -0.04],
      rElbow: [-0.24, 0.08, -0.04],
      lWrist: [0.26, 0.05, 0.20],
      rWrist: [-0.26, 0.05, 0.20],
      lHand: [0.26, 0.03, 0.29],
      rHand: [-0.26, 0.03, 0.29],
      lHip: [0.11, 0.10, 0.18],
      rHip: [-0.11, 0.10, 0.18],
      lKnee: [0.12, 0.38, 0.34],
      rKnee: [-0.12, 0.38, 0.34],
      lAnkle: [0.12, 0.06, 0.48],
      rAnkle: [-0.12, 0.06, 0.48],
    };
    const up = {
      ...down,
      chest: [0, 0.18, -0.26],
      waist: [0, 0.30, -0.04],
      pelvis: [0, 0.38, 0.16],
      lHip: [0.11, 0.38, 0.18],
      rHip: [-0.11, 0.38, 0.18],
      lKnee: [0.12, 0.44, 0.36],
      rKnee: [-0.12, 0.44, 0.36],
    };
    return blendPoses(down, up, wave);
  }

  if (type === "lunge") {
    const stand = makeStanding();
    const lungeLeft = {
      ...stand,
      head: [0, 1.24, 0.08],
      neck: [0, 1.08, 0.07],
      chest: [0, 0.93, 0.06],
      waist: [0, 0.70, 0.04],
      pelvis: [0, 0.52, 0.02],
      lShoulder: [0.19, 1.00, 0.06],
      rShoulder: [-0.19, 1.00, 0.06],
      lElbow: [0.22, 0.80, 0.16],
      rElbow: [-0.22, 0.80, 0.16],
      lWrist: [0.14, 0.92, 0.32],
      rWrist: [-0.14, 0.92, 0.32],
      lHand: [0.10, 0.96, 0.38],
      rHand: [-0.10, 0.96, 0.38],
      lHip: [0.11, 0.50, 0.04],
      rHip: [-0.11, 0.50, 0.0],
      lKnee: [0.12, 0.48, 0.38],
      rKnee: [-0.12, 0.14, -0.26],
      lAnkle: [0.12, 0.06, 0.38],
      rAnkle: [-0.12, 0.08, -0.56],
    };
    const lungeRight = {
      ...lungeLeft,
      lHip: [0.11, 0.50, 0.0],
      rHip: [-0.11, 0.50, 0.04],
      lKnee: [0.12, 0.14, -0.26],
      rKnee: [-0.12, 0.48, 0.38],
      lAnkle: [0.12, 0.08, -0.56],
      rAnkle: [-0.12, 0.06, 0.38],
    };
    if (alt >= 0) return blendPoses(stand, lungeLeft, alt);
    return blendPoses(stand, lungeRight, -alt);
  }

  if (type === "jump") {
    const crouch = {
      ...makeStanding(),
      head: [0, 1.24, 0.06],
      neck: [0, 1.08, 0.04],
      chest: [0, 0.94, 0.03],
      waist: [0, 0.72, -0.04],
      pelvis: [0, 0.54, -0.10],
      lShoulder: [0.19, 1.01, 0.03],
      rShoulder: [-0.19, 1.01, 0.03],
      lElbow: [0.23, 0.78, -0.06],
      rElbow: [-0.23, 0.78, -0.06],
      lWrist: [0.24, 0.58, -0.14],
      rWrist: [-0.24, 0.58, -0.14],
      lHand: [0.24, 0.48, -0.16],
      rHand: [-0.24, 0.48, -0.16],
      lHip: [0.12, 0.52, -0.10],
      rHip: [-0.12, 0.52, -0.10],
      lKnee: [0.15, 0.44, 0.22],
      rKnee: [-0.15, 0.44, 0.22],
      lAnkle: [0.14, 0.06, 0.04],
      rAnkle: [-0.14, 0.06, 0.04],
    };
    const airborne = makeStanding({ armUp: 1, armOut: 0.4, stanceX: 0.24 });
    airborne.head[1] += 0.22;
    airborne.neck[1] += 0.22;
    airborne.chest[1] += 0.22;
    airborne.waist[1] += 0.22;
    airborne.pelvis[1] += 0.22;
    airborne.lShoulder[1] += 0.22;
    airborne.rShoulder[1] += 0.22;
    airborne.lElbow[1] += 0.22;
    airborne.rElbow[1] += 0.22;
    airborne.lWrist[1] += 0.22;
    airborne.rWrist[1] += 0.22;
    airborne.lHand[1] += 0.22;
    airborne.rHand[1] += 0.22;
    airborne.lHip[1] += 0.22;
    airborne.rHip[1] += 0.22;
    airborne.lKnee[1] += 0.22;
    airborne.rKnee[1] += 0.22;
    airborne.lAnkle[1] += 0.22;
    airborne.rAnkle[1] += 0.22;
    return blendPoses(crouch, airborne, wave);
  }

  if (type === "crunch") {
    const leftDrive = {
      handMode: "neutral",
      head: [0, 0.24, -0.48],
      neck: [0, 0.18, -0.38],
      chest: [0, 0.15, -0.22],
      waist: [0, 0.10, 0.0],
      pelvis: [0, 0.10, 0.18],
      lShoulder: [0.18, 0.16, -0.24],
      rShoulder: [-0.18, 0.16, -0.24],
      lElbow: [0.12, 0.30, -0.34],
      rElbow: [-0.06, 0.34, -0.12],
      lWrist: [0.10, 0.28, -0.46],
      rWrist: [-0.04, 0.30, -0.24],
      lHand: [0.08, 0.26, -0.52],
      rHand: [-0.02, 0.28, -0.30],
      lHip: [0.11, 0.10, 0.20],
      rHip: [-0.11, 0.10, 0.20],
      lKnee: [0.12, 0.36, 0.08],
      rKnee: [-0.12, 0.16, 0.50],
      lAnkle: [0.12, 0.34, 0.34],
      rAnkle: [-0.12, 0.14, 0.80],
    };
    const rightDrive = {
      ...leftDrive,
      lElbow: [0.06, 0.34, -0.12],
      rElbow: [-0.12, 0.30, -0.34],
      lWrist: [0.04, 0.30, -0.24],
      rWrist: [-0.10, 0.28, -0.46],
      lHand: [0.02, 0.28, -0.30],
      rHand: [-0.08, 0.26, -0.52],
      lKnee: [0.12, 0.16, 0.50],
      rKnee: [-0.12, 0.36, 0.08],
      lAnkle: [0.12, 0.14, 0.80],
      rAnkle: [-0.12, 0.34, 0.34],
    };
    return blendPoses(leftDrive, rightDrive, 0.5 + 0.5 * alt);
  }

  if (type === "yoga_stand") {
    return makeStanding({ armUp: wave });
  }

  if (type === "yoga_fold") {
    const upright = makeStanding({ armUp: 1 });
    const fold = {
      ...upright,
      head: [0, 0.68, 0.36],
      neck: [0, 0.78, 0.28],
      chest: [0, 0.84, 0.16],
      waist: [0, 0.86, 0.02],
      pelvis: [0, 0.84, -0.06],
      lShoulder: [0.17, 0.82, 0.20],
      rShoulder: [-0.17, 0.82, 0.20],
      lElbow: [0.16, 0.54, 0.24],
      rElbow: [-0.16, 0.54, 0.24],
      lWrist: [0.14, 0.26, 0.24],
      rWrist: [-0.14, 0.26, 0.24],
      lHand: [0.14, 0.16, 0.24],
      rHand: [-0.14, 0.16, 0.24],
    };
    return blendPoses(upright, fold, wave);
  }

  if (type === "yoga_lunge") {
    const b = wave * 0.04;
    return {
      handMode: "neutral",
      head: [0, 1.32 + b, 0.12],
      neck: [0, 1.16 + b, 0.10],
      chest: [0, 1.01 + b, 0.08],
      waist: [0, 0.78, 0.05],
      pelvis: [0, 0.60, 0.02],
      lShoulder: [0.19, 1.08 + b, 0.08],
      rShoulder: [-0.19, 1.08 + b, 0.08],
      lElbow: [0.16, 1.34 + b, 0.12],
      rElbow: [-0.16, 1.34 + b, 0.12],
      lWrist: [0.10, 1.60 + b, 0.14],
      rWrist: [-0.10, 1.60 + b, 0.14],
      lHand: [0.08, 1.70 + b, 0.14],
      rHand: [-0.08, 1.70 + b, 0.14],
      lHip: [0.11, 0.58, 0.04],
      rHip: [-0.11, 0.58, -0.02],
      lKnee: [0.12, 0.48, 0.38],
      rKnee: [-0.12, 0.34, -0.32],
      lAnkle: [0.12, 0.06, 0.38],
      rAnkle: [-0.12, 0.06, -0.62],
    };
  }

  if (type === "yoga_seat") {
    const b = wave * 0.025;
    return {
      handMode: "neutral",
      head: [0, 0.98 + b, 0],
      neck: [0, 0.82 + b, 0],
      chest: [0, 0.69 + b * 1.2, 0.01],
      waist: [0, 0.44 + b * 0.5, 0],
      pelvis: [0, 0.18, 0],
      lShoulder: [0.20, 0.71 + b, 0],
      rShoulder: [-0.20, 0.71 + b, 0],
      lElbow: [0.28, 0.44, 0.08],
      rElbow: [-0.28, 0.44, 0.08],
      lWrist: [0.35, 0.24, 0.24],
      rWrist: [-0.35, 0.24, 0.24],
      lHand: [0.38, 0.22, 0.31],
      rHand: [-0.38, 0.22, 0.31],
      lHip: [0.13, 0.16, 0.02],
      rHip: [-0.13, 0.16, 0.02],
      lKnee: [0.36, 0.12, 0.22],
      rKnee: [-0.36, 0.12, 0.22],
      lAnkle: [-0.07, 0.07, 0.28],
      rAnkle: [0.07, 0.07, 0.20],
    };
  }

  // Default: Squat
  const stand = makeStanding();
  const squatBottom = {
    ...stand,
    head: [0, 1.14, 0.06],
    neck: [0, 0.98, 0.02],
    chest: [0, 0.84, -0.02],
    waist: [0, 0.62, -0.12],
    pelvis: [0, 0.46, -0.20],
    lShoulder: [0.19, 0.91, -0.02],
    rShoulder: [-0.19, 0.91, -0.02],
    lElbow: [0.20, 0.88, 0.22],
    rElbow: [-0.20, 0.88, 0.22],
    lWrist: [0.18, 0.88, 0.44],
    rWrist: [-0.18, 0.88, 0.44],
    lHand: [0.18, 0.88, 0.53],
    rHand: [-0.18, 0.88, 0.53],
    lHip: [0.12, 0.44, -0.20],
    rHip: [-0.12, 0.44, -0.20],
    lKnee: [0.15, 0.44, 0.22],
    rKnee: [-0.15, 0.44, 0.22],
    lAnkle: [0.14, 0.06, 0.02],
    rAnkle: [-0.14, 0.06, 0.02],
  };
  return blendPoses(stand, squatBottom, wave);
}