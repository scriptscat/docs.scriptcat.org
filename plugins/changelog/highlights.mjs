// 从各版本介绍页（change/vX.Y.md）取出「功能亮点」。写法见 CONTRIBUTING.md。
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseHeading, parseVersionHeading, toText } from "./parse.mjs";

const PAGE = /^v(\d+\.\d+)\.md$/;
// {/* changelog: 1.4.0-beta.1 */} 把所在小节归到指定版本
const TARGET = /^\/\*\s*changelog:\s*(\S+)\s*\*\/$/;

// Docusaurus 解析前会改写标题 id 和提示框标题，这里直接读原文，得自己处理：id 去掉，标题改成指令的写法
const prepare = (markdown) =>
  markdown
    .replace(/\r\n/g, "\n")
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replace(/^(#{2,6} .*?)[ \t]*\{#[^{}\n]+\}[ \t]*$/gm, "$1")
    .replace(/^([ \t]*:{3,}\w+)[ \t]+([^[{\s].*)$/gm, "$1[$2]");

const hasImage = (node) => node.type === "image" || (node.children ?? []).some(hasImage);

/** 介绍页用注释指定的版本。写错时那个亮点哪里都不显示，由 scripts/check-changelog.mjs 检查。 */
export const targetsIn = (markdown) => [...markdown.matchAll(/^\{(\/\*.*\*\/)\}\s*$/gm)].map((m) => m[1].match(TARGET)?.[1]).filter(Boolean);

/** @returns {Map<string, {version: string, title: string, refs: object[], nodes: object[]}[]>} 版本 → 亮点 */
export function readHighlights(dir, parse) {
  const byVersion = new Map();
  if (!existsSync(dir)) return byVersion;
  for (const name of readdirSync(dir).filter((n) => PAGE.test(n))) {
    const nodes = parse(prepare(readFileSync(join(dir, name), "utf8")));
    for (const highlight of parseIntroPage(nodes, name)) {
      byVersion.set(highlight.version, [...(byVersion.get(highlight.version) ?? []), highlight]);
    }
  }
  return byVersion;
}

export function parseIntroPage(nodes, name) {
  const highlights = [];
  let current;
  let grouped = false; // 正处在「## v0.17.0-beta.4」这种版本号标题下面
  for (const node of nodes) {
    if (node.type === "heading" && node.depth === 2) grouped = Boolean(parseVersionHeading(toText(node)));
    const starts = node.type === "heading" && (node.depth === 2 || (node.depth === 3 && grouped));
    if (starts && parseVersionHeading(toText(node))) {
      current = null;
    } else if (starts) {
      current = { version: null, ...parseHeading(node), nodes: [] };
      highlights.push(current);
    } else if (current) {
      const target = node.type === "mdxFlowExpression" && node.value.trim().match(TARGET);
      if (target) current.version = target[1];
      else current.nodes.push(node);
    }
  }

  // 只有列表的小节是「其它改进」这类汇总，更新列表里都有
  const worthy = highlights.filter((h) => h.nodes.some((node) => node.type !== "list"));
  const illustrated = worthy.some((h) => !h.version && h.nodes.some(hasImage));
  return worthy
    .filter((h) => h.version || illustrated)
    .map((h) => ({ ...h, version: h.version ?? `${name.match(PAGE)[1]}.0` }));
}
