import { describe, expect, it } from "vitest";
import { askAiDirector, createWorld, stepWorld, wantedStars } from "../game/world";

describe("VICE PROTOCOL Open-City Engine", () => {
  it("drives car with drift + nitro boost and tracks district", () => {
    const w = createWorld();
    const x0 = w.player.x;
    for (let i = 0; i < 20; i++) stepWorld(w, 0.03, { accel: true, brake: false, left: false, right: false, nitro: true });
    expect(w.player.x).toBeGreaterThan(x0 + 40);
    expect(w.player.nitro).toBeLessThan(100);
  });

  it("completes contract on arrival, awards cash, and escalates wanted stars", () => {
    const w = createWorld();
    const m = w.missions[0];
    w.player.x = m.x;
    w.player.y = m.y;
    stepWorld(w, 0.02, { accel: false, brake: false, left: false, right: false, nitro: false });
    expect(m.completed).toBe(true);
    expect(w.cash).toBe(2500 + m.reward);
    expect(wantedStars(w.heat)).toBeGreaterThanOrEqual(1);
  });

  it("AI Mission Director dynamically spawns new heist contracts & jams radar", async () => {
    const w = createWorld();
    w.heat = 200;
    const beforeCount = w.missions.length;
    const r1 = await askAiDirector(w, "Spawn a new neon GPU heist contract");
    expect(r1.spawnedMission).toBeDefined();
    expect(w.missions.length).toBe(beforeCount + 1);

    const r2 = await askAiDirector(w, "jam heat radar");
    expect(r2.reply).toContain("spoofed");
    expect(w.heat).toBeLessThan(200);
  });
});
