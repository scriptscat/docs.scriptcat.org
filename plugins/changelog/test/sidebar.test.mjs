import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { changelogSidebarItems } from "../sidebar.mjs";
import { listVersions } from "../versions.mjs";
import { ROOT, coreRequire, readLog } from "./helpers.mjs";

const versionsOf = (locale) =>
  Object.fromEntries(changelogSidebarItems(locale).map((item) => [item.customProps.changelog.channel, item.customProps.changelog.releases]));

test("侧栏：每种语言列出它实际显示的那份日志", () => {
  for (const [locale, source] of [["zh-Hans", "zh"], ["zh-Hant", "zh"], ["en", "en"], ["ru", "en"], ["ar", "en"]]) {
    const items = versionsOf(locale);
    assert.deepEqual(items.stable, listVersions(readLog(`${source} stable`)), locale);
    assert.deepEqual(items.beta, listVersions(readLog(`${source} beta`)), locale);
  }
});

// Docusaurus 在同一个进程里依次构建各语言。sidebars.js 若写成 module.exports 会被 Node 缓存，
// 后面的语言就都用第一种语言的版本列表。
test("侧栏：同一进程里换语言后重新求值", async () => {
  const { loadFreshModule } = coreRequire("@docusaurus/utils");
  const before = process.env.DOCUSAURUS_CURRENT_LOCALE;
  const load = async (locale) => {
    process.env.DOCUSAURUS_CURRENT_LOCALE = locale;
    return (await loadFreshModule(join(ROOT, "sidebars.js"))).change[0].customProps.changelog.releases.length;
  };
  try {
    assert.notEqual(await load("zh-Hans"), await load("en"));
  } finally {
    if (before === undefined) delete process.env.DOCUSAURUS_CURRENT_LOCALE;
    else process.env.DOCUSAURUS_CURRENT_LOCALE = before;
  }
});
