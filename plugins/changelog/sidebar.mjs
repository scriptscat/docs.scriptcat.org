import { readFileSync } from "node:fs";
import { FILES, sourceOf } from "./sources.mjs";
import { listVersions } from "./versions.mjs";

const readSource = (locale, name) => readFileSync(new URL(`../../${sourceOf(locale, name)}`, import.meta.url), "utf8");

/**
 * 更新日志侧栏里的版本列表，每个渠道一项，由 src/theme/DocSidebarItem/Html 渲染成
 * src/components/changelog/ReleaseNav。数据随文档区的 chunk 加载，不进 main.js。
 * @param {string} locale
 */
export function changelogSidebarItems(locale) {
  return Object.entries(FILES).map(([channel, name]) => ({
    type: /** @type {const} */ ("html"),
    value: `<!-- ${channel} -->`,
    customProps: { changelog: { channel, releases: listVersions(readSource(locale, name)) } },
  }));
}
