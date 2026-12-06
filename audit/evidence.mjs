import fs from "fs";
const { execSync } = await import("child_process");
// reuse the extraction by importing a modified runner: simplest — rerun extract and read findings.json plus a dump
const findings = JSON.parse(fs.readFileSync("/home/user/audit/findings.json", "utf8"));

// Re-run the eval harness inline (copy from extract.mjs via dynamic import trick)
const mod = await import("./harness_data.mjs");
const { wa, An, Gh, Vr, Fy, sceneStart, sceneEnd } = mod;

// 1. speech bubble overlap: bubble i visible until An[i].e+14; next from An[i+1].s-4
const overlaps = [];
for (let i = 0; i < An.length - 1; i++) {
  const endVis = An[i].e + 14, nextVis = An[i + 1].s - 4;
  if (nextVis < endVis) overlaps.push({ i, i1: i + 1, endVis, nextVis, gap: An[i + 1].s - An[i].e });
}
console.log("BUBBLE OVERLAPS (two bubbles simultaneously):", overlaps.length);
for (const o of overlaps) console.log(`  unit ${o.i}(e=${An[o.i].e}) → unit ${o.i1}(s=${An[o.i1].s}) gap ${o.gap}f — overlap ${o.endVis - o.nextVis}f`);

const gaps = An.slice(1).map((u, i) => u.s - An[i].e);
console.log("min unit gap:", Math.min(...gaps), "max:", Math.max(...gaps));

// 2. dump specific evidence
function dumpActor(sceneIdx, actorId) {
  const sc = wa[sceneIdx];
  const a = sc.actors.find(x => x.id === actorId);
  const s = sceneStart(sceneIdx), e = sceneEnd(sceneIdx);
  console.log(`\n--- scene ${sceneIdx + 1} "${sc.id}" [${s}-${e}] actor "${actorId}" keys:`);
  for (const k of a.keys) {
    console.log(`   f=${k.f} (${((k.f - s) / Fy).toFixed(1)}s into scene, ${(k.f / Fy).toFixed(1)}s abs) x=${Math.round(k.x)} y=${Math.round(k.y)} scale=${k.scale ?? 1} rot=${k.rot ?? 0} walk=${!!k.walk} sit=${!!k.sit}`);
  }
  if (a.pose) console.log("   poses:", JSON.stringify(a.pose));
  if (a.emo) console.log("   emo:", JSON.stringify(a.emo));
}
dumpActor(16, "jalal");   // passbook-keeper — 42.8px/f walk
dumpActor(17, "jalal");   // night-work — dead key + unreachable walk
dumpActor(19, "jalal");   // accident
dumpActor(22, "rehana");  // bedside overlapping poses
dumpActor(3, "jalal");    // family — last key walk:true

// 3. scenes with talk target missing — verify fallback
console.log("\n--- talk targets not in scene:");
wa.forEach((sc, i) => {
  const ids = new Set(sc.actors.map(a => a.id));
  for (const a of sc.actors) if (a.talk && !ids.has(a.talk)) console.log(`  scene ${i + 1} ${sc.id}: ${a.id}.talk="${a.talk}"`);
});

// 4. letter insert numbers
const L0 = 151, L1 = 157;
console.log(`\n--- letter: units ${L0}-${L1} frames ${An[L0].s}-${An[L1].e}`);
const disc = wa[21];
const letterIns = (disc.inserts ?? []).find(x => x.kind === "letter");
console.log(`letter insert f ${letterIns.f0}-${letterIns.f1} (scene 22 [${sceneStart(21)}-${sceneEnd(21)}])`);
console.log(`insert starts ${(letterIns.f0 - An[L0].s)}f before first letter unit; ends ${(letterIns.f1 - An[L1].e)}f after last`);

// 5. very short dialogue units specifically (kind dialogue)
const shortDlg = An.map((u, i) => ({ i, d: u.e - u.s, k: u.kind })).filter(x => x.d < 24);
console.log("\nshort units by kind:", shortDlg.map(x => `#${x.i}:${x.k}(${x.d}f)`).join(", "));

// 6. camera beyond backdrop full list
console.log("\n--- camera keys showing beyond painted backdrop (x -400..2320):");
wa.forEach((sc, i) => {
  (sc.cam ?? []).forEach(c => {
    const hw = 960 / c.z;
    if (c.cx - hw < -400 || c.cx + hw > 2320) console.log(`  scene ${i + 1} ${sc.id} f=${c.f}: visible x [${Math.round(c.cx - hw)}, ${Math.round(c.cx + hw)}] z=${c.z}`);
  });
});
