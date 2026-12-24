import { fileURLToPath } from "node:url";

export { changelogRemark } from "./remark.mjs";

/** @returns {import("@docusaurus/types").Plugin} */
export default function changelogPlugin() {
  return {
    name: "changelog",
    configureWebpack: () => ({
      module: {
        rules: [
          {
            test: /[\\/]change[\\/](index|beta-changelog)\.md$/,
            enforce: "pre",
            loader: fileURLToPath(new URL("./dependencies-loader.cjs", import.meta.url)),
          },
        ],
      },
    }),
  };
}
