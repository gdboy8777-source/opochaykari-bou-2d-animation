import fs from "fs";

const src = fs.readFileSync("/home/user/site/app_code.js", "utf8").split("\n");

function slice(startMarker, endMarker, prepend = "var ") {
  const s = src.findIndex(l => l.includes(startMarker));
  const e = src.findIndex(l => l.includes(endMarker));
  if (s < 0 || e < 0 || e < s) throw new Error(`slice not found: ${startMarker} / ${endMarker} (${s},${e})`);
  return prepend + src.slice(s, e).join("\n");
}

function braceBlock(marker) {
  const lineIdx = src.findIndex(l => l.includes(marker));
  // go back to start of chain: find "const NAME = {" on that line
  let text = src.slice(lineIdx).join("\n");
  const start = text.indexOf("{");
  let depth = 0, end = -1;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (ch === "{" || ch === "(" || ch === "[") depth += ch === "{" || ch === "(" || ch === "[" ? 1 : 0;
    if (ch === "}" || ch === ")" || ch === "]") depth -= 1;
    if (depth === 0 && i > start) { end = i + 1; break; }
  }
  // walk back: braces only — redo simpler: count braces only
  depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "{") depth++;
    if (text[i] === "}") { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  return text.slice(start, end);
}

// deterministic hash stub (used only if scene data references mn)
const mn = (t, r) => { let h = 2166136261; const s = String(t) + "|" + String(r ?? 0); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };

const K = (t, r, o, i = {}) => ({ f: t, x: r, y: o, ...i });
const ee = (t, r, o, i) => ({ f: t, cx: r, cy: o, z: i });
const xe = (t, r, o, i) => ({ f0: t, f1: r, L: o, R: i });
const ke = (t, r, o = {}) => ({ id: t, keys: r, ...o });
const Tn = (t, r, o, i, s) => ({ f0: t, f1: r, kind: o, text: i, sub: s });
const Ae = (t, r, o = 1, i) => ({ f: t, sfx: r, vol: o, dur: i });
// minimal Remotion stubs
const lin = t => t;
const eo = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const cu = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const Ht = { linear: lin, quad: t => t * t, cubic: cu, in: e => e, out: e => e, inOut: e => t => t < .5 ? 2 * e(t) : 1 - 2 * (1 - e(t)) };
const Qt = (t, inp, out, opts = {}) => {
  if (t <= inp[0]) return out[0];
  if (t >= inp[inp.length - 1]) {
    if (opts.extrapolateRight === "clamp") return out[out.length - 1];
    return out[out.length - 1];
  }
  for (let i = 0; i < inp.length - 1; i++) {
    if (t >= inp[i] && t <= inp[i + 1]) {
      let h = (t - inp[i]) / Math.max(1e-6, inp[i + 1] - inp[i]);
      if (opts.extrapolateLeft === "clamp" && t < inp[i]) h = 0;
      const e = opts.easing ? opts.easing(h) : h;
      return out[i] + (out[i + 1] - out[i]) * e;
    }
  }
  return out[out.length - 1];
};

const dataCode = slice("Fe = (t, r) =>", "function df");
const sceneCode = slice("Zh = () => {", "const Ho = t =>");

let env = {};
try {
  env = new Function("K", "ee", "ke", "Tn", "Ae", "xe", "mn", "Qt", "Ht", `
    ${dataCode};
    ${sceneCode};
    return { wa, An, Gh, l6, Vr, Fy, Mj, Tj, y, oe, Je };
  `)(K, ee, ke, Tn, Ae, xe, mn, Qt, Ht);
} catch (err) {
  console.error("EVAL ERROR:", err.message);
  process.exit(1);
}

// character registry
const WhCode = braceBlock("const Wh = {");
const Oe = { ink: "#2b1d33", wall: "#ecdfcc", night: "#27345a", nightDeep: "#18203d", lamp: "#ffc97a", paper: "#fffaf0", shadow: "rgba(110,52,72,0.16)", blush: "#e8788a" };
const Wh = new Function("Oe", `return ${WhCode}`)(Oe);

const { wa, An, Gh, l6, Vr, Fy } = env;
const findings = [];
const P = (sev, cat, scene, msg) => findings.push({ sev, cat, scene, msg });

const sceneOf = f => {
  // frame -> scene index via Ho/By equivalent
  let idx = 0;
  for (let i = 0; i < wa.length; i++) {
    const s = i === 0 ? 0 : An[wa[i].u0]?.s;
    if (s == null) return -1;
  }
  return idx;
};

// scene boundaries (mirror Ho/By)
const sceneStart = i => i === 0 ? 0 : An[wa[i].u0].s;
const sceneEnd = i => i === wa.length - 1 ? Vr : sceneStart(i + 1);

// ---------- 1. timeline sanity ----------
P("info", "meta", "-", `Scenes: ${wa.length}, Units: ${An.length}, Total frames: ${Vr} (${(Vr / Fy / 60).toFixed(1)} min @ ${Fy}fps), env string len: ${l6.length}`);

if (l6.length < Vr) P("high", "lip-sync", "-", `l6 env string length ${l6.length} < Vr ${Vr} — frames beyond ${l6.length} reuse last lip amplitude value`);

if (An[0].s !== 0) P("high", "subtitle", "-", `First subtitle unit starts at frame ${An[0].s}, not 0`);
for (let i = 0; i < An.length; i++) {
  const u = An[i];
  if (u.e <= u.s) P("high", "subtitle", `unit ${i}`, `end ${u.e} <= start ${u.s} ("${u.text.slice(0, 30)}")`);
  if (i > 0 && u.s < An[i - 1].s) P("high", "subtitle", `unit ${i}`, `start ${u.s} < previous start ${An[i-1].s} — units not sorted`);
}
const lastU = An[An.length - 1];
if (lastU.e > Vr) P("high", "subtitle", `unit ${An.length-1}`, `ends at ${lastU.e} beyond total ${Vr}`);
if (Vr - lastU.e > 0) P("info", "subtitle", "-", `Tail silence: last unit ends ${lastU.e}, video ends ${Vr} (${((Vr-lastU.e)/Fy).toFixed(1)}s)`);

// very short units
const shorts = An.map((u, i) => ({ i, d: u.e - u.s })).filter(x => x.d < 24);
P("medium", "subtitle", "-", `${shorts.length} units shorter than 0.8s (flash captions): ${shorts.map(x => `#${x.i}(${x.d}f)`).join(", ")}`);

// unit kind values
const kinds = [...new Set(An.map(u => u.kind))];

// ---------- 2. attribution (Gh) vs units ----------
const whoIds = new Set(Object.keys(Wh));
const accentIds = new Set(Object.keys(TR_DEFS()));
function TR_DEFS() {
  return { ma: 1, rehana: 1, jalal: 1, narrator: 1, sohel: 1, doctor: 1, clerk: 1, girl: 1, nani: 1, man1: 1, man2: 1, woman1: 1 };
}
const dialogueUnits = An.map((u, i) => u.kind === "dialogue" ? i : -1).filter(i => i >= 0);
const missingGh = dialogueUnits.filter(i => !Gh[i]);
const letterUnits = Object.keys(Gh).filter(k => Gh[k].letter).map(Number);
const noneUnits = Object.keys(Gh).filter(k => Gh[k].none).map(Number);
P("info", "attribution", "-", `${dialogueUnits.length} dialogue units; ${missingGh.length} without Gh entry (no lip-sync/bubble)${missingGh.length ? ": " + missingGh.join(",") : ""}`);
for (const i of missingGh) P("high", "lip-sync", `unit ${i}`, `Dialogue unit without speaker attribution → mouth stays closed, no speech bubble: "${An[i].text.slice(0, 50)}"`);
for (const k of Object.keys(Gh)) {
  const i = Number(k);
  const u = An[i];
  if (!u) { P("high", "attribution", `unit ${i}`, "Gh references non-existent unit"); continue; }
  if (u.kind !== "dialogue" && !Gh[i].letter && !Gh[i].none) P("medium", "attribution", `unit ${i}`, `Lip-sync attributed to ${Gh[i].who} but unit kind is "${u.kind}" (narration) → mouth flaps on narration`);
  if (!whoIds.has(Gh[i].who)) P("high", "attribution", `unit ${i}`, `Unknown speaker id "${Gh[i].who}" (not in character registry)`);
  if (Gh[i].to && !whoIds.has(Gh[i].to)) P("high", "attribution", `unit ${i}`, `Unknown addressee id "${Gh[i].to}"`);
}

// letter window
const L0 = Math.min(...letterUnits), L1 = Math.max(...letterUnits);
P("info", "letter", "-", `Letter units: ${letterUnits.join(",")} (frames ${An[L0].s}–${An[L1].e}); NR() clamps letterUnit to 151–${L1}`);
const letterInserts = [];
for (const sc of wa) for (const ins of sc.inserts ?? []) if (ins.kind === "letter") letterInserts.push({ sc: sc.id, ins });
if (letterInserts.length === 0) P("high", "letter", "-", "Letter units marked but no 'letter' insert defined anywhere");
for (const { sc, ins } of letterInserts) {
  if (ins.f0 > An[L0].s - 4) P("high", "letter", sc, `Letter insert starts at frame ${ins.f0} but first letter unit starts ${An[L0].s} (caption suppressed during letter units → nothing on screen before ${ins.f0})`);
  if (ins.f1 < An[L1].e + 16) P("high", "letter", sc, `Letter insert ends at frame ${ins.f1} but letter text continues to ${An[L1].e} — letter vanishes while narration still reading`);
}
// any letter unit index beyond 157 → NR clamp would break
if (L1 > 157) P("high", "letter", "-", `NR() hardcodes clamp max 157 but letter units extend to ${L1}`);

// ---------- 3. per-scene validation ----------
const qu = ["rest", "chest", "wipe", "point", "up", "give", "hip", "reach", "face", "hold", "read", "wave"];
const validItems = ["ledger", "passbook", "paper", "bag", "notes", "sandal", "tools", "towel", "phone", "plate"];
const bgNames = ["hospital", "village", "yard", "kitchen", "room", "bank", "road", "accident"];
const grades = ["warm", "memory", "night", "cold", "none"];
const insertKinds = ["passbook", "ledger", "sandal", "notes", "amount", "letter", "title", "end"];
const emoNames = ["neutral", "happy", "worried", "grumpy", "surprised", "tired", "sad", "asleep"];

let prevEnd = 0;
wa.forEach((sc, i) => {
  const s = sceneStart(i), e = sceneEnd(i);
  const label = `${i + 1}. ${sc.id} [${s}–${e}]`;
  if (s <= prevEnd - 1) P("high", "timeline", label, `Scene starts at ${s} but previous scene ends at ${prevEnd} — overlap`);
  if (s > prevEnd) P("high", "timeline", label, `Gap between scenes: previous ends ${prevEnd}, this starts ${s} (${((s-prevEnd)/Fy).toFixed(1)}s black)`);
  prevEnd = e;
  if (!sc.name) P("medium", "meta", label, "Scene has no name");
  if (!bgNames.includes(sc.bg)) P("high", "meta", label, `Unknown background "${sc.bg}"`);
  if (sc.grade && !grades.includes(sc.grade)) P("high", "meta", label, `Unknown grade "${sc.grade}"`);
  if (!sc.actors || sc.actors.length === 0) P("high", "meta", label, "Scene has no actors");
  if (!sc.cam || sc.cam.length === 0) P("high", "camera", label, "Scene has no camera keys");
  const actorIds = new Set(sc.actors.map(a => a.id));
  for (const a of sc.actors) if (!whoIds.has(a.id)) P("high", "meta", label, `Unknown actor id "${a.id}"`);

  // camera
  const cam = sc.cam ?? [];
  for (let k = 0; k < cam.length; k++) {
    const c = cam[k];
    if (k > 0 && c.f <= cam[k - 1].f) P("high", "camera", label, `Camera key ${k} at f=${c.f} not after previous key f=${cam[k-1].f} — interpolation misbehaves`);
    if (c.f < s - 1) P("medium", "camera", label, `Camera key f=${c.f} before scene start ${s} — clamped, dead key`);
    if (c.f > e) P("medium", "camera", label, `Camera key f=${c.f} after scene end ${e} — never reached (dead key)`);
    if (!(c.z > 0.2 && c.z < 4)) P("high", "camera", label, `Camera zoom z=${c.z} out of sane range at f=${c.f}`);
    // visible area vs painted backdrop bounds (backdrop x -400..2320, y -400..1500)
    const halfW = 960 / c.z, halfH = 540 / c.z;
    if (c.cx - halfW < -400 || c.cx + halfW > 2320 || c.cy - halfH < -400 || c.cy + halfH > 1500)
      P("medium", "camera", label, `Camera key f=${c.f} shows beyond painted backdrop: rect x[${Math.round(c.cx-halfW)},${Math.round(c.cx+halfW)}] y[${Math.round(c.cy-halfH)},${Math.round(c.cy+halfH)}] → dark edges visible`);
  }
  if (cam.length && cam[cam.length - 1].f < e - Fy * 4) P("info", "camera", label, `Camera holds last pose for last ${((e - cam[cam.length-1].f)/Fy).toFixed(1)}s of scene (static shot)`);

  // actors
  for (const a of sc.actors) {
    const keys = a.keys ?? [];
    if (!keys.length) { P("high", "actor", label, `Actor "${a.id}" has no keyframes`); continue; }
    for (let k = 0; k < keys.length; k++) {
      const kf = keys[k];
      if (k > 0 && kf.f <= keys[k - 1].f) P("high", "actor", label, `"${a.id}" key ${k} f=${kf.f} <= previous f=${keys[k-1].f} — pose interpolation misbehaves`);
      if (kf.f > e) P("medium", "actor", label, `"${a.id}" key f=${kf.f} is after scene end ${e} — dead key`);
      if (kf.f < s - 2 && k > 0) P("medium", "actor", label, `"${a.id}" key f=${kf.f} before scene start ${s}`);
      const x = kf.x, y = kf.y;
      if (Math.abs(y ?? 0) > 1600 || Math.abs(x ?? 0) > 3000) P("high", "actor", label, `"${a.id}" key f=${kf.f} off-canvas far: x=${x} y=${y}`);
      if (kf.sit && Math.abs(kf.rot ?? 0) > 5) P("medium", "actor", label, `"${a.id}" key f=${kf.f} both sit and rot=${kf.rot} — conflicting pose`);
    }
    // first key visibility
    const first = keys[0];
    const offstage = first.x <= -420 || first.x >= 2340;
    if (first.f > s && !offstage) P("medium", "actor", label, `"${a.id}" first key at f=${first.f} (scene starts ${s}) but actor already visible on stage → pops in`);
    // walk flags
    for (let k = 0; k < keys.length - 1; k++) {
      const m = keys[k], p2 = keys[k + 1];
      if (p2.walk) {
        const dist = Math.abs(p2.x - m.x) + Math.abs(p2.y - m.y);
        const dur = Math.max(1, p2.f - m.f);
        if (dist <= 8) P("medium", "actor", label, `"${a.id}" walk flag on key f=${p2.f} but movement <8px — no walk cycle plays (dead flag)`);
        const speed = Math.abs(p2.x - m.x) / dur;
        if (speed > 12) P("medium", "actor", label, `"${a.id}" walks ${speed.toFixed(1)}px/frame between f=${m.f}→${p2.f} — likely too fast (teleport-y)`);
        if (dur > Fy * 20) P("info", "actor", label, `"${a.id}" single walk segment lasts ${(dur/Fy).toFixed(1)}s`);
        if (p2.f > e) P("medium", "actor", label, `"${a.id}" walk ends at f=${p2.f} after scene end ${e} — walk cycle unreachable`);
      }
    }
    if (keys[keys.length - 1].walk) P("medium", "actor", label, `"${a.id}" LAST key has walk:true — walk flag belongs on destination key of a segment; on final key it does nothing`);
    // emotions
    const emo = a.emo ?? [];
    for (let k = 0; k < emo.length; k++) {
      const [f, name] = emo[k];
      if (!emoNames.includes(name)) P("high", "actor", label, `"${a.id}" unknown emotion "${name}" at f=${f}`);
      if (k > 0 && f < emo[k - 1][0]) P("high", "actor", label, `"${a.id}" emo times not sorted (${emo[k-1][0]} → ${f})`);
      if (f > e) P("medium", "actor", label, `"${a.id}" emo at f=${f} after scene end — dead`);
    }
    if (emo.length && emo[0][0] > s) P("info", "actor", label, `"${a.id}" default emotion neutral until f=${emo[0][0]} (${((emo[0][0]-s)/Fy).toFixed(1)}s)`);
    // gaze
    for (const g of a.gaze ?? []) {
      if (g.f0 >= g.f1) P("high", "actor", label, `"${a.id}" gaze window f0=${g.f0} >= f1=${g.f1}`);
      const special = ["down", "up", "away", "awayL", "awayR"];
      if (!special.includes(g.at) && !actorIds.has(g.at)) P("high", "actor", label, `"${a.id}" gazes at "${g.at}" (f ${g.f0}–${g.f1}) who is NOT in this scene → head turns to screen origin (0,0)`);
      if (g.f1 > e + 2 || g.f0 > e) P("medium", "actor", label, `"${a.id}" gaze window f ${g.f0}–${g.f1} extends beyond scene end ${e}`);
    }
    // poses
    const byHand = { L: [], R: [] };
    for (const p2 of a.pose ?? []) {
      if (p2.f0 >= p2.f1) P("high", "actor", label, `"${a.id}" pose window f0=${p2.f0} >= f1=${p2.f1}`);
      for (const h of ["L", "R"]) {
        if (p2[h] && !qu.includes(p2[h])) P("high", "actor", label, `"${a.id}" unknown pose "${p2[h]}" (${h}) at f=${p2.f0}–${p2.f1}`);
        for (const other of byHand[h]) {
          if (p2.f0 < other.f1 && other.f0 < p2.f1) P("medium", "actor", label, `"${a.id}" overlapping ${h}-hand poses: f${other.f0}–${other.f1} (${other.L ?? other.R}) vs f${p2.f0}–${p2.f1} (${p2[h]}) → abrupt pose jump mid-overlap`);
        }
        if (p2[h]) byHand[h].push({ f0: p2.f0, f1: p2.f1, [h]: p2[h] });
      }
      if (p2.f0 > e || p2.f1 < s) P("medium", "actor", label, `"${a.id}" pose f${p2.f0}–${p2.f1} entirely outside scene ${s}–${e} — dead`);
    }
    // items
    for (const it of a.items ?? []) {
      if (it.f0 >= it.f1) P("high", "actor", label, `"${a.id}" item window f0=${it.f0} >= f1=${it.f1}`);
      if (it.hand !== "L" && it.hand !== "R") P("high", "actor", label, `"${a.id}" item hand "${it.hand}" invalid`);
      if (!validItems.includes(it.item)) P("high", "actor", label, `"${a.id}" item "${it.item}" has no SVG — renders nothing (valid: ${validItems.join(",")})`);
      if (it.f0 > e || it.f1 < s) P("medium", "actor", label, `"${a.id}" item f${it.f0}–${it.f1} outside scene — dead`);
      // two items same hand overlapping
      for (const it2 of (a.items ?? [])) {
        if (it2 !== it && it2.hand === it.hand && it2.f0 < it.f1 && it.f0 < it2.f1) P("medium", "actor", label, `"${a.id}" two items in ${it.hand} hand overlap: "${it.item}" & "${it2.item}"`);
      }
    }
    if (a.talk && !actorIds.has(a.talk)) P("medium", "actor", label, `"${a.id}" talk target "${a.talk}" not in scene → default gaze falls back to offset position`);
  }

  // inserts
  for (const ins of sc.inserts ?? []) {
    if (!insertKinds.includes(ins.kind)) P("high", "insert", label, `Unknown insert kind "${ins.kind}"`);
    if (ins.f0 >= ins.f1) P("high", "insert", label, `Insert "${ins.kind}" f0=${ins.f0} >= f1=${ins.f1}`);
    if ((ins.kind === "title" || ins.kind === "end") && !ins.text) P("high", "insert", label, `Insert "${ins.kind}" missing text`);
    if (ins.f0 < s - 1 || ins.f1 > e + 1) P("medium", "insert", label, `Insert "${ins.kind}" f${ins.f0}–${ins.f1} outside scene bounds ${s}–${e} — never shown / cut off`);
    // passbook insert sub highlight timing vs narration
    if (ins.kind === "passbook") {
      const hi = ins.sub;
      if (hi && !["name", "amount", "both"].includes(hi)) P("medium", "insert", label, `Passbook highlight "${hi}" not in [name, amount, both]`);
    }
  }
  // overlapping inserts
  const ins = sc.inserts ?? [];
  for (let x = 0; x < ins.length; x++) for (let y2 = x + 1; y2 < ins.length; y2++) {
    if (ins[x].f0 < ins[y2].f1 && ins[y2].f0 < ins[x].f1) P("medium", "insert", label, `Inserts "${ins[x].kind}" and "${ins[y2].kind}" overlap on screen f${Math.max(ins[x].f0,ins[y2].f0)}–${Math.min(ins[x].f1,ins[y2].f1)}`);
  }
  // cues
  const sfxSet = new Set();
  for (const c of sc.cues ?? []) {
    sfxSet.add(c.sfx);
    if (c.f > e) P("medium", "sfx", label, `Cue "${c.sfx}" at f=${c.f} after scene end ${e} — dead`);
    if (c.vol != null && (c.vol < 0 || c.vol > 1.5)) P("medium", "sfx", label, `Cue "${c.sfx}" volume ${c.vol} unusual`);
  }
  // dialogue attributed to absent characters
  const u0 = sc.u0, u1 = i === wa.length - 1 ? An.length - 1 : (wa[i + 1].u0 - 1);
  for (let u = u0; u <= u1; u++) {
    const g2 = Gh[u];
    if (g2 && !g2.letter && !g2.none && !actorIds.has(g2.who)) {
      P("medium", "blocking", label, `Dialogue unit ${u} spoken by "${g2.who}" who is not staged in this scene → caption fallback, mouth not visible: "${(An[u]?.text ?? "").slice(0, 40)}"`);
    }
  }
});

// ---------- 4. stage visibility: actor vs camera ----------
wa.forEach((sc, i) => {
  const s = sceneStart(i), e = sceneEnd(i);
  for (const a of sc.actors) {
    const keys = a.keys ?? [];
    if (!keys.length) continue;
    const last = keys[keys.length - 1];
    // approximate: evaluate position at scene midpoint with camera at midpoint
    const mid = Math.floor((s + e) / 2);
    const camAt = (f) => {
      const cam = sc.cam ?? [];
      if (!cam.length) return { cx: 960, cy: 540, z: 1 };
      if (f <= cam[0].f) return cam[0];
      const lastC = cam[cam.length - 1];
      if (f >= lastC.f) return lastC;
      let k = 0; while (k < cam.length - 2 && f >= cam[k + 1].f) k++;
      const m = cam[k], p2 = cam[k + 1];
      const h = (f - m.f) / Math.max(1, p2.f - m.f);
      const v = h * h * (3 - 2 * h);
      return { cx: m.cx + (p2.cx - m.cx) * v, cy: m.cy + (p2.cy - m.cy) * v, z: m.z + (p2.z - m.z) * v };
    };
    // check each keyframe: actor visible at own key time?
    for (const kf of keys) {
      const c = camAt(Math.min(kf.f, e - 1));
      const halfW = 960 / c.z, halfH = 540 / c.z;
      const vis = kf.x > c.cx - halfW - 100 && kf.x < c.cx + halfW + 100;
      const feetY = kf.y - (405) * (kf.scale ?? 1) * (Wh[a.id]?.size ?? 1); // chest anchor
      const visY = feetY > c.cy - halfH - 200 && kf.y < c.cy + halfH + 100;
      if (!vis && kf.f < e - 1) {
        // ignore if intentionally offstage entry/exit (first/last key)
        const isLast = kf === last;
        if (!isLast) P("low", "blocking", `${i + 1}. ${sc.id}`, `"${a.id}" key f=${kf.f} x=${kf.x} outside camera view (cam cx=${Math.round(c.cx)}, z=${c.z.toFixed(2)}) — check staging`);
      }
    }
  }
});

// ---------- 5. SFX inventory ----------
const allSfx = {};
wa.forEach(sc => (sc.cues ?? []).forEach(c => { allSfx[c.sfx] = (allSfx[c.sfx] ?? 0) + 1; }));
P("info", "sfx", "-", `SFX cues used: ${Object.entries(allSfx).map(([k, v]) => `${k}×${v}`).join(", ") || "none"}`);

// ---------- 6. per-scene dialogue coverage ----------
wa.forEach((sc, i) => {
  const s = sceneStart(i), e = sceneEnd(i);
  const inScene = An.filter(u => u.e > s && u.s < e);
  const silent = e - s - inScene.reduce((acc, u) => acc + (Math.min(e, u.e) - Math.max(s, u.s)), 0);
  if (inScene.length === 0) P("medium", "timeline", `${i + 1}. ${sc.id}`, `Scene ${((e-s)/Fy).toFixed(1)}s has NO narration/dialogue at all`);
  else if (silent / (e - s) > 0.35) P("low", "timeline", `${i + 1}. ${sc.id}`, `${((silent/Fy)).toFixed(1)}s of ${((e-s)/Fy).toFixed(1)}s scene has no speech (${(silent/(e-s)*100).toFixed(0)}% dead air)`);
});

// ---------- output ----------
const sevOrder = { high: 0, medium: 1, low: 2, info: 3 };
findings.sort((a, b) => sevOrder[a.sev] - sevOrder[b.sev]);
fs.writeFileSync("/home/user/audit/findings.json", JSON.stringify(findings, null, 2));
for (const f of findings) console.log(`[${f.sev.toUpperCase()}] [${f.cat}] ${f.scene} :: ${f.msg}`);
console.log(`\nTOTAL: ${findings.length} findings`);
