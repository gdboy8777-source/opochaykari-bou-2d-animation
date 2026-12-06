// ─────────────────────────────────────────────────────────────────────────────
// ANIMATOR FIX LAYER — applied to the scene data at import time.
// Every mutation below fixes a verified finding from the animation audit.
// Units/scenes are mutated in place so all y()/oe() index references stay valid.
// ─────────────────────────────────────────────────────────────────────────────
import { scenes as wa, units as An } from "./episodeData.js";

const byId = (id) => wa.find((s) => s.id === id);
const actor = (sc, id) => sc.actors.find((a) => a.id === id);
const FPS = 30;

// ── FIX 1 (HIGH): camera shows past the painted backdrop → black band at 8:22
// night-work last camera key cx 1500 → 1440 keeps right edge (2313) inside the
// 2320-wide backdrop.
{
  const sc = byId("night-work");
  const last = sc.cam[sc.cam.length - 1];
  if (last.cx === 1500) last.cx = 1440;
}

// ── FIX 2 (HIGH): বউ (rehana) stood directly on top of the lying husband's
// face in every hospital scene. Move her to the foot-end/side of the bed
// (jalal lies at x=1530, head center x≈1175, body ends x≈1530).
{
  // scene 1 "open": standing beside the bed
  const r1 = actor(byId("open"), "rehana");
  for (const k of r1.keys) if (k.x === 1180) k.x = 1740;
  // scene 21 "hospital": standing beside the bed
  const r2 = actor(byId("hospital"), "rehana");
  for (const k of r2.keys) if (k.x === 1190) k.x = 1740;
  // scene 22 "discovery": standing keys → 1740; final sit → foot-end of mattress
  const r3 = actor(byId("discovery"), "rehana");
  for (const k of r3.keys) if (k.x === 1190) k.x = 1740;
  const sitKey = r3.keys.find((k) => k.sit && k.x === 1210);
  if (sitKey) sitKey.x = 1700;
  // walk start for that sit move: begin 49f earlier so speed stays ≤ ~10 px/f
  const preWalk = r3.keys.find((k) => k.f === 22639 && k.x === 880);
  if (preWalk) preWalk.f = 22590;
  // scene 22 narrator stood over jalal's body → shift to the far right side
  const n3 = actor(byId("discovery"), "narrator");
  for (const k of n3.keys) if (k.x === 1380) k.x = 1930;
  // scene 23 "bedside": sitting on the mattress foot-end (was on the patient's face)
  const r4 = actor(byId("bedside"), "rehana");
  for (const k of r4.keys) if (k.sit && k.x === 1210) k.x = 1700;
  // scene 25 "treatment": same fix
  const r5 = actor(byId("treatment"), "rehana");
  for (const k of r5.keys) if (k.sit && k.x === 1210) k.x = 1700;
}

// ── FIX 3 (MEDIUM): teleport-speed walks (≥ 20 px/frame) — stretch durations
// so the walk cycle is readable (≤ ~12 px/f; emergency runs capped at ~18).
const WALK_FIXES = [
  // [sceneId, actorId, destinationKeyF (old), newDestinationF]
  ["open", "ma", 167, 197],            // 480px / 66f = 7.3
  ["wedding", "jalal", 2434, 2494],    // 1280px / 108f = 11.9
  ["wedding", "rehana", 2434, 2494],   // 1250px / 108f = 11.6
  ["work", "jalal", 2660, 2668],       // 1300px / 110f = 11.8
  ["ledger-kitchen", "rehana", 3454, 3507], // 1210px / 101f = 12.0
  ["wages", "jalal", 3732, 3758],      // 1180px / 98f = 12.0
  ["kitchen", "rehana", 4687, 4713],   // 1320px / 110f = 12.0
  ["remit-a", "ma", 6898, 6932],       // 840px / 70f = 12.0
  ["bazaar", "rehana", 12116, 12131],  // scene-bounded: 1600px / 96f = 16.7
  ["bank", "jalal", 13090, 13151],     // 1450px / 121f = 12.0
  ["bank", "rehana", 13108, 13125],    // 1140px / 95f = 12.0
  ["discovery", "sohel", 18807, 18893],// 1060px / 86f = 12.3
  ["home-again", "jalal", 27105, 27141], // 1300px / 108f = 12.0
  ["home-again", "rehana", 27123, 27172], // 1670px / 139f = 12.0
  ["two-books", "narrator", 30430, 30454], // 1580px / 132f = 12.0
];
for (const [sid, aid, oldF, newF] of WALK_FIXES) {
  const k = actor(byId(sid), aid).keys.find((k2) => k2.f === oldF);
  if (!k) throw new Error(`walk-fix target missing: ${sid}/${aid}@${oldF}`);
  k.f = newF;
}
// passbook-keeper: exit walk previously ran 1670px in 39f AND ended after the
// scene cut. Start earlier, end just before the scene end (15.8 px/f hurry-exit).
{
  const ks = actor(byId("passbook-keeper"), "jalal").keys;
  const hold = ks.find((k) => k.f === 14426);
  const exit = ks.find((k) => k.f === 14465);
  hold.f = 14380;
  exit.f = 14486; // scene ends 14488 → he is gone before the cut
}
// night-work: entry walk stretched; exit walk rebuilt to finish before the cut
{
  const ks = actor(byId("night-work"), "jalal").keys;
  const entry = ks.find((k) => k.f === 14560);
  if (entry) entry.f = 14588; // 1340px / 100f = 13.4
  const hold = ks.find((k) => k.f === 15063);
  const exit = ks.find((k) => k.f === 15099);
  if (hold && exit) {
    hold.f = 14962;            // idle a bit shorter, then…
    exit.f = 15080;            // …1420px / 118f = 12.0, gone 6f before the cut
  }
}
// accident: rescuers ran in at 29.8 px/f and their settle key landed 73f after
// the scene had already cut. Run in (18 px/f, dramatic) and settle in-scene.
{
  const m1 = actor(byId("accident"), "man1").keys;
  const m1w = m1.find((k) => k.f === 16135);
  const m1s = m1.find((k) => k.f === 16374);
  if (m1w) m1w.f = 16171; // 1670px / 92f = 18.2 (running to the crash)
  if (m1s) m1s.f = 16291; // scene ends 16301
  const m2 = actor(byId("accident"), "man2").keys;
  const m2s = m2.find((k) => k.f === 16374);
  if (m2s) m2s.f = 16291;
}

// ── FIX 4 (MEDIUM): flash captions — units shown for <0.8s. Extend short
// units to ≥1.2s when the gap to the next unit allows (never creates overlap).
for (let i = 0; i < An.length; i++) {
  const u = An[i];
  const nxt = An[i + 1];
  const dur = u.e - u.s;
  if (dur < 36 && nxt && nxt.s - u.e >= 24) {
    u.e = Math.min(u.s + 36, nxt.s - 10);
  }
}

// ── FIX 5 (MEDIUM): dangling talk targets — the gaze fallback made characters
// stare at an empty screen offset because the addressee was not staged.
for (const [sid, aid] of [
  ["work", "jalal"], ["ledger-kitchen", "rehana"], ["remit-b", "nani"],
  ["bazaar", "rehana"], ["night-work", "jalal"], ["reflection", "rehana"],
]) {
  delete actor(byId(sid), aid).talk;
}

// ── FIX 6 (LOW): ma-alone gaze window ran 8 frames past the scene end.
{
  const ma = actor(byId("ma-alone"), "ma");
  for (const g of ma.gaze ?? []) if (g.f1 > 27033) g.f1 = 27033;
}

console.log("fixes applied:", WALK_FIXES.length + 3, "walk rows + bed blocking + camera band + captions + gaze/talk cleanup");

/* ============================================================
 * FIX-7 (audit M-5): unit 23 (idx 22) "full" field carries the
 * narrator prefix "ভাবি বলত," inside rehana's dialogue. Display
 * already uses the clean `text`; normalize `full` too so any
 * downstream consumer (TTS, transcript export) never speaks it.
 * ============================================================ */
{
  const u = An[22];
  if (!u || typeof u.full !== "string") throw new Error("FIX7: unit 22/23 not found");
  if (u.full.startsWith("ভাবি বলত,")) u.full = u.text;
}
