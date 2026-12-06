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

const sceneStart = i => i === 0 ? 0 : An[wa[i].u0].s;
const sceneEnd = i => i === wa.length - 1 ? Vr : sceneStart(i + 1);
export { wa, An, Gh, l6, Vr, Fy, Wh, sceneStart, sceneEnd };
