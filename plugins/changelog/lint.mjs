// 写法检查，供 scripts/check-changelog.mjs 使用。规则说明见 CONTRIBUTING.md。
import { categoryOf } from "./categories.mjs";
import { authorsIn } from "./contributors.mjs";
import { parseVersionHeading, stripEmoji } from "./parse.mjs";
import { contentLines } from "./versions.mjs";

const isRealDate = (date) => {
  const time = Date.parse(`${date}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(date);
};

/** errors 会让检查失败；warnings 只提示，页面仍能正常显示。 */
export function lint(markdown, contributors) {
  const errors = [];
  const warnings = [];
  const versions = new Set();
  const reported = new Set();
  const warnOnce = (key, line, message) => {
    if (reported.has(key)) return;
    reported.add(key);
    warnings.push({ line, message });
  };

  for (const [line, number] of contentLines(markdown)) {
    if (line.startsWith("## ")) {
      const title = line.slice(3).trim();
      const heading = parseVersionHeading(title);
      // 「1.6.0-2026-12-24」这样的日期会被当成版本号的一部分
      if (!heading || /\d{4}-\d{1,2}-\d{1,2}/.test(heading.version)) errors.push({ line: number, message: `版本标题「${title}」无法识别，应写成「## 1.5.2 (2026-11-16)」` });
      else if (heading.date && !isRealDate(heading.date)) errors.push({ line: number, message: `日期 ${heading.date} 不存在` });
      else if (versions.has(heading.version)) errors.push({ line: number, message: `版本 ${heading.version} 重复` });
      if (heading) versions.add(heading.version);
    } else if (line.startsWith("### ")) {
      const title = stripEmoji(line.slice(4).trim());
      if (!categoryOf(title)) warnOnce(`section ${title}`, number, `小节「${title}」没有对应的分类，会原样显示、使用默认图标`);
    }
    for (const login of authorsIn(line)) {
      if (!(login in contributors)) warnOnce(`author ${login}`, number, `@${login} 还没有头像，会显示首字母；运行 pnpm run changelog:avatars 下载`);
    }
  }
  return { errors, warnings };
}

/** 构建出的页面里，每个版本实际显示了多少条。 */
export function countRendered(html) {
  return new Map(
    html
      .split(/<article\b/)
      .slice(1)
      .map((part) => [part.match(/^[^>]*\bdata-version="?([^\s">]+)/)?.[1], (part.match(/<li\b[^>]*\bdata-entry\b/g) ?? []).length])
      .filter(([version]) => version)
  );
}
