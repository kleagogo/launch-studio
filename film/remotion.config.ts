import path from "node:path";
import { Config } from "@remotion/cli/config";

Config.setEntryPoint("./src/index.ts");
Config.overrideWebpackConfig((config) => {
  return {
    ...config,
    resolve: {
      ...config.resolve,
      alias: {
        ...(config.resolve?.alias ?? {}),
        "@": path.join(process.cwd(), "src"),
      },
    },
  };
});
