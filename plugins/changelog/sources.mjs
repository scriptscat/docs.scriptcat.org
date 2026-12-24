import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const { defaultLocale, i18nDocFallbacks } = createRequire(import.meta.url)("../../scripts/check-config.json");

export const FILES = { stable: "index.md", beta: "beta-changelog.md" };

const docsDir = (locale) => (locale === defaultLocale ? "docs" : `i18n/${locale}/docusaurus-plugin-content-docs/current`);

/** 这种语言的页面实际用的是哪个文件（相对仓库根目录）：先找自己的译本，没有就用配置里指定的来源。 */
export function sourceOf(locale, name) {
  const locales = [locale, i18nDocFallbacks[locale]?.sourceLocale, defaultLocale].filter(Boolean);
  return locales.map((l) => join(docsDir(l), "change", name)).find((file) => existsSync(join(ROOT, file)));
}
