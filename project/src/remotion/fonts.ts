import { loadFont } from "@remotion/google-fonts/HindSiliguri";

// Bengali-capable font loaded through Remotion's delayRender — safe for rendering.
// Must match the family used inside the scene engine ("Hind Siliguri").
export const { fontFamily: FONT, waitUntilDone } = loadFont("normal", {
  weights: ["500", "600", "700"],
  subsets: ["bengali", "latin"],
});
