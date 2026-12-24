// 不经过 MDX 解析、直接从文本列出版本和条目数。侧栏（sidebars.js）和检查脚本要用，
// 那里拿不到语法树；条目数与 parse.mjs 的结果由测试保证一致。
import { parseVersionHeading } from "./parse.mjs";

/** 逐行给出代码块以外的内容和行号。 */
export function* contentLines(markdown) {
  let fenced = false;
  let number = 0;
  for (const line of markdown.split("\n")) {
    number++;
    if (/^\s*```/.test(line)) fenced = !fenced;
    else if (!fenced) yield [line, number];
  }
}

export function listVersions(markdown) {
  const releases = [];
  for (const [line] of contentLines(markdown)) {
    if (line.startsWith("## ")) {
      const title = line.slice(3).trim();
      releases.push({ ...(parseVersionHeading(title) ?? { version: title, date: null }), count: 0 });
    } else if (/^ ?[-*+]\s/.test(line) && releases.length) {
      releases.at(-1).count++;
    }
  }
  return releases;
}
