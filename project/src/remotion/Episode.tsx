import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import "./fonts";
import "./fixes.js"; // animator fix layer — must run before first render
import { SceneComponent } from "./episodeData.js";

/**
 * The episode: narration audio (frame-aligned 18:43 WAV) + the full
 * cut-paper scene engine from the deployed build, with all audit fixes applied.
 */
export const Episode: React.FC = () => (
  <AbsoluteFill style={{ background: "#120d1c" }}>
    <Audio src={staticFile("narration.wav")} />
    <SceneComponent />
  </AbsoluteFill>
);
