#!/usr/bin/env node
// 更新日志检查：写法（plugins/changelog/lint.mjs），以及构建出的页面有没有漏掉条目。
// 需要先构建。只构建了部分语言时，只核对存在的那些。
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readContributors } from "../plugins/changelog/contributors.mjs";
import { targetsIn } from "../plugins/changelog/highlights.mjs";
import { countRendered, lint } from "../plugins/changelog/lint.mjs";
import { FILES, sourceOf } from "../plugins/changelog/sources.mjs";
import { listVersions } from "../plugins/changelog/versions.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const { defaultLocale, locales } = JSON.parse(readFileSync(join(ROOT, "scripts/check-config.json"), "utf8"));
const PAGES = { stable: "docs/change/index.html", beta: "docs/change/beta-changelog/index.html" };

const errors = [];
const warnings = [];
const contributors = readContributors();
const linted = new Set();
const versions = new Set();
let pages = 0;
let entries = 0;

for (const locale of locales) {
  for (const channel of Object.keys(FILES)) {
    const source = sourceOf(locale, FILES[channel]);
    const markdown = readFileSync(join(ROOT, source), "utf8");
    if (!linted.has(source)) {
      linted.add(source);
      for (const { version } of listVersions(markdown)) versions.add(version);
      const found = lint(markdown, contributors);
      errors.push(...found.errors.map((p) => `${source}:${p.line} ${p.message}`));
      warnings.push(...found.warnings.map((p) => `${source}:${p.line} ${p.message}`));
    }

    const page = join("build", locale === defaultLocale ? "" : locale, PAGES[channel]);
    if (!existsSync(join(ROOT, page))) continue;
    pages++;
    const rendered = countRendered(readFileSync(join(ROOT, page), "utf8"));
    const lost = [];
    for (const { version, count } of listVersions(markdown)) {
      entries += count;
      if (rendered.get(version) !== count) lost.push(`${version} 应有 ${count} 条，实际 ${rendered.get(version) ?? "没有这个版本"}`);
    }
    if (lost.length) errors.push(`${page} 有 ${lost.length} 个版本与 Markdown 不一致：${lost.slice(0, 3).join("；")}${lost.length > 3 ? "……" : ""}`);
  }
}
// 英文日志的版本比中文少，所以只要有一份日志里有这个版本就行
for (const dir of new Set([...linted].map(dirname))) {
  for (const name of readdirSync(join(ROOT, dir)).filter((n) => n.endsWith(".md"))) {
    for (const target of targetsIn(readFileSync(join(ROOT, dir, name), "utf8"))) {
      if (!versions.has(target)) errors.push(`${dir}/${name} 把亮点指定给了不存在的版本 ${target}`);
    }
  }
}
if (!pages) errors.push("build/ 里没有更新日志页面，请先构建");

for (const message of warnings) console.warn(`提示：${message}`);
for (const message of errors) console.error(`错误：${message}`);
if (errors.length) process.exit(1);
console.log(`Changelog check passed: ${linted.size} sources, ${pages} built pages, ${entries} entries all rendered; ${warnings.length} hints.`);
