import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { listVersions } from "./versions.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const { defaultLocale, i18nDocFallbacks } = createRequire(import.meta.url)("../../scripts/check-config.json");
const FILES = { stable: "index.md", beta: "beta-changelog.md" };

const docsDir = (locale) => (locale === defaultLocale ? "docs" : `i18n/${locale}/docusaurus-plugin-content-docs/current`);

/** 这种语言的页面实际用的是哪个文件：先找自己的译本，没有就用配置里指定的来源。 */
function readSource(locale, name) {
  const locales = [locale, i18nDocFallbacks[locale]?.sourceLocale, defaultLocale].filter(Boolean);
  const file = locales.map((l) => join(ROOT, docsDir(l), "change", name)).find(existsSync);
  return readFileSync(file, "utf8");
}

/**
 * 更新日志侧栏里的版本列表，每个渠道一项，由 src/theme/DocSidebarItem/Html 渲染成
 * src/components/changelog/ReleaseNav。数据随文档区的 chunk 加载，不进 main.js。
 */
export function changelogSidebarItems(locale) {
  return Object.entries(FILES).map(([channel, name]) => ({
    type: "html",
    value: `<!-- ${channel} -->`,
    customProps: { changelog: { channel, releases: listVersions(readSource(locale, name)) } },
  }));
}
