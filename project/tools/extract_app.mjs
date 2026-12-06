#!/usr/bin/env node
/**
 * Builds src/remotion/episodeData.js from the deployed bundle:
 * - slices the app section out of the minified bundle
 * - swaps the inlined Google-Fonts loader for a plain font-family const
 * - prepends import shims (react / remotion) and appends exports
 */
import fs from "fs";

const raw = fs.readFileSync("/home/user/site/bundle.js", "utf8");

function cut(startMarker, endMarker, replacement) {
  const s = raw.indexOf(startMarker);
  if (s < 0) throw new Error("start marker not found: " + startMarker);
  const e = raw.indexOf(endMarker, s);
  if (e < 0) throw new Error("end marker not found: " + endMarker);
  const before = raw.slice(0, s);
  const after = raw.slice(e + endMarker.length);
  return { text: before + replacement + after, removed: raw.slice(s, e + endMarker.length).length };
}

let code = raw;

// 1. cut from start of app section to function _R (dev UI) — keep NR/Bu helpers
const APP_START = "const xj=.5*(Math.sqrt(3)-1)";
const APP_END = "function _R(){";
const s0 = code.indexOf(APP_START);
const e0 = code.indexOf(APP_END);
if (s0 < 0 || e0 < 0 || e0 < s0) throw new Error("app section bounds not found");
let app = code.slice(s0, e0);
console.log("app section chars:", app.length);

// 2. remove inline google-fonts loader (references bundle internals s9/u9/ba)
const FONT_START = "var Wj=t=>/^\\[\\d+\\]$/.test(t)";
const FONT_END = '=eR("normal",{weights:["500","600","700"],subsets:["bengali","latin"]}),';
{
  const s = app.indexOf(FONT_START);
  const e = app.indexOf(FONT_END);
  if (s < 0 || e < 0) throw new Error("font block markers not found");
  const removed = app.slice(s, e + FONT_END.length);
  if (!removed.includes('fontFamily:"Hind Siliguri"')) throw new Error("font block content mismatch");
  if ((removed.match(/ba\.startFontLoad/g) || []).length !== 1) throw new Error("font block sanity fail");
  app = app.slice(0, s) + 'const dn="Hind Siliguri",' + app.slice(e + FONT_END.length);
  console.log("font block removed chars:", removed.length);
}
// sanity: no references to removed internals remain
for (const bad of ["eR(", "Xj(", "startFontLoad", "delayRender"]) {
  if (app.includes(bad)) throw new Error("dangling reference after font removal: " + bad);
}

// 3. append exports
const EXPORTS = `;
export { wa as scenes, An as units, Gh as speakers, Vr as durationInFrames, li as fps, $n as width, Pn as height, OR as SceneComponent, Wh as characters, mn as rand };
`;
app += EXPORTS;

// 4. prepend import shims
const HEADER = `// AUTO-GENERATED from the deployed Arena build (see tools/extract_app.js)
import * as __react from "react";
import { jsx as __jsx, jsxs as __jsxs, Fragment as __Frag } from "react/jsx-runtime";
import { useCurrentFrame as __ucf, interpolate as __interp, spring as __spring, Easing as __easing, AbsoluteFill as __af, random as __random } from "remotion";
const d = __react, u = { jsx: __jsx, jsxs: __jsxs, Fragment: __Frag }, Br = __ucf, Qt = __interp, ii = __spring, Ht = __easing, yc = __af, mn = __random;
`;
app = HEADER + app;

fs.mkdirSync("/home/user/project/src/remotion", { recursive: true });
fs.writeFileSync("/home/user/project/src/remotion/episodeData.js", app);
console.log("written /home/user/project/src/remotion/episodeData.js");

// 5. caption-renderer patches (bubble fade + bottom-caption clamp) applied to raw text
const patches = [
  {
    name: "nR bubble end clamp",
    from: "p=r===0?s.e+12:s.e+14",
    to: "p=r===0?s.e+12:Math.min(s.e+14,Math.max(s.e+4,An[r+1]?An[r+1].s-2:1/0))",
  },
  {
    name: "nR bubble fade window",
    from: "A=Qt(t,[s.e+2,p],[1,0]",
    to: "A=Qt(t,[s.e+2,Math.max(s.e+4,p)],[1,0]",
  },
  {
    name: "d6 caption end clamp",
    from: "if(t<o.s-2||t>o.e+10)return null",
    to: "if(t<o.s-2||t>Math.min(o.e+10,Math.max(o.e+2,An[r+1]?An[r+1].s-2:1/0)))return null",
  },
  {
    name: "d6 caption fade window",
    from: "p=Qt(t,[o.e+2,o.e+10],[1,0]",
    to: "p=Qt(t,[o.e+2,Math.max(o.e+4,Math.min(o.e+10,An[r+1]?An[r+1].s-2:1/0))],[1,0]",
  },
];
let patched = app;
for (const p of patches) {
  const c = patched.split(p.from).length - 1;
  if (c !== 1) throw new Error(`patch "${p.name}" matches ${c} times (need exactly 1)`);
  patched = patched.replace(p.from, p.to);
  console.log("patched:", p.name);
}
fs.writeFileSync("/home/user/project/src/remotion/episodeData.js", patched);
console.log("patches applied OK");
