import React from "react";
import { Composition } from "remotion";
import { Episode } from "./Episode";
import { durationInFrames, fps, width, height } from "./episodeData.js";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Episode"
    component={Episode}
    durationInFrames={durationInFrames}
    fps={fps}
    width={width}
    height={height}
    defaultProps={{}}
  />
);
