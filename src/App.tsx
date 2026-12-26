import React, { useEffect, useRef, useState } from "react";
import { Compass, DollarSign, Flame, Radio, RotateCcw, Send, Sparkles } from "lucide-react";
import { askAiDirector, createWorld, getDistrictName, stepWorld, wantedStars, type DriveInput, type WorldState } from "./game/world";

const VIEW_W = 920;
const VIEW_H = 540;

function renderCity(ctx: CanvasRenderingContext2D, w: WorldState): void {
  const camX = Math.max(0, Math.min(w.worldW - VIEW_W, w.player.x - VIEW_W / 2));
  const camY = Math.max(0, Math.min(w.worldH - VIEW_H, w.player.y - VIEW_H / 2));

  // Neon asphalt
  ctx.fillStyle = "#10081e";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  ctx.translate(-camX, -camY);

  // Avenue road grid lines
  ctx.strokeStyle = "rgba(0, 240, 255, 0.12)";
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 14]);
  for (let gx = 40; gx < w.worldW; gx += 260) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, w.worldH); ctx.stroke();
  }
  for (let gy = 30; gy < w.worldH; gy += 240) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w.worldW, gy); ctx.stroke();
  }
  ctx.setLineDash([]);

  // Skidmarks
  for (const sk of w.skids) {
    ctx.strokeStyle = `rgba(255, 46, 147, ${Math.min(0.6, sk.life / 2.2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sk.x1, sk.y1); ctx.lineTo(sk.x2, sk.y2); ctx.stroke();
  }

  // Neon city blocks
  for (const b of w.blocks) {
    ctx.fillStyle = "#1a0d30";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(b.x + 12, b.y + 12, b.w - 24, b.h - 24);
  }

  // Active Mission Beacon
  const active = w.missions[w.activeMissionIndex];
  if (active && !active.completed) {
    const pulse = 26 + Math.sin(w.elapsedSec * 5) * 9;
    ctx.strokeStyle = "#ffb800";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(active.x, active.y, pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(255, 184, 0, 0.25)";
    ctx.beginPath(); ctx.arc(active.x, active.y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffb800";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`★ ${active.title}`, active.x, active.y - 34);
  }

  // AI Patrol Drones/Cars
  for (const u of w.patrols) {
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.rotate(u.angle);
    ctx.fillStyle = u.state === "patrol" ? "#64748b" : "#f43f5e";
    ctx.fillRect(-13, -8, 26, 16);
    if (u.state !== "patrol") {
      ctx.fillStyle = Math.floor(w.elapsedSec * 10) % 2 === 0 ? "#00f0ff" : "#ff2e93";
      ctx.fillRect(-3, -6, 6, 12);
    }
    ctx.restore();
  }

  // Player Vice-GT Sports Car
  const p = w.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.shadowColor = "#00f0ff";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#00f0ff";
  ctx.fillRect(-16, -9, 32, 18);
  ctx.fillStyle = "#ff2e93";
  ctx.fillRect(6, -7, 8, 14);
  ctx.restore();
  ctx.shadowBlur = 0;

  ctx.restore();

  // Mini-Map Radar (Bottom Right)
  const mw = 168, mh = 112;
  const mx = VIEW_W - mw - 14, my = VIEW_H - mh - 14;
  ctx.fillStyle = "rgba(12, 4, 22, 0.85)";
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = "#00f0ff";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(mx, my, mw, mh);
  if (active && !active.completed) {
    ctx.fillStyle = "#ffb800";
    ctx.beginPath();
    ctx.arc(mx + (active.x / w.worldW) * mw, my + (active.y / w.worldH) * mh, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const u of w.patrols) {
    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(mx + (u.x / w.worldW) * mw - 2, my + (u.y / w.worldH) * mh - 2, 4, 4);
  }
  ctx.fillStyle = "#00f0ff";
  ctx.beginPath();
  ctx.arc(mx + (p.x / w.worldW) * mw, my + (p.y / w.worldH) * mh, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldState>(createWorld());
  const inputRef = useRef<DriveInput>({ accel: false, brake: false, left: false, right: false, nitro: false });

  const [hud, setHud] = useState({ cash: 2500, stars: 0, district: "Sunset Boulevard", nitro: 100, cleared: 0, mission: "Intercept Syndicate Crypto Van" });
  const [radio, setRadio] = useState(worldRef.current.radioFeed);
  const [prompt, setPrompt] = useState("Generate a high-stakes GPU warehouse heist!");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") inputRef.current.accel = true;
      if (k === "s" || k === "arrowdown") inputRef.current.brake = true;
      if (k === "a" || k === "arrowleft") inputRef.current.left = true;
      if (k === "d" || k === "arrowright") inputRef.current.right = true;
      if (k === "shift") inputRef.current.nitro = true;
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") inputRef.current.accel = false;
      if (k === "s" || k === "arrowdown") inputRef.current.brake = false;
      if (k === "a" || k === "arrowleft") inputRef.current.left = false;
      if (k === "d" || k === "arrowright") inputRef.current.right = false;
      if (k === "shift") inputRef.current.nitro = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let tick = 0;
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      stepWorld(worldRef.current, dt, inputRef.current);
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) renderCity(ctx, worldRef.current);
      tick += dt;
      if (tick > 0.12) {
        tick = 0;
        const w = worldRef.current;
        const act = w.missions[w.activeMissionIndex];
        setHud({
          cash: w.cash,
          stars: wantedStars(w.heat),
          district: getDistrictName(w.player.x, w.player.y),
          nitro: Math.round(w.player.nitro),
          cleared: w.contractsCleared,
          mission: act && !act.completed ? `${act.title} (${act.district})` : "All Contracts Complete — Radio MIRA-9!",
        });
        setRadio([...w.radioFeed.slice(0, 8)]);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const sendRadio = async (override?: string) => {
    const q = (override ?? prompt).trim();
    if (!q || busy) return;
    setBusy(true);
    const w = worldRef.current;
    w.radioFeed.unshift({ sender: "YOU", text: q, ts: `${Math.floor(w.elapsedSec)}s` });
    const res = await askAiDirector(w, q);
    w.radioFeed.unshift({ sender: "MIRA-9 (AI Fixer)", text: res.reply, ts: `${Math.floor(w.elapsedSec)}s` });
    setRadio([...w.radioFeed.slice(0, 8)]);
    if (!override) setPrompt("");
    setBusy(false);
  };

  return (
    <div className="wrap">
      <header className="hdr">
        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: "linear-gradient(135deg,#ff2e93,#00f0ff)", display: "grid", placeItems: "center", fontWeight: 900, color: "#0c0416" }}>VP</div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
              <h1 style={{ margin: 0, fontSize: 19 }}>VICE PROTOCOL — AI Open-City Heist Sandbox</h1>
              <span className="pill">LabLab.ai Ultimate AI Game Hackathon (PS5 Pro + GTA VI)</span>
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              [WASD / Arrows] Drive · [SHIFT] Nitro Drift · Talk live to MIRA-9 AI Mission Director to spawn contracts &amp; hack patrol radar
            </div>
          </div>
        </div>
        <button className="btn" onClick={() => { worldRef.current = createWorld(); setRadio([...worldRef.current.radioFeed]); }}>
          <RotateCcw size={14} /> Reset City
        </button>
      </header>

      <div className="layout">
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 10 }}>
            <div className="card" style={{ padding: "8px 12px" }}>
              <div style={{ fontSize: 11, color: "var(--muted)" }}><DollarSign size={11} /> HAUL</div>
              <div className="mono" style={{ fontSize: 19, fontWeight: 800, color: "#34d399" }}>${hud.cash.toLocaleString()}</div>
            </div>
            <div className="card" style={{ padding: "8px 12px" }}>
              <div style={{ fontSize: 11, color: "var(--muted)" }}><Flame size={11} /> WANTED HEAT</div>
              <div style={{ fontSize: 18, color: "var(--gold)" }}>{"★".repeat(hud.stars)}{"☆".repeat(5 - hud.stars)}</div>
            </div>
            <div className="card" style={{ padding: "8px 12px" }}>
              <div style={{ fontSize: 11, color: "var(--muted)" }}><Compass size={11} /> DISTRICT</div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--cyan)", marginTop: 3 }}>{hud.district}</div>
            </div>
            <div className="card" style={{ padding: "8px 12px" }}>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>NITRO BOOST</div>
              <div className="mono" style={{ fontSize: 19, fontWeight: 800, color: "var(--pink)" }}>{hud.nitro}%</div>
            </div>
          </div>

          <div style={{ borderRadius: 14, overflow: "hidden", border: "2px solid var(--pink)", boxShadow: "0 0 28px rgba(255,46,147,0.28)" }}>
            <canvas ref={canvasRef} width={VIEW_W} height={VIEW_H} style={{ width: "100%", display: "block" }} />
          </div>
          <div className="mono" style={{ marginTop: 8, fontSize: 12.5, color: "var(--gold)" }}>
            ACTIVE CONTRACT: {hud.mission} ({hud.cleared} cleared)
          </div>
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 520 }}>
          <div>
            <h2 style={{ margin: "0 0 8px", fontSize: 15, display: "flex", alignItems: "center", gap: 6 }}>
              <Radio size={15} color="#ff2e93" /> MIRA-9 · Living AI Mission Director
            </h2>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
              <button className="btn" style={{ padding: "5px 9px", fontSize: 11.5 }} onClick={() => sendRadio("Generate a new GPU vault heist contract")}>
                <Sparkles size={12} /> Spawn AI Heist
              </button>
              <button className="btn" style={{ padding: "5px 9px", fontSize: 11.5 }} onClick={() => sendRadio("Jam heat radar ($2k)")}>
                Jam Patrol Radar (-$2k)
              </button>
            </div>
            <div style={{ display: "grid", gap: 8, maxHeight: 360, overflowY: "auto" }}>
              {radio.map((m, i) => (
                <div key={i} style={{ padding: "8px 10px", borderRadius: 9, background: "var(--panel-2)", border: "1px solid var(--border)", fontSize: 12.5 }}>
                  <div className="mono" style={{ fontSize: 10.5, color: m.sender === "YOU" ? "var(--cyan)" : "var(--pink)", fontWeight: 800 }}>
                    {m.sender} · {m.ts}
                  </div>
                  <div style={{ marginTop: 3, lineHeight: 1.45 }}>{m.text}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", gap: 7, marginTop: 10 }}>
            <input
              className="input"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendRadio()}
              placeholder="Radio MIRA-9 for contracts or intel..."
            />
            <button className="btn btn-vice" disabled={busy} onClick={() => sendRadio()}><Send size={13} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
