// 从各版本介绍页（change/vX.Y.md）取出「功能亮点」。写法见 CONTRIBUTING.md。
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseHeading, parseVersionHeading, toText } from "./parse.mjs";

const PAGE = /^v(\d+\.\d+)\.md$/;
const FRONT_MATTER = /^---\n[\s\S]*?\n---\n/;
// {/* changelog: 1.4.0-beta.1 */} 把所在小节归到指定版本
const TARGET = /^\/\*\s*changelog:\s*(\S+)\s*\*\/$/;

const hasImage = (node) => node.type === "image" || (node.children ?? []).some(hasImage);

/** @returns {Map<string, {version: string, title: string, refs: object[], nodes: object[]}[]>} 版本 → 亮点 */
export function readHighlights(dir, parse) {
  const byVersion = new Map();
  if (!existsSync(dir)) return byVersion;
  for (const name of readdirSync(dir).filter((n) => PAGE.test(n))) {
    const nodes = parse(readFileSync(join(dir, name), "utf8").replace(FRONT_MATTER, ""));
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
