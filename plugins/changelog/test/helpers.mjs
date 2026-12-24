import { createRequire } from "node:module";
import { readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { changelogRemark } from "../remark.mjs";

export const ROOT = new URL("../../..", import.meta.url).pathname;

// 用站点构建时的同一份 MDX 解析器，避免为测试另装依赖。它是 @docusaurus/mdx-loader 的依赖，
// pnpm 不提升间接依赖，所以沿着依赖链找过去。
const require = createRequire(import.meta.url);
export const coreRequire = createRequire(realpathSync(require.resolve("@docusaurus/core/package.json")));
const loader = realpathSync(coreRequire.resolve("@docusaurus/mdx-loader"));
const mdxEntry = join(loader.slice(0, loader.indexOf("/@docusaurus/mdx-loader/")), "@mdx-js/mdx/index.js");
const { createProcessor } = await import(pathToFileURL(mdxEntry).href);
const processor = createProcessor({ format: "mdx" });

export const toTree = (markdown) => processor.parse(markdown.replace(/^---\n[\s\S]*?\n---\n/, ""));

export const LOGS = {
  "zh stable": "docs/change/index.md",
  "zh beta": "docs/change/beta-changelog.md",
  "en stable": "i18n/en/docusaurus-plugin-content-docs/current/change/index.md",
  "en beta": "i18n/en/docusaurus-plugin-content-docs/current/change/beta-changelog.md",
};
export const readLog = (name) => readFileSync(join(ROOT, LOGS[name]), "utf8");
export const dir = dirname(new URL(import.meta.url).pathname);

export const text = (nodes) =>
  [nodes ?? []]
    .flat()
    .map((n) => n.value ?? text(n.children))
    .join("");

// 只运行更新日志插件本身，返回转换后的语法树
export const compile = (markdown, path) => {
  const tree = toTree(markdown);
  changelogRemark.call(processor, { locale: "zh-Hans" })(tree, { path });
  return tree;
};

export const find = (node, name, out = []) => {
  if (node.name === name) out.push(node);
  (node.children ?? []).forEach((child) => find(child, name, out));
  return out;
};
export const attr = (node, name) => {
  const a = node.attributes.find((x) => x.name === name);
  return typeof a?.value === "object" && a.value ? JSON.parse(a.value.value) : a?.value;
};

// 元数据放在 toc 导出里，正文与右侧目录共用
export const metaOf = (tree) => JSON.parse(tree.children.find((n) => n.type === "mdxjsEsm" && n.value.startsWith("export const toc")).value.replace(/^export const toc = |;$/g, ""))[0].changelog;
