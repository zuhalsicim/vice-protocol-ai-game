# 🌴🚗 VICE PROTOCOL — AI-Driven Open-City Dynamic Heist Sandbox

> **Starfield Labs / LabLab.ai Ultimate AI Game Hackathon Submission (Top Prize: PS5 Pro + GTA VI — Deadline Jan 31, 2027)**  
> **Play Live Instantly**: https://vice-protocol-game.sicimzuhal.workers.dev  
> **Recorded Gameplay Video (`v1.0.0`)**: https://github.com/zuhalsicim/vice-protocol-ai-game/releases/tag/v1.0.0  
> A 60fps Vice-Neon open-city driving & dynamic heist sandbox inspired by *GTA VI*, powered by **MIRA-9**, a living AI Mission Director that dynamically generates contracts, reacts to your city district and wanted heat, and lets you radio custom heist plans or bribe/jam autonomous flanking patrol squads in real time.

![VICE PROTOCOL Live City](docs/screenshot.png)

## 🤖 AI Tools & Models Disclosure (Official Hackathon Rule Compliance)
Per the **Ultimate AI Game Hackathon** main rule (*"put it in your README: which tools and models you used, and what each one did"*):

| Tool / Model | Role in Building & Running VICE PROTOCOL |
|---|---|
| **Google Antigravity (Gemini Coding Agent)** | Co-engineered the 60fps HTML5 Canvas open-city world, vehicle drift physics (`src/game/world.ts`), building collision geometry, flanking patrol AI state machine, Vitest automated unit tests, and Cloudflare Workers edge deployment. |
| **MIRA-9 Dynamic AI Mission Director (`src/game/mira.ts`)** | In-game AI fixer & mission generator supporting live OpenAI-compatible LLM inference (plus deterministic zero-latency offline fallback) to parse free-form player radio commands, spawn custom district heist contracts, and dynamically adjust patrol radar & wanted heat escalation. |
| **Procedural Audio & World Synthesis** | Zero-external-asset WebAudio + procedural neon skyline rendering in TypeScript/Canvas for instant browser playability without copyright-restricted textures or audio clips. |

## Four Side Quests Covered
- **World Design**: Multi-district Vice-Neon city grid (Sunset Boulevard, Neon Docks, Tech Corridor, Downtown Spire) with dynamic beacons and street corridors.
- **Game Mechanics**: Arcade-drift momentum physics, Nitro boost (`SHIFT`), dynamic heist extraction zones, wanted-heat escalation (`1–5 stars`), and active radar jamming (`-$2k`).
- **Controls**: Tight zero-latency `WASD` / Arrow driving + `SHIFT` Nitro drift + one-click radio commands.
- **Characters**: Autonomous flanking police patrol units + **MIRA-9** reactive AI Mission Director responding live to player district, haul, and custom heist prompts.

## Quickstart
```bash
npm install
npm test
npm run dev
```
