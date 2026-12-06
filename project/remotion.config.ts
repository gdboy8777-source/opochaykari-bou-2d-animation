import { Config } from "@remotion/cli/config";

Config.setEntryPoint("./src/remotion/index.ts");
Config.setChromiumOpenGlRenderer("angle");
Config.setOverwriteOutput(true);
