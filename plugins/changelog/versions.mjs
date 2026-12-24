// 不经过 MDX 解析、直接从文本列出版本和条目数。侧栏（sidebars.js）和检查脚本要用，
// 那里拿不到语法树；条目数与 parse.mjs 的结果由测试保证一致。
import { parseVersionHeading } from "./parse.mjs";

export function listVersions(markdown) {
  const releases = [];
  let fenced = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) fenced = !fenced;
    if (fenced) continue;
    if (line.startsWith("## ")) {
      const title = line.slice(3).trim();
      releases.push({ ...(parseVersionHeading(title) ?? { version: title, date: null }), count: 0 });
    } else if (/^[-*] /.test(line) && releases.length) {
      releases.at(-1).count++;
    }
  }
  return releases;
}
