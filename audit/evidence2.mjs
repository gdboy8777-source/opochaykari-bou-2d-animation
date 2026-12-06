import fs from "fs";
const { wa, An, Gh, Vr, Fy, Wh, sceneStart, sceneEnd } = (await import("./harness_data.mjs"));

console.log("--- scene 22 discovery: ma keys");
const sc22 = wa[21];
const ma = sc22.actors.find(a => a.id === "ma");
for (const k of ma.keys) console.log(`  f=${k.f} x=${Math.round(k.x)} y=${Math.round(k.y)} scale=${k.scale} walk=${!!k.walk} sit=${!!k.sit}`);

console.log("\n--- scene 16 bank: jalal & rehana keys");
const sc16 = wa[15];
for (const id of ["jalal", "rehana", "clerk"]) {
  const a = sc16.actors.find(x => x.id === id);
  if (!a) continue;
  console.log(` ${id}:`);
  for (const k of a.keys) console.log(`    f=${k.f} x=${Math.round(k.x)} y=${Math.round(k.y)} walk=${!!k.walk} sit=${!!k.sit}`);
}

console.log("\n--- short units (<0.8s) with text:");
for (const i of [33, 45, 52, 56, 58, 72, 80, 89, 129, 181, 184, 189, 211]) console.log(`  #${i} (${An[i].e - An[i].s}f) [${An[i].kind}] "${An[i].text}"`);

console.log("\n--- letter units 151-157 text:");
for (let i = 151; i <= 157; i++) console.log(`  #${i} [${An[i].kind}] (${An[i].s}-${An[i].e}) "${An[i].text}"`);

console.log("\n--- accident units 109-114:");
for (let i = 109; i <= 114; i++) console.log(`  #${i} (${An[i].s}-${An[i].e}) "${An[i].text}"`);

console.log("\n--- title insert in scene 1:");
const t1 = wa[0].inserts.find(x => x.kind === "title");
console.log(`  f ${t1.f0}-${t1.f1} = ${((t1.f1 - t1.f0) / Fy).toFixed(1)}s`);

console.log("\n--- scene 25 treatment & 23 bedside & 22 discovery camera:");
[[24, "treatment"], [22, "bedside"], [21, "discovery"], [6, "kitchen"]].forEach(([i, n]) => {
  const s = wa[i];
  console.log(`  ${i + 1}. ${s.id} [${sceneStart(i)}-${sceneEnd(i)}] ${((sceneEnd(i) - sceneStart(i)) / Fy).toFixed(1)}s cam keys=${(s.cam ?? []).length} actors=${s.actors.map(a => a.id).join(",")}`);
});

console.log("\n--- dialogue units + who (for report sample):");
let cnt = 0;
for (const [k, v] of Object.entries(Gh)) {
  if (v.letter || v.none) continue;
  const i = Number(k);
  if (An[i].kind === "dialogue" && cnt++ < 8) console.log(`  #${i} ${v.who}→${v.to}: "${An[i].text.slice(0, 40)}"`);
}

console.log("\n--- passbook insert of scene 21 (line 5936) context: unit 187");
console.log(`  unit 187: ${An[187].s}-${An[187].e} (${((An[187].e - An[187].s) / Fy).toFixed(1)}s) "${An[187].text.slice(0, 60)}"`);
const ins187 = wa[20].inserts[0];
console.log(`  insert f ${ins187.f0}-${ins187.f1} → starts ${(ins187.f0 - An[187].s) / Fy}s into unit`);

console.log("\n--- mouth window vs next unit start (lip flap into gap):");
let flick = 0;
for (let i = 0; i < An.length - 1; i++) {
  if (Gh[i] && !Gh[i].letter && !Gh[i].none && Gh[i + 1]) {
    const mouthOff = An[i].e + 3, nextOn = An[i + 1].s;
    if (nextOn <= mouthOff && (Gh[i].who !== Gh[i + 1].who)) flick++;
  }
}
console.log("  instant speaker switch cases:", flick);

// bubble abrupt cut cases (fade incomplete)
const cuts = [];
for (let i = 0; i < An.length - 1; i++) {
  if (An[i + 1].s - 4 < An[i].e + 14) cuts.push(i);
}
console.log("\n--- bubbles cut abruptly (next starts before fade-out completes):", cuts.length, "cases:", cuts.join(","));
