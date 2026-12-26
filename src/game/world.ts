export interface CityBlock {
  x: number;
  y: number;
  w: number;
  h: number;
  district: string;
  accent: string;
}

export interface MissionNode {
  id: string;
  title: string;
  district: string;
  x: number;
  y: number;
  reward: number;
  heatGain: number;
  completed: boolean;
}

export interface PatrolUnit {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  state: "patrol" | "pursue" | "flank";
}

export interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

export interface WorldState {
  worldW: number;
  worldH: number;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    angle: number;
    speed: number;
    nitro: number;
    hull: number;
  };
  cash: number;
  heat: number; // 0..500 -> 0..5 wanted stars
  contractsCleared: number;
  elapsedSec: number;
  blocks: CityBlock[];
  missions: MissionNode[];
  patrols: PatrolUnit[];
  skids: SkidMark[];
  activeMissionIndex: number;
  radioFeed: { sender: string; text: string; ts: string }[];
}

export interface DriveInput {
  accel: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  nitro: boolean;
}

export function getDistrictName(x: number, y: number, w = 1800, h = 1200): string {
  if (x < w / 2 && y < h / 2) return "Sunset Boulevard";
  if (x >= w / 2 && y < h / 2) return "Apex Vault Plaza";
  if (x < w / 2 && y >= h / 2) return "Neon Harbor Docks";
  return "Skyline Helipad District";
}

export function wantedStars(heat: number): number {
  return Math.min(5, Math.floor(heat / 90));
}

function buildCityBlocks(): CityBlock[] {
  const blocks: CityBlock[] = [];
  const accents = ["#ff2e93", "#00f0ff", "#ffb800", "#a855f7"];
  const cols = 6;
  const rows = 4;
  const padX = 120;
  const padY = 110;
  const cellW = 260;
  const cellH = 240;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = 90 + c * cellW;
      const y = 80 + r * cellH;
      blocks.push({
        x,
        y,
        w: cellW - padX,
        h: cellH - padY,
        district: getDistrictName(x, y),
        accent: accents[(r * cols + c) % accents.length],
      });
    }
  }
  return blocks;
}

export function createWorld(): WorldState {
  const missions: MissionNode[] = [
    { id: "m1", title: "Intercept Syndicate Crypto Van", district: "Sunset Boulevard", x: 350, y: 270, reward: 15000, heatGain: 95, completed: false },
    { id: "m2", title: "Breach Apex Vault Relay", district: "Apex Vault Plaza", x: 1380, y: 310, reward: 32000, heatGain: 140, completed: false },
    { id: "m3", title: "Smuggle Prototype GPU Crate", district: "Neon Harbor Docks", x: 420, y: 920, reward: 28000, heatGain: 110, completed: false },
    { id: "m4", title: "Skyline Helipad Clean Extraction", district: "Skyline Helipad District", x: 1460, y: 950, reward: 50000, heatGain: 0, completed: false },
  ];

  const patrols: PatrolUnit[] = [
    { id: 1, x: 900, y: 200, vx: 0, vy: 0, angle: 0, state: "patrol" },
    { id: 2, x: 1180, y: 680, vx: 0, vy: 0, angle: Math.PI, state: "patrol" },
    { id: 3, x: 520, y: 740, vx: 0, vy: 0, angle: 0.5, state: "patrol" },
    { id: 4, x: 1500, y: 480, vx: 0, vy: 0, angle: -1.1, state: "patrol" },
  ];

  return {
    worldW: 1800,
    worldH: 1200,
    player: { x: 295, y: 515, vx: 0, vy: 0, angle: 0, speed: 0, nitro: 100, hull: 100 },
    cash: 2500,
    heat: 0,
    contractsCleared: 0,
    elapsedSec: 0,
    blocks: buildCityBlocks(),
    missions,
    patrols,
    skids: [],
    activeMissionIndex: 0,
    radioFeed: [
      {
        sender: "MIRA-9 (AI Fixer)",
        text: "Welcome to Vice Protocol. Drive to the golden beacon in Sunset Boulevard — or radio me any custom heist plan!",
        ts: "00:00",
      },
    ],
  };
}

export function stepWorld(state: WorldState, rawDt: number, input: DriveInput): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  state.elapsedSec += dt;
  const p = state.player;
  const prevX = p.x;
  const prevY = p.y;

  // Steering & drift physics
  const turnRate = (input.nitro ? 3.2 : 2.8) * (Math.abs(p.speed) > 15 ? 1 : 0.45);
  if (input.left) p.angle -= turnRate * dt;
  if (input.right) p.angle += turnRate * dt;

  const boosting = input.nitro && p.nitro > 4 && input.accel;
  if (boosting) p.nitro = Math.max(0, p.nitro - 38 * dt);
  else p.nitro = Math.min(100, p.nitro + 14 * dt);

  const maxSpeed = boosting ? 520 : 340;
  const accel = boosting ? 680 : 420;
  if (input.accel) p.speed = Math.min(maxSpeed, p.speed + accel * dt);
  else if (input.brake) p.speed = Math.max(-140, p.speed - 480 * dt);
  else p.speed *= Math.pow(0.24, dt);

  // Blend velocity vector for satisfying Vice-City drift feel
  const targetVx = Math.cos(p.angle) * p.speed;
  const targetVy = Math.sin(p.angle) * p.speed;
  const grip = boosting ? 0.14 : 0.22;
  p.vx += (targetVx - p.vx) * Math.min(1, grip * dt * 60);
  p.vy += (targetVy - p.vy) * Math.min(1, grip * dt * 60);

  let nextX = Math.max(24, Math.min(state.worldW - 24, p.x + p.vx * dt));
  let nextY = Math.max(24, Math.min(state.worldH - 24, p.y + p.vy * dt));

  // Solid building collisions
  for (const b of state.blocks) {
    if (nextX > b.x - 14 && nextX < b.x + b.w + 14 && nextY > b.y - 14 && nextY < b.y + b.h + 14) {
      p.speed *= -0.35;
      p.vx *= -0.35;
      p.vy *= -0.35;
      nextX = p.x;
      nextY = p.y;
      break;
    }
  }
  p.x = nextX;
  p.y = nextY;

  if ((boosting || (Math.abs(p.speed) > 190 && (input.left || input.right))) && state.skids.length < 180) {
    state.skids.push({ x1: prevX, y1: prevY, x2: p.x, y2: p.y, life: 2.2 });
  }
  for (const sk of state.skids) sk.life -= dt;
  state.skids = state.skids.filter((sk) => sk.life > 0);

  // Gradual heat cooldown when evading
  const stars = wantedStars(state.heat);
  if (state.heat > 0) state.heat = Math.max(0, state.heat - 7 * dt);

  // Mission completion check
  const active = state.missions[state.activeMissionIndex];
  if (active && !active.completed && Math.hypot(p.x - active.x, p.y - active.y) < 52) {
    active.completed = true;
    state.cash += active.reward;
    state.contractsCleared += 1;
    state.heat = Math.min(480, state.heat + active.heatGain);
    const nextIdx = state.missions.findIndex((m) => !m.completed);
    if (nextIdx >= 0) {
      state.activeMissionIndex = nextIdx;
      const nxt = state.missions[nextIdx];
      state.radioFeed.unshift({
        sender: "MIRA-9 (AI Fixer)",
        text: `Scored $${active.reward.toLocaleString()}! Heat at ${wantedStars(state.heat)}★. Next contract live in ${nxt.district}: ${nxt.title}.`,
        ts: `${Math.floor(state.elapsedSec)}s`,
      });
    } else {
      state.heat = 0;
      state.radioFeed.unshift({
        sender: "MIRA-9 (AI Fixer)",
        text: `ALL HEISTS CLEARED! Total haul: $${state.cash.toLocaleString()}. Radio me to generate fresh AI contracts!`,
        ts: `${Math.floor(state.elapsedSec)}s`,
      });
    }
  }

  // Autonomous AI Patrol Squad behavior (patrol -> pursue -> flank)
  for (let i = 0; i < state.patrols.length; i++) {
    const u = state.patrols[i];
    const dist = Math.hypot(p.x - u.x, p.y - u.y);
    if (stars >= 1 && dist < 560) {
      u.state = i % 2 === 1 && stars >= 2 ? "flank" : "pursue";
      const leadX = u.state === "flank" ? p.x + p.vx * 0.65 : p.x;
      const leadY = u.state === "flank" ? p.y + p.vy * 0.65 : p.y;
      const ang = Math.atan2(leadY - u.y, leadX - u.x);
      const spd = 165 + stars * 28;
      u.angle = ang;
      u.vx = Math.cos(ang) * spd;
      u.vy = Math.sin(ang) * spd;
    } else {
      u.state = "patrol";
      u.angle += Math.sin(state.elapsedSec * 0.7 + i * 2) * 0.6 * dt;
      u.vx = Math.cos(u.angle) * 95;
      u.vy = Math.sin(u.angle) * 95;
    }
    u.x = Math.max(30, Math.min(state.worldW - 30, u.x + u.vx * dt));
    u.y = Math.max(30, Math.min(state.worldH - 30, u.y + u.vy * dt));

    if (stars >= 1 && dist < 24) {
      p.hull = Math.max(10, p.hull - 14 * dt);
    }
  }
}

export async function askAiDirector(
  state: WorldState,
  playerPrompt: string,
  apiBaseUrl?: string,
  apiKey?: string,
): Promise<{ reply: string; spawnedMission?: MissionNode }> {
  const district = getDistrictName(state.player.x, state.player.y);
  const stars = wantedStars(state.heat);

  // Spawn dynamic AI contract if player asks for new job/heist/mission
  let spawned: MissionNode | undefined;
  if (/new|contract|heist|mission|job|target|vault|gpu/i.test(playerPrompt)) {
    const spots = [
      { d: "Apex Vault Plaza", x: 1420, y: 240, r: 42000 },
      { d: "Neon Harbor Docks", x: 310, y: 980, r: 36000 },
      { d: "Sunset Boulevard", x: 640, y: 210, r: 29000 },
      { d: "Skyline Helipad District", x: 1580, y: 960, r: 55000 },
    ];
    const pick = spots[Math.floor(Math.random() * spots.length)];
    spawned = {
      id: `ai-${Date.now()}`,
      title: `AI Contract: ${playerPrompt.slice(0, 34)}`,
      district: pick.d,
      x: pick.x,
      y: pick.y,
      reward: pick.r,
      heatGain: 105,
      completed: false,
    };
    state.missions.push(spawned);
    state.activeMissionIndex = state.missions.length - 1;
  }

  if (/bribe|clear|heat|escape|jam/i.test(playerPrompt) && state.cash >= 2000) {
    state.cash -= 2000;
    state.heat = Math.max(0, state.heat - 180);
    return {
      reply: `Wired $2,000 to our grid hacker in ${district}. Patrol transponders spoofed — Wanted level dropped to ${wantedStars(state.heat)}★!`,
      spawnedMission: spawned,
    };
  }

  if (apiBaseUrl && apiKey) {
    try {
      const r = await fetch(apiBaseUrl.replace(/\/$/, "") + "/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are MIRA-9, a witty cyberpunk Vice-City heist AI fixer. Reply in 2 punchy sentences. Player is in ${district}, Cash=$${state.cash}, Wanted=${stars} stars.`,
            },
            { role: "user", content: playerPrompt },
          ],
          max_tokens: 90,
        }),
      });
      if (r.ok) {
        const j = await r.json();
        const txt = j?.choices?.[0]?.message?.content?.trim();
        if (txt) return { reply: txt, spawnedMission: spawned };
      }
    } catch {
      // fall through to contextual AI Director
    }
  }

  if (spawned) {
    return {
      reply: `Locking custom AI contract in ${spawned.district} ($${spawned.reward.toLocaleString()} payout). Hit SHIFT nitro through the avenues — patrol drones are sweeping at ${stars}★!`,
      spawnedMission: spawned,
    };
  }

  return {
    reply: `Copy from ${district} (Cash: $${state.cash.toLocaleString()}, Heat: ${stars}★). Tell me "new GPU heist" to generate a dynamic contract or "jam heat" ($2k) to wipe patrol radar!`,
  };
}
